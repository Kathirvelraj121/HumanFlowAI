from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from database.connection import get_db
from database.schema import CitationFormatRequest, CitationFormatResponse, CitationSearchResult
from services import citation_service

router = APIRouter(prefix="/citation", tags=["Citation"])


@router.get("/search", response_model=list[CitationSearchResult], summary="Search Crossref by title, keywords or DOI")
def search(q: str = Query(..., min_length=2, max_length=500), rows: int = Query(8, ge=1, le=20)):
    return citation_service.search(q, rows)


@router.get("/doi/{doi:path}", response_model=CitationSearchResult, summary="Look up one DOI on Crossref")
def doi(doi: str):
    return citation_service.lookup_doi(doi)


@router.post("/format", response_model=CitationFormatResponse, summary="Format a source in APA, MLA, IEEE, Chicago or Harvard")
def format_citation(req: CitationFormatRequest, db: Session = Depends(get_db)):
    return citation_service.format_citation(req, db)
