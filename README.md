# HumanWrite AI

A writing workspace with NVIDIA NIM API-powered Humanizer, Paraphraser, and Summarizer, a Citation Generator, and Crossref-backed academic reference search. The Humanizer can leave selected complete sentences unchanged; grammar checking runs within the writing pipeline.

The workspace also includes history, dashboard statistics, profile/settings, file extraction, and document export. Existing history from retired tools remains readable.

## Stack

**Frontend:** React 19, Vite, Tailwind CSS 4, Radix UI, Framer Motion, React Router 7, TanStack Query, Axios, Lucide, Recharts, Sonner.
**Backend:** Python 3.11+, FastAPI, SQLAlchemy 2, Pydantic 2, HTTPX, SQLite (development) / PostgreSQL (production).

## Quick start

```bash
# Backend
cd backend
# If .venv is already active, run "deactivate" before recreating it.
python -m venv .venv
# Windows PowerShell:
.venv\Scripts\Activate.ps1
# macOS/Linux:
# source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
# Set NVIDIA_API_KEY (and optionally NVIDIA_MODEL / NVIDIA_BASE_URL) in backend/.env.
uvicorn main:app --port 8000
# Optional: add --reload for development on platforms where it is supported.

# Frontend (new terminal)
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. API documentation is at http://localhost:8000/api/v1/docs. Writing tools call the NVIDIA NIM API (`https://integrate.api.nvidia.com/v1` with `qwen/qwen4-35b-a3b` by default) authenticated via `NVIDIA_API_KEY` in `backend/.env`. The Humanizer combines rewriting, grammar correction, and scoring into one model request. Crossref reference search requires no API key; results are based on Crossref metadata. Set `CROSSREF_MAILTO` to identify Crossref requests.

For production, build the backend with `backend/Dockerfile` and serve the frontend static build through your preferred web server or reverse proxy.

## Project layout

```text
HumanWriteAI/
├── frontend/          React app
├── backend/
│   ├── app/           FastAPI app factory
│   ├── api/           Writing tools, citation, history, dashboard, files, settings and health
│   ├── services/      NVIDIA NIM API text transformations, Crossref citations and file operations
│   ├── database/      Engine/session, ORM models, schemas and CRUD
│   ├── middleware/    Logging, error envelope, request limits, rate limits and security headers
│   └── tests/         API and configuration tests
└── docs/              API, architecture, installation and user guide
```

## Tests

```bash
cd backend && pytest -q
cd frontend && npm run build
```

## Documentation

- [Installation](docs/Installation.md)
- [Architecture](docs/Architecture.md)
- [API reference](docs/API.md)
- [User guide](docs/UserGuide.md)

## Licence

MIT for this code.
