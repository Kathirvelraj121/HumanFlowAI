"""Document export (TXT, Markdown, DOCX, PDF) and text extraction from uploads."""
from __future__ import annotations

import io
import logging
import time
from pathlib import Path

from fastapi import UploadFile

from config import get_settings
from database.schema import ExportRequest
from middleware.exception import AppError, PayloadTooLargeError
from utils.constants import ALLOWED_UPLOAD_EXTENSIONS
from utils.helpers import new_id, safe_filename, text_stats
from utils.preprocessing import normalize_text, split_paragraphs

logger = logging.getLogger("humanwrite.export")

MEDIA_TYPES = {
    "txt": "text/plain; charset=utf-8",
    "md": "text/markdown; charset=utf-8",
    "docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "pdf": "application/pdf",
}


# ── Export ─────────────────────────────────────────────────────────────────
def _docx(title: str, content: str) -> bytes:
    from docx import Document
    from docx.shared import Pt, RGBColor

    doc = Document()
    style = doc.styles["Normal"]
    style.font.name = "Calibri"
    style.font.size = Pt(11)
    heading = doc.add_heading(title, level=1)
    for run in heading.runs:
        run.font.color.rgb = RGBColor(0x25, 0x63, 0xEB)
    for para in split_paragraphs(content):
        doc.add_paragraph(para)
    buf = io.BytesIO()
    doc.save(buf)
    return buf.getvalue()


def _pdf(title: str, content: str) -> bytes:
    from xml.sax.saxutils import escape

    from reportlab.lib import colors
    from reportlab.lib.pagesizes import A4
    from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
    from reportlab.lib.units import mm
    from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer

    buf = io.BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=A4, leftMargin=22 * mm, rightMargin=22 * mm,
                            topMargin=22 * mm, bottomMargin=22 * mm, title=title, author="HumanWrite AI")
    styles = getSampleStyleSheet()
    h = ParagraphStyle("H", parent=styles["Heading1"], textColor=colors.HexColor("#2563EB"), spaceAfter=10)
    body = ParagraphStyle("B", parent=styles["BodyText"], fontSize=11, leading=16, spaceAfter=8)
    story = [Paragraph(escape(title), h), Spacer(1, 4)]
    story += [Paragraph(escape(p).replace("\n", "<br/>"), body) for p in split_paragraphs(content)]
    doc.build(story)
    return buf.getvalue()


def _cleanup(directory: Path, max_age_hours: int = 24) -> None:
    cutoff = time.time() - max_age_hours * 3600
    for f in directory.glob("*"):
        try:
            if f.is_file() and f.stat().st_mtime < cutoff:
                f.unlink()
        except OSError:
            pass


def export(req: ExportRequest) -> tuple[Path, str, str]:
    """Render the document, store it in exports/, and return (path, download_name, media_type)."""
    settings = get_settings()
    _cleanup(settings.exports_dir)
    if req.format == "txt":
        data = f"{req.title}\n\n{req.content}\n".encode()
    elif req.format == "md":
        data = f"# {req.title}\n\n{req.content}\n".encode()
    elif req.format == "docx":
        data = _docx(req.title, req.content)
    else:
        data = _pdf(req.title, req.content)
    name = f"{safe_filename(req.title)}.{req.format}"
    path = settings.exports_dir / f"{new_id()[:10]}_{name}"
    path.write_bytes(data)
    return path, name, MEDIA_TYPES[req.format]


# ── Upload extraction ──────────────────────────────────────────────────────
def _extract_bytes(data: bytes, ext: str) -> str:
    if ext in (".txt", ".md"):
        for enc in ("utf-8", "utf-16", "latin-1"):
            try:
                return data.decode(enc)
            except UnicodeDecodeError:
                continue
    if ext == ".docx":
        from docx import Document

        return "\n\n".join(p.text for p in Document(io.BytesIO(data)).paragraphs if p.text.strip())
    if ext == ".pdf":
        from pypdf import PdfReader

        reader = PdfReader(io.BytesIO(data))
        return "\n\n".join((page.extract_text() or "") for page in reader.pages)
    raise AppError(f"Unsupported file type {ext}.", code="unsupported_file")


async def extract(file: UploadFile) -> dict:
    settings = get_settings()
    ext = Path(file.filename or "").suffix.lower()
    if ext not in ALLOWED_UPLOAD_EXTENSIONS:
        raise AppError(f"Unsupported file type. Allowed: {', '.join(ALLOWED_UPLOAD_EXTENSIONS)}", code="unsupported_file")
    limit = settings.max_upload_mb * 1024 * 1024
    data = await file.read(limit + 1)
    if len(data) > limit:
        raise PayloadTooLargeError(f"File exceeds {settings.max_upload_mb} MB.")
    tmp = settings.uploads_dir / f"{new_id()[:10]}{ext}"
    tmp.write_bytes(data)  # kept briefly for auditing/debugging, removed below
    try:
        text = normalize_text(_extract_bytes(data, ext))
    except AppError:
        raise
    except Exception as exc:  # noqa: BLE001
        logger.warning("Extraction failed for %s: %s", file.filename, exc)
        raise AppError("Could not read text from this file.", code="extraction_failed") from exc
    finally:
        tmp.unlink(missing_ok=True)
    if not text:
        raise AppError("No readable text found in this file.", code="empty_file")
    truncated = len(text) > settings.max_input_chars
    text = text[: settings.max_input_chars]
    return {"filename": file.filename, "text": text, "stats": text_stats(text), "truncated": truncated}
