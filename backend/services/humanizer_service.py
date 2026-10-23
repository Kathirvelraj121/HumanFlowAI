"""Humanizer: rewrite AI-sounding text so it reads naturally (GoHumanize Open Humanizer)."""
from __future__ import annotations

import random
import re

from sqlalchemy.orm import Session

from ai_models import registry
from database.schema import HumanizeRequest
from services import detector_service
from services.base import KeywordGuard, persist, replace_phrases, word_diff_count
from utils.constants import (AI_TELL_PHRASES, CONTRACTIONS, FILLER_WORDS, FORMAL_TELL_OVERRIDES, SIMPLE_WORDS,
                             WORDY_PHRASES, Tool)
from utils.helpers import Timer, text_stats
from utils.preprocessing import chunk_text, split_paragraphs, split_sentences

SYSTEM_PROMPT = (
    "Rewrite the following text so that it reads as if a person wrote it: varied sentence "
    "length, concrete wording, natural rhythm, no filler transitions. Keep the meaning, the "
    "facts and the order of ideas. Return only the rewritten text."
)

MODE_STYLE = {
    "standard": "Use a clear, natural, conversational-professional tone.",
    "academic": "Use a precise academic register: objective, well-structured, no contractions, no slang.",
    "casual": "Use a relaxed, friendly tone with contractions, as if talking to a colleague.",
    "formal": "Use a polished, formal business tone without contractions.",
    "creative": "Use vivid, engaging language with varied rhythm, while staying faithful to the meaning.",
    "simple": "Use plain language: short sentences and common words a 12-year-old would understand.",
}

STRENGTH = {
    1: ("Make a light edit: change only phrases that sound robotic and leave the rest.", 0.6),
    2: ("Make a balanced edit: rephrase where it improves flow while keeping the structure.", 0.8),
    3: ("Rewrite thoroughly: restructure sentences freely as long as the meaning is preserved.", 0.95),
}

_PREAMBLE_RE = re.compile(
    r"^\s*(?:sure[,!.]?\s*)?(?:here(?:'s| is) (?:the |a |your )?(?:rewritten|revised|humanized|edited)[^:\n]*:)\s*",
    re.IGNORECASE,
)


# ── Model engine ───────────────────────────────────────────────────────────
def _model_rewrite(model, text: str, req: HumanizeRequest) -> str:
    instruction, temperature = STRENGTH[req.strength]
    system = f"{SYSTEM_PROMPT}\n\n{MODE_STYLE[req.mode]} {instruction}"
    if req.preserve_keywords:
        system += " Keep these terms exactly as written: " + ", ".join(req.preserve_keywords) + "."
    out_paragraphs = []
    for paragraph in split_paragraphs(text):
        pieces = chunk_text(paragraph, max_words=300) or [paragraph]
        rewritten = []
        for piece in pieces:
            max_new = min(400, int(len(piece.split()) * 1.35) + 32)
            reply = model.generate(system, piece, temperature=temperature, max_new_tokens=max_new)
            reply = _PREAMBLE_RE.sub("", reply).strip().strip('"“”')
            rewritten.append(reply or piece)
        out_paragraphs.append(" ".join(rewritten))
    return "\n\n".join(out_paragraphs)


# ── Lite engine ────────────────────────────────────────────────────────────
_SPLIT_POINTS = re.compile(r",\s+(and|but|so|which|while|because)\s+", re.IGNORECASE)
_OPENERS = ["Put simply,", "In practice,", "Honestly,", "The thing is,", "Here's the point:"]


def _apply_contractions(text: str, contract: bool) -> str:
    if contract:
        for full, short in CONTRACTIONS.items():
            # Avoid "...what it is." → "...what it's."
            text = re.sub(rf"\b{re.escape(full)}\b(?!\s*[.,;:!?])",
                          lambda m, s=short: s if m.group(0)[0].islower() else s[0].upper() + s[1:],
                          text, flags=re.IGNORECASE)
        return text
    for full, short in CONTRACTIONS.items():
        text = re.sub(rf"\b{re.escape(short)}\b",
                      lambda m, f=full: f if m.group(0)[0].islower() else f[0].upper() + f[1:],
                      text, flags=re.IGNORECASE)
    return text


def _split_long(sentence: str) -> list[str]:
    if len(sentence.split()) < 26:
        return [sentence]
    m = _SPLIT_POINTS.search(sentence)
    if not m or m.start() < 40:
        return [sentence]
    first = sentence[: m.start()].rstrip(",") + "."
    conj = m.group(1).lower()
    rest = sentence[m.end():]
    lead = {"and": "", "but": "But ", "so": "So ", "which": "This ", "while": "Meanwhile, ",
            "because": "That's because "}[conj]
    second = lead + (rest[0].lower() + rest[1:] if lead else rest[0].upper() + rest[1:])
    return [first, second]


