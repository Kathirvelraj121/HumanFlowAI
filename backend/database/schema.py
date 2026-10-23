"""Pydantic request/response schemas (the public API contract)."""
from __future__ import annotations

from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

from config import get_settings
from utils.preprocessing import normalize_text

MAX_CHARS = get_settings().max_input_chars


class TextInput(BaseModel):
    text: str = Field(..., min_length=1, max_length=MAX_CHARS)
    save: bool = Field(True, description="Store the result in history")

    @field_validator("text")
    @classmethod
    def _clean(cls, v: str) -> str:
        v = normalize_text(v)
        if not v:
            raise ValueError("Text must not be empty")
        return v


class TextStats(BaseModel):
    words: int
    characters: int
    sentences: int
    paragraphs: int
    reading_time: float
    avg_sentence_length: float


class BaseResult(BaseModel):
    document_id: str | None = None
    engine: str = Field(..., description="'model' (Hugging Face) or 'lite' (built-in fallback)")
    model: str
    duration_ms: int


# ── Humanizer ──────────────────────────────────────────────────────────────
class HumanizeRequest(TextInput):
    mode: Literal["standard", "academic", "casual", "formal", "creative", "simple"] = "standard"
    strength: int = Field(2, ge=1, le=3, description="1 = light, 2 = balanced, 3 = aggressive")
    preserve_keywords: list[str] = Field(default_factory=list, max_length=50)


class HumanizeResponse(BaseResult):
    output: str
    stats_before: TextStats
    stats_after: TextStats
    changes: int
    human_score_before: float | None = None
    human_score_after: float | None = None


# ── Paraphraser ────────────────────────────────────────────────────────────
class ParaphraseRequest(TextInput):
    mode: Literal["standard", "fluency", "formal", "creative", "shorten", "expand"] = "standard"
    variations: int = Field(1, ge=1, le=3)
    synonym_level: int = Field(50, ge=0, le=100)


class ParaphraseResponse(BaseResult):
    output: str
    variations: list[str]
    stats_before: TextStats
    stats_after: TextStats


# ── Grammar ────────────────────────────────────────────────────────────────
class GrammarRequest(TextInput):
    language: str = "en-US"


class GrammarIssue(BaseModel):
    offset: int
    length: int
    original: str
    replacements: list[str]
    message: str
    category: Literal["grammar", "spelling", "punctuation", "style", "clarity"]
    severity: Literal["low", "medium", "high"] = "medium"


class GrammarResponse(BaseResult):
    corrected: str
    issues: list[GrammarIssue]
    score: int
    stats: TextStats


# ── AI detector ────────────────────────────────────────────────────────────
class SentenceScore(BaseModel):
    text: str
    ai_probability: float


class DetectResponse(BaseResult):
    ai_probability: float
    human_probability: float
    verdict: Literal["likely_ai", "mixed", "likely_human"]
    confidence: Literal["low", "medium", "high"]
    sentences: list[SentenceScore]
    stats: TextStats


# ── Summarizer ─────────────────────────────────────────────────────────────
class SummarizeRequest(TextInput):
    length: Literal["short", "medium", "long"] = "medium"
    format: Literal["paragraph", "bullets"] = "paragraph"


class SummarizeResponse(BaseResult):
    summary: str
    bullets: list[str]
    key_terms: list[str]
    compression: float
    stats_before: TextStats
    stats_after: TextStats


# ── Translator ─────────────────────────────────────────────────────────────
class TranslateRequest(TextInput):
    source_lang: str = Field("eng_Latn", description="NLLB FLORES-200 code")
    target_lang: str = Field("spa_Latn", description="NLLB FLORES-200 code")


class TranslateResponse(BaseResult):
    translation: str
    source_lang: str
    target_lang: str


class Language(BaseModel):
    name: str
    code: str


# ── Citation ───────────────────────────────────────────────────────────────
class Author(BaseModel):
    given: str = ""
    family: str = ""


class CitationSource(BaseModel):
    type: Literal["journal", "book", "website", "conference", "other"] = "journal"
    title: str = Field(..., min_length=1, max_length=1000)
    authors: list[Author] = Field(default_factory=list)
    year: int | None = None
    month: int | None = None
    day: int | None = None
    container: str = ""  # journal / website / book series / proceedings
    publisher: str = ""
    volume: str = ""
    issue: str = ""
    pages: str = ""
    doi: str = ""
    url: str = ""
    accessed: str = ""


