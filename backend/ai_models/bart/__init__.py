"""BART large CNN summarizer (facebook/bart-large-cnn)."""
from __future__ import annotations

from ai_models.base import load_seq2seq


class BartSummarizer:
    def __init__(self, repo: str):
        import torch

        self.torch = torch
        self.tokenizer, self.model, self.device = load_seq2seq(repo)

    def summarize(self, chunks: list[str], *, min_length: int, max_length: int) -> list[str]:
        if not chunks:
            return []
        batch = self.tokenizer(chunks, truncation=True, padding=True, max_length=1024,
                               return_tensors="pt").to(self.device)
        with self.torch.inference_mode():
            out = self.model.generate(
                **batch, num_beams=4, length_penalty=2.0, no_repeat_ngram_size=3,
                min_length=min_length, max_length=max_length, early_stopping=True,
            )
        return [t.strip() for t in self.tokenizer.batch_decode(out, skip_special_tokens=True)]


def load(repo: str) -> BartSummarizer:
    return BartSummarizer(repo)
