"""Translator (NLLB-200 distilled 600M). Translation has no lite fallback."""
from __future__ import annotations

from sqlalchemy.orm import Session

from ai_models import registry
from database.schema import TranslateRequest
from middleware.exception import AppError
from services.base import persist
from utils.constants import LANGUAGES, Tool
from utils.helpers import Timer
from utils.preprocessing import chunk_text, split_paragraphs

_CODE_TO_NAME = {v: k for k, v in LANGUAGES.items()}


def languages() -> list[dict]:
    return [{"name": n, "code": c} for n, c in sorted(LANGUAGES.items())]


def translate(req: TranslateRequest, db: Session | None = None) -> dict:
    if req.source_lang == req.target_lang:
        raise AppError("Source and target languages must differ.", code="same_language")
    model = registry.require("translator")
    for code in (req.source_lang, req.target_lang):
        if not model.is_supported(code):
            raise AppError(f"Unsupported language code: {code}", code="unsupported_language")
    with Timer() as t:
        out = []
        for paragraph in split_paragraphs(req.text):
            chunks = chunk_text(paragraph, max_words=180) or [paragraph]
            out.append(" ".join(model.translate(chunks, source=req.source_lang, target=req.target_lang)))
        translation = "\n\n".join(out)
    result = {
        "translation": translation, "source_lang": req.source_lang, "target_lang": req.target_lang,
        "engine": "model", "model": registry.specs["translator"].repo, "duration_ms": t.ms,
    }
    result["document_id"] = persist(
        db, save=req.save, tool=Tool.TRANSLATOR, input_text=req.text, output_text=translation,
        options={"source_lang": req.source_lang, "target_lang": req.target_lang},
        meta={"source": _CODE_TO_NAME.get(req.source_lang, req.source_lang),
              "target": _CODE_TO_NAME.get(req.target_lang, req.target_lang)},
        engine="model", duration_ms=t.ms,
    )
    return result
