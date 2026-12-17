import io

API = "/api/v1"


def _citation_source(title):
    return {
        "type": "journal",
        "title": title,
        "year": 2024,
        "container": "Journal of Testing",
        "authors": [{"given": "Asha", "family": "Rao"}],
    }


def test_health(client):
    response = client.get(f"{API}/health")
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ok"
    assert body["database"] == "ok"
    assert set(body) == {"status", "version", "environment", "database"}


def test_removed_grammar_and_model_status_routes(client):
    assert client.post(f"{API}/grammar", json={"text": "No longer available."}).status_code == 404
    assert client.get(f"{API}/models").status_code == 404


def test_nvidia_completion_sends_bearer_api_key_and_retries_json_mode(client, monkeypatch):
    from config import get_settings
    from services import nvidia_writing

    settings = get_settings()
    monkeypatch.setattr(settings, "nvidia_base_url", "https://integrate.api.nvidia.com/v1")
    monkeypatch.setattr(settings, "nvidia_api_key", "nvapi-test-key")
    monkeypatch.setattr(settings, "nvidia_model", "qwen/qwen4-35b-a3b")
    monkeypatch.setattr(settings, "nvidia_max_tokens", 4096)
    requests_sent = []

    class FakeResponse:
        def __init__(self, status_code=200, content="NVIDIA response."):
            self.status_code = status_code
            self.is_error = status_code >= 400
            self._content = content

        def json(self):
            return {"choices": [{"message": {"content": self._content}}]}

    class FakeClient:
        def __init__(self, *, timeout):
            assert timeout == 180.0

        def __enter__(self):
            return self

        def __exit__(self, *_args):
            return None

        def post(self, url, *, json, headers=None):
            requests_sent.append({"url": url, "body": json, "headers": headers})
            if json.get("response_format") == {"type": "json_object"}:
                return FakeResponse(status_code=400)
            return FakeResponse()

    monkeypatch.setattr(nvidia_writing.httpx, "Client", FakeClient)
    assert nvidia_writing._complete("System prompt", "User text") == "NVIDIA response."
    assert requests_sent[0]["url"] == "https://integrate.api.nvidia.com/v1/chat/completions"
    assert requests_sent[0]["headers"] == {
        "Authorization": "Bearer nvapi-test-key",
        "Accept": "application/json",
    }
    assert requests_sent[0]["body"] == {
        "model": "qwen/qwen4-35b-a3b",
        "messages": [
            {"role": "system", "content": "System prompt"},
            {"role": "user", "content": "User text"},
        ],
        "temperature": 0.4,
        "max_tokens": 4096,
        "stream": False,
    }
    assert nvidia_writing._complete("JSON system", "JSON user", json_mode=True) == "NVIDIA response."
    assert requests_sent[1]["body"]["response_format"] == {"type": "json_object"}
    assert requests_sent[1]["body"]["temperature"] == 0.1
    assert "response_format" not in requests_sent[2]["body"]


def test_nvidia_missing_api_key_is_actionable(client, monkeypatch):
    from config import get_settings

    settings = get_settings()
    monkeypatch.setattr(settings, "nvidia_api_key", None)

    response = client.post(f"{API}/humanize", json={"text": "Test this sentence."})
    assert response.status_code == 503
    assert response.json()["error"]["code"] == "model_unavailable"
    assert "NVIDIA_API_KEY" in response.json()["error"]["message"]


def test_nvidia_auth_error_is_actionable(client, monkeypatch):
    from config import get_settings
    from services import nvidia_writing

    settings = get_settings()
    monkeypatch.setattr(settings, "nvidia_api_key", "nvapi-bad-key")

    class FakeResponse:
        status_code = 401
        is_error = True

    class FakeClient:
        def __init__(self, *, timeout):
            pass

        def __enter__(self):
            return self

        def __exit__(self, *_args):
            return None

        def post(self, *_args, **_kwargs):
            return FakeResponse()

    monkeypatch.setattr(nvidia_writing.httpx, "Client", FakeClient)
    response = client.post(f"{API}/paraphrase", json={"text": "Please paraphrase this."})

    assert response.status_code == 503
    assert response.json()["error"]["code"] == "model_unavailable"
    assert "NVIDIA_API_KEY" in response.json()["error"]["message"]


