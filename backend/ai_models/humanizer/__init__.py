"""Humanizer model loader.

Supports three backends, selected automatically by the repo/path:

* **GGUF / llama.cpp** (local path containing a ``.gguf`` file or HF repo
  with ``-GGUF`` in the name): the 12B humanizer model in Q4_K_M or similar
  GGUF quantisation.  Runs on CPU via ``llama-cpp-python``.  This is the
  **primary backend for Windows and Linux machines without a GPU**.

* **OptiQ / MLX** (local path containing ``optiq/`` sub-directory, or HF
  repo with ``OptiQ`` in the name): Gemma-4 12B 4-bit MLX quant.  Requires
  ``mlx-lm`` and ``mlx-optiq``; **Apple Silicon macOS only**.

* **Transformers / PyTorch** (any other HF repo): the original GoHumanize
  Open Humanizer (Qwen3-4B) loaded via ``AutoModelForCausalLM`` — works on
  CPU, CUDA and MPS.
"""
from __future__ import annotations

import json
import logging
from pathlib import Path

logger = logging.getLogger("humanwrite.models")

# ── Shared prompt helpers ──────────────────────────────────────────────────

_DEFAULT_PROMPT_FORMAT = {
    "instr": (
        "Rewrite the text below so it reads like a person wrote it, "
        "not a language model.\n\nReorganize it as you see fit. Vary sentence "
        "length on purpose. Cut hedging, throat-clearing, and any sentence that "
        "only announces what comes next.\nPrefer the concrete word over the "
        "abstract one. It is fine to sound uneven.\n\n"
        "Every fact, number, unit, date, name and quotation must survive unchanged."
    ),
    "sep": "\n\n### Rewritten:\n\n",
}


def _load_prompt_format(repo_path: Path) -> dict:
    """Load prompt_format.json from the model directory, or use defaults."""
    pf_path = repo_path / "prompt_format.json"
    if pf_path.exists():
        return json.loads(pf_path.read_text(encoding="utf-8"))
    return dict(_DEFAULT_PROMPT_FORMAT)


# ── GGUF / llama.cpp backend ──────────────────────────────────────────────

class GGUFHumanizer:
    """Wraps GGUF models via llama-cpp-python.

    Supports both:
    * Instruct models (e.g. Llama-3.2-3B-Instruct) via native chat completion
    * Dedicated completion models (e.g. humanizer-12b-GGUF) via prompt_format.json
    """

    def __init__(self, repo: str):
        import os
        from llama_cpp import Llama

        repo_path = Path(repo)
        gguf_file = self._find_gguf(repo_path)
        if gguf_file is None:
            raise FileNotFoundError(
                f"No .gguf file found in {repo_path}."
            )
        threads = min(os.cpu_count() or 4, 6)
        logger.info("Loading GGUF humanizer from %s (threads=%d) …", gguf_file, threads)
        self._llm = Llama(
            model_path=str(gguf_file),
            n_ctx=2048,
            n_threads=threads,
            verbose=False,
        )

        pf_path = repo_path / "prompt_format.json"
        self._has_custom_pf = pf_path.exists()
        pf = _load_prompt_format(repo_path)
        self._instr: str = pf["instr"]
        self._sep: str = pf["sep"]

    @staticmethod
    def _find_gguf(repo_path: Path) -> Path | None:
        """Return the first .gguf file in the directory."""
        if repo_path.is_file() and repo_path.suffix == ".gguf":
            return repo_path
        if repo_path.is_dir():
            for f in sorted(repo_path.glob("*.gguf")):
                return f
        return None

    def generate(self, system: str, user: str, *, temperature: float = 0.8,
                 top_p: float = 0.95, max_new_tokens: int = 1024) -> str:
        if self._has_custom_pf:
            extra = system.strip()
            instr = f"{self._instr}\n\n{extra}" if extra else self._instr
            prompt = instr + "\n\n" + user.strip() + self._sep
            result = self._llm(
                prompt,
                max_tokens=max_new_tokens,
                temperature=temperature,
                top_p=top_p,
                repeat_penalty=1.08,
                stop=["<eos>", "<end_of_turn>", "<|eot_id|>", "<|end_of_text|>"],
                echo=False,
            )
            text = result["choices"][0]["text"] if result["choices"] else ""
            return text.strip()

        # Chat format for Llama-3.2-3B-Instruct and similar models
        sys_msg = (
            "You are a professional human rewriter. Rewrite the user's text so that it reads as if a natural person "
            "wrote it: varied sentence length, concrete wording, engaging rhythm, no corporate filler or robotic phrases. "
            "Crucially, keep all original facts, numbers, dates and core ideas unchanged. "
            "Output ONLY the final rewritten text without any greetings, commentary, or markdown quotes."
        )
        if system.strip():
            sys_msg += f"\n\nStyle guidance: {system.strip()}"

        result = self._llm.create_chat_completion(
            messages=[
                {"role": "system", "content": sys_msg},
                {"role": "user", "content": user.strip()},
            ],
            max_tokens=max_new_tokens,
            temperature=temperature,
            top_p=top_p,
            repeat_penalty=1.08,
        )
        text = result["choices"][0]["message"]["content"] if result["choices"] else ""
        return text.strip()


# ── OptiQ / MLX backend ───────────────────────────────────────────────────

