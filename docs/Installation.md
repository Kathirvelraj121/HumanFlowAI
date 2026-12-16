# Installation

## Requirements

| | Minimum | Recommended |
|---|---|---|
| Python | 3.11 | 3.11 or later |
| Node.js | 20 | 22 LTS |

Install [Ollama](https://ollama.com/) and pull the Llama 3.2 3B Instruct model quantized to Q4_K_M. This smaller model is the default for faster local responses; it may produce lower-quality rewrites than a larger model. The Humanizer, Paraphraser, Summarizer, and optional Crossref metadata translation run locally without a provider API key.

## 1. Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate              # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
```

Pull the default model and start the server:

```bash
ollama pull llama3.2:latest
uvicorn main:app --reload --port 8000
```

- Health check: http://localhost:8000/api/v1/health
- Interactive API docs: http://localhost:8000/api/v1/docs
- SQLite database: `backend/humanwrite.db`, created on first start

The Humanizer combines rewriting, grammar correction, and the 0–100 naturalness score into one constrained JSON model request. Ollama keeps the model loaded for ten minutes to reduce cold starts. Response times vary with hardware and input length; the smaller default model and single-call Humanizer are intended to improve latency. The score is included in writing API responses and is not shown in the UI. Configure `OLLAMA_BASE_URL` (default `http://127.0.0.1:11434`) and `OLLAMA_MODEL` (default `llama3.2:latest`) in `backend/.env`; make sure the selected model is pulled in Ollama. `CROSSREF_MAILTO` is optional and identifies your citation lookup requests to Crossref.

## 2. Frontend

```bash
cd frontend
npm install
cp .env.example .env        # optional
npm run dev                 # http://localhost:5173
```

In development, Vite proxies `/api` to `http://localhost:8000`. Set `VITE_PROXY_TARGET` to use another backend. For production, run `npm run build`; static files are written to `frontend/dist/`. Set `VITE_API_URL` if the API uses another origin.

## 3. Production

Build the backend from `backend/Dockerfile` and serve the frontend build with a static web server or reverse proxy. Forward `/api/` requests to the backend, make the Ollama service reachable from the backend container, and configure a persistent database and storage paths as needed.

## Environment variables

| Variable | Default | Purpose |
|---|---|---|
| `ENVIRONMENT` | `development` | `development`, `staging`, or `production` (affects rate limits) |
| `DEBUG` | `true` | Debug setting |
| `API_PREFIX` | `/api/v1` | URL prefix for versioned routes |
| `CORS_ORIGINS` | `http://localhost:5173,…` | Comma-separated allowed origins |
| `DATABASE_URL` | SQLite file in `backend/` | SQLAlchemy URL; use `postgresql+psycopg://` for PostgreSQL |
| `OLLAMA_BASE_URL` | `http://127.0.0.1:11434` | Base URL for the local Ollama service |
| `OLLAMA_MODEL` | `llama3.2:latest` | Llama 3.2 3B Instruct Q4_K_M model tag (pull it with `ollama pull llama3.2:latest`) |
| `CROSSREF_URL` | `https://api.crossref.org` | Crossref API base URL |
| `CROSSREF_MAILTO` | — | Optional contact address for Crossref's polite pool |
| `MAX_INPUT_CHARS` | `20000` | Maximum text accepted by a writing tool |
| `MAX_UPLOAD_MB` | `10` | Maximum imported file size |
| `LOG_LEVEL` | `INFO` | Console and file logging level |

## Troubleshooting

- **API offline in the top bar**: start the backend on port 8000 or update `VITE_PROXY_TARGET`.
- **Writing tool cannot reach Ollama**: start Ollama and check `OLLAMA_BASE_URL`.
- **Ollama model unavailable**: run `ollama pull <model>` using the value in `OLLAMA_MODEL`.
- **Crossref References returns fewer than 10 references**: try a broader topic or a shorter abstract; the tool will not fabricate citations to fill missing results.
- **Crossref lookup fails**: verify network access to Crossref and check the backend logs.
- **429 Too Many Requests**: the app's in-memory rate limiter allows 120 requests per minute per IP in development and 60 in production.
