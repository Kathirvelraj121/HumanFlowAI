"""Grammar & spelling: T5 grammar correction + LanguageTool, with a rule-based lite engine."""
from __future__ import annotations

import difflib
import logging
import re
from functools import lru_cache

import httpx
from sqlalchemy.orm import Session

from ai_models import registry
from config import get_settings
from database.schema import GrammarRequest
from services.base import persist
from utils.constants import MISSPELLINGS, WORDY_PHRASES, Tool
from utils.helpers import Timer, text_stats, word_count
from utils.preprocessing import match_case, split_paragraphs, split_sentences

logger = logging.getLogger("humanwrite.grammar")

_SEVERITY_WEIGHT = {"high": 6, "medium": 4, "low": 2}


def _issue(offset, length, original, replacements, message, category, severity="medium") -> dict:
    return {"offset": offset, "length": length, "original": original, "replacements": replacements,
            "message": message, "category": category, "severity": severity}


# ── Lite rules ─────────────────────────────────────────────────────────────
_MISSPELL_RE = re.compile(r"\b(" + "|".join(map(re.escape, MISSPELLINGS)) + r")\b", re.IGNORECASE)
_REPEAT_RE = re.compile(r"\b(\w+)(\s+)\1\b", re.IGNORECASE)
_LOWER_I_RE = re.compile(r"(?<![\w'’.])i(?=\s|'m|'ve|'ll|'d|’|[,;!?]|\.(?!e\.)|$)")
_CAP_RE = re.compile(r"(?:^|(?<=[.!?])\s+|\n)([a-z])")
_SPACE_PUNCT_RE = re.compile(r"[ \t]+([,.;:!?])")
_NO_SPACE_COMMA_RE = re.compile(r"([,;])(?=[A-Za-z])")
_A_AN_RE = re.compile(r"\b([Aa])\s+([aeiouAEIOU]\w*)")
_AN_A_RE = re.compile(r"\b([Aa]n)\s+([b-df-hj-np-tv-zB-DF-HJ-NP-TV-Z]\w*)")
_OF_RE = re.compile(r"\b(could|should|would|must|might)\s+of\b", re.IGNORECASE)
_CONFUSED = {
    r"\byour welcome\b": ("you're welcome", "Use “you're” (you are) here."),
    r"\birregardless\b": ("regardless", "“Irregardless” is nonstandard."),
    r"\bthe reason is because\b": ("the reason is that", "Redundant phrasing."),
    r"\bvery unique\b": ("unique", "“Unique” is absolute and needs no intensifier."),
    r"\bless people\b": ("fewer people", "Use “fewer” with countable nouns."),
}
_VOWEL_SOUND_CONSONANT = ("uni", "use", "usu", "uti", "one", "once", "eu", "ur", "uk")
_SILENT_H = ("hour", "honest", "honor", "honour", "heir")
_REPEAT_OK = {"had", "that", "is", "do", "very"}


