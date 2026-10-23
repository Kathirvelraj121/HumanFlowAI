# API reference

Base URL: `http://localhost:8000/api/v1`. Interactive docs: `/api/v1/docs` (Swagger) and `/api/v1/redoc`.
All bodies are JSON unless noted. Text fields accept up to `MAX_INPUT_CHARS` (20,000) characters.
Every tool endpoint accepts `"save": false` to skip writing the result to history.

Each tool response includes `engine` (`"model"` or `"lite"`), `model` (repo id or lite engine name), `duration_ms`
and `document_id` (null when not saved).

## System

| Method | Path | Description |
|---|---|---|
| GET | `/health` | Status, version, model mode, database, device and per-model status |
| GET | `/models` | Per-model status only |
| POST | `/models/{key}/reload` | Retry a model that failed to load (`humanizer`, `paraphrase`, `grammar`, `detector`, `summarizer`, `translator`) |

## Humanizer: `POST /humanize`

```json
{ "text": "In today's fast-paced world…", "mode": "casual", "strength": 2, "preserve_keywords": ["HumanWrite"] }
```
`mode`: `standard | academic | casual | formal | creative | simple`. `strength`: `1` light, `2` balanced, `3` strong.

```json
{ "output": "These days…", "changes": 31, "human_score_before": 0.05, "human_score_after": 0.62,
  "stats_before": { "words": 68, "characters": 494, "sentences": 4, "paragraphs": 2, "reading_time": 0.3, "avg_sentence_length": 17 },
  "stats_after": { … }, "engine": "model", "model": "gohumanize/gohumanize-open-humanizer", "duration_ms": 5120, "document_id": "…" }
```

## Paraphraser: `POST /paraphrase`

```json
{ "text": "…", "mode": "standard", "variations": 3, "synonym_level": 50 }
```
`mode`: `standard | fluency | formal | creative | shorten | expand`. Returns `output`, `variations[]`, `stats_before` and `stats_after`.

## Grammar: `POST /grammar`

```json
{ "text": "i recieve alot of emails", "language": "en-US" }
```
```json
{ "corrected": "I receive a lot of emails.", "score": 58,
  "issues": [ { "offset": 2, "length": 7, "original": "recieve", "replacements": ["receive"],
                "message": "Possible spelling mistake: “recieve”.", "category": "spelling", "severity": "high" } ],
  "stats": { … } }
```
`category`: `grammar | spelling | punctuation | style | clarity`. `offset`/`length` index into the submitted text.

## AI Detector: `POST /detect`

```json
{ "text": "…" }
```
```json
{ "ai_probability": 0.95, "human_probability": 0.05, "verdict": "likely_ai", "confidence": "medium",
  "sentences": [ { "text": "…", "ai_probability": 0.91 } ], "stats": { … } }
```
`verdict`: `likely_ai` (≥ 0.65), `mixed`, `likely_human` (≤ 0.35).

## Summarizer: `POST /summarize`

```json
{ "text": "…", "length": "medium", "format": "bullets" }
```
Returns `summary`, `bullets[]`, `key_terms[]`, `compression` (0–1, share of words removed), `stats_before` and `stats_after`.

## Translator

- `GET /translate/languages`: curated `[ { "name": "Spanish", "code": "spa_Latn" } ]` (any FLORES-200 code is accepted)
- `POST /translate`

```json
{ "text": "Hello", "source_lang": "eng_Latn", "target_lang": "fra_Latn" }
```
Returns `translation`, `source_lang` and `target_lang`. Returns **503 `model_unavailable`** in lite mode.

## Citation

- `GET /citation/search?q=attention is all you need&rows=8`: Crossref search. A DOI or doi.org URL in `q` does an exact lookup.
- `GET /citation/doi/{doi}`: one record
- `POST /citation/format`

```json
{ "style": "apa", "source": { "type": "journal", "title": "Deep learning", "year": 2015,
  "authors": [ { "given": "Yann", "family": "LeCun" } ], "container": "Nature", "volume": "521", "issue": "7553",
  "pages": "436–444", "doi": "10.1038/nature14539" } }
```
```json
{ "style": "apa", "citation": "LeCun, Y. (2015). Deep learning. Nature, 521(7553), 436–444. https://doi.org/10.1038/nature14539",
  "html": "LeCun, Y. (2015). Deep learning. <i>Nature</i>, <i>521</i>(7553), 436–444. …",
  "in_text": "(LeCun, 2015)", "all_styles": { "apa": "…", "mla": "…", "ieee": "…", "chicago": "…", "harvard": "…" } }
```
`type`: `journal | book | website | conference | other`. `style`: `apa | mla | ieee | chicago | harvard`. All values in `html` are HTML-escaped.

## Files

- `POST /export`: `{ "content": "…", "title": "My doc", "format": "docx" }` → file download (`txt | md | docx | pdf`)
- `POST /files/extract`: multipart `file` (.txt, .md, .docx, .pdf, ≤ 10 MB) → `{ filename, text, stats, truncated }`

## History

| Method | Path | Description |
|---|---|---|
| GET | `/history?page=1&page_size=20&tool=grammar&search=climate&favorites=true` | Paginated summaries |
| GET | `/history/{id}` | Full document |
| PATCH | `/history/{id}` | `{ "title"?, "output_text"?, "is_favorite"? }` |
| DELETE | `/history/{id}` | 204 |
| DELETE | `/history` | Delete all → `{ "deleted": n }` |

## Dashboard

- `GET /dashboard/stats?days=14`: totals, words this week, average human score, time saved, streak, `by_tool[]`, `daily[]`
- `GET /dashboard/recent?limit=6`: latest document summaries
- `GET /dashboard/activity?limit=10`: feed items with a human-readable `description`

## Settings & profile

- `GET /settings`, `PUT /settings`: `{ theme, default_humanizer_mode, default_paraphrase_mode, default_citation_style, default_target_language, auto_save_history, show_statistics, editor_font_size, reduce_motion }`
- `GET /profile`, `PUT /profile`: `{ name, email, role, bio, avatar_color, words_goal }`; the response adds `created_at`, `words_this_month` and `documents_total`

## Errors

```json
{ "error": { "code": "validation_error", "message": "text: Value error, Text must not be empty", "details": [ … ], "request_id": "…" } }
```

| Status | `code` |
|---|---|
| 400 | `bad_request`, `same_language`, `unsupported_language`, `unsupported_file`, `extraction_failed`, `empty_file` |
| 404 | `not_found` |
| 413 | `payload_too_large` |
| 422 | `validation_error` |
| 429 | `rate_limited` (with `Retry-After`) |
| 502 | `external_service_error` (Crossref or LanguageTool unreachable) |
| 503 | `model_unavailable` |
| 500 | `internal_error` |
