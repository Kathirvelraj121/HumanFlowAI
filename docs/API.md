# API reference

Base URL: `http://localhost:8000/api/v1`. Interactive docs: `/api/v1/docs` (Swagger) and `/api/v1/redoc`.
JSON request bodies are used unless noted. Text tool inputs are limited to `MAX_INPUT_CHARS` (20,000 characters).

## System

| Method | Path | Description |
|---|---|---|
| GET | `/health` | Service version, environment, and database status |

## NVIDIA NIM API writing tools

These endpoints call the NVIDIA NIM OpenAI-compatible chat completions API configured by `NVIDIA_BASE_URL` (default `https://integrate.api.nvidia.com/v1`), `NVIDIA_API_KEY`, and `NVIDIA_MODEL` (default `qwen/qwen4-35b-a3b`), sending `Authorization: Bearer <NVIDIA_API_KEY>`. Each request accepts `"save": false` to skip history. Output responses include `human_score`, a model-estimated naturalness score from 0 to 100; it is not shown in the UI and is not an authorship or AI-detection result.

### Humanizer: `POST /humanize`

```json
{ "text": "Draft text to rewrite.", "mode": "standard", "strength": 2, "bypass_sentences": ["Keep this sentence unchanged."], "pass_through": false }
```

`mode`: `standard | academic | casual | formal | creative | simple`. `strength`: `1` light, `2` balanced, `3` strong. `bypass_sentences` must contain complete sentences from the input; those sentences are protected from rewriting. If all sentences are bypassed, no NVIDIA API request is made. Set `pass_through` to `true` to return the input without rewriting and skip NVIDIA entirely.

### Paraphraser: `POST /paraphrase`

```json
{ "text": "Text to restate.", "mode": "standard" }
```

`mode`: `standard | fluency | formal | creative | shorten | expand`.

### Summarizer: `POST /summarize`

```json
{ "text": "Long source text.", "length": "medium", "format": "bullets" }
```

`length`: `short | medium | long`. `format`: `paragraph | bullets`.

Each tool returns `output`, `stats_before`, `stats_after`, `engine`, `model`, `human_score`, `duration_ms`, and `document_id`. `human_score` is `null` when the request uses pass-through or all sentences are protected.

## Citation

- `GET /citation/search?q=attention is all you need&rows=8`: Crossref search. A DOI or doi.org URL in `q` performs an exact lookup.
- `GET /citation/doi/{doi}`: look up one DOI.
- `POST /citation/format`: format a source, returning all supported styles plus an in-text citation.

```json
{
  "style": "apa",
  "source": {
    "type": "journal",
    "title": "Deep learning",
    "year": 2015,
    "authors": [{ "given": "Yann", "family": "LeCun" }],
    "container": "Nature",
    "volume": "521",
    "issue": "7553",
    "pages": "436–444",
    "doi": "10.1038/nature14539"
  }
}
```

## Crossref references

`POST /references/search` searches Crossref. It accepts research text, an abstract, or a topic, plus a citation style (`apa` by default), `reference_count` (`10` by default; allowed values: 10, 15, 20, 25, or 30), and `translate_to_english` (`false` by default). For inputs longer than 2,000 characters, only the first 2,000 characters are used as the search query. No API key is required; set `CROSSREF_MAILTO` optionally to identify requests. A successful response contains exactly the requested number of results formatted from Crossref metadata, followed by corresponding in-text citation guidance. If Crossref returns fewer usable scholarly results than requested, the endpoint reports an error instead of fabricating references. The previous `POST /google-references/search` path remains as a hidden compatibility alias.

```json
{ "text": "Research topic, abstract, or paper text", "style": "apa", "reference_count": 15, "translate_to_english": true }
```

`type`: `journal | book | website | conference | other`. `style`: `apa | mla | ieee | chicago | harvard`. HTML output is escaped except for formatter-generated italics.

## Files

- `POST /export`: `{ "content": "…", "title": "My doc", "format": "docx" }` → file download (`txt | md | docx | pdf`)
- `POST /files/extract`: multipart `file` (.txt, .md, .docx, .pdf, up to 10 MB) → `{ filename, text, stats, truncated }`

## History

| Method | Path | Description |
|---|---|---|
| GET | `/history?page=1&page_size=20&tool=humanizer&search=climate&favorites=true` | Paginated summaries; omitting `tool` includes all history |
| GET | `/history/{id}` | Full saved document, including its original tool metadata |
| PATCH | `/history/{id}` | `{ "title"?, "output_text"?, "is_favorite"? }` |
| DELETE | `/history/{id}` | Delete one document (204) |
| DELETE | `/history` | Delete all documents → `{ "deleted": n }` |

## Dashboard

- `GET /dashboard/stats?days=14`: document and word totals, favorites, time saved, streak, per-tool history, and daily activity
- `GET /dashboard/recent?limit=6`: latest saved documents
- `GET /dashboard/activity?limit=10`: activity feed with readable descriptions

## Settings and profile

- `GET /settings`, `PUT /settings`: `{ theme, default_citation_style, auto_save_history, editor_font_size, reduce_motion }`
- `GET /profile`, `PUT /profile`: `{ name, email, role, bio, avatar_color, words_goal }`; the response adds `created_at`, `words_this_month`, and `documents_total`

## Errors

```json
{ "error": { "code": "validation_error", "message": "…", "details": [ … ], "request_id": "…" } }
```

| Status | `code` |
|---|---|
| 400 | `bad_request`, `unsupported_file`, `extraction_failed`, `empty_file` |
| 404 | `not_found` |
| 413 | `payload_too_large` |
| 422 | `validation_error` |
| 429 | `rate_limited` (with `Retry-After`) |
| 502 | `external_service_error` (NVIDIA API or Crossref unavailable) |
| 503 | `model_unavailable` (NVIDIA API key missing/invalid or model unavailable) |
| 500 | `internal_error` |
