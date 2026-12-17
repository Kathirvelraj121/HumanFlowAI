# Architecture

## Overview

```text
Browser (React SPA)
  │  Axios /api/v1/* (Vite proxy in development)
  ▼
FastAPI app (app/factory.py)
  ├─ middleware: request logging, CORS, gzip, security headers, body limits, rate limits
  ├─ api/*       writing tools, citation, history, dashboard, files, settings/profile, health
  ├─ services/*  NVIDIA NIM API writing pipeline, Crossref citation search and formatting, file operations
  └─ database/*  SQLAlchemy engine, ORM models, CRUD and Pydantic schemas
```

Writing tools call the NVIDIA NIM chat completions API (`https://integrate.api.nvidia.com/v1/chat/completions` by default) authenticated with `Authorization: Bearer <NVIDIA_API_KEY>`:

```text
User Text
    ↓
Sentence Split
    ↓
NVIDIA NIM API (qwen/qwen4-35b-a3b)
    ↓
Grammar Check & Naturalness Score (0–100)
    ↓
Output
```

Humanizer combines rewriting, grammar correction, and naturalness scoring in a single JSON-mode NVIDIA API call. Paraphraser and Summarizer generate text and follow with a combined grammar-and-score pass. The score is returned in the API response but is not shown in the UI; it estimates perceived naturalness and is not an authorship or AI-detection result. Citation generation and reference search use Crossref metadata; the reference tool does not require an API key.

## Request flow

FastAPI routers validate input with Pydantic schemas, then call service functions or database CRUD helpers. NVIDIA API and Crossref calls use finite HTTP timeouts. Database access uses SQLAlchemy and supports SQLite for development and PostgreSQL for production.

Humanizer sentence bypass validates complete input sentences, substitutes protected placeholders during the model request, then restores the exact original sentence content. The whole-text pass-through option returns the input without calling the NVIDIA API. When every sentence is bypassed, the service also skips the NVIDIA API.

Saved documents preserve their original tool key, input/output, options, result metadata, and run metadata. Documents from retired tools remain readable in History and contribute to dashboard history aggregates.

## Data model

```text
documents   id, tool, title, input_text, output_text, options(JSON), result_meta(JSON),
            word_count, engine, duration_ms, is_favorite, created_at, updated_at
settings    key → JSON value (theme, citation style, auto-save, display preferences)
profile     single row: name, email, role, bio, avatar_color, words_goal
```

Every saved tool result is a `Document` unless `save=false` or auto-save is disabled. Dashboard aggregates are computed over indexed columns and bucketed in Python for SQLite/PostgreSQL compatibility. Datetimes are stored in UTC through a `TypeDecorator`.

## Errors and middleware

All errors use a consistent envelope:

```json
{ "error": { "code": "validation_error", "message": "…", "details": {…}, "request_id": "…" } }
```

`X-Request-ID` links a client error to its log line. Middleware handles request logging, CORS, gzip, security headers, request body limits, and rate limiting.

## Frontend

- `layouts/DashboardLayout.jsx`: responsive sidebar, top bar, command menu, theme menu, and API status
- `pages/Humanizer`: NVIDIA NIM rewrite controls and selected-sentence bypass
- `pages/Paraphraser` and `pages/Summarizer`: NVIDIA NIM text tools
- `pages/Citation` and `pages/CrossrefReferences`: Crossref search, editable source details, formatted references and citation export
- `pages/History`: search, favorites, edit title, read original/result, and export
- `services/api.js` and `services/ai.js`: Axios transport plus endpoint clients
- `context/SettingsContext.jsx`: server-stored preferences with optimistic updates

Pages are lazy-loaded; charts and visualizations use Recharts.

## Scaling notes

- Use PostgreSQL for multi-user or higher-volume deployments.
- Rate limiting is in-memory per process; deploy a shared limiter or enforce limits at the reverse proxy when scaling.
- Crossref availability/rate limits and NVIDIA API rate limits/quotas apply.
- Exports are written to `exports/` and swept after 24 hours. Uploads are deleted after text extraction.
