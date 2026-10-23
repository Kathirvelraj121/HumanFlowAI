"""AI-generated text detection (RoBERTa OpenAI detector, with a stylometric lite engine)."""
from __future__ import annotations

import re
import statistics

from sqlalchemy.orm import Session

from ai_models import registry
from database.schema import TextInput
from services.base import persist
from utils.constants import AI_TELL_PHRASES, CONTRACTIONS, Tool
from utils.helpers import Timer, clamp, sigmoid, text_stats, word_count
from utils.preprocessing import chunk_text, split_sentences

_CONTRACTION_RE = re.compile(r"\b\w+(?:'|’)(?:t|s|re|ve|ll|d|m)\b", re.IGNORECASE)
_PERSONAL_RE = re.compile(r"\b(I|me|my|mine|we|us|our)\b")
_TELL_RE = re.compile("|".join(re.escape(p) for p in sorted(AI_TELL_PHRASES, key=len, reverse=True)), re.IGNORECASE)
_ = CONTRACTIONS  # imported for parity with the humanizer lexicon


def _features(text: str) -> dict:
    sentences = split_sentences(text) or [text]
    lengths = [max(1, len(s.split())) for s in sentences]
    words = re.findall(r"[A-Za-z']+", text)
    n = max(1, len(words))
    mean = statistics.mean(lengths)
    cv = statistics.pstdev(lengths) / mean if len(lengths) > 1 else 0.35
    return {
        "cv": cv,
        "tells": len(_TELL_RE.findall(text)) * 100 / n,
        "contractions": len(_CONTRACTION_RE.findall(text)) * 100 / n,
        "personal": len(_PERSONAL_RE.findall(text)) * 100 / n,
        "word_len": sum(len(w) for w in words) / n,
        "punct": len(set(re.findall(r"[!?;:()…—-]", text))),
        "ttr": len({w.lower() for w in words[:300]}) / max(1, min(n, 300)),
    }


def _lite_probability(text: str) -> float:
    f = _features(text)
    z = (
        (0.42 - f["cv"]) * 4.0
        + min(f["tells"], 3.0) * 0.9
        - min(f["contractions"], 4.0) * 0.45
        - min(f["personal"], 4.0) * 0.3
        + (f["word_len"] - 4.6) * 0.9
        - min(f["punct"], 4) * 0.25
        + (0.55 - f["ttr"]) * 1.5
    )
    return clamp(sigmoid(z), 0.02, 0.98)


def _lite_sentence(sentence: str, doc_p: float) -> float:
    f = _features(sentence)
    z = min(f["tells"], 10) * 0.25 - min(f["contractions"], 10) * 0.2 + (f["word_len"] - 4.6) * 0.6
    return clamp(0.6 * doc_p + 0.4 * sigmoid(z * 2), 0.02, 0.98)


def score_text(text: str) -> tuple[float, str]:
    """Return (ai_probability, engine) for a whole text."""
    model = registry.get("detector")
    if model is None:
        return _lite_probability(text), "lite"
    chunks = chunk_text(text, max_words=300) or [text]
    probs = model.ai_probabilities(chunks)
    weights = [word_count(c) or 1 for c in chunks]
    return sum(p * w for p, w in zip(probs, weights)) / sum(weights), "model"


def _verdict(p: float) -> str:
    return "likely_ai" if p >= 0.65 else "likely_human" if p <= 0.35 else "mixed"


def _confidence(p: float, words: int) -> str:
    margin = abs(p - 0.5)
    if words < 50 or margin < 0.15:
        return "low"
    return "high" if margin > 0.35 and words >= 120 else "medium"


def detect(req: TextInput, db: Session | None = None) -> dict:
    with Timer() as t:
        sentences = split_sentences(req.text)
        ai_p, engine = score_text(req.text)
        model = registry.get("detector") if engine == "model" else None
        if model is not None:
            sent_scores = model.ai_probabilities(sentences)
        else:
            sent_scores = [_lite_sentence(s, ai_p) for s in sentences]
    words = word_count(req.text)
    result = {
        "ai_probability": round(ai_p, 4),
        "human_probability": round(1 - ai_p, 4),
        "verdict": _verdict(ai_p),
        "confidence": _confidence(ai_p, words),
        "sentences": [{"text": s, "ai_probability": round(p, 4)} for s, p in zip(sentences, sent_scores)],
        "stats": text_stats(req.text),
        "engine": engine,
        "model": registry.specs["detector"].repo if engine == "model" else "humanwrite-lite-stylometry",
        "duration_ms": t.ms,
    }
    summary = f"AI probability: {round(ai_p * 100)}%"
    result["document_id"] = persist(
        db, save=req.save, tool=Tool.DETECTOR, input_text=req.text, output_text=summary, options={},
        meta={k: result[k] for k in ("ai_probability", "human_probability", "verdict", "confidence")},
        engine=engine, duration_ms=t.ms,
    )
    return result
