"""Paraphraser (Pegasus paraphrase, with a lexical lite engine)."""
from __future__ import annotations

import random
import re

from sqlalchemy.orm import Session

from ai_models import registry
from database.schema import ParaphraseRequest
from services.base import persist, replace_phrases
from services.humanizer_service import _apply_contractions
from utils.constants import AI_TELL_PHRASES, FILLER_WORDS, FORMAL_TELL_OVERRIDES, FORMAL_WORDS, SYNONYMS, WORDY_PHRASES, Tool
from utils.helpers import Timer, text_stats
from utils.preprocessing import match_case, split_paragraphs, split_sentences

_WORD_RE = re.compile(r"\b[A-Za-z]+\b")
_EXPAND = {v: k for k, v in WORDY_PHRASES.items() if v in ("because", "to", "many", "now", "if", "most")}


def _post_process(text: str, mode: str) -> str:
    if mode in ("formal",):
        text = _apply_contractions(text, contract=False)
        text, _ = replace_phrases(text, FORMAL_WORDS)
    elif mode == "shorten":
        text, _ = replace_phrases(text, WORDY_PHRASES)
        for filler in FILLER_WORDS:
            text = re.sub(rf"\b{filler}\s+", "", text, flags=re.IGNORECASE)
    elif mode == "fluency":
        text = re.sub(r"\b(\w+)\s+\1\b", r"\1", text, flags=re.IGNORECASE)
    text = re.sub(r"[ \t]{2,}", " ", text)
    text = re.sub(r",\s*,", ",", text)
    text = re.sub(r"\s+([,.;:!?])", r"\1", text)
    return re.sub(r"(^|[.!?]\s+)([a-z])", lambda m: m.group(1) + m.group(2).upper(), text).strip()


# ── Model engine ───────────────────────────────────────────────────────────
def _pick(candidates: list[str], mode: str, original: str) -> list[str]:
    uniq = list(dict.fromkeys(c.strip() for c in candidates if c.strip()))
    if mode == "shorten":
        uniq.sort(key=len)
    elif mode == "expand":
        uniq.sort(key=len, reverse=True)
    # Prefer candidates that actually differ from the source.
    uniq.sort(key=lambda c: c.lower() == original.lower())
    return uniq or [original]


def _model_paraphrase(model, req: ParaphraseRequest) -> list[str]:
    n_candidates = max(3, req.variations + 1)
    creative = req.mode == "creative" or req.synonym_level >= 80
    variants = [[] for _ in range(req.variations)]
    for paragraph in split_paragraphs(req.text):
        sentences = split_sentences(paragraph)
        candidates = model.paraphrase(
            sentences, num_return_sequences=n_candidates, do_sample=creative,
            temperature=1.0 + req.synonym_level / 200, max_length=80 if req.mode == "expand" else 60,
        )
        para_variants = [[] for _ in range(req.variations)]
        for sentence, cands in zip(sentences, candidates):
            ranked = _pick(cands, req.mode, sentence)
            for v in range(req.variations):
                para_variants[v].append(ranked[min(v, len(ranked) - 1)])
        for v in range(req.variations):
            variants[v].append(" ".join(para_variants[v]))
    return ["\n\n".join(v) for v in variants]


# ── Lite engine ────────────────────────────────────────────────────────────
def _lite_paraphrase(req: ParaphraseRequest, seed: int) -> str:
    rng = random.Random(hash((req.text, req.mode, seed)) & 0xFFFFFFFF)
    level = min(100, req.synonym_level + (25 if req.mode == "creative" else 0)) / 100
    text = req.text
    if req.mode == "expand":
        text, _ = replace_phrases(text, _EXPAND)
    else:
        # Stock phrases are the cheapest big win for a lexical paraphraser.
        tells = {**AI_TELL_PHRASES, **FORMAL_TELL_OVERRIDES} if req.mode == "formal" else AI_TELL_PHRASES
        text, _ = replace_phrases(text, tells)

    def _swap(m: re.Match) -> str:
        word = m.group(0)
        options = SYNONYMS.get(word.lower())
        if not options or rng.random() > level:
            return word
        return match_case(word, options[(seed + rng.randrange(len(options))) % len(options)])

    text = _WORD_RE.sub(_swap, text)
    return text


# ── Public API ─────────────────────────────────────────────────────────────
def paraphrase(req: ParaphraseRequest, db: Session | None = None) -> dict:
    with Timer() as t:
        model = registry.get("paraphrase")
        if model is not None:
            raw, engine, name = _model_paraphrase(model, req), "model", registry.specs["paraphrase"].repo
        else:
            raw = [_lite_paraphrase(req, seed) for seed in range(req.variations)]
            engine, name = "lite", "humanwrite-lite-lexical"
        variations = list(dict.fromkeys(_post_process(v, req.mode) for v in raw))
    output = variations[0]
    result = {
        "output": output,
        "variations": variations,
        "stats_before": text_stats(req.text),
        "stats_after": text_stats(output),
        "engine": engine,
        "model": name,
        "duration_ms": t.ms,
    }
    result["document_id"] = persist(
        db, save=req.save, tool=Tool.PARAPHRASER, input_text=req.text, output_text=output,
        options={"mode": req.mode, "variations": req.variations, "synonym_level": req.synonym_level},
        meta={"variations": len(variations)}, engine=engine, duration_ms=t.ms,
    )
    return result