def _lite_issues(text: str) -> list[dict]:
    issues: list[dict] = []
    for m in _MISSPELL_RE.finditer(text):
        fix = match_case(m.group(0), MISSPELLINGS[m.group(0).lower()])
        issues.append(_issue(m.start(), len(m.group(0)), m.group(0), [fix], f"Possible spelling mistake: “{m.group(0)}”.", "spelling", "high"))
    for m in _REPEAT_RE.finditer(text):
        if m.group(1).lower() not in _REPEAT_OK:
            issues.append(_issue(m.start(), len(m.group(0)), m.group(0), [m.group(1)], f"Repeated word “{m.group(1)}”.", "grammar", "medium"))
    for m in _LOWER_I_RE.finditer(text):
        issues.append(_issue(m.start(), 1, "i", ["I"], "The pronoun “I” is always capitalised.", "grammar", "high"))
    for m in _CAP_RE.finditer(text):
        pos = m.start(1)
        before = text[max(0, pos - 6):pos].strip().lower()
        if before.endswith(("e.g.", "i.e.", "etc.", "vs.")):
            continue
        issues.append(_issue(pos, 1, m.group(1), [m.group(1).upper()], "Sentences should start with a capital letter.", "grammar", "medium"))
    for m in _SPACE_PUNCT_RE.finditer(text):
        issues.append(_issue(m.start(), len(m.group(0)), m.group(0), [m.group(1)], "Remove the space before punctuation.", "punctuation", "low"))
    for m in _NO_SPACE_COMMA_RE.finditer(text):
        issues.append(_issue(m.start(), 1, m.group(1), [m.group(1) + " "], "Add a space after the punctuation mark.", "punctuation", "low"))
    for m in _A_AN_RE.finditer(text):
        if not m.group(2).lower().startswith(_VOWEL_SOUND_CONSONANT):
            issues.append(_issue(m.start(1), 1, m.group(1), [m.group(1) + "n"], f"Use “an” before “{m.group(2)}”.", "grammar", "medium"))
    for m in _AN_A_RE.finditer(text):
        if not m.group(2).lower().startswith(_SILENT_H) and not m.group(2).isupper():
            issues.append(_issue(m.start(1), 2, m.group(1), [m.group(1)[0]], f"Use “a” before “{m.group(2)}”.", "grammar", "medium"))
    for m in _OF_RE.finditer(text):
        issues.append(_issue(m.start(), len(m.group(0)), m.group(0), [f"{m.group(1)} have"], f"Did you mean “{m.group(1)} have”?", "grammar", "high"))
    for pattern, (fix, msg) in _CONFUSED.items():
        for m in re.finditer(pattern, text, re.IGNORECASE):
            issues.append(_issue(m.start(), len(m.group(0)), m.group(0), [match_case(m.group(0), fix)], msg, "grammar", "medium"))
    for phrase, short in WORDY_PHRASES.items():
        for m in re.finditer(rf"\b{re.escape(phrase)}\b", text, re.IGNORECASE):
            issues.append(_issue(m.start(), len(m.group(0)), m.group(0), [match_case(m.group(0), short)], f"Wordy: consider “{short}”.", "style", "low"))
    cursor = 0
    for paragraph in split_paragraphs(text):
        start = text.find(paragraph, cursor)
        cursor = start + len(paragraph)
        if len(paragraph.split()) > 3 and paragraph[-1].isalnum():
            issues.append(_issue(cursor - 1, 1, paragraph[-1], [paragraph[-1] + "."], "Add punctuation at the end of the sentence.", "punctuation", "medium"))
        s_cursor = start
        for sentence in split_sentences(paragraph):
            s_start = text.find(sentence, s_cursor)
            s_cursor = s_start + len(sentence)
            if len(sentence.split()) > 40:
                issues.append(_issue(s_start, len(sentence), sentence, [], "This sentence is long; consider splitting it for clarity.", "clarity", "low"))
    return issues


# ── LanguageTool ───────────────────────────────────────────────────────────
_LT_CATEGORY = {
    "TYPOS": "spelling", "PUNCTUATION": "punctuation", "TYPOGRAPHY": "punctuation", "STYLE": "style",
    "REDUNDANCY": "style", "CASING": "grammar", "GRAMMAR": "grammar", "CONFUSED_WORDS": "grammar",
}


@lru_cache
def _lt_local(language: str):
    import language_tool_python  # optional dependency (needs Java)

    return language_tool_python.LanguageTool(language)


def _languagetool_issues(text: str, language: str) -> list[dict] | None:
    mode = get_settings().languagetool_mode
    try:
        if mode == "local":
            matches = [
                {"offset": m.offset, "length": m.errorLength, "message": m.message,
                 "replacements": [{"value": r} for r in m.replacements],
                 "rule": {"category": {"id": m.category}, "issueType": m.ruleIssueType}}
                for m in _lt_local(language).check(text)
            ]
        elif mode == "remote":
            resp = httpx.post(get_settings().languagetool_url, data={"text": text, "language": language},
                              timeout=get_settings().http_timeout)
            resp.raise_for_status()
            matches = resp.json().get("matches", [])
        else:
            return None
    except Exception as exc:  # noqa: BLE001 - LanguageTool is best effort
        logger.warning("LanguageTool unavailable (%s): %s", mode, exc)
        return None
    issues = []
    for m in matches:
        cat = _LT_CATEGORY.get(m["rule"]["category"]["id"], "clarity")
        issue_type = m["rule"].get("issueType", "")
        severity = "high" if issue_type in ("misspelling", "grammar") else "low" if issue_type == "style" else "medium"
        original = text[m["offset"]: m["offset"] + m["length"]]
        issues.append(_issue(m["offset"], m["length"], original, [r["value"] for r in m["replacements"][:5]],
                             m["message"], cat, severity))
    return issues


# ── T5 model ───────────────────────────────────────────────────────────────
def _t5_correct(model, text: str) -> str:
    paragraphs = []
    for paragraph in split_paragraphs(text):
        sentences = split_sentences(paragraph)
        paragraphs.append(" ".join(model.correct(sentences)))
    return "\n\n".join(paragraphs)


