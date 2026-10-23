"""Cloud AI inference service for Groq, OpenAI and Google Gemini."""
from __future__ import annotations

import logging
import re
import time
from typing import Any

import httpx

logger = logging.getLogger("humanwrite.cloud")

TIMEOUT = 30.0

PROVIDER_ENDPOINTS = {
    "groq": "https://api.groq.com/openai/v1/chat/completions",
    "openai": "https://api.openai.com/v1/chat/completions",
    "gemini": "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
}

DEFAULT_MODELS = {
    "groq": "llama-3.3-70b-versatile",
    "openai": "gpt-4o-mini",
    "gemini": "gemini-2.0-flash",
}

_PREAMBLE_RE = re.compile(
    r"^\s*(?:sure[,!.]?\s*)?(?:here(?:'s| is) (?:the |a |your )?(?:rewritten|revised|humanized|edited)[^:\n]*:)\s*",
    re.IGNORECASE,
)

MODE_STYLE = {
    "standard": "Use a clear, natural, conversational-professional tone with varied rhythm.",
    "academic": "Use a precise academic register: objective, well-structured, no contractions, no slang.",
    "casual": "Use a relaxed, friendly tone with contractions, as if writing to a peer.",
    "formal": "Use a polished, formal business tone without contractions.",
    "creative": "Use vivid, engaging language with dynamic sentence pacing while preserving exact facts.",
    "simple": "Use plain language: short, punchy sentences and clear everyday words.",
}

STRENGTH_INSTRUCTION = {
    1: "Make a light edit: replace obvious AI-tell phrases and rigid transitions, but leave most sentence structures alone.",
    2: "Make a balanced edit: rephrase awkward clauses, vary sentence lengths, and make transitions feel natural.",
    3: "Rewrite thoroughly: feel free to completely restructure sentences for human rhythm, as long as all facts and meaning are 100% preserved.",
}


def chat_completion(
    provider: str,
    api_key: str,
    messages: list[dict[str, str]],
    model: str | None = None,
    temperature: float = 0.8,
    max_tokens: int = 2048,
) -> str:
    """Send a chat completion request using the OpenAI-compatible wire protocol."""
    provider = provider.lower().strip()
    if provider not in PROVIDER_ENDPOINTS:
        raise ValueError(f"Unsupported cloud provider: '{provider}'")
    if not api_key or not api_key.strip():
        raise ValueError(f"No API key provided for {provider.capitalize()}")

    url = PROVIDER_ENDPOINTS[provider]
    chosen_model = (model or "").strip() or DEFAULT_MODELS.get(provider, "llama-3.3-70b-versatile")

    headers = {
        "Authorization": f"Bearer {api_key.strip()}",
        "Content-Type": "application/json",
    }
    payload: dict[str, Any] = {
        "model": chosen_model,
        "messages": messages,
        "temperature": temperature,
        "max_tokens": max_tokens,
    }

    with httpx.Client(timeout=TIMEOUT) as client:
        resp = client.post(url, headers=headers, json=payload)
        if resp.status_code != 200:
            err_msg = resp.text
            try:
                err_json = resp.json()
                if "error" in err_json:
                    err_obj = err_json["error"]
                    err_msg = err_obj.get("message", str(err_obj)) if isinstance(err_obj, dict) else str(err_obj)
            except Exception:
                pass
            raise RuntimeError(f"{provider.capitalize()} API error ({resp.status_code}): {err_msg}")

        data = resp.json()
        choices = data.get("choices", [])
        if not choices:
            raise RuntimeError(f"{provider.capitalize()} returned an empty response")
        return choices[0].get("message", {}).get("content", "").strip()


def rewrite_text(
    provider: str,
    api_key: str,
    text: str,
    mode: str = "standard",
    strength: int = 2,
    preserve_keywords: list[str] | None = None,
    model: str | None = None,
) -> str:
    """Rewrite text to human standard using a cloud model."""
    style_guide = MODE_STYLE.get(mode, MODE_STYLE["standard"])
    strength_guide = STRENGTH_INSTRUCTION.get(strength, STRENGTH_INSTRUCTION[2])

    system = (
        "You are an expert editor who specializes in de-AI-ifying and humanizing text. "
        "Your task is to rewrite the input text so it reads genuinely human: varied sentence "
        "lengths, concrete imagery, natural phrasing, and zero generic corporate throat-clearing.\n\n"
        f"Tone requirements: {style_guide}\n"
        f"Rewriting depth: {strength_guide}\n\n"
        "CRITICAL RULES:\n"
        "1. Every single fact, number, statistic, date, quote, and proper noun must remain 100% accurate.\n"
        "2. Do NOT add new factual claims or fabricate information.\n"
        "3. Output ONLY the rewritten text. Do NOT include preambles, introductory commentary, or wrap in quotes."
    )
    if preserve_keywords:
        system += f"\n4. You MUST preserve these exact terms word-for-word: {', '.join(preserve_keywords)}."

    user_prompt = f"Please rewrite this text:\n\n{text}"

    temp = 0.7 if strength == 1 else (0.85 if strength == 2 else 0.95)
    raw = chat_completion(
        provider=provider,
        api_key=api_key,
        messages=[
            {"role": "system", "content": system},
            {"role": "user", "content": user_prompt},
        ],
        model=model,
        temperature=temp,
        max_tokens=max(512, int(len(text.split()) * 2) + 200),
    )

    cleaned = _PREAMBLE_RE.sub("", raw).strip().strip('"“”')
    return cleaned or raw


def test_connection(provider: str, api_key: str, model: str | None = None) -> tuple[bool, int, str]:
    """Test API key and latency with a 1-word request. Returns (ok, latency_ms, message)."""
    start = time.perf_counter()
    try:
        reply = chat_completion(
            provider=provider,
            api_key=api_key,
            messages=[{"role": "user", "content": "Respond with the single word: OK"}],
            model=model,
            temperature=0.0,
            max_tokens=10,
        )
        latency = int((time.perf_counter() - start) * 1000)
        return True, latency, f"Connected to {provider.capitalize()} ({latency}ms). Response: {reply[:20]}"
    except Exception as exc:
        latency = int((time.perf_counter() - start) * 1000)
        return False, latency, str(exc)