def test_nvidia_unknown_model_error_is_actionable(client, monkeypatch):
    from config import get_settings
    from services import nvidia_writing

    settings = get_settings()
    monkeypatch.setattr(settings, "nvidia_api_key", "nvapi-test-key")
    monkeypatch.setattr(settings, "nvidia_model", "missing/model")

    class FakeResponse:
        status_code = 404
        is_error = True

    class FakeClient:
        def __init__(self, *, timeout):
            pass

        def __enter__(self):
            return self

        def __exit__(self, *_args):
            return None

        def post(self, *_args, **_kwargs):
            return FakeResponse()

    monkeypatch.setattr(nvidia_writing.httpx, "Client", FakeClient)
    response = client.post(f"{API}/humanize", json={"text": "Test this sentence."})

    assert response.status_code == 503
    assert response.json()["error"]["code"] == "model_unavailable"
    assert "missing/model" in response.json()["error"]["message"]


def test_nvidia_writing_pipeline_returns_human_score(client, monkeypatch):
    from config import get_settings
    from services import nvidia_writing

    calls = []

    def fake_complete(system_prompt, user_prompt, **kwargs):
        calls.append((system_prompt, user_prompt))
        if "grammar checker" in system_prompt:
            assert kwargs == {"json_mode": True}
            assert "perceived naturalness" in system_prompt
            return '{"corrected_text":"Corrected output.","human_score":91}'
        assert "First sentence. Second sentence." in user_prompt
        return "Generated output."

    monkeypatch.setattr(nvidia_writing, "_complete", fake_complete)
    response = client.post(f"{API}/paraphrase", json={
        "text": "First sentence. Second sentence.",
        "save": False,
    })

    assert response.status_code == 200, response.text
    assert response.json()["output"] == "Corrected output."
    assert response.json()["engine"] == "nvidia"
    assert response.json()["model"] == get_settings().nvidia_model
    assert response.json()["human_score"] == 91
    assert len(calls) == 2


def test_nvidia_humanizer_and_other_writing_tools(client, monkeypatch):
    from config import get_settings
    from services import nvidia_writing

    calls = []

    def fake_complete(system_prompt, user_prompt, **kwargs):
        import time

        calls.append((system_prompt, user_prompt, kwargs))
        time.sleep(0.02)
        assert kwargs == {"json_mode": True}
        assert "__HUMANWRITE_KEEP_0__" in user_prompt
        assert "natural and clear" in system_prompt
        assert "Improve phrasing and flow while preserving the original meaning." in system_prompt
        assert "close to the source length" in system_prompt
        return '{"rewritten_text":"Restate this sentence. __HUMANWRITE_KEEP_0__","human_score":85}'

    monkeypatch.setattr(nvidia_writing, "_complete", fake_complete)
    bypass = "Keep this sentence exactly."
    humanized = client.post(f"{API}/humanize", json={
        "text": f"Rewrite this sentence. {bypass}",
        "bypass_sentences": [bypass],
        "save": False,
    })
    assert humanized.status_code == 200, humanized.text
    assert humanized.json()["output"] == f"Restate this sentence. {bypass}"
    assert humanized.json()["engine"] == "nvidia"
    assert humanized.json()["model"] == get_settings().nvidia_model
    assert humanized.json()["human_score"] == 85
    assert len(calls) == 1
    assert humanized.json()["duration_ms"] >= 15
    assert humanized.json()["stats_after"]["sentences"] == 2

    monkeypatch.setattr(nvidia_writing, "_run_pipeline", lambda _system, _text: ("Paraphrased output.", 80))
    paraphrased = client.post(f"{API}/paraphrase", json={"text": "Original wording."})
    summarized = client.post(f"{API}/summarize", json={"text": "Long source text.", "format": "bullets", "save": False})
    assert paraphrased.status_code == summarized.status_code == 200
    assert paraphrased.json()["output"] == "Paraphrased output."
    assert paraphrased.json()["document_id"]
    assert client.get(f"{API}/history/{paraphrased.json()['document_id']}").json()["tool"] == "paraphraser"
    assert summarized.json()["output"] == "Paraphrased output."
    assert client.get(f"{API}/settings").json().get("nvidia_model") is None
    assert "human_score" not in client.get(f"{API}/settings").json()