class OptiQHumanizer:
    """Wraps the mlx-community/humanizer-12b-OptiQ-4bit model.

    Uses the completion-style prompt from ``prompt_format.json``.
    Requires mlx-lm + mlx-optiq; Apple Silicon macOS only.
    """

    def __init__(self, repo: str):
        try:
            import optiq  # noqa: F401  registers gemma4_unified arch with mlx-lm
            from mlx_lm import load as mlx_load
            from mlx_lm.sample_utils import make_sampler
        except ImportError as exc:
            raise ImportError(
                "mlx-lm and mlx-optiq are required for the OptiQ humanizer model "
                "and are only available on Apple Silicon macOS. "
                "Install with: pip install mlx-optiq mlx-lm"
            ) from exc

        self._make_sampler = make_sampler
        logger.info("Loading OptiQ humanizer from %s …", repo)
        self.model, self.tokenizer = mlx_load(repo)

        pf = _load_prompt_format(Path(repo))
        self._instr: str = pf["instr"]
        self._sep: str = pf["sep"]

    def generate(self, system: str, user: str, *, temperature: float = 1.0,
                 top_p: float = 0.95, max_new_tokens: int = 1024) -> str:
        from mlx_lm import generate as mlx_generate

        extra = system.strip()
        instr = f"{self._instr}\n\n{extra}" if extra else self._instr
        prompt = instr + "\n\n" + user.strip() + self._sep

        sampler = self._make_sampler(temp=temperature, top_p=top_p)
        out = mlx_generate(
            self.model, self.tokenizer,
            prompt=prompt,
            max_tokens=max_new_tokens,
            sampler=sampler,
        )
        return out.strip()


# ── Transformers / PyTorch backend ─────────────────────────────────────────

class TransformersHumanizer:
    """GoHumanize Open Humanizer (Qwen3-4B) loaded via HuggingFace Transformers."""

    def __init__(self, repo: str):
        import torch
        from transformers import AutoModelForCausalLM, AutoTokenizer

        from ai_models.base import hf_kwargs, resolve_device, torch_dtype

        self.torch = torch
        self.device = resolve_device()
        logger.info("Loading %s on %s …", repo, self.device)
        self.tokenizer = AutoTokenizer.from_pretrained(repo, **hf_kwargs())
        self.model = AutoModelForCausalLM.from_pretrained(
            repo, torch_dtype=torch_dtype(), **hf_kwargs()
        )
        eos_ids = [self.tokenizer.eos_token_id] if self.tokenizer.eos_token_id is not None else []
        im_end = self.tokenizer.convert_tokens_to_ids("<|im_end|>")
        if im_end and im_end != self.tokenizer.unk_token_id and im_end not in eos_ids:
            eos_ids.append(im_end)
        self.eos_ids = eos_ids if eos_ids else None
        if self.tokenizer.pad_token_id is None:
            self.tokenizer.pad_token = self.tokenizer.eos_token

    def generate(self, system: str, user: str, *, temperature: float = 1.0,
                 top_p: float = 0.92, max_new_tokens: int = 1024) -> str:
        messages = [{"role": "system", "content": system}, {"role": "user", "content": user}]
        inputs = self.tokenizer.apply_chat_template(
            messages, add_generation_prompt=True,
            enable_thinking=False, return_tensors="pt", return_dict=True,
        ).to(self.device)
        with self.torch.inference_mode():
            out = self.model.generate(
                **inputs,
                max_new_tokens=max_new_tokens,
                do_sample=True,
                temperature=temperature,
                top_p=top_p,
                repetition_penalty=1.08,
                pad_token_id=self.tokenizer.pad_token_id,
                eos_token_id=self.eos_ids,
                use_cache=True,
            )
        new_tokens = out[0, inputs["input_ids"].shape[1]:]
        return self.tokenizer.decode(new_tokens, skip_special_tokens=True).strip()


# ── Factory ────────────────────────────────────────────────────────────────

def _detect_backend(repo: str) -> str:
    """Determine which backend to use for the given repo/path.

    Returns ``"gguf"``, ``"optiq"`` or ``"transformers"``.
    """
    p = Path(repo)

    # Local path?
    if p.exists():
        # GGUF: directory with .gguf files, or a direct .gguf file path
        if p.is_file() and p.suffix == ".gguf":
            return "gguf"
        if p.is_dir() and any(p.glob("*.gguf")):
            return "gguf"
        # OptiQ: has an optiq/ sub-directory
        if p.is_dir() and (p / "optiq").is_dir():
            return "optiq"

    # HF repo slug heuristics
    repo_lower = repo.lower()
    if "gguf" in repo_lower:
        return "gguf"
    if "optiq" in repo_lower:
        return "optiq"

    return "transformers"


def load(repo: str) -> GGUFHumanizer | OptiQHumanizer | TransformersHumanizer:
    """Load the best available humanizer backend for *repo*.

    * Local dir with ``.gguf`` files  → ``GGUFHumanizer``  (llama.cpp, cross-platform CPU)
    * Local OptiQ dir / OptiQ slug    → ``OptiQHumanizer`` (mlx-lm, Apple Silicon only)
    * Everything else                 → ``TransformersHumanizer`` (PyTorch, cross-platform)
    """
    backend = _detect_backend(repo)
    logger.info("Humanizer backend for '%s': %s", repo, backend)
    if backend == "gguf":
        return GGUFHumanizer(repo)
    if backend == "optiq":
        return OptiQHumanizer(repo)
    return TransformersHumanizer(repo)
