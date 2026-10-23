"""Pegasus paraphrase model (tuner007/pegasus_paraphrase)."""
from __future__ import annotations

from ai_models.base import load_seq2seq


class PegasusParaphraser:
    def __init__(self, repo: str):
        import torch

        self.torch = torch
        self.tokenizer, self.model, self.device = load_seq2seq(repo)

    def paraphrase(self, sentences: list[str], *, num_return_sequences: int = 1, num_beams: int = 6,
                   temperature: float = 1.0, do_sample: bool = False, max_length: int = 60) -> list[list[str]]:
        """Return `num_return_sequences` candidates for each input sentence."""
        if not sentences:
            return []
        num_beams = max(num_beams, num_return_sequences)
        batch = self.tokenizer(sentences, truncation=True, padding="longest", max_length=60,
                               return_tensors="pt").to(self.device)
        gen_kwargs = dict(max_length=max_length, num_return_sequences=num_return_sequences)
        if do_sample:
            gen_kwargs.update(do_sample=True, top_p=0.92, temperature=temperature)
        else:
            gen_kwargs.update(num_beams=num_beams, num_beam_groups=1)
        with self.torch.inference_mode():
            out = self.model.generate(**batch, **gen_kwargs)
        decoded = self.tokenizer.batch_decode(out, skip_special_tokens=True)
        return [decoded[i: i + num_return_sequences] for i in range(0, len(decoded), num_return_sequences)]


def load(repo: str) -> PegasusParaphraser:
    return PegasusParaphraser(repo)
