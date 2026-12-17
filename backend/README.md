# HumanWrite AI Backend

The backend is a FastAPI service for the Humanizer, Paraphraser, Summarizer, Citation Generator, saved history, dashboard, profile/settings, and document import/export features.

## Requirements

- Python 3.11 or newer
- An [NVIDIA NIM](https://build.nvidia.com/) API key (`NVIDIA_API_KEY`)

## Setup

Run these commands from the `backend` directory.

### Windows PowerShell

```powershell
# If .venv is already active, run "deactivate" before recreating it.
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

### macOS or Linux

```bash
python -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
if [ ! -f .env ]; then cp .env.example .env; fi
```

Configure `NVIDIA_API_KEY` (and optionally `NVIDIA_BASE_URL`, `NVIDIA_MODEL`, and `NVIDIA_MAX_TOKENS`) in `.env`. By default, requests target `https://integrate.api.nvidia.com/v1/chat/completions` with `Authorization: Bearer <NVIDIA_API_KEY>` and model `qwen/qwen4-35b-a3b`. The `.env` file is excluded from Git.

Restart the backend after changing `.env`.

Crossref References uses the public Crossref API and reports an error instead of inventing citations if fewer than the requested number of usable results are found. `CROSSREF_MAILTO` is optional and identifies your requests to Crossref.

The backend can start without `NVIDIA_API_KEY`, and non-writing routes work immediately; writing-tool requests and optional Crossref metadata translations require a valid `NVIDIA_API_KEY`.

## Run the API

From the `backend` directory, activate the virtual environment if needed, then run:

```bash
uvicorn main:app --host 127.0.0.1 --port 8000
```

Add `--reload` only if you want automatic reloads during development. On Windows, use the non-reloading command if the reload process leaves an unresponsive listener.

If Windows reports `[Errno 10048]` because port 8000 is already in use, another backend process is likely still running. Stop that process, or run the backend on another port:

```powershell
uvicorn main:app --host 127.0.0.1 --port 8001
```

When using port 8001, set `VITE_PROXY_TARGET=http://localhost:8001` in `frontend/.env` and restart the frontend dev server.

After changing `.env`, restart the backend so it loads the new configuration.

- Health check: <http://localhost:8000/health>
- Interactive API documentation: <http://localhost:8000/api/v1/docs>

The frontend runs separately. Start it from the `frontend` directory with `npm run dev`, then open <http://localhost:5173>.

## Tests

Run the backend test suite from the `backend` directory:

```bash
python -m pytest -q
```

## Project structure

- `main.py`: FastAPI application entry point
- `app/`: application factory and lifecycle
- `api/`: HTTP routes for writing tools, citations, history, dashboard, files, settings, and health
- `services/`: NVIDIA NIM API writing pipeline, citation lookup/formatting, and file operations
- `database/`: database setup, ORM models, schemas, and CRUD operations
- `middleware/`: request logging, error handling, request limits, rate limits, and security headers
- `tests/`: API and configuration tests
- `config.py`: environment-backed application settings

For architecture and endpoint details, see [Architecture](../docs/Architecture.md) and [API reference](../docs/API.md).