def test_nvidia_sentence_split_preserves_paragraph_boundaries():
    from services.nvidia_writing import _sentence_split

    text = "First sentence.  Second sentence.\n\nThird sentence."

    assert _sentence_split(text) == "First sentence. Second sentence.\n\nThird sentence."


def test_humanizer_all_bypassed_skips_nvidia_and_score(client, monkeypatch):
    text = "Keep this whole sentence."
    response = client.post(f"{API}/humanize", json={"text": text, "bypass_sentences": [text], "save": False})
    assert response.status_code == 200, response.text
    assert response.json()["engine"] == "bypass"
    assert response.json()["output"] == text
    assert response.json()["human_score"] is None


def test_humanizer_pass_through_skips_nvidia_and_preserves_input(client, monkeypatch):
    text = "Keep this text exactly!\n\nDo not rewrite it."

    response = client.post(f"{API}/humanize", json={
        "text": text,
        "pass_through": True,
        "bypass_sentences": ["not a sentence in the input"],
        "save": False,
    })

    assert response.status_code == 200, response.text
    assert response.json()["output"] == text
    assert response.json()["engine"] == "bypass"
    assert response.json()["human_score"] is None


def test_humanizer_bypasses_sentence_before_lowercase_following_sentence(client, monkeypatch):
    from services import nvidia_writing

    monkeypatch.setattr(
        nvidia_writing,
        "_humanize_and_score",
        lambda _system, prompt: (
            prompt.replace("Rewrite the first sentence.", "Restate the first sentence."),
            72,
        ),
    )
    bypass = "Keep the second sentence."
    response = client.post(f"{API}/humanize", json={
        "text": f"Rewrite the first sentence. {bypass.lower()}",
        "bypass_sentences": [bypass.lower()],
        "save": False,
    })
    assert response.status_code == 200, response.text
    assert response.json()["output"] == f"Restate the first sentence. {bypass.lower()}"


def test_humanizer_rejects_partial_sentence_bypass(client, monkeypatch):
    response = client.post(f"{API}/humanize", json={
        "text": "Keep this whole sentence.",
        "bypass_sentences": ["this whole"],
    })
    assert response.status_code == 400
    assert response.json()["error"]["message"] == "Select complete sentences from the input to keep unchanged."


def test_detector_and_translation_routes_remain_removed(client):
    assert client.post(f"{API}/detect", json={"text": "AI-generated text"}).status_code == 404
    assert client.get(f"{API}/translate/languages").status_code == 404
    assert client.post(f"{API}/translate", json={"text": "Hello"}).status_code == 404


def test_citation_format(client):
    source = {
        "type": "journal",
        "title": "Attention is all you need",
        "year": 2017,
        "container": "Advances in Neural Information Processing Systems",
        "volume": "30",
        "pages": "5998–6008",
        "doi": "10.5555/3295222.3295349",
        "authors": [
            {"given": "Ashish", "family": "Vaswani"},
            {"given": "Noam", "family": "Shazeer"},
            {"given": "Niki", "family": "Parmar"},
        ],
    }
    response = client.post(f"{API}/citation/format", json={"source": source, "style": "apa"})
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["citation"].startswith("Vaswani, A., Shazeer, N., & Parmar, N. (2017). Attention is all you need.")
    assert "<i>Advances" in body["html"]
    assert body["in_text"] == "(Vaswani et al., 2017)"
    assert set(body["all_styles"]) == {"apa", "mla", "ieee", "chicago", "harvard"}
    assert body["all_styles"]["ieee"].startswith("A. Vaswani, N. Shazeer, and N. Parmar, “Attention is all you need,”")
    assert body["all_styles"]["mla"].startswith("Vaswani, Ashish, et al. “Attention is all you need.”")


