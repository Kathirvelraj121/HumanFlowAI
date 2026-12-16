from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from database.connection import get_db
from database.schema import ReferenceSearchRequest, ReferenceSearchResponse
from services.crossref_reference_service import search_references

router = APIRouter(tags=["Crossref References"])


@router.post(
    "/references/search",
    response_model=ReferenceSearchResponse,
    summary="Search Crossref and format scholarly references",
)
@router.post(
    "/google-references/search",
    response_model=ReferenceSearchResponse,
    summary="Deprecated compatibility alias for Crossref reference search",
    include_in_schema=False,
)
def search(req: ReferenceSearchRequest, db: Session = Depends(get_db)):
    return search_references(req, db)
