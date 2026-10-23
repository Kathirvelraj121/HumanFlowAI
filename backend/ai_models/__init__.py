"""
Model registry.

Models are loaded lazily on first use (or at startup with PRELOAD_MODELS=true),
once per process, behind a per-model lock. Services ask the registry for a model
and receive either the loaded model or `None`, in which case they use their
built-in "lite" algorithm (when ALLOW_FALLBACK=true) or raise 503.
"""
from __future__ import annotations

import importlib
import logging
import threading
from dataclasses import dataclass, field
from typing import Any

from config import get_settings
from middleware.exception import ModelUnavailableError

logger = logging.getLogger("humanwrite.models")


@dataclass
class ModelSpec:
    key: str
    feature: str
    module: str  # ai_models sub-package exposing `load(repo)`
    setting: str  # Settings attribute holding the HF repo id
    instance: Any = None
    error: str | None = None
    lock: threading.Lock = field(default_factory=threading.Lock)

    @property
    def repo(self) -> str:
        return getattr(get_settings(), self.setting)


class ModelRegistry:
    def __init__(self) -> None:
        self.specs: dict[str, ModelSpec] = {
            s.key: s
            for s in (
                ModelSpec("humanizer", "Humanizer", "ai_models.humanizer", "humanizer_model"),
                ModelSpec("paraphrase", "Paraphraser", "ai_models.pegasus", "paraphrase_model"),
                ModelSpec("grammar", "Grammar Checker", "ai_models.grammar", "grammar_model"),
                ModelSpec("detector", "AI Detector", "ai_models.roberta", "detector_model"),
                ModelSpec("summarizer", "Summarizer", "ai_models.bart", "summarizer_model"),
                ModelSpec("translator", "Translator", "ai_models.nllb", "translator_model"),
            )
        }

    @property
    def full_mode(self) -> bool:
        return get_settings().model_mode == "full"

    def get(self, key: str) -> Any | None:
        """Return the loaded model, or None if the lite engine should be used."""
        spec = self.specs[key]
        if not self.full_mode:
            return None
        if spec.instance is not None:
            return spec.instance
        if spec.error is None:
            with spec.lock:
                if spec.instance is None and spec.error is None:
                    try:
                        spec.instance = importlib.import_module(spec.module).load(spec.repo)
                        logger.info("Model ready: %s (%s)", spec.key, spec.repo)
                    except Exception as exc:  # noqa: BLE001 - surface any load failure
                        spec.error = f"{type(exc).__name__}: {exc}"
                        logger.error("Failed to load %s (%s): %s", spec.key, spec.repo, spec.error)
        if spec.instance is not None:
            return spec.instance
        if get_settings().allow_fallback:
            return None
        raise ModelUnavailableError(
            f"The {spec.feature} model is unavailable.", details={"model": spec.repo, "error": spec.error}
        )

    def require(self, key: str) -> Any:
        """Like get(), but never falls back (for features with no lite algorithm)."""
        model = self.get(key)
        if model is None:
            spec = self.specs[key]
            reason = spec.error or "MODEL_MODE is 'lite'"
            raise ModelUnavailableError(
                f"The {spec.feature} needs its AI model ({spec.repo}), which is not loaded: {reason}. "
                "Set MODEL_MODE=full to enable it.",
                details={"model": spec.repo, "error": spec.error},
            )
        return model

    def preload(self) -> None:
        for key in self.specs:
            try:
                self.get(key)
            except ModelUnavailableError:
                pass

    def reset(self, key: str) -> None:
        """Forget a failed load so the next request retries it."""
        spec = self.specs[key]
        with spec.lock:
            spec.error = None

    def status(self) -> list[dict]:
        out = []
        for spec in self.specs.values():
            out.append({
                "key": spec.key,
                "name": spec.repo,
                "feature": spec.feature,
                "loaded": spec.instance is not None,
                "available": self.full_mode and spec.error is None,
                "engine": "model" if spec.instance is not None else ("lite" if not self.full_mode or spec.error else "pending"),
                "error": spec.error,
            })
        return out


registry = ModelRegistry()
