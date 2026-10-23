"""Exercise the 'model' branch of every service with stand-in models that match
the loader interfaces in ai_models/, so full-mode logic is tested without
downloading weights."""
from contextlib import nullcontext

import pytest

from ai_models import registry
from ai_models.humanizer import OpenHumanizer
from database.schema import (GrammarRequest, HumanizeRequest, ParaphraseRequest, SummarizeRequest, TextInput,
                             TranslateRequest)
from middleware.exception import AppError
from services import (detector_service, grammar_service, humanizer_service, paraphrase_service, summarizer_service,
                      translator_service)


class FakeLlama:
    def __init__(self):
        self.calls = []

    def generate(self, system, user, **kw):
        self.calls.append((system, user, kw))
        return "Here is the rewritten text: " + user.replace("Furthermore", "Also")


class FakePegasus:
    def paraphrase(self, sentences, *, num_return_sequences=1, **kw):
        variants = lambda s: [s, s.rstrip(".") + " and then some more words.", s.rstrip(".") + "!"]
        return [(variants(s) * 2)[:num_return_sequences] for s in sentences]


class FakeT5:
    def correct(self, sentences):
        return [s.replace("recieve", "receive").replace("i ", "I ", 1) for s in sentences]


class FakeRoberta:
    def ai_probabilities(self, texts):
        return [0.9 if "Furthermore" in t else 0.2 for t in texts]


class FakeBart:
    def summarize(self, chunks, *, min_length, max_length):
        assert min_length < max_length
        return [c.split(". ")[0] + "." for c in chunks]


class FakeNllb:
    def is_supported(self, code):
        return code in {"eng_Latn", "fra_Latn"}

    def translate(self, chunks, *, source, target):
        return [f"[{target}] {c}" for c in chunks]


@pytest.fixture
def full_mode(monkeypatch):
    fakes = {"humanizer": FakeLlama(), "paraphrase": FakePegasus(), "grammar": FakeT5(), "detector": FakeRoberta(),
             "summarizer": FakeBart(), "translator": FakeNllb()}
    monkeypatch.setattr(type(registry), "full_mode", property(lambda self: True))
    for key, fake in fakes.items():
        monkeypatch.setattr(registry.specs[key], "instance", fake)
    return fakes


TEXT = "Furthermore, the plan works. It is simple.\n\nWe ship it today. Everyone agrees."


def test_open_humanizer_disables_qwen_thinking():
    class FakeInputs(dict):
        def to(self, device):
            self.device = device
            return self

    class FakeInputIds:
        shape = (1, 2)

    class FakeTokenizer:
        pad_token_id = 0

        def apply_chat_template(self, messages, **kwargs):
            self.messages = messages
            self.template_kwargs = kwargs
            return FakeInputs(input_ids=FakeInputIds())

        def decode(self, tokens, *, skip_special_tokens):
            assert skip_special_tokens
            return " rewritten text "

    class FakeOutput:
        def __getitem__(self, key):
            assert key == (0, slice(2, None))
            return [3]

    class FakeModel:
        def generate(self, **kwargs):
            self.generation_kwargs = kwargs
            return FakeOutput()

    humanizer = OpenHumanizer.__new__(OpenHumanizer)
    humanizer.torch = type("FakeTorch", (), {"inference_mode": staticmethod(nullcontext)})
    humanizer.device = "cpu"
    humanizer.tokenizer = FakeTokenizer()
    humanizer.model = FakeModel()

    result = humanizer.generate("system prompt", "input text", max_new_tokens=256)

    assert result == "rewritten text"
    assert humanizer.tokenizer.template_kwargs["enable_thinking"] is False
    assert humanizer.tokenizer.messages == [
        {"role": "system", "content": "system prompt"},
        {"role": "user", "content": "input text"},
    ]
    assert humanizer.model.generation_kwargs["max_new_tokens"] == 256


def test_humanizer_model(full_mode):
    r = humanizer_service.humanize(HumanizeRequest(text=TEXT, mode="academic", strength=3, preserve_keywords=["plan"], save=False))
    assert r["engine"] == "model"
    assert not r["output"].startswith("Here is")          # preamble stripped
    assert r["output"].count("\n\n") == 1                  # paragraphs kept
    system, _, kw = full_mode["humanizer"].calls[0]
    assert "academic" in system and "plan" in system and kw["temperature"] == 0.95
    assert r["human_score_after"] > r["human_score_before"]


def test_paraphrase_model_variations_and_modes(full_mode):
    r = paraphrase_service.paraphrase(ParaphraseRequest(text=TEXT, variations=2, save=False))
    assert r["engine"] == "model" and len(r["variations"]) == 2
    assert "some more words" in r["variations"][0]         # top candidate that differs from the source
    short = paraphrase_service.paraphrase(ParaphraseRequest(text=TEXT, mode="shorten", save=False))
    assert "!" in short["output"] and "more words" not in short["output"]   # shortest changed candidate


def test_grammar_model_diff_issues(full_mode):
    text = "i recieve emails."
    r = grammar_service.check(GrammarRequest(text=text, save=False))
    assert r["engine"] == "model" and r["corrected"] == "I receive emails."
    for issue in r["issues"]:
        assert text[issue["offset"]: issue["offset"] + issue["length"]] == issue["original"]
    assert {"recieve", "i"} <= {i["original"] for i in r["issues"]}


def test_detector_model(full_mode):
    r = detector_service.detect(TextInput(text=TEXT, save=False))
    assert r["engine"] == "model" and r["sentences"][0]["ai_probability"] == 0.9


def test_summarizer_model(full_mode):
    long_text = ("The committee met on Monday. " + "It discussed the annual budget and staffing in detail. " * 12).strip()
    r = summarizer_service.summarize(SummarizeRequest(text=long_text, save=False))
    assert r["engine"] == "model" and r["summary"] == "The committee met on Monday."


def test_translator_model(full_mode):
    r = translator_service.translate(TranslateRequest(text=TEXT, source_lang="eng_Latn", target_lang="fra_Latn", save=False))
    assert r["translation"].startswith("[fra_Latn]") and r["translation"].count("\n\n") == 1
    with pytest.raises(AppError):
        translator_service.translate(TranslateRequest(text="x", source_lang="eng_Latn", target_lang="xxx_Latn", save=False))
    with pytest.raises(AppError):
        translator_service.translate(TranslateRequest(text="x", source_lang="eng_Latn", target_lang="eng_Latn", save=False))
