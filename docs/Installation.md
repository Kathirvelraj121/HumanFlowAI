# Installation

## Requirements

| | Minimum | Recommended |
|---|---|---|
| Python | 3.11 | 3.11 or 3.12 |
| Node.js | 20 | 22 LTS |
| RAM (lite mode) | 1 GB | — |
| RAM (all models, CPU) | 16 GB | 24 GB |
| GPU (optional) | — | NVIDIA with 8 GB+ VRAM (L4, T4, RTX 3060+) |
| Disk for models | 16 GB | — |

## 1. Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate              # Windows: .venv\Scripts\activate
cp .env.example .env
```

Choose one:

```bash
pip install -r requirements-lite.txt   # API + lite engines only (fast install, no PyTorch)
pip install -r requirements.txt        # everything, including the Hugging Face stack
```

For a CUDA build of PyTorch, install it first from https://pytorch.org/get-started/locally/ and then run
`pip install -r requirements.txt`.

Run it:

```bash
uvicorn main:app --reload --port 8000
```

- Health check: http://localhost:8000/api/v1/health
- Interactive docs (Swagger): http://localhost:8000/api/v1/docs
- The SQLite database is created at `backend/humanwrite.db` on first start.

### Enable the AI models

1. In `backend/.env`, set `MODEL_MODE=full`. The default humanizer, **gohumanize/gohumanize-open-humanizer**, is public and needs no token.
2. Set `HF_TOKEN=hf_…` only if you configure a private or gated Hugging Face model.
3. Restart the server. Each model downloads and loads the first time its tool is used. The humanizer is English-only. To load everything at
   startup instead, set `PRELOAD_MODELS=true`. Loading runs in a background thread, so the API starts serving immediately.

### LanguageTool (optional, for richer grammar rules)

- `LANGUAGETOOL_MODE=remote` uses the public API (rate-limited; sends text to languagetool.org).
- `LANGUAGETOOL_MODE=local` runs it in-process: `pip install language-tool-python` and install Java 17+.
- `off` (default) uses the built-in rules.

## 2. Frontend

```bash
cd frontend
npm install
cp .env.example .env        # optional
npm run dev                 # http://localhost:5173
```

In development, Vite proxies `/api` to `http://localhost:8000`. Change `VITE_PROXY_TARGET` to point elsewhere.
For a production build, run `npm run build`. The static files are written to `frontend/dist/`. Set `VITE_API_URL` if the API lives on another origin.

## 3. Production with Docker

```bash
cp backend/.env.example backend/.env
docker compose up --build
```

This starts PostgreSQL 16, the API (Gunicorn + Uvicorn workers), and nginx serving the React build on
http://localhost:8080. nginx proxies `/api/` to the backend. `models/`, `uploads/`, `exports/` and `logs/` are mounted
as volumes, so model downloads survive rebuilds. The API runs as a non-root user: if your host folders are
root-owned, run `chown -R 1000 models uploads exports logs` first.

### PostgreSQL without Docker

```bash
DATABASE_URL=postgresql+psycopg://user:password@host:5432/humanwrite
```

Tables are created on startup. For later schema changes, Alembic is included in the requirements: run `alembic init migrations`,
point `target_metadata` at `database.connection.Base.metadata`, and generate revisions from there.

## Environment variables

| Variable | Default | Purpose |
|---|---|---|
| `ENVIRONMENT` | `development` | `development`, `staging` or `production` (affects rate limit) |
| `DEBUG` | `true` | Auto-reload when running `python main.py` |
| `API_PREFIX` | `/api/v1` | URL prefix for every route |
| `CORS_ORIGINS` | `http://localhost:5173,…` | Comma-separated allowed origins |
| `DATABASE_URL` | SQLite file in `backend/` | Any SQLAlchemy URL; use `postgresql+psycopg://` in production |
| `MODEL_MODE` | `lite` | `full` loads Hugging Face models; `lite` uses built-in engines |
| `ALLOW_FALLBACK` | `true` | In full mode, use the lite engine if a model fails to load (otherwise 503) |
| `PRELOAD_MODELS` | `false` | Load all models at startup in the background |
| `DEVICE` | `auto` | `auto` (cuda → mps → cpu), `cpu`, `cuda` or `mps` |
| `HF_TOKEN` | — | Optional Hugging Face token for private or gated models |
| `MODELS_CACHE_DIR` | `../models` | Where weights are stored |
| `HUMANIZER_MODEL` … `TRANSLATOR_MODEL` | see `.env.example` | Override any model repo |
| `LANGUAGETOOL_MODE` | `off` | `off`, `remote` or `local` |
| `CROSSREF_MAILTO` | — | Your email; joins Crossref's faster "polite pool" |
| `MAX_INPUT_CHARS` | `20000` | Longest text accepted by a tool |
| `MAX_UPLOAD_MB` | `10` | Largest file accepted by import |
| `LOG_LEVEL` | `INFO` | Log level for console and `logs/humanwrite.log` |

## Troubleshooting

- **"Server offline" in the top bar**: the backend isn't running on port 8000, or `VITE_PROXY_TARGET` points elsewhere.
- **Translator says the model isn't loaded**: translation has no lite engine. Set `MODEL_MODE=full`.
- **A model fails with 401/403**: check whether the configured repository is gated and verify `HF_TOKEN`.
- **Out of memory on CPU**: set `PRELOAD_MODELS=false`, so only the models you use get loaded.
- **429 Too Many Requests**: the in-memory rate limiter allows 120 AI requests a minute per IP in development and 60 in production.
