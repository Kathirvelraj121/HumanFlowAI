"""ASGI entrypoint.

    Development:  uvicorn main:app --reload --port 8000
    Production:   gunicorn main:app -k uvicorn.workers.UvicornWorker -w 2 -b 0.0.0.0:8000
"""
from app.factory import create_app

app = create_app()

if __name__ == "__main__":
    import uvicorn

    from config import get_settings

    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=get_settings().debug)
