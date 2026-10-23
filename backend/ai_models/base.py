"""Shared helpers for Hugging Face model loaders."""
from __future__ import annotations

import logging
from functools import lru_cache

from config import get_settings

logger = logging.getLogger("humanwrite.models")


@lru_cache
def resolve_device() -> str:
    """Pick cuda → mps → cpu unless a device is forced in settings."""
    wanted = get_settings().device
    if wanted != "auto":
        return wanted
    try:
        import torch

        if torch.cuda.is_available():
            return "cuda"
        if getattr(torch.backends, "mps", None) and torch.backends.mps.is_available():
            return "mps"
    except ImportError:
        pass
    return "cpu"


def torch_dtype():
    """bfloat16/float16 on accelerators and CPU to fit within available RAM."""
    import torch

    device = resolve_device()
    if device == "cuda":
        return torch.bfloat16 if torch.cuda.is_bf16_supported() else torch.float16
    if device == "mps":
        return torch.float16
    return torch.bfloat16


def hf_kwargs() -> dict:
    s = get_settings()
    kwargs: dict = {"cache_dir": str(s.models_cache_dir)}
    if s.hf_token:
        kwargs["token"] = s.hf_token
    return kwargs


def load_seq2seq(repo: str, *, tokenizer_kwargs: dict | None = None):
    """Load a tokenizer + seq2seq model pair onto the resolved device in eval mode."""
    from transformers import AutoModelForSeq2SeqLM, AutoTokenizer

    device = resolve_device()
    logger.info("Loading %s on %s …", repo, device)
    tokenizer = AutoTokenizer.from_pretrained(repo, **hf_kwargs(), **(tokenizer_kwargs or {}))
    model = AutoModelForSeq2SeqLM.from_pretrained(repo, **hf_kwargs())
    model.to(device).eval()
    return tokenizer, model, device
