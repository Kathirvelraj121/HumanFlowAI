"""Summarizer (BART large CNN, with a frequency-based extractive lite engine)."""
from __future__ import annotations

import re
from collections import Counter

from sqlalchemy.orm import Session

from ai_models import registry
from database.schema import SummarizeRequest
from services.base import persist
from utils.constants import STOPWORDS, Tool
from utils.helpers import Timer, text_stats, word_count
from utils.preprocessing import chunk_text, split_sentences

LENGTHS = {"short": (25, 70, 0.2), "medium": (50, 140, 0.33), "long": (100, 260, 0.5)}
_TOKEN_RE = re.compile(r"[A-Za-z][A-Za-z'-]+")


def _tokens(text: str) -> list[str]:
    return [w.lower() for w in _TOKEN_RE.findall(text) if w.lower() not in STOPWORDS and len(w) > 2]


def key_terms(text: str, limit: int = 8) -> list[str]:
    words = _tokens(text)
    unigrams = Counter(words)
    bigrams = Counter(f"{a} {b}" for a, b in zip(words, words[1:]))
    scored = {k: v * 1.5 for k, v in bigrams.items() if v >= 2}
    scored.update({k: v for k, v in unigrams.items() if v >= 2 or len(words) < 80})
    terms: list[str] = []
    for term, _ in sorted(scored.items(), key=lambda kv: (-kv[1], kv[0])):
        if any(term in t or t in term for t in terms):
            continue
        terms.append(term)
        if len(terms) == limit:
            break
    return terms


def _lite_summary(text: str, ratio: float) -> list[str]:
    sentences = split_sentences(text)
    if len(sentences) <= 2:
        return sentences
    freq = Counter(_tokens(text))
    top = max(freq.values(), default=1)
    scores = []
    for i, s in enumerate(sentences):
        toks = _tokens(s)
        base = sum(freq[w] / top for w in toks) / (len(toks) ** 0.7 or 1)
        position = 1.25 if i == 0 else 1.1 if i < len(sentences) * 0.2 else 1.0
        length_ok = 0.6 if len(s.split()) < 6 else 1.0
        scores.append(base * position * length_ok)
    k = max(1, min(len(sentences) - 1, round(len(sentences) * ratio)))
    keep = sorted(sorted(range(len(sentences)), key=lambda i: -scores[i])[:k])
    return [sentences[i] for i in keep]


def _model_summary(model, text: str, length: str) -> str:
    lo, hi, _ = LENGTHS[length]
    words = word_count(text)
    hi = max(20, min(hi, int(words * 0.8)))
    lo = min(lo, hi - 5)
    chunks = chunk_text(text, max_words=600) or [text]
    parts = model.summarize(chunks, min_length=lo // max(1, len(chunks)) + 10, max_length=hi)
    combined = " ".join(parts)
    if len(chunks) > 1 and word_count(combined) > hi * 1.5:
        combined = model.summarize([combined], min_length=lo, max_length=hi)[0]
    return combined


def summarize(req: SummarizeRequest, db: Session | None = None) -> dict:
    with Timer() as t:
        model = registry.get("summarizer")
        if model is not None and word_count(req.text) >= 40:
            summary = _model_summary(model, req.text, req.length)
            sentences = split_sentences(summary)
            engine, name = "model", registry.specs["summarizer"].repo
        else:
            sentences = _lite_summary(req.text, LENGTHS[req.length][2])
            summary = " ".join(sentences)
            engine, name = "lite", "humanwrite-lite-extractive"
        terms = key_terms(req.text)
    output = "\n".join(f"• {s}" for s in sentences) if req.format == "bullets" else summary
    before, after = word_count(req.text), word_count(summary)
    result = {
        "summary": summary, "bullets": sentences, "key_terms": terms,
        "compression": round(1 - after / before, 3) if before else 0.0,
        "stats_before": text_stats(req.text), "stats_after": text_stats(summary),
        "engine": engine, "model": name, "duration_ms": t.ms,
    }
    result["document_id"] = persist(
        db, save=req.save, tool=Tool.SUMMARIZER, input_text=req.text, output_text=output,
        options={"length": req.length, "format": req.format},
        meta={"compression": result["compression"], "key_terms": terms}, engine=engine, duration_ms=t.ms,
    )
    return result
