"""NVIDIA NIM API-backed writing transformation tools."""
from __future__ import annotations

import json
import logging
import time

import httpx
from sqlalchemy.orm import Session

from config import get_settings
from database.schema import HumanizeRequest, ParaphraseRequest, SummarizeRequest
from middleware.exception import AppError, ExternalServiceError, ModelUnavailableError
from services.base import persist
from utils.helpers import text_stats
from utils.preprocessing import split_paragraphs, split_sentences

logger = logging.getLogger("humanwrite.nvidia")
_NVIDIA_TIMEOUT = 180.0


def _chat_completions_url(base_url: str) -> str:
    cleaned = base_url.rstrip("/")
    if cleaned.endswith("/chat/completions"):
        return cleaned
    if cleaned.endswith("/v1"):
        return f"{cleaned}/chat/completions"
    return f"{cleaned}/v1/chat/completions"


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
    if not isinstance(parsed, dict):
        raise json.JSONDecodeError("Expected JSON object", candidate, 0)
    return parsed


def _extract_message_content(payload: dict) -> str:
    choices = payload.get("choices")
    if not isinstance(choices, list) or not choices:
        raise ValueError("Missing choices")
    message = choices[0].get("message") if isinstance(choices[0], dict) else None
    content = message.get("content") if isinstance(message, dict) else None
    if isinstance(content, list):
        parts = [
            item.get("text", "")
            for item in content
            if isinstance(item, dict) and isinstance(item.get("text"), str)
        ]
        content = "".join(parts)
    if not isinstance(content, str):
        raise ValueError("Missing text content")
    return content


def _complete(system_prompt: str, user_prompt: str, *, json_mode: bool = False) -> str:
    settings = get_settings()
    api_key = (settings.nvidia_api_key or "").strip()
    if not api_key:
        raise ModelUnavailableError(
            "NVIDIA API key is not configured. Set NVIDIA_API_KEY in backend/.env."
        )

    headers = {
        "Authorization": f"Bearer {api_key}",
        "Accept": "application/json",
    }
    request_body: dict = {
        "model": settings.nvidia_model,
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
        "temperature": 0.1 if json_mode else 0.4,
        "max_tokens": settings.nvidia_max_tokens,
        "stream": False,
    }
    if json_mode:
        request_body["response_format"] = {"type": "json_object"}

    url = _chat_completions_url(settings.nvidia_base_url)
    try:
        with httpx.Client(timeout=_NVIDIA_TIMEOUT) as client:
            response = client.post(url, json=request_body, headers=headers)
            # Some NVIDIA NIM models reject response_format; retry once relying on prompt instructions.
            if json_mode and response.status_code in (400, 422) and "response_format" in request_body:
                retry_body = dict(request_body)
                retry_body.pop("response_format", None)
                response = client.post(url, json=retry_body, headers=headers)
    except httpx.TimeoutException as exc:
        logger.warning("NVIDIA API request timed out")
        raise ExternalServiceError("NVIDIA API did not respond in time. Please try again.") from exc
    except httpx.RequestError as exc:
        logger.warning("Could not reach NVIDIA API: %s", type(exc).__name__)
        raise ExternalServiceError(
            "Could not reach NVIDIA API. Check network access and NVIDIA_BASE_URL."
        ) from exc

    if response.status_code in (401, 403):
        raise ModelUnavailableError(
            "NVIDIA API authentication failed. Verify NVIDIA_API_KEY in backend/.env."
        )
    if response.status_code == 404:
        raise ModelUnavailableError(
            f"NVIDIA model '{settings.nvidia_model}' is unavailable. Verify NVIDIA_MODEL in backend/.env."
        )
    if response.status_code == 429:
        raise ExternalServiceError("NVIDIA API rate limit exceeded. Please wait and try again.")
    if response.is_error:
        logger.warning("NVIDIA API returned HTTP %s", response.status_code)
        raise ExternalServiceError(f"NVIDIA API returned HTTP {response.status_code}.")

    try:
        output = _extract_message_content(response.json())
    except (ValueError, KeyError, IndexError, TypeError, AttributeError) as exc:
        logger.warning("NVIDIA API returned an invalid completion response")
        raise ExternalServiceError("NVIDIA API returned an invalid response. Please try again.") from exc
    if not output.strip():
        raise ExternalServiceError("NVIDIA API returned an empty response. Please try again.")
    return output.strip()


complete = _complete


