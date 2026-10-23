"""RoBERTa OpenAI output detector (openai-community/roberta-base-openai-detector)."""
from __future__ import annotations

import logging

from ai_models.base import hf_kwargs, resolve_device

logger = logging.getLogger("humanwrite.models")


class RobertaDetector:
    def __init__(self, repo: str):
        import torch
        from transformers import AutoModelForSequenceClassification, AutoTokenizer

        self.torch = torch
        self.device = resolve_device()
        logger.info("Loading %s on %s …", repo, self.device)
        self.tokenizer = AutoTokenizer.from_pretrained(repo, **hf_kwargs())
        self.model = AutoModelForSequenceClassification.from_pretrained(repo, **hf_kwargs())
        self.model.to(self.device).eval()
        labels = {v.lower(): k for k, v in self.model.config.id2label.items()}
        # This checkpoint labels machine text "Fake" and human text "Real".
        self.ai_index = labels.get("fake", labels.get("label_0", 0))

    def ai_probabilities(self, texts: list[str]) -> list[float]:
        if not texts:
            return []
        batch = self.tokenizer(texts, truncation=True, padding=True, max_length=512,
                               return_tensors="pt").to(self.device)
        with self.torch.inference_mode():
            probs = self.model(**batch).logits.softmax(dim=-1)
        return [float(p[self.ai_index]) for p in probs]


def load(repo: str) -> RobertaDetector:
    return RobertaDetector(repo)
