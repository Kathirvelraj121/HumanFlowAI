# Architecture

## Overview

```
Browser (React SPA)
  │  Axios  /api/v1/*            (Vite proxy in dev, nginx in prod)
  ▼
FastAPI app (app/factory.py)
  ├─ middleware: request-id logging → CORS → gzip → security headers → body limit → rate limit
  ├─ api/*            thin routers: validate (Pydantic) → call service → return schema
  ├─ services/*       business logic, one module per feature
  │     ├─ model engine  ← ai_models registry (Hugging Face, lazy, per-model lock)
  │     └─ lite engine   ← pure-Python algorithms (no ML dependencies)
  ├─ database/*       SQLAlchemy 2 engine, ORM models, CRUD, Pydantic schemas
  └─ utils/*          preprocessing (normalise, split, chunk), helpers, lexicons
```

Routers are synchronous `def` functions, so FastAPI runs them in its thread pool. Model inference, which blocks,
never stalls the event loop, and several requests can run at once.

## The model registry (`ai_models/__init__.py`)

Each feature has a `ModelSpec` (key, HF repo setting, loader module). `registry.get(key)`:

1. returns `None` when `MODEL_MODE=lite`, and the service then uses its lite engine;
2. otherwise loads the model once, behind a per-model `threading.Lock` (double-checked), and caches it;
3. if loading fails, records the error and returns `None` (when `ALLOW_FALLBACK=true`) or raises `ModelUnavailableError`, which becomes a 503.

`registry.require(key)` never falls back. The Translator uses it because there is no honest lite translation.
`POST /models/{key}/reload` clears a recorded failure so the next request retries.

Loaders (`ai_models/<name>/__init__.py`) expose `load(repo)` and a small task-shaped API
(`generate`, `paraphrase`, `correct`, `ai_probabilities`, `summarize`, `translate`). Devices resolve as
cuda → mps → cpu, with bf16/fp16 on accelerators.

## Feature pipelines

| Feature | Model path | Lite path |
|---|---|---|
| Humanizer | GoHumanize Open Humanizer (Qwen3-4B) chat template with thinking disabled, tone + strength system prompt, per paragraph, temperature by strength, preamble stripping | Keyword guard → AI-phrase map (formal overrides for academic/formal) → wordiness → contractions on or off by tone → long-sentence splitting → casual openers |
| Paraphraser | Pegasus per sentence, N candidates (beam or sampling), ranked by mode (shortest for *shorten*, etc.) | Stock-phrase map + seeded synonym swaps scaled by the slider |
| Grammar | LanguageTool (if enabled) issues + T5 correction; T5 changes become issues via token diff | 15+ regex rules with exact offsets; second pass on the corrected text |
| Detector | RoBERTa on ~300-word chunks (length-weighted) and on each sentence | Logistic score over burstiness, AI-phrase density, contractions, first person, word length, punctuation variety, type-token ratio |
| Summarizer | BART per 600-word chunk, with a second pass when the merged result is still long | Frequency-scored sentences with a position bonus, top ratio kept in original order |
| Translator | NLLB-200 per paragraph in ~180-word chunks, `forced_bos_token_id` for the target | — (503 with guidance) |
| Citation | Crossref `/works` search or DOI lookup → five formatters (APA 7, MLA 9, IEEE, Chicago author-date, Harvard) and in-text citations | same |

The Humanizer reports `human_score_before`/`after` using the detector service, so both tools share one scale.

## Data model

```
documents   id, tool, title, input_text, output_text, options(JSON), result_meta(JSON),
            word_count, engine, duration_ms, is_favorite, created_at, updated_at
settings    key → JSON value        (theme, defaults, auto_save_history, …)
profile     single row: name, email, role, bio, avatar_color, words_goal
```

Every tool run is a `Document` (unless `save=false` or auto-save is off). The dashboard aggregates are computed in
Python over indexed columns, so they behave identically on SQLite and PostgreSQL. Datetimes are stored as
UTC through a `TypeDecorator`, which papers over SQLite's lack of time zones.

## Error contract

Every error, whether validation, domain, HTTP or unhandled, returns:

```json
{ "error": { "code": "model_unavailable", "message": "…", "details": {…}, "request_id": "a1b2c3d4e5f6" } }
```

The frontend `ApiError` reads this envelope, so pages show one consistent toast. `X-Request-ID` links a UI error to its log line.

## Frontend structure

- `layouts/DashboardLayout.jsx`: glass sidebar (collapsible, drawer on mobile), sticky top bar with ⌘K command menu, theme menu and server status
- `components/Common/ToolLayout.jsx`: the shared tool shell: header, model notice, options strip, `InputPane` and `ResultPanel` side by side
- `components/Editor`: TipTap editor that exposes plain text (paragraphs separated by blank lines) and handles import, paste, clear and ⌘↵
- `services/api.js` (Axios + error normalisation) and `services/ai.js` (one function per endpoint)
- `hooks/`: `useToolMutation` (React Query + toasts + cache invalidation), `useDraft` (router hand-off, `?doc=` reopen, localStorage drafts), `useHealth`, `useHotkey`, `useCopy`, `useFileImport`
- `context/SettingsContext.jsx`: server-stored preferences with optimistic updates; applies theme, motion and font size
- Pages are lazy-loaded; TipTap and Recharts are split into their own chunks.

Design tokens live in `styles/globals.css` as CSS variables with a `.dark` override, mapped into Tailwind 4 via `@theme inline`.

## Scaling notes

- **Workers:** each Gunicorn worker holds its own models in memory. With all models loaded that's about 14 GB of RAM per worker, so on one GPU host run a single worker with a thread pool, or split heavy models into their own service.
- **Rate limiting** is in-memory per process; put Redis-backed limiting (or the reverse proxy) in front when scaling out.
- **Exports** are written to `exports/` and swept after 24 h. Uploads are deleted immediately after text extraction.
