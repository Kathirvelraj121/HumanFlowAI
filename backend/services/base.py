"""Helpers shared by every service: history persistence and lexical utilities."""
from __future__ import annotations

import re

from sqlalchemy.orm import Session

from database import crud
from utils.preprocessing import match_case


def persist(
    db: Session | None,
    *,
    save: bool,
    tool: str,
    input_text: str,
    output_text: str,
    options: dict,
    meta: dict,
    engine: str,
    duration_ms: int,
    title: str | None = None,
) -> str | None:
    """Store a run in history when the request asks for it and auto-save is on."""
    if db is None or not save or not crud.get_settings(db).auto_save_history:
        return None
    doc = crud.create_document(
        db, tool=tool, input_text=input_text, output_text=output_text, options=options,
        result_meta=meta, engine=engine, duration_ms=duration_ms, title=title,
    )
    return doc.id


def replace_phrases(text: str, mapping: dict[str, str], *, protected: list[str] | None = None) -> tuple[str, int]:
    """Case-preserving, whole-word phrase replacement. Returns (text, n_replacements)."""
    count = 0
    # Longest phrases first so "in order to" wins over "order".
    for phrase in sorted(mapping, key=len, reverse=True):
        pattern = re.compile(rf"(?<![\w'’-]){re.escape(phrase)}(?![\w'’-])", re.IGNORECASE)

        def _sub(m: re.Match) -> str:
            nonlocal count
            if protected and any(m.group(0).lower() in p.lower() for p in protected):
                return m.group(0)
            count += 1
            return match_case(m.group(0), mapping[phrase])

        text = pattern.sub(_sub, text)
    return text, count


class KeywordGuard:
    """Swap protected keywords for placeholders before rewriting, then restore them."""

    def __init__(self, keywords: list[str]):
        self.keywords = [k for k in (kw.strip() for kw in keywords) if k]
        self._map: dict[str, str] = {}

    def protect(self, text: str) -> str:
        def _swap(m: re.Match) -> str:
            token = f"⟦{len(self._map)}⟧"
            self._map[token] = m.group(0)
            return token

        for kw in sorted(self.keywords, key=len, reverse=True):
            text = re.sub(rf"(?<!\w){re.escape(kw)}(?!\w)", _swap, text, flags=re.IGNORECASE)
        return text

    def restore(self, text: str) -> str:
        for token, original in self._map.items():
            text = text.replace(token, original)
        return text

    def missing(self, text: str) -> list[str]:
        return [k for k in self.keywords if k.lower() not in text.lower()]


def word_diff_count(a: str, b: str) -> int:
    """Number of word-level edits between two texts (insert/delete/replace spans)."""
    import difflib

    sm = difflib.SequenceMatcher(a=a.split(), b=b.split(), autojunk=False)
    return sum(max(i2 - i1, j2 - j1) for tag, i1, i2, j1, j2 in sm.get_opcodes() if tag != "equal")
