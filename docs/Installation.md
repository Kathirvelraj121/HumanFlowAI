# Installation

## Requirements

| | Minimum | Recommended |
|---|---|---|
| Python | 3.11 | 3.11 or later |
| Node.js | 20 | 22 LTS |

Writing tools call the NVIDIA NIM API (`https://integrate.api.nvidia.com/v1/chat/completions` with `qwen/qwen4-35b-a3b` by default) authenticated via `NVIDIA_API_KEY`. No local GPU or downloaded model weights are required.

## 1. Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate              # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
```

Set `NVIDIA_API_KEY` in `backend/.env` and start the API server:

```bash
uvicorn main:app --reload --port 8000
```

- Health check: http://localhost:8000/api/v1/health
- Interactive API docs: http://localhost:8000/api/v1/docs
- SQLite database: `backend/humanwrite.db`, created on first start

The Humanizer combines rewriting, grammar correction, and the 0–100 naturalness score into one JSON-mode NVIDIA API call. Configure `NVIDIA_BASE_URL` (default `https://integrate.api.nvidia.com/v1`), `NVIDIA_API_KEY`, `NVIDIA_MODEL` (default `qwen/qwen4-35b-a3b`), and `NVIDIA_MAX_TOKENS` in `backend/.env`. `CROSSREF_MAILTO` is optional and identifies your citation lookup requests to Crossref.

## 2. Frontend

```bash
cd frontend
npm install
cp .env.example .env        # optional
npm run dev                 # http://localhost:5173
```

In development, Vite proxies `/api` to `http://localhost:8000`. Set `VITE_PROXY_TARGET` to use another backend. For production, run `npm run build`; static files are written to `frontend/dist/`. Set `VITE_API_URL` if the API uses another origin.

## 3. Production

Build the backend from `backend/Dockerfile` and serve the frontend build with a static web server or reverse proxy. Forward `/api/` requests to the backend, inject `NVIDIA_API_KEY` as a runtime secret, and configure a persistent database and storage paths as needed.

## Environment variables

| Variable | Default | Purpose |
|---|---|---|
| `ENVIRONMENT` | `development` | `development`, `staging`, or `production` (affects rate limits) |
| `DEBUG` | `true` | Debug setting |
| `API_PREFIX` | `/api/v1` | URL prefix for versioned routes |
| `CORS_ORIGINS` | `http://localhost:5173,…` | Comma-separated allowed origins |
| `DATABASE_URL` | SQLite file in `backend/` | SQLAlchemy URL; use `postgresql+psycopg://` for PostgreSQL |
| `NVIDIA_BASE_URL` | `https://integrate.api.nvidia.com/v1` | Base URL for the NVIDIA NIM API |
| `NVIDIA_API_KEY` | — | Bearer API key for NVIDIA NIM (`Authorization: Bearer <key>`) |
| `NVIDIA_MODEL` | `qwen/qwen4-35b-a3b` | NVIDIA NIM model identifier to call on `/chat/completions` |
| `NVIDIA_MAX_TOKENS` | `4096` | Maximum output tokens per request |
| `CROSSREF_URL` | `https://api.crossref.org` | Crossref API base URL |
| `CROSSREF_MAILTO` | — | Optional contact address for Crossref's polite pool |
| `MAX_INPUT_CHARS` | `20000` | Maximum text accepted by a writing tool |
| `MAX_UPLOAD_MB` | `10` | Maximum imported file size |
| `LOG_LEVEL` | `INFO` | Console and file logging level |

## Troubleshooting

- **API offline in the top bar**: start the backend on port 8000 or update `VITE_PROXY_TARGET`.
- **NVIDIA API key missing or unauthorized**: set a valid `NVIDIA_API_KEY` in `backend/.env` and restart the backend.
- **NVIDIA model unavailable**: verify `NVIDIA_MODEL` is active on your NVIDIA NIM catalog account.
- **Crossref References returns fewer than 10 references**: try a broader topic or a shorter abstract; the tool will not fabricate citations to fill missing results.
- **Crossref lookup fails**: verify network access to Crossref and check the backend logs.
- **429 Too Many Requests**: the app's in-memory rate limiter allows 120 requests per minute per IP in development and 60 in production.
