"""T5 grammar correction (vennify/t5-base-grammar-correction)."""
from __future__ import annotations

from ai_models.base import load_seq2seq


class T5GrammarCorrector:
    def __init__(self, repo: str):
        import torch

        self.torch = torch
        self.tokenizer, self.model, self.device = load_seq2seq(repo)

    def correct(self, sentences: list[str]) -> list[str]:
        if not sentences:
            return []
        prompts = [f"grammar: {s}" for s in sentences]
        batch = self.tokenizer(prompts, truncation=True, padding=True, max_length=256,
                               return_tensors="pt").to(self.device)
        with self.torch.inference_mode():
            out = self.model.generate(**batch, max_length=256, num_beams=5, early_stopping=True)
        return [t.strip() for t in self.tokenizer.batch_decode(out, skip_special_tokens=True)]


def load(repo: str) -> T5GrammarCorrector:
    return T5GrammarCorrector(repo)
