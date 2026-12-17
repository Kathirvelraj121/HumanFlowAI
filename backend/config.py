"""
Application configuration.

All settings are read from environment variables (or a `.env` file next to this
module). Every value has a sensible development default, so the backend starts
with zero configuration on SQLite.
"""
from __future__ import annotations

import json
from functools import lru_cache
from pathlib import Path
from typing import Annotated, Literal

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parent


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

    # ── Citation ───────────────────────────────────────────────────────────
    crossref_url: str = "https://api.crossref.org"
    crossref_mailto: str | None = None  # polite-pool contact address
    http_timeout: float = 15.0

    # ── NVIDIA NIM API ─────────────────────────────────────────────────────
    nvidia_base_url: str = "https://integrate.api.nvidia.com/v1"
    nvidia_api_key: str | None = None
    nvidia_model: str = "qwen/qwen4-35b-a3b"
    nvidia_max_tokens: int = 4096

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
        for d in (self.uploads_dir, self.exports_dir, self.logs_dir):
            Path(d).mkdir(parents=True, exist_ok=True)


@lru_cache
def get_settings() -> Settings:
    settings = Settings()
    settings.ensure_dirs()
    return settings
