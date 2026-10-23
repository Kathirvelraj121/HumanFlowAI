"""NLLB-200 distilled 600M translator (facebook/nllb-200-distilled-600M)."""
from __future__ import annotations

from ai_models.base import load_seq2seq


class NllbTranslator:
    def __init__(self, repo: str):
        import torch

        self.torch = torch
        self.tokenizer, self.model, self.device = load_seq2seq(repo)

    def is_supported(self, code: str) -> bool:
        return self.tokenizer.convert_tokens_to_ids(code) != self.tokenizer.unk_token_id

    def translate(self, chunks: list[str], *, source: str, target: str) -> list[str]:
        if not chunks:
            return []
        self.tokenizer.src_lang = source
        batch = self.tokenizer(chunks, truncation=True, padding=True, max_length=512,
                               return_tensors="pt").to(self.device)
        with self.torch.inference_mode():
            out = self.model.generate(
                **batch,
                forced_bos_token_id=self.tokenizer.convert_tokens_to_ids(target),
                max_length=600, num_beams=4,
            )
        return [t.strip() for t in self.tokenizer.batch_decode(out, skip_special_tokens=True)]


def load(repo: str) -> NllbTranslator:
    return NllbTranslator(repo)
