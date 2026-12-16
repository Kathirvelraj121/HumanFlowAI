# HumanWrite AI

A writing workspace with local Ollama-powered Humanizer, Paraphraser, and Summarizer, a Citation Generator, and Crossref-backed academic reference search. The Humanizer can leave selected complete sentences unchanged; grammar checking runs within the local writing pipeline.

The workspace also includes history, dashboard statistics, profile/settings, file extraction, and document export. Existing history from retired tools remains readable.

## Stack

**Frontend:** React 19, Vite, Tailwind CSS 4, Radix UI, Framer Motion, React Router 7, TanStack Query, Axios, Lucide, Recharts, Sonner.
**Backend:** Python 3.11+, FastAPI, SQLAlchemy 2, Pydantic 2, HTTPX, SQLite (development) / PostgreSQL (production).

## Quick start

```bash
# Backend
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
# Install and start Ollama, then run `ollama pull llama3.2:latest`.
uvicorn main:app --reload --port 8000

# Frontend (new terminal)
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. API documentation is at http://localhost:8000/api/v1/docs. Writing uses the local Ollama service at `http://127.0.0.1:11434` with `llama3.2:latest` (Llama 3.2 3B Instruct, Q4_K_M) by default; configure `OLLAMA_BASE_URL` and `OLLAMA_MODEL` in `backend/.env`. The Humanizer combines rewriting, grammar correction, and scoring into one model request. Actual response times depend on hardware and input length. No model API key is required. Crossref reference search requires no API key; results are based on Crossref metadata. Set `CROSSREF_MAILTO` to identify Crossref requests.

For production, build the backend with `backend/Dockerfile` and serve the frontend static build through your preferred web server or reverse proxy.

## Project layout

```text
HumanWriteAI/
├── frontend/          React app
├── backend/
│   ├── app/           FastAPI app factory
│   ├── api/           Writing tools, citation, history, dashboard, files, settings and health
│   ├── services/      Ollama text transformations, Crossref citations and file operations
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