def _diff_issues(original: str, corrected: str) -> list[dict]:
    tokens_a = [(m.group(0), m.start()) for m in re.finditer(r"\S+", original)]
    tokens_b = [m.group(0) for m in re.finditer(r"\S+", corrected)]
    sm = difflib.SequenceMatcher(a=[t for t, _ in tokens_a], b=tokens_b, autojunk=False)
    issues = []
    ops = []
    for tag, i1, i2, j1, j2 in sm.get_opcodes():
        if tag == "replace" and i2 - i1 == j2 - j1:
            ops.extend(("replace", i1 + k, i1 + k + 1, j1 + k, j1 + k + 1) for k in range(i2 - i1))  # one issue per word
        elif tag != "equal":
            ops.append((tag, i1, i2, j1, j2))
    for tag, i1, i2, j1, j2 in ops:
        replacement = " ".join(tokens_b[j1:j2])
        if i1 < i2:
            start = tokens_a[i1][1]
            end = tokens_a[i2 - 1][1] + len(tokens_a[i2 - 1][0])
        else:  # pure insertion: attach to the previous token
            if i1 == 0:
                continue
            start = tokens_a[i1 - 1][1]
            end = start + len(tokens_a[i1 - 1][0])
            replacement = tokens_a[i1 - 1][0] + " " + replacement
        orig = original[start:end]
        category = "spelling" if tag == "replace" and i2 - i1 == 1 and j2 - j1 == 1 and orig.lower().strip(".,") != replacement.lower().strip(".,") and len(orig) > 3 else "grammar"
        issues.append(_issue(start, end - start, orig, [replacement] if replacement else [""],
                             "Suggested correction." if replacement else "Consider removing this.", category, "medium"))
    return issues


# ── Helpers ────────────────────────────────────────────────────────────────
def _dedupe(issues: list[dict], extra: list[dict] | None = None) -> list[dict]:
    """Drop overlapping issues. `extra` (model diff issues) only fills gaps left by `issues`."""
    out, last_end = [], -1
    for issue in sorted(issues, key=lambda i: (i["offset"], -i["length"])):
        if issue["offset"] >= last_end:
            out.append(issue)
            last_end = issue["offset"] + max(issue["length"], 1)
    for issue in extra or []:
        start, end = issue["offset"], issue["offset"] + max(issue["length"], 1)
        if all(end <= o["offset"] or start >= o["offset"] + max(o["length"], 1) for o in out):
            out.append(issue)
    return sorted(out, key=lambda i: i["offset"])


def apply_issues(text: str, issues: list[dict]) -> str:
    for issue in sorted(issues, key=lambda i: i["offset"], reverse=True):
        if issue["replacements"]:
            text = text[: issue["offset"]] + issue["replacements"][0] + text[issue["offset"] + issue["length"]:]
    return text


def _score(issues: list[dict], text: str) -> int:
    penalty = sum(_SEVERITY_WEIGHT[i["severity"]] for i in issues)
    return max(0, min(100, round(100 - penalty / (max(word_count(text), 100) / 100))))


# ── Public API ─────────────────────────────────────────────────────────────
def check(req: GrammarRequest, db: Session | None = None) -> dict:
    with Timer() as t:
        lt = _languagetool_issues(req.text, req.language)
        rule_issues = lt if lt is not None else _lite_issues(req.text)
        model = registry.get("grammar")
        if model is not None:
            corrected = _t5_correct(model, req.text)
            issues = _dedupe(rule_issues, _diff_issues(req.text, corrected))
            engine, name = "model", registry.specs["grammar"].repo + (" + LanguageTool" if lt is not None else "")
        else:
            issues = _dedupe(rule_issues)
            corrected = apply_issues(req.text, issues)
            # Second pass catches problems the first fixes create (e.g. "teh the" → "the the").
            corrected = apply_issues(corrected, _dedupe(_lite_issues(corrected)))
            engine, name = "lite", "LanguageTool" if lt is not None else "humanwrite-lite-rules"
    score = _score(issues, req.text)
    result = {
        "corrected": corrected, "issues": issues, "score": score, "stats": text_stats(req.text),
        "engine": engine, "model": name, "duration_ms": t.ms,
    }
    result["document_id"] = persist(
        db, save=req.save, tool=Tool.GRAMMAR, input_text=req.text, output_text=corrected,
        options={"language": req.language}, meta={"score": score, "issues": len(issues)},
        engine=engine, duration_ms=t.ms,
    )
    return result
