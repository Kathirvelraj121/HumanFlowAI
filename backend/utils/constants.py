"""Shared constants used across services and API layers."""
from __future__ import annotations

TOOL_LABELS: dict[str, str] = {
    "humanizer": "Humanizer",
    "paraphraser": "Paraphraser",
    "grammar": "Grammar Checker",
    "summarizer": "Summarizer",
    "translator": "Translator",
    "citation": "Citation Generator",
}

CITATION_STYLES = ("apa", "mla", "ieee", "chicago", "harvard")
ALLOWED_UPLOAD_EXTENSIONS = (".txt", ".md", ".docx", ".pdf")
TOOL_VERBS: dict[str, str] = {
    "humanizer": "Humanized", "paraphraser": "Paraphrased", "grammar": "Checked grammar of",
    "summarizer": "Summarized", "translator": "Translated", "citation": "Cited",
}
