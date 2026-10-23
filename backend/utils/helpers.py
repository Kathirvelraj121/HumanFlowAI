"""Small, dependency-free helpers."""
from __future__ import annotations

import math
import re
import time
import uuid
from datetime import datetime, timezone

_WORD_RE = re.compile(r"\b[\w'’-]+\b", re.UNICODE)


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


def new_id() -> str:
    return uuid.uuid4().hex


def word_count(text: str) -> int:
    return len(_WORD_RE.findall(text or ""))


def char_count(text: str) -> int:
    return len(text or "")


def reading_time_minutes(text: str, wpm: int = 230) -> float:
    return round(word_count(text) / wpm, 1)


def make_title(text: str, max_len: int = 60) -> str:
    """Derive a short document title from the first line of text."""
    first = (text or "").strip().splitlines()[0] if (text or "").strip() else "Untitled"
    first = re.sub(r"\s+", " ", first)
    return first if len(first) <= max_len else first[: max_len - 1].rstrip() + "…"


def text_stats(text: str) -> dict:
    from utils.preprocessing import split_sentences

    words = word_count(text)
    sentences = split_sentences(text)
    return {
        "words": words,
        "characters": char_count(text),
        "sentences": len(sentences),
        "paragraphs": len([p for p in re.split(r"\n\s*\n", text or "") if p.strip()]),
        "reading_time": reading_time_minutes(text),
        "avg_sentence_length": round(words / len(sentences), 1) if sentences else 0,
    }


def clamp(value: float, lo: float = 0.0, hi: float = 1.0) -> float:
    return max(lo, min(hi, value))


def sigmoid(x: float) -> float:
    return 1 / (1 + math.exp(-x))


def safe_filename(name: str, default: str = "document") -> str:
    name = re.sub(r"[^\w\-. ]+", "", name or "").strip().replace(" ", "_")
    return (name or default)[:80]


class Timer:
    """Usage: `with Timer() as t: ...` then read `t.ms` (live while running)."""

    def __enter__(self) -> "Timer":
        self._start = time.perf_counter()
        self._end: float | None = None
        return self

    def __exit__(self, *exc) -> None:
        self._end = time.perf_counter()

    @property
    def ms(self) -> int:
        end = self._end if self._end is not None else time.perf_counter()
        return int((end - self._start) * 1000)
