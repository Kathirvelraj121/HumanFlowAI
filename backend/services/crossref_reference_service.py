"""Research reference search using Crossref scholarly metadata."""
from __future__ import annotations

import json
import time
import unicodedata

from sqlalchemy.orm import Session

from database.schema import CitationSource, ReferenceSearchRequest
from middleware.exception import ExternalServiceError, ModelUnavailableError
from services import citation_service, nvidia_writing
from services.base import persist

_MAX_QUERY_CHARS = 2000
_RESULTS_TO_REQUEST = 50
_TRANSLATABLE_FIELDS = ("title", "container", "publisher")


def _needs_english_translation(value: str) -> bool:
    return any(
        character.isalpha() and not unicodedata.name(character, "").startswith("LATIN")
        for character in value
    )


def _parse_json_object(raw: str) -> dict:
    candidate = raw.strip()
    if candidate.startswith("```"):
        lines = candidate.splitlines()
        if lines and lines[0].startswith("```"):
            lines = lines[1:]
        if lines and lines[-1].strip() == "```":
            lines = lines[:-1]
        candidate = "\n".join(lines).strip()
    try:
        parsed = json.loads(candidate)
    except json.JSONDecodeError:
        start = candidate.find("{")
        end = candidate.rfind("}")
        if start < 0 or end <= start:
            raise
        parsed = json.loads(candidate[start : end + 1])
    return parsed


def _english_translations(sources: list[CitationSource]) -> dict[int, dict[str, str]]:
    fields = {
        str(index): {
            field: getattr(source, field)
            for field in _TRANSLATABLE_FIELDS
            if getattr(source, field) and _needs_english_translation(getattr(source, field))
        }
        for index, source in enumerate(sources)
    }
    fields = {index: values for index, values in fields.items() if values}
    if not fields:
        return {}

    translated = nvidia_writing._complete(
        "Translate each supplied scholarly metadata field into English. "
        "Return only a JSON object with the same numeric keys and field names, "
        "and a string translation for every field. Do not add, omit, or change keys. "
        "Preserve names, numbers, and meaning.",
        json.dumps(fields, ensure_ascii=False),
        json_mode=True,
    )
    try:
        result = _parse_json_object(translated)
    except json.JSONDecodeError as exc:
        raise ExternalServiceError("Could not translate Crossref metadata into English. Please try again.") from exc

    if not isinstance(result, dict):
        raise ExternalServiceError("NVIDIA API returned invalid English translations for Crossref metadata.")
    validated: dict[int, dict[str, str]] = {}
    for index, source_fields in fields.items():
        translated_fields = result.get(index)
        if not isinstance(translated_fields, dict):
            raise ExternalServiceError("NVIDIA API returned incomplete English translations for Crossref metadata.")
        validated[int(index)] = {}
        for field in source_fields:
            translation = translated_fields.get(field)
            if not isinstance(translation, str) or not translation.strip():
                raise ExternalServiceError("NVIDIA API returned incomplete English translations for Crossref metadata.")
            validated[int(index)][field] = translation.strip()
    return validated


def _with_english_translation(original: str, translation: str | None) -> str:
    if not translation or translation.casefold() == original.casefold():
        return original
    return f"{original} [English translation: {translation}]"


def _source(result: dict) -> CitationSource | None:
    try:
        source = CitationSource.model_validate(result)
    except (TypeError, ValueError):
        return None
    if (
        not source.title.strip()
        or not any(author.family.strip() for author in source.authors)
        or not source.year
    ):
        return None
    return source


def search_references(req: ReferenceSearchRequest, db: Session | None = None) -> dict:
    query = " ".join(req.text.split())[:_MAX_QUERY_CHARS]
    started = time.perf_counter()
    search_results = citation_service.search(query, rows=_RESULTS_TO_REQUEST)

    references = []
    seen_sources: set[str] = set()
    for result in search_results:
        source = _source(result)
        if source is None:
            continue
        identity = source.doi.casefold() if source.doi else " ".join(source.title.casefold().split())
        if identity in seen_sources:
            continue
        seen_sources.add(identity)
        references.append({
            "source": source,
            "title": source.title,
            "url": source.url,
        })
        if len(references) == req.reference_count:
            break

    if len(references) != req.reference_count:
        raise ExternalServiceError(
            f"Crossref returned only {len(references)} of the {req.reference_count} requested usable scholarly results. "
            "Try a broader topic or abstract; references are not invented to fill the list."
        )

    translation_warning = None
    translations = {}
    if req.translate_to_english:
        try:
            translations = _english_translations(
                [reference["source"] for reference in references]
            )
        except ModelUnavailableError:
            translation_warning = (
                "The NVIDIA API is unavailable for translation. "
                "References are shown with their original metadata; check NVIDIA_API_KEY and NVIDIA_MODEL and try again."
            )
        except ExternalServiceError as exc:
            if not any(
                marker in exc.message.casefold()
                for marker in (
                    "could not reach nvidia",
                    "nvidia api did not respond",
                    "nvidia api returned http",
                    "nvidia api rate limit",
                    "nvidia model",
                )
            ):
                raise
            translation_warning = (
                "The NVIDIA API is unavailable for translation. "
                "References are shown with their original metadata; check NVIDIA_API_KEY and try again."
            )
    for index, reference in enumerate(references):
        source = reference.pop("source")
        translated_fields = translations.get(index, {})
        translated_source = source.model_copy(update={
            field: _with_english_translation(
                getattr(source, field),
                translated_fields.get(field),
            )
            for field in _TRANSLATABLE_FIELDS
        })
        formatted = citation_service.render_reference(translated_source, req.style, index + 1)
        reference["citation"] = formatted["citation"]
        reference["in_text"] = formatted["in_text"]

    guidance = "\n".join(f"{index}. {item['in_text']}" for index, item in enumerate(references, 1))
    output = "\n".join(
        f"{index}. {item['citation']}" for index, item in enumerate(references, 1)
    ) + f"\n\nIn-text citation guidance:\n{guidance}"
    duration_ms = int((time.perf_counter() - started) * 1000)
    document_id = persist(
        db,
        save=req.save,
        tool="crossref_references",
        input_text=req.text,
        output_text=output,
        options={
            "style": req.style,
            "reference_count": req.reference_count,
            "translate_to_english": req.translate_to_english,
        },
        meta={"references": references, "in_text_guidance": guidance},
        engine="crossref",
        duration_ms=duration_ms,
        title="Crossref references",
    )
    return {
        "document_id": document_id,
        "style": req.style,
        "reference_count": req.reference_count,
        "references": references,
        "in_text_guidance": guidance,
        "output": output,
        "translation_warning": translation_warning,
        "engine": "crossref",
        "duration_ms": duration_ms,
    }