def _lite_rewrite(text: str, req: HumanizeRequest) -> str:
    rng = random.Random(hash((text, req.mode, req.strength)) & 0xFFFFFFFF)
    guard = KeywordGuard(req.preserve_keywords)
    text = guard.protect(text)
    formal = req.mode in ("academic", "formal")
    text, _ = replace_phrases(text, {**AI_TELL_PHRASES, **FORMAL_TELL_OVERRIDES} if formal else AI_TELL_PHRASES)
    text = re.sub(r"[ \t]{2,}", " ", text).strip()
    text = re.sub(r",\s*,", ",", text)
    if req.strength >= 2 or req.mode == "simple":
        text, _ = replace_phrases(text, WORDY_PHRASES)
    if req.mode == "simple":
        text, _ = replace_phrases(text, SIMPLE_WORDS)
    text = _apply_contractions(text, contract=req.mode in ("standard", "casual", "creative", "simple"))

    paragraphs = []
    for paragraph in split_paragraphs(text):
        sentences: list[str] = []
        for s in split_sentences(paragraph):
            sentences.extend(_split_long(s) if req.strength >= 2 or req.mode == "simple" else [s])
        if req.strength >= 3:
            for filler in FILLER_WORDS[:3]:
                sentences = [re.sub(rf"\b{filler}\s+", "", s, flags=re.IGNORECASE) for s in sentences]
        if req.mode in ("casual", "creative") and req.strength >= 2 and len(sentences) > 3 and rng.random() < 0.6:
            i = rng.randrange(1, len(sentences))
            s = sentences[i]
            if s[:1].isupper() and not s.split()[0].isupper() and "," not in " ".join(s.split()[:3]):
                sentences[i] = f"{rng.choice(_OPENERS)} {s[0].lower()}{s[1:]}"
        paragraphs.append(" ".join(sentences))
    out = "\n\n".join(paragraphs)
    out = re.sub(r"\s+([,.;:!?])", r"\1", out)
    out = re.sub(r"(^|[.!?]\s+)([a-z])", lambda m: m.group(1) + m.group(2).upper(), out)
    return guard.restore(out)


# ── Public API ─────────────────────────────────────────────────────────────
def humanize(req: HumanizeRequest, db: Session | None = None) -> dict:
    with Timer() as t:
        output = None
        engine = "lite"
        model_name = "humanwrite-lite-rewriter"

        # 1. Check Cloud AI (Groq, Gemini, OpenAI)
        if db is not None:
            try:
                from database import crud
                from services import cloud_service
                app_settings = crud.get_settings(db)
                provider = (app_settings.cloud_provider or "none").lower()
                if provider != "none":
                    api_key = ""
                    model_id = None
                    if provider == "groq":
                        api_key = app_settings.groq_api_key
                        model_id = app_settings.groq_model
                    elif provider == "openai":
                        api_key = app_settings.openai_api_key
                        model_id = app_settings.openai_model
                    elif provider == "gemini":
                        api_key = app_settings.gemini_api_key
                        model_id = app_settings.gemini_model

                    if api_key:
                        output = cloud_service.rewrite_text(
                            provider=provider,
                            api_key=api_key,
                            text=req.text,
                            mode=req.mode,
                            strength=req.strength,
                            preserve_keywords=req.preserve_keywords,
                            model=model_id,
                        )
                        engine = "cloud"
                        model_name = f"{provider}:{model_id or 'default'}"
            except Exception as exc:
                # Fall back to local model if cloud call fails
                import logging
                logging.getLogger("humanwrite").warning("Cloud rewrite failed (%s), falling back to local model", exc)

        # 2. Local AI Model (Llama 3.2 3B GGUF or configured model)
        if output is None:
            model = registry.get("humanizer")
            if model is not None:
                output, engine, model_name = _model_rewrite(model, req.text, req), "model", registry.specs["humanizer"].repo
            else:
                # 3. Fast built-in rule-based algorithm
                output, engine, model_name = _lite_rewrite(req.text, req), "lite", "humanwrite-lite-rewriter"

        before, _ = detector_service.score_text(req.text)
        after, _ = detector_service.score_text(output)
    result = {
        "output": output,
        "stats_before": text_stats(req.text),
        "stats_after": text_stats(output),
        "changes": word_diff_count(req.text, output),
        "human_score_before": round(1 - before, 4),
        "human_score_after": round(1 - after, 4),
        "engine": engine,
        "model": model_name,
        "duration_ms": t.ms,
    }
    result["document_id"] = persist(
        db, save=req.save, tool=Tool.HUMANIZER, input_text=req.text, output_text=output,
        options={"mode": req.mode, "strength": req.strength, "preserve_keywords": req.preserve_keywords},
        meta={k: result[k] for k in ("changes", "human_score_before", "human_score_after")},
        engine=engine, duration_ms=t.ms,
    )
    return result