def _sentence_split(text: str) -> str:
    paragraphs = split_paragraphs(text)
    if not paragraphs:
        return text
    return "\n\n".join(" ".join(split_sentences(paragraph)) for paragraph in paragraphs)


def _grammar_check_and_score(text: str) -> tuple[str, int]:
    result = _complete(
        "First, act as a grammar checker and correct only spelling, grammar, and punctuation. "
        "Do not paraphrase, change style, add or remove facts, or alter placeholders. "
        "Then estimate the corrected text's perceived naturalness, not its authorship or whether "
        "it was AI-generated, as an integer from 0 to 100. Return one JSON object with exactly "
        'these fields: {"corrected_text": string, "human_score": integer}.',
        text,
        json_mode=True,
    )
    try:
        data = _parse_json_object(result)
    except json.JSONDecodeError as exc:
        raise ExternalServiceError("NVIDIA API returned an invalid grammar and score response. Please try again.") from exc
    corrected = data.get("corrected_text")
    score = data.get("human_score")
    if not isinstance(corrected, str) or not corrected.strip():
        raise ExternalServiceError("NVIDIA API returned empty corrected text. Please try again.")
    if isinstance(score, bool) or not isinstance(score, int) or not 0 <= score <= 100:
        raise ExternalServiceError("NVIDIA API returned an invalid human score. Please try again.")
    return corrected.strip(), score


def _humanize_and_score(system_prompt: str, text: str) -> tuple[str, int]:
    result = _complete(
        system_prompt
        + " Estimate perceived naturalness, not authorship or AI origin. Return exactly one JSON "
        'object with these fields: {"rewritten_text": string, "human_score": integer}.',
        _sentence_split(text),
        json_mode=True,
    )
    try:
        data = _parse_json_object(result)
    except json.JSONDecodeError as exc:
        raise ExternalServiceError("NVIDIA API returned an invalid humanizer response. Please try again.") from exc
    rewritten = data.get("rewritten_text")
    score = data.get("human_score")
    if not isinstance(rewritten, str) or not rewritten.strip():
        raise ExternalServiceError("NVIDIA API returned empty humanized text. Please try again.")
    if isinstance(score, bool) or not isinstance(score, int) or not 0 <= score <= 100:
        raise ExternalServiceError("NVIDIA API returned an invalid human score. Please try again.")
    return rewritten.strip(), score


def _run_pipeline(system_prompt: str, text: str) -> tuple[str, int]:
    segmented_text = _sentence_split(text)
    generated = _complete(system_prompt, segmented_text)
    return _grammar_check_and_score(generated)


def _write(
    *,
    tool: str,
    text: str,
    system_prompt: str,
    prompt_text: str,
    options: dict,
    save: bool,
    db: Session | None,
    engine: str = "nvidia",
    output_override: str | None = None,
    human_score: int | None = None,
    started_at: float | None = None,
) -> dict:
    settings = get_settings()
    started = started_at if started_at is not None else time.perf_counter()
    if output_override is not None:
        output = output_override
        score = human_score
    elif engine == "bypass":
        output = prompt_text
        score = None
    else:
        output, score = _run_pipeline(system_prompt, prompt_text)
    duration_ms = int((time.perf_counter() - started) * 1000)
    document_id = persist(
        db,
        save=save,
        tool=tool,
        input_text=text,
        output_text=output,
        options=options,
        meta={"model": settings.nvidia_model, "human_score": score},
        engine=engine,
        duration_ms=duration_ms,
    )
    return {
        "document_id": document_id,
        "output": output,
        "stats_before": text_stats(text),
        "stats_after": text_stats(output),
        "engine": engine,
        "model": settings.nvidia_model,
        "human_score": score,
        "duration_ms": duration_ms,
    }


def _protect_sentences(text: str, selected: list[str]) -> tuple[str, dict[str, str]]:
    sentences = split_sentences(text)
    normalized_selected = set(selected)
    available = set(sentences)
    invalid = normalized_selected - available
    if invalid:
        raise AppError(
            "Select complete sentences from the input to keep unchanged.",
            details={"invalid_sentences": sorted(invalid)},
        )

    replacements: list[tuple[int, int, str]] = []
    cursor = 0
    protected: dict[str, str] = {}
    for sentence in sentences:
        start = text.find(sentence, cursor)
        if start < 0:
            raise AppError("Could not match a sentence in the submitted text.")
        end = start + len(sentence)
        cursor = end
        if sentence not in normalized_selected:
            continue
        token = f"__HUMANWRITE_KEEP_{len(protected)}__"
        suffix = 1
        while token in text:
            token = f"__HUMANWRITE_KEEP_{len(protected)}_{suffix}__"
            suffix += 1
        protected[token] = sentence
        replacements.append((start, end, token))

    for start, end, token in reversed(replacements):
        text = text[:start] + token + text[end:]
    return text, protected


