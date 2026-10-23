# HumanWrite AI

An AI writing assistant that humanizes AI-generated text, paraphrases, checks grammar, detects AI writing,
summarizes, translates between 200 languages and generates citations. It runs as a single workspace:
no accounts, sign-in, billing or admin panel.

| Feature | Model | Without the model (`MODEL_MODE=lite`) |
|---|---|---|
| Humanizer | `gohumanize/gohumanize-open-humanizer` (Qwen3-4B, English) | Rule-based rewriter (AI-phrase swaps, sentence splitting, tone-aware contractions) |
| Paraphraser | `tuner007/pegasus_paraphrase` | Lexical paraphraser (synonyms, wordiness and formality maps) |
| Grammar Checker | `vennify/t5-base-grammar-correction` + LanguageTool | 15+ grammar, spelling, punctuation and style rules |
| AI Detector | `openai-community/roberta-base-openai-detector` | Stylometric scorer (burstiness, AI phrases, contractions…) |
| Summarizer | `facebook/bart-large-cnn` | Extractive frequency-based summarizer |
| Translator | `facebook/nllb-200-distilled-600M` | Not available. Translation needs the model. |
| Citation Generator | Crossref REST API | Same; it isn't a model |

Every response says which engine produced it, and the UI shows it as a badge.

## Stack

**Frontend:** React 19, Vite, Tailwind CSS 4, shadcn/ui (Radix), Framer Motion, React Router 7, TanStack Query, Axios, TipTap 3, Lucide, Recharts, Sonner.
**Backend:** Python 3.11+, FastAPI, SQLAlchemy 2, Pydantic 2, Hugging Face Transformers + PyTorch, SQLite (dev) / PostgreSQL (prod).

## Quick start (about 2 minutes, no GPU needed)

```bash
# 1. Backend: lite engines, SQLite
cd backend
python -m venv .venv && source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements-lite.txt
cp .env.example .env
uvicorn main:app --reload --port 8000                     # API docs: http://localhost:8000/api/v1/docs

# 2. Frontend (new terminal)
cd frontend
npm install
npm run dev                                               # http://localhost:5173
```

The frontend's `package.json` is in `frontend/`, not the repository root. If you are
already at the repository root, run `npm --prefix frontend install` instead.
The dev server listens on the network too; from another device on the same Wi-Fi,
open `http://<your-computer-LAN-IP>:5173` (allow Node.js through Windows Firewall if prompted).

### Turn on the AI models

```bash
cd backend
pip install -r requirements.txt          # adds torch, transformers, sentencepiece
# in .env:
#   MODEL_MODE=full
#   HUMANIZER_MODEL=gohumanize/gohumanize-open-humanizer
uvicorn main:app --port 8000
```

Models download to `models/` on first use and stay loaded. The GoHumanize humanizer is a public, English-only Qwen3-4B model;
no Hugging Face token is needed for it. A machine with 24 GB RAM is recommended to run all models on CPU. A compatible NVIDIA
GPU makes model inference faster. If a model fails to load, the
tool falls back to its lite engine (`ALLOW_FALLBACK=true`) and **Settings → AI models** shows the error with a retry button.

### Production (Docker + PostgreSQL)

```bash
cp backend/.env.example backend/.env     # set MODEL_MODE, HF_TOKEN, CROSSREF_MAILTO
docker compose up --build                 # http://localhost:8080
```

## Project layout

```
HumanWriteAI/
├── frontend/          React app: pages/, components/, layouts/, services/, hooks/, context/, utils/, styles/
├── backend/
│   ├── app/           FastAPI app factory (middleware, routers, lifespan)
│   ├── api/           HTTP routers, one per feature
│   ├── services/      Business logic: model engine + lite engine per feature
│   ├── ai_models/     Lazy, thread-safe Hugging Face loaders and the model registry
│   ├── database/      Engine/session, ORM models, Pydantic schemas, CRUD
│   ├── middleware/    Request logging, error envelope, body limit, rate limit, security headers
│   ├── utils/         Text preprocessing, helpers, constants/lexicons
│   ├── tests/         API test suite (pytest, runs in lite mode)
│   └── config.py, main.py, requirements*.txt
├── models/            Hugging Face weight cache (git-ignored)
├── docs/              API, architecture, installation and user guide
├── uploads/ exports/ logs/   Runtime data volumes (Docker)
└── docker-compose.yml
```

## Tests

```bash
cd backend && pytest -q        # 12 API tests covering every endpoint
cd frontend && npm run build
```

## Documentation

- [Installation](docs/Installation.md): local, GPU and Docker setup, plus every environment variable
- [Architecture](docs/Architecture.md): how requests flow, the model registry, the fallback design and data model
- [API reference](docs/API.md): every endpoint with request and response examples
- [User guide](docs/UserGuide.md): what each tool does and how to get good results

## Licence

MIT for this code. The models keep their own licences: GoHumanize Open Humanizer is Apache-2.0; NLLB-200 is CC-BY-NC 4.0 (non-commercial).
Check them before you deploy commercially.
