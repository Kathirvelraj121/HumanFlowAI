"""
Application configuration.

All settings are read from environment variables (or a `.env` file next to this
module). Every value has a sensible development default, so the backend starts
with zero configuration on SQLite and the lightweight "lite" model mode.
"""
from __future__ import annotations

import json
from functools import lru_cache
from pathlib import Path
from typing import Annotated, Literal

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parent
PROJECT_ROOT = BASE_DIR.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=str(BASE_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
    )

    # ── App ────────────────────────────────────────────────────────────────
    app_name: str = "HumanWrite AI"
    app_version: str = "1.0.0"
    environment: Literal["development", "staging", "production"] = "development"
    debug: bool = True
    api_prefix: str = "/api/v1"
    cors_origins: Annotated[list[str], NoDecode] = Field(
        default_factory=lambda: ["http://localhost:5173", "http://127.0.0.1:5173"]
    )

    # ── Database ───────────────────────────────────────────────────────────
    # SQLite in development; set to postgresql+psycopg://user:pass@host/db in production.
    database_url: str = f"sqlite:///{BASE_DIR / 'humanwrite.db'}"
    db_echo: bool = False

    # ── AI models ──────────────────────────────────────────────────────────
    # "full": load Hugging Face models (downloads several GB on first use).
    # "lite": skip model loading and use fast built-in algorithms (great for dev/CI).
    model_mode: Literal["full", "lite"] = "lite"
    # When a model fails to load in "full" mode, fall back to lite algorithms
    # instead of returning 503.
    allow_fallback: bool = True
    # Load every model at startup instead of on first request.
    preload_models: bool = False
    device: Literal["auto", "cpu", "cuda", "mps"] = "auto"
    hf_token: str | None = None
    models_cache_dir: Path = PROJECT_ROOT / "models"

    humanizer_model: str = "gohumanize/gohumanize-open-humanizer"
    paraphrase_model: str = "tuner007/pegasus_paraphrase"
    grammar_model: str = "vennify/t5-base-grammar-correction"
    detector_model: str = "openai-community/roberta-base-openai-detector"
    summarizer_model: str = "facebook/bart-large-cnn"
    translator_model: str = "facebook/nllb-200-distilled-600M"

    # LanguageTool: "local" uses language_tool_python (needs Java),
    # "remote" uses the public API at languagetool_url, "off" disables it.
    languagetool_mode: Literal["local", "remote", "off"] = "off"
    languagetool_url: str = "https://api.languagetool.org/v2/check"

    # ── Cloud AI (optional) ────────────────────────────────────────────────
    cloud_provider: Literal["none", "groq", "openai", "gemini"] = "none"
    groq_api_key: str | None = None
    groq_model: str = "llama-3.3-70b-versatile"
    openai_api_key: str | None = None
    openai_model: str = "gpt-4o-mini"
    gemini_api_key: str | None = None
    gemini_model: str = "gemini-2.0-flash"

    # ── Citation ───────────────────────────────────────────────────────────
    crossref_url: str = "https://api.crossref.org"
    crossref_mailto: str | None = None  # polite-pool contact address
    http_timeout: float = 15.0

    # ── Limits ─────────────────────────────────────────────────────────────
    max_input_chars: int = 20_000
    max_upload_mb: int = 10
    max_request_mb: int = 12

    # ── Storage ────────────────────────────────────────────────────────────
    uploads_dir: Path = BASE_DIR / "uploads"
    exports_dir: Path = BASE_DIR / "exports"
    logs_dir: Path = BASE_DIR / "logs"
    log_level: str = "INFO"

    @field_validator("cors_origins", mode="before")
    @classmethod
    def _split_origins(cls, v):
        if isinstance(v, str):
            value = v.strip()
            if value.startswith("["):
                return json.loads(value)
            return [origin.strip() for origin in value.split(",") if origin.strip()]
        return v

    @property
    def is_sqlite(self) -> bool:
        return self.database_url.startswith("sqlite")

    def ensure_dirs(self) -> None:
        for d in (self.uploads_dir, self.exports_dir, self.logs_dir, self.models_cache_dir):
            Path(d).mkdir(parents=True, exist_ok=True)


@lru_cache
def get_settings() -> Settings:
    settings = Settings()
    settings.ensure_dirs()
    return settings
