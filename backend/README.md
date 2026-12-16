# HumanWrite AI Backend

The backend is a FastAPI service for the Humanizer, Paraphraser, Summarizer, Citation Generator, saved history, dashboard, profile/settings, and document import/export features.

## Requirements

- Python 3.11 or newer
- [Ollama](https://ollama.com/) with the `llama3.2:latest` model pulled locally

## Setup

Run these commands from the `backend` directory.

### Windows PowerShell

```powershell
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

Start Ollama and download the default model:

```powershell
ollama pull llama3.2:latest
```

No model API key is required. Set `OLLAMA_BASE_URL` and `OLLAMA_MODEL` in `.env` if you use a non-default local Ollama server or model. The default is `llama3.2:latest` (Llama 3.2 3B Instruct, Q4_K_M), selected for faster local responses. The Humanizer combines rewriting, grammar correction, and scoring into one model request. Actual response times depend on hardware and input length. The `.env` file is excluded from Git.

Crossref References uses the public Crossref API and reports an error instead of inventing citations if fewer than the requested number of usable results are found. `CROSSREF_MAILTO` is optional and identifies your requests to Crossref.

The backend can start without Ollama, but writing-tool requests and optional Crossref metadata translations require the local Ollama service to be running with the selected model available.

## Run the API

From the `backend` directory, activate the virtual environment if needed, then run:

```bash
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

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
- `services/`: Ollama writing pipeline, citation lookup/formatting, and file operations
- `database/`: database setup, ORM models, schemas, and CRUD operations
- `middleware/`: request logging, error handling, request limits, rate limits, and security headers
- `tests/`: API and configuration tests
- `config.py`: environment-backed application settings

For architecture and endpoint details, see [Architecture](../docs/Architecture.md) and [API reference](../docs/API.md).
