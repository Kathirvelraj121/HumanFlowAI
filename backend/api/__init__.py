"""HTTP layer. Routers validate input, call a service, and return its result."""
from fastapi import APIRouter

from api import citation, dashboard, export, health, history, humanizer, paraphrase, references, settings, summarizer

api_router = APIRouter()
for module in (health, dashboard, humanizer, paraphrase, summarizer, citation, references, export, history, settings):
    api_router.include_router(module.router)