def humanize(req: HumanizeRequest, db: Session | None = None) -> dict:
    if req.pass_through:
        return _write(
            tool="humanizer",
            text=req.text,
            system_prompt="",
            prompt_text=req.text,
            options={
                "mode": req.mode,
                "strength": req.strength,
                "bypass_sentences": req.bypass_sentences,
                "pass_through": True,
            },
            save=req.save,
            db=db,
            engine="bypass",
        )

    sentences = split_sentences(req.text)
    prepared, protected = _protect_sentences(req.text, req.bypass_sentences)
    if protected and len(protected) == len(sentences):
        return _write(
            tool="humanizer",
            text=req.text,
            system_prompt="",
            prompt_text=req.text,
            options={
                "mode": req.mode,
                "strength": req.strength,
                "bypass_sentences": req.bypass_sentences,
                "pass_through": False,
            },
            save=req.save,
            db=db,
            engine="bypass",
        )

    tone = {
        "standard": "natural and clear",
        "academic": "objective and academically appropriate",
        "casual": "relaxed and conversational",
        "formal": "polished and professional",
        "creative": "expressive and varied",
        "simple": "plain-spoken with short, clear sentences",
    }[req.mode]
    strength = {
        1: "Make light edits while retaining the original phrasing.",
        2: "Improve phrasing and flow while preserving the original meaning.",
        3: "Rewrite more freely while preserving all facts and meaning.",
    }[req.strength]
    system_prompt = (
        f"Rewrite in a {tone} tone. {strength} Preserve meaning, facts, names, numbers, and the "
        "original language. Use clear, natural wording with varied sentence rhythms. Correct "
        "spelling, grammar, and punctuation. Keep the result close to the source length; do not "
        "elaborate or add information. Avoid clichéd transitions and overly polished phrasing."
    )
    if protected:
        system_prompt += (
            " Any token beginning with __HUMANWRITE_KEEP_ and ending with __ marks an immutable sentence: "
            "copy it exactly without altering, omitting, duplicating, or moving it."
        )
    started = time.perf_counter()
    output, score = _humanize_and_score(system_prompt, prepared)
    for token, sentence in protected.items():
        if output.count(token) != 1:
            raise ExternalServiceError("NVIDIA API did not preserve a bypassed sentence. Please retry.")
        output = output.replace(token, sentence)
    return _write(
        tool="humanizer",
        text=req.text,
        system_prompt="",
        prompt_text="",
        options={
            "mode": req.mode,
            "strength": req.strength,
            "bypass_sentences": req.bypass_sentences,
            "pass_through": False,
        },
        save=req.save,
        db=db,
        engine="nvidia",
        output_override=output,
        human_score=score,
        started_at=started,
    )


def paraphrase(req: ParaphraseRequest, db: Session | None = None) -> dict:
    instructions = {
        "standard": "Restate the text naturally using different wording.",
        "fluency": "Improve fluency and readability while preserving the meaning.",
        "formal": "Rewrite in polished, formal language while preserving the meaning.",
        "creative": "Use more expressive and varied wording while preserving the meaning.",
        "shorten": "Make the text more concise without losing its essential meaning.",
        "expand": "Expand the text with clarifying detail, without inventing facts.",
    }[req.mode]
    return _write(
        tool="paraphraser",
        text=req.text,
        system_prompt=f"{instructions} Preserve facts, names, and numbers. Return only the paraphrased text.",
        prompt_text=req.text,
        options={"mode": req.mode},
        save=req.save,
        db=db,
    )


def summarize(req: SummarizeRequest, db: Session | None = None) -> dict:
    length = {
        "short": "one or two sentences",
        "medium": "a concise paragraph",
        "long": "a detailed summary",
    }[req.length]
    format_instruction = "Use concise bullet points." if req.format == "bullets" else "Write one coherent paragraph."
    return _write(
        tool="summarizer",
        text=req.text,
        system_prompt=(
            f"Summarize the source as {length}. {format_instruction} Keep the central ideas and important factual details. "
            "Do not add information that is not in the source. Return only the summary."
        ),
        prompt_text=req.text,
        options={"length": req.length, "format": req.format},
        save=req.save,
        db=db,
    )
