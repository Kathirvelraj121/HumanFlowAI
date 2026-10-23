import io

API = "/api/v1"
AI_TEXT = (
    "In today's fast-paced world, it is important to note that artificial intelligence plays a crucial role "
    "in transforming industries. Furthermore, organizations leverage robust and comprehensive solutions to "
    "facilitate seamless workflows, and they utilize cutting-edge tools to unlock the potential of their data. "
    "Moreover, this ever-evolving landscape is a testament to human ingenuity. In conclusion, businesses must "
    "embark on this journey to navigate the complexities of the digital age."
)


def test_health(client):
    r = client.get(f"{API}/health")
    assert r.status_code == 200
    body = r.json()
    assert body["status"] == "ok" and body["model_mode"] == "lite"
    assert {m["key"] for m in body["models"]} == {"humanizer", "paraphrase", "grammar", "detector", "summarizer", "translator"}


def test_humanize(client):
    r = client.post(f"{API}/humanize", json={"text": AI_TEXT, "mode": "casual", "strength": 3, "preserve_keywords": ["artificial intelligence"]})
    assert r.status_code == 200, r.text
    b = r.json()
    assert b["engine"] == "lite" and b["document_id"]
    assert "artificial intelligence" in b["output"]
    assert "Furthermore" not in b["output"] and "leverage" not in b["output"]
    assert b["changes"] > 5
    assert b["human_score_after"] > b["human_score_before"]


def test_paraphrase(client):
    r = client.post(f"{API}/paraphrase", json={"text": "This method shows important results for many people.", "variations": 3, "synonym_level": 100})
    assert r.status_code == 200, r.text
    b = r.json()
    assert b["output"] != "This method shows important results for many people."
    assert 1 <= len(b["variations"]) <= 3


def test_grammar(client):
    text = "i recieve alot of emails becuase of teh the newsletter. she could of replied"
    r = client.post(f"{API}/grammar", json={"text": text})
    assert r.status_code == 200, r.text
    b = r.json()
    assert b["corrected"].startswith("I receive a lot of emails because of the newsletter.")
    assert b["corrected"].endswith("could have replied.")
    cats = {i["category"] for i in b["issues"]}
    assert {"spelling", "grammar"} <= cats
    assert b["score"] < 100
    for issue in b["issues"]:
        assert text[issue["offset"]: issue["offset"] + issue["length"]] == issue["original"]


def test_grammar_clean_text_scores_high(client):
    r = client.post(f"{API}/grammar", json={"text": "This sentence is perfectly fine. So is this one."})
    assert r.json()["score"] == 100 and r.json()["issues"] == []


def test_detect(client):
    ai = client.post(f"{API}/detect", json={"text": AI_TEXT}).json()
    human = client.post(f"{API}/detect", json={"text": (
        "Honestly? I didn't expect much. We got there late, the rain wouldn't quit, and my shoes were soaked. "
        "But the soup — wow. I'd go back tomorrow. My sister disagrees; she thinks it's overpriced, and maybe she's right."
    )}).json()
    assert ai["ai_probability"] > human["ai_probability"]
    assert ai["verdict"] == "likely_ai"
    assert len(ai["sentences"]) >= 4


def test_summarize(client):
    r = client.post(f"{API}/summarize", json={"text": AI_TEXT * 2, "length": "short", "format": "bullets"})
    assert r.status_code == 200, r.text
    b = r.json()
    assert 0 < b["compression"] < 1 and b["bullets"] and b["key_terms"]


def test_translate_requires_model_in_lite_mode(client):
    r = client.post(f"{API}/translate", json={"text": "Hello", "source_lang": "eng_Latn", "target_lang": "fra_Latn"})
    assert r.status_code == 503
    assert r.json()["error"]["code"] == "model_unavailable"
    assert len(client.get(f"{API}/translate/languages").json()) > 30


def test_citation_format(client):
    src = {"type": "journal", "title": "Attention is all you need", "year": 2017, "container": "Advances in Neural Information Processing Systems",
           "volume": "30", "pages": "5998–6008", "doi": "10.5555/3295222.3295349",
           "authors": [{"given": "Ashish", "family": "Vaswani"}, {"given": "Noam", "family": "Shazeer"}, {"given": "Niki", "family": "Parmar"}]}
    r = client.post(f"{API}/citation/format", json={"source": src, "style": "apa"})
    assert r.status_code == 200, r.text
    b = r.json()
    assert b["citation"].startswith("Vaswani, A., Shazeer, N., & Parmar, N. (2017). Attention is all you need.")
    assert "<i>Advances" in b["html"]
    assert b["in_text"] == "(Vaswani et al., 2017)"
    assert set(b["all_styles"]) == {"apa", "mla", "ieee", "chicago", "harvard"}
    assert b["all_styles"]["ieee"].startswith("A. Vaswani, N. Shazeer, and N. Parmar, “Attention is all you need,”")
    assert b["all_styles"]["mla"].startswith("Vaswani, Ashish, et al. “Attention is all you need.”")


def test_export_and_extract(client):
    for fmt in ("txt", "md", "docx", "pdf"):
        r = client.post(f"{API}/export", json={"content": "Hello world.\n\nSecond paragraph.", "title": "My Doc", "format": fmt})
        assert r.status_code == 200, (fmt, r.text)
        assert "My_Doc" in r.headers["content-disposition"]
        if fmt == "docx":
            docx_bytes = r.content
    r = client.post(f"{API}/files/extract", files={"file": ("a.docx", io.BytesIO(docx_bytes), "application/octet-stream")})
    assert r.status_code == 200, r.text
    assert "Second paragraph." in r.json()["text"]
    bad = client.post(f"{API}/files/extract", files={"file": ("a.exe", io.BytesIO(b"x"), "application/octet-stream")})
    assert bad.status_code == 400


def test_history_dashboard_settings_profile(client):
    page = client.get(f"{API}/history", params={"page_size": 50}).json()
    assert page["total"] >= 5
    doc_id = page["items"][0]["id"]
    assert client.patch(f"{API}/history/{doc_id}", json={"is_favorite": True, "title": "Renamed"}).json()["title"] == "Renamed"
    assert client.get(f"{API}/history", params={"favorites": True}).json()["total"] == 1
    assert client.get(f"{API}/history", params={"tool": "grammar"}).json()["total"] >= 1

    stats = client.get(f"{API}/dashboard/stats").json()
    assert stats["total_documents"] == page["total"] and stats["streak_days"] == 1 and len(stats["daily"]) == 14
    assert client.get(f"{API}/dashboard/activity").json()[0]["description"]

    s = client.get(f"{API}/settings").json()
    s["auto_save_history"] = False
    assert client.put(f"{API}/settings", json=s).json()["auto_save_history"] is False
    assert client.post(f"{API}/detect", json={"text": AI_TEXT}).json()["document_id"] is None
    s["auto_save_history"] = True
    client.put(f"{API}/settings", json=s)

    p = client.put(f"{API}/profile", json={"name": "Asha", "email": "asha@example.com", "role": "Editor", "bio": "", "avatar_color": "#7C3AED", "words_goal": 5000}).json()
    assert p["name"] == "Asha" and p["documents_total"] >= 5

    assert client.delete(f"{API}/history/{doc_id}").status_code == 204
    assert client.get(f"{API}/history/{doc_id}").status_code == 404


def test_validation_envelope(client):
    r = client.post(f"{API}/humanize", json={"text": "   "})
    assert r.status_code == 422
    assert r.json()["error"]["code"] == "validation_error"
