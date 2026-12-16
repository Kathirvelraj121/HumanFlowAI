from fastapi import APIRouter, File, UploadFile
from fastapi.responses import FileResponse

from database.schema import ExportRequest, ExtractResponse
from services import export_service

router = APIRouter(tags=["Files"])


@router.post("/export", summary="Download content as TXT, Markdown, DOCX or PDF",
             response_class=FileResponse)
def export(req: ExportRequest):
    path, name, media_type = export_service.export(req)
    return FileResponse(path, media_type=media_type, filename=name)


@router.post("/files/extract", response_model=ExtractResponse, summary="Extract text from .txt, .md, .docx or .pdf")
async def extract(file: UploadFile = File(...)):
    return await export_service.extract(file)
