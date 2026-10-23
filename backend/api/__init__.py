"""HTTP layer. Routers validate input, call a service, and return its result."""
from fastapi import APIRouter

from api import (citation, dashboard, detector, export, grammar, health, history, humanizer,
                 paraphrase, settings, summarizer, translator)

api_router = APIRouter()
for module in (health, dashboard, humanizer, paraphrase, grammar, detector, summarizer,
               translator, citation, export, history, settings):
    api_router.include_router(module.router)
