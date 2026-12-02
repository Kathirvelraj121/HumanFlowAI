"""Pydantic request/response schemas (the public API contract)."""
from __future__ import annotations

from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from config import get_settings
from utils.preprocessing import normalize_text

MAX_CHARS = get_settings().max_input_chars


class TextStats(BaseModel):
    words: int
    characters: int
    sentences: int
    paragraphs: int
    reading_time: float
    avg_sentence_length: float


# ── Writing tools ──────────────────────────────────────────────────────
class WritingToolRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=MAX_CHARS)
    save: bool = True

    @field_validator("text")
    @classmethod
    def _clean_text(cls, value: str) -> str:
        value = normalize_text(value)
        if not value:
            raise ValueError("Text must not be empty")
        return value


class HumanizeRequest(WritingToolRequest):
    mode: Literal["standard", "academic", "casual", "formal", "creative", "simple"] = "standard"
    strength: int = Field(2, ge=1, le=3)
    pass_through: bool = False
    bypass_sentences: list[str] = Field(default_factory=list, max_length=100)

    @field_validator("bypass_sentences")
    @classmethod
    def _clean_bypass_sentences(cls, values: list[str]) -> list[str]:
        return [normalize_text(value) for value in values if normalize_text(value)]


class ParaphraseRequest(WritingToolRequest):
    mode: Literal["standard", "fluency", "formal", "creative", "shorten", "expand"] = "standard"


class SummarizeRequest(WritingToolRequest):
    length: Literal["short", "medium", "long"] = "medium"
    format: Literal["paragraph", "bullets"] = "paragraph"


class WritingToolResponse(BaseModel):
    document_id: str | None = None
    output: str
    stats_before: TextStats
    stats_after: TextStats
    engine: str = "ollama"
    human_score: float | None = Field(None, ge=0, le=100)
    model: str
    duration_ms: int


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


class ReferenceSearchRequest(BaseModel):
    text: str = Field(..., min_length=2, max_length=MAX_CHARS)
    style: Literal["apa", "mla", "ieee", "chicago", "harvard"] = "apa"
    reference_count: Literal[10, 15, 20, 25, 30] = 10
    translate_to_english: bool = False
    save: bool = True

    @field_validator("text")
    @classmethod
    def _clean_reference_text(cls, value: str) -> str:
        value = normalize_text(value)
        if not value:
            raise ValueError("Research text or topic must not be empty")
        return value


class ReferenceSearchItem(BaseModel):
    title: str
    citation: str
    in_text: str
    url: str = ""


class ReferenceSearchResponse(BaseModel):
    document_id: str | None = None
    style: str
    reference_count: Literal[10, 15, 20, 25, 30]
    references: list[ReferenceSearchItem] = Field(..., min_length=1, max_length=30)
    in_text_guidance: str
    output: str
    translation_warning: str | None = None
    engine: str = "crossref"
    duration_ms: int

    @model_validator(mode="after")
    def _match_requested_count(self) -> ReferenceSearchResponse:
        if len(self.references) != self.reference_count:
            raise ValueError("Reference list length must match reference_count")
        return self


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
    default_citation_style: str = "apa"
    auto_save_history: bool = True
    editor_font_size: int = Field(16, ge=12, le=24)
    reduce_motion: bool = False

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


class HealthResponse(BaseModel):
    status: str
    version: str
    environment: str
    database: str


class ErrorBody(BaseModel):
    code: str
    message: str
    details: Any | None = None
    request_id: str | None = None
