# HumanWrite AI: backend

FastAPI service for the HumanWrite AI writing tools.

```bash
python -m venv .venv && source .venv/bin/activate
pip install -r requirements-lite.txt     # or requirements.txt for the AI models
cp .env.example .env
uvicorn main:app --reload --port 8000
pytest -q
```

- `main.py`: ASGI entrypoint (`app = create_app()`)
- `app/factory.py`: middleware, routers, lifespan (creates tables, optional background model preload)
- `api/`: one router per feature. `services/`: logic with model + lite engines. `ai_models/`: loaders and registry
- `database/`: engine (SQLite/PostgreSQL), ORM models, schemas, CRUD. `middleware/`: logging, errors, limits
- `config.py`: every setting, read from env / `.env` (see `.env.example`)

See [../docs/Architecture.md](../docs/Architecture.md) and [../docs/API.md](../docs/API.md).