def test_crossref_reference_search_returns_requested_formatted_results(client, monkeypatch):
    from services import citation_service

    calls = {}
    results = [
        {
            "type": "journal",
            "title": f"Research paper {index}",
            "authors": [{"given": "A", "family": "Author"}, {"given": "B", "family": "Researcher"}],
            "year": 2024,
            "container": "Journal of Tests",
            "doi": f"10.1000/paper-{index}",
            "url": f"https://doi.org/10.1000/paper-{index}",
        }
        for index in range(31)
    ]
    results.append(results[0].copy())

    def fake_search(query, *, rows):
        calls.update(query=query, rows=rows)
        return results

    monkeypatch.setattr(citation_service, "search", fake_search)
    response = client.post(f"{API}/references/search", json={
        "text": "Research about a scholarly topic.",
        "style": "apa",
        "save": False,
    })

    assert response.status_code == 200, response.text
    body = response.json()
    assert len(body["references"]) == 10
    assert body["references"][0]["citation"].startswith("Author, A., & Researcher, B. (2024).")
    assert body["references"][0]["in_text"] == "(Author & Researcher, 2024)"
    assert body["references"][0]["url"] == "https://doi.org/10.1000/paper-0"
    assert len([line for line in body["output"].splitlines() if line[:1].isdigit() and ". " in line]) == 20
    assert "In-text citation guidance:" in body["output"]
    assert body["engine"] == "crossref"
    assert body["reference_count"] == 10
    assert calls == {"query": "Research about a scholarly topic.", "rows": 50}

    fifteen = client.post(f"{API}/references/search", json={
        "text": "Research about a scholarly topic.",
        "reference_count": 15,
        "save": False,
    })
    assert fifteen.status_code == 200, fifteen.text
    assert fifteen.json()["reference_count"] == 15
    assert len(fifteen.json()["references"]) == 15


def test_crossref_references_can_include_english_metadata_translations(client, monkeypatch):
    import json
    from services import citation_service, nvidia_writing

    results = [
        {
            "type": "journal",
            "title": f"Research paper {index}",
            "authors": [{"given": "A", "family": "Author"}],
            "year": 2024,
            "container": "Научный журнал",
            "doi": f"10.1000/translation-{index}",
        }
        for index in range(10)
    ]
    monkeypatch.setattr(citation_service, "search", lambda *_args, **_kwargs: results)

    def fake_complete(system_prompt, user_prompt, **_kwargs):
        assert "Translate each supplied scholarly metadata field into English." in system_prompt
        fields = json.loads(user_prompt)
        return "```json\n" + json.dumps({
            index: {field: "Scientific Journal" for field in values}
            for index, values in fields.items()
        }) + "\n```"

    monkeypatch.setattr(nvidia_writing, "_complete", fake_complete)
    response = client.post(f"{API}/references/search", json={
        "text": "A research topic",
        "translate_to_english": True,
        "save": False,
    })

    assert response.status_code == 200, response.text
    citation = response.json()["references"][0]["citation"]
    assert "Научный журнал" in citation
    assert "[English translation: Scientific Journal]" in citation


def test_crossref_references_still_return_when_local_translation_is_unavailable(client, monkeypatch):
    from services import citation_service, nvidia_writing

    results = [
        {
            "type": "journal",
            "title": f"Research paper {index}",
            "authors": [{"given": "A", "family": "Author"}],
            "year": 2024,
            "container": "Научный журнал",
            "doi": f"10.1000/quota-{index}",
        }
        for index in range(10)
    ]
    monkeypatch.setattr(citation_service, "search", lambda *_args, **_kwargs: results)

    def fail_translation(*_args, **_kwargs):
        from middleware.exception import ModelUnavailableError

        raise ModelUnavailableError("NVIDIA API key is not configured. Set NVIDIA_API_KEY in backend/.env.")

    monkeypatch.setattr(nvidia_writing, "_complete", fail_translation)
    response = client.post(f"{API}/references/search", json={
        "text": "A research topic",
        "translate_to_english": True,
        "save": False,
    })

    assert response.status_code == 200, response.text
    body = response.json()
    assert len(body["references"]) == 10
    assert "NVIDIA" in body["translation_warning"]
    assert "Научный журнал" in body["references"][0]["citation"]