class CitationSearchResult(CitationSource):
    score: float | None = None


class CitationFormatRequest(BaseModel):
    source: CitationSource
    style: Literal["apa", "mla", "ieee", "chicago", "harvard"] = "apa"
    save: bool = True


class CitationFormatResponse(BaseModel):
    document_id: str | None = None
    style: str
    citation: str
    html: str = Field("", description="Citation with <i> italics for rich display")
    in_text: str
    all_styles: dict[str, str]


# ── History / dashboard ────────────────────────────────────────────────────
class DocumentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    tool: str
    title: str
    input_text: str
    output_text: str
    options: dict[str, Any]
    result_meta: dict[str, Any]
    word_count: int
    engine: str
    duration_ms: int
    is_favorite: bool
    created_at: datetime
    updated_at: datetime


class DocumentSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    tool: str
    title: str
    preview: str
    word_count: int
    is_favorite: bool
    created_at: datetime


class DocumentUpdate(BaseModel):
    title: str | None = Field(None, min_length=1, max_length=255)
    output_text: str | None = Field(None, max_length=MAX_CHARS * 2)
    is_favorite: bool | None = None


class Paginated(BaseModel):
    items: list[DocumentSummary]
    total: int
    page: int
    page_size: int
    pages: int


class ToolUsage(BaseModel):
    tool: str
    label: str
    count: int
    words: int


class DailyActivity(BaseModel):
    date: str
    count: int
    words: int


class DashboardStats(BaseModel):
    total_documents: int
    total_words: int
    words_this_week: int
    documents_this_week: int
    favorites: int
    avg_human_score: float | None
    time_saved_minutes: int
    streak_days: int
    by_tool: list[ToolUsage]
    daily: list[DailyActivity]


class ActivityItem(BaseModel):
    id: str
    tool: str
    label: str
    title: str
    description: str
    created_at: datetime


# ── Settings / profile ─────────────────────────────────────────────────────
class AppSettings(BaseModel):
    theme: Literal["light", "dark", "system"] = "light"
    default_humanizer_mode: str = "standard"
    default_paraphrase_mode: str = "standard"
    default_citation_style: str = "apa"
    default_target_language: str = "spa_Latn"
    auto_save_history: bool = True
    show_statistics: bool = True
    editor_font_size: int = Field(16, ge=12, le=24)
    reduce_motion: bool = False

    # Cloud AI
    cloud_provider: Literal["none", "groq", "openai", "gemini"] = "none"
    groq_api_key: str = ""
    groq_model: str = "llama-3.3-70b-versatile"
    openai_api_key: str = ""
    openai_model: str = "gpt-4o-mini"
    gemini_api_key: str = ""
    gemini_model: str = "gemini-2.0-flash"


class TestCloudRequest(BaseModel):
    provider: Literal["groq", "openai", "gemini"]
    api_key: str
    model: str | None = None


class TestCloudResponse(BaseModel):
    ok: bool
    latency_ms: int = 0
    message: str = ""


class ProfileIn(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    email: str = Field("", max_length=255)
    role: str = Field("", max_length=120)
    bio: str = Field("", max_length=1000)
    avatar_color: str = Field("#2563EB", pattern=r"^#[0-9A-Fa-f]{6}$")
    words_goal: int = Field(10000, ge=100, le=10_000_000)


class ProfileOut(ProfileIn):
    model_config = ConfigDict(from_attributes=True)

    created_at: datetime
    words_this_month: int = 0
    documents_total: int = 0


# ── Export / files ─────────────────────────────────────────────────────────
class ExportRequest(BaseModel):
    content: str = Field(..., min_length=1, max_length=MAX_CHARS * 3)
    title: str = Field("HumanWrite Document", max_length=255)
    format: Literal["txt", "md", "docx", "pdf"] = "docx"


class ExtractResponse(BaseModel):
    filename: str
    text: str
    stats: TextStats
    truncated: bool


class ModelStatus(BaseModel):
    key: str
    name: str
    feature: str
    loaded: bool
    available: bool
    engine: str
    error: str | None = None


class HealthResponse(BaseModel):
    status: str
    version: str
    environment: str
    model_mode: str
    database: str
    device: str
    models: list[ModelStatus]


class ErrorBody(BaseModel):
    code: str
    message: str
    details: Any | None = None
    request_id: str | None = None