def test_legacy_google_references_route_uses_crossref(client, monkeypatch):
    from services import citation_service

    monkeypatch.setattr(citation_service, "search", lambda *_args, **_kwargs: [])
    response = client.post(f"{API}/google-references/search", json={"text": "A research topic"})

    assert response.status_code == 502
    assert response.json()["error"]["code"] == "external_service_error"


def test_crossref_reference_search_does_not_invent_missing_results(client, monkeypatch):
    from services import citation_service

    monkeypatch.setattr(citation_service, "search", lambda *_args, **_kwargs: [
        {"title": "Only one result", "authors": [{"given": "A", "family": "Researcher"}], "year": 2024}
    ])
    response = client.post(f"{API}/references/search", json={
        "text": "A very narrow research subject",
        "save": False,
    })

    assert response.status_code == 502
    assert response.json()["error"]["code"] == "external_service_error"
    assert "only 1 of the 10 requested usable scholarly results" in response.json()["error"]["message"]
    assert "not invented" in response.json()["error"]["message"]


def test_export_and_extract(client):
    docx_bytes = None
    for fmt in ("txt", "md", "docx", "pdf"):
        response = client.post(f"{API}/export", json={"content": "Hello world.\n\nSecond paragraph.", "title": "My Doc", "format": fmt})
        assert response.status_code == 200, (fmt, response.text)
        assert "My_Doc" in response.headers["content-disposition"]
        if fmt == "docx":
            docx_bytes = response.content

    extracted = client.post(f"{API}/files/extract", files={"file": ("a.docx", io.BytesIO(docx_bytes), "application/octet-stream")})
    assert extracted.status_code == 200, extracted.text
    assert "Second paragraph." in extracted.json()["text"]
    unsupported = client.post(f"{API}/files/extract", files={"file": ("a.exe", io.BytesIO(b"x"), "application/octet-stream")})
    assert unsupported.status_code == 400


def test_history_dashboard_settings_profile(client):
    for title in ("History citation one", "History citation two"):
        response = client.post(f"{API}/citation/format", json={"source": _citation_source(title), "style": "apa"})
        assert response.status_code == 200, response.text

    page = client.get(f"{API}/history", params={"page_size": 50}).json()
    assert page["total"] >= 2
    doc_id = page["items"][0]["id"]
    assert client.patch(f"{API}/history/{doc_id}", json={"is_favorite": True, "title": "Renamed"}).json()["title"] == "Renamed"
    assert client.get(f"{API}/history", params={"favorites": True}).json()["total"] == 1
    assert client.get(f"{API}/history", params={"tool": "citation"}).json()["total"] >= 2

    stats = client.get(f"{API}/dashboard/stats").json()
    assert stats["total_documents"] == page["total"]
    assert stats["streak_days"] == 1 and len(stats["daily"]) == 14
    assert client.get(f"{API}/dashboard/activity").json()[0]["description"]

    settings = client.get(f"{API}/settings").json()
    assert set(settings) == {"theme", "default_citation_style", "auto_save_history", "editor_font_size", "reduce_motion"}
    settings["auto_save_history"] = False
    assert client.put(f"{API}/settings", json=settings).json()["auto_save_history"] is False
    settings["auto_save_history"] = True
    client.put(f"{API}/settings", json=settings)

    profile = client.put(
        f"{API}/profile",
        json={"name": "Asha", "email": "asha@example.com", "role": "Editor", "bio": "",
              "avatar_color": "#7C3AED", "words_goal": 5000},
    ).json()
    assert profile["name"] == "Asha" and profile["documents_total"] >= 2

    assert client.delete(f"{API}/history/{doc_id}").status_code == 204
    assert client.get(f"{API}/history/{doc_id}").status_code == 404


def test_validation_envelope(client):
    response = client.post(f"{API}/citation/format", json={"source": {"title": ""}, "style": "apa"})
    assert response.status_code == 422
    assert response.json()["error"]["code"] == "validation_error"
