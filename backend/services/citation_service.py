"""Citation generator: Crossref metadata lookup + APA, MLA, IEEE, Chicago and Harvard formatting."""
from __future__ import annotations

import html
import re
from datetime import date

import httpx
from sqlalchemy.orm import Session

from config import get_settings
from database.schema import CitationFormatRequest, CitationSource
from middleware.exception import ExternalServiceError, NotFoundError
from services.base import persist
from utils.constants import CITATION_STYLES

_DOI_RE = re.compile(r"(10\.\d{4,9}/[^\s\"<>]+)", re.IGNORECASE)
_MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August",
           "September", "October", "November", "December"]
_MONTHS_SHORT = ["Jan.", "Feb.", "Mar.", "Apr.", "May", "Jun.", "Jul.", "Aug.", "Sep.", "Oct.", "Nov.", "Dec."]
_TYPE_MAP = {
    "journal-article": "journal", "book": "book", "book-chapter": "book", "monograph": "book",
    "edited-book": "book", "reference-book": "book", "proceedings-article": "conference",
    "posted-content": "website", "dataset": "other", "report": "other",
}


# ── Crossref ───────────────────────────────────────────────────────────────
def _client() -> httpx.Client:
    s = get_settings()
    ua = f"HumanWriteAI/{s.app_version}" + (f" (mailto:{s.crossref_mailto})" if s.crossref_mailto else "")
    return httpx.Client(base_url=s.crossref_url, timeout=s.http_timeout, headers={"User-Agent": ua})


def _parse_work(item: dict) -> dict:
    parts = (item.get("issued") or item.get("published") or {}).get("date-parts") or [[None]]
    year, month, day = (parts[0] + [None, None, None])[:3]
    authors = [
        {"given": a.get("given", ""), "family": a.get("family") or a.get("name", "")}
        for a in item.get("author", [])
    ]
    title = html.unescape(re.sub(r"<[^>]+>", "", (item.get("title") or ["Untitled"])[0])).strip()
    return {
        "type": _TYPE_MAP.get(item.get("type", ""), "other"),
        "title": title,
        "authors": authors,
        "year": year, "month": month, "day": day,
        "container": (item.get("container-title") or [""])[0],
        "publisher": item.get("publisher", ""),
        "volume": item.get("volume", ""),
        "issue": item.get("issue", ""),
        "pages": (item.get("page") or "").replace("-", "–"),
        "doi": item.get("DOI", ""),
        "url": item.get("URL", ""),
        "accessed": "",
        "score": item.get("score"),
    }


def _mailto() -> dict:
    m = get_settings().crossref_mailto
    return {"mailto": m} if m else {}


def lookup_doi(doi: str) -> dict:
    try:
        with _client() as c:
            r = c.get(f"/works/{doi}", params=_mailto())
    except httpx.HTTPError as exc:
        raise ExternalServiceError("Could not reach Crossref. Check your connection and try again.") from exc
    if r.status_code == 404:
        raise NotFoundError(f"No record found for DOI {doi}.")
    if r.status_code >= 400:
        raise ExternalServiceError(f"Crossref returned HTTP {r.status_code}.")
    return _parse_work(r.json()["message"])


def search(query: str, rows: int = 8) -> list[dict]:
    query = query.strip()
    doi = _DOI_RE.search(query)
    if doi:
        return [lookup_doi(doi.group(1).rstrip(".,;"))]
    params = {"query.bibliographic": query, "rows": rows,
              "select": "DOI,title,author,issued,published,container-title,publisher,volume,issue,page,URL,type,score",
              **_mailto()}
    try:
        with _client() as c:
            r = c.get("/works", params=params)
            r.raise_for_status()
    except httpx.HTTPError as exc:
        raise ExternalServiceError("Could not reach Crossref. Check your connection and try again.") from exc
    return [_parse_work(i) for i in r.json()["message"].get("items", [])]


# ── Name helpers ───────────────────────────────────────────────────────────
def _initials(given: str, *, spaced: bool = True) -> str:
    parts = [p for p in re.split(r"[\s.]+", given) if p]
    out = []
    for p in parts:
        if "-" in p:
            out.append("-".join(f"{x[0]}." for x in p.split("-") if x))
        else:
            out.append(f"{p[0]}.")
    return (" " if spaced else "").join(out)


def _last_first_initials(a: dict, spaced: bool = True) -> str:
    ini = _initials(a["given"], spaced=spaced)
    return f"{a['family']}, {ini}" if ini else a["family"]


def _join(items: list[str], conj: str, *, oxford: bool = True) -> str:
    if len(items) <= 1:
        return "".join(items)
    if len(items) == 2:
        return f"{items[0]}{',' if oxford and conj == '&' else ''} {conj} {items[1]}"
    return ", ".join(items[:-1]) + f"{',' if oxford else ''} {conj} {items[-1]}"


def _end(s: str) -> str:
    s = s.strip()
    return s if s.endswith((".", "?", "!")) else s + "."


def _doi_url(src: CitationSource) -> str:
    if src.doi:
        return f"https://doi.org/{src.doi}"
    return src.url


def _i(s: str) -> str:
    return f"<i>{html.escape(s)}</i>" if s else ""


def _e(s: str) -> str:
    return html.escape(s or "")


# ── Styles ─────────────────────────────────────────────────────────────────
def _apa(src: CitationSource) -> str:
    names = [_last_first_initials(a.model_dump()) for a in src.authors if a.family]
    if len(names) > 20:
        names = names[:19] + ["…"] + names[-1:]
    authors = _join(names, "&") if names else ""
    if src.type == "website" and src.year:
        when = f"{src.year}" + (f", {_MONTHS[src.month - 1]}" if src.month else "") + (f" {src.day}" if src.month and src.day else "")
    else:
        when = str(src.year) if src.year else "n.d."
    if src.type == "journal":
        title_part = _e(_end(src.title))
        vol = (_i(src.volume) + (f"({_e(src.issue)})" if src.issue else "")) if src.volume else ""
        tail = ", ".join(x for x in (_i(src.container), vol, _e(src.pages)) if x)
        source_part = f"{tail}." if tail else ""
    elif src.type == "book":
        title_part, source_part = _i(_end(src.title)), _e(_end(src.publisher)) if src.publisher else ""
    elif src.type == "conference":
        title_part = _e(_end(src.title))
        source_part = (f"In {_i(src.container)}" + (f" (pp. {_e(src.pages)})" if src.pages else "") + ".") if src.container else ""
        if src.publisher:
            source_part += f" {_e(_end(src.publisher))}"
    else:
        title_part = _i(_end(src.title))
        source_part = _e(_end(src.container or src.publisher)) if (src.container or src.publisher) else ""
    head = [f"{_e(authors)} ({when}).", title_part] if authors else [title_part, f"({when})."]
    return " ".join(p for p in (*head, source_part.strip(), _e(_doi_url(src))) if p)


def _mla(src: CitationSource) -> str:
    a = [x for x in src.authors if x.family]
    if not a:
        authors = ""
    elif len(a) == 1:
        authors = f"{a[0].family}, {a[0].given}".strip(", ")
    elif len(a) == 2:
        authors = f"{a[0].family}, {a[0].given}, and {a[1].given} {a[1].family}".replace("  ", " ")
    else:
        authors = f"{a[0].family}, {a[0].given}, et al"
    pieces = []
    if src.type in ("book",):
        pieces.append(_i(_end(src.title)))
        if src.publisher:
            pieces.append(f"{_e(src.publisher)},")
        pieces.append(f"{src.year}." if src.year else "")
    else:
        pieces.append(f"“{_e(_end(src.title))}”")
        details = [_i(src.container)] if src.container else []
        if src.volume:
            details.append(f"vol. {_e(src.volume)}")
        if src.issue:
            details.append(f"no. {_e(src.issue)}")
        if src.year:
            date_s = (f"{src.day} " if src.day else "") + (f"{_MONTHS_SHORT[src.month - 1]} " if src.month else "") + str(src.year)
            details.append(date_s)
        if src.pages:
            details.append(f"pp. {_e(src.pages)}")
        link = src.doi and f"https://doi.org/{src.doi}" or src.url
        if link:
            details.append(_e(link))
        if details:
            pieces.append(", ".join(details) + ".")
        if src.accessed:
            pieces.append(f"Accessed {_e(src.accessed)}.")
    lead = f"{_e(_end(authors))} " if authors else ""
    return (lead + " ".join(p for p in pieces if p)).strip()


def _ieee(src: CitationSource) -> str:
    a = [x for x in src.authors if x.family]
    names = [f"{_initials(x.given)} {x.family}".strip() for x in a]
    authors = f"{names[0]} et al." if len(names) > 6 else _join(names, "and", oxford=len(names) > 2)
    when = (f"{_MONTHS_SHORT[src.month - 1]} " if src.month else "") + (str(src.year) if src.year else "")
    prefix = f"{_e(authors)}, " if authors else ""
    if src.type == "book":
        out = f"{prefix}{_i(src.title)}. " + ", ".join(x for x in (_e(src.publisher), when) if x) + "."
    elif src.type == "website":
        out = f"{prefix}“{_e(src.title)},” {_e(src.container or src.publisher)}." + (f" Accessed: {_e(src.accessed)}." if src.accessed else "") + (f" [Online]. Available: {_e(src.url)}" if src.url else "")
    else:
        container = (f"in {_i(src.container)}" if src.type == "conference" else _i(src.container)) if src.container else ""
        parts = [container, f"vol. {_e(src.volume)}" if src.volume else "", f"no. {_e(src.issue)}" if src.issue else "",
                 f"pp. {_e(src.pages)}" if src.pages else "", when]
        out = f"{prefix}“{_e(src.title)},” " + ", ".join(p for p in parts if p) + "."
        if src.doi:
            out += f" doi: {_e(src.doi)}."
    return out.replace(" .", ".").replace(",.", ".")


def _chicago(src: CitationSource) -> str:
    a = [x for x in src.authors if x.family]
    if not a:
        authors = ""
    elif len(a) == 1:
        authors = f"{a[0].family}, {a[0].given}".strip(", ")
    else:
        rest = [f"{x.given} {x.family}".strip() for x in a[1:]]
        if len(a) > 10:
            authors = f"{a[0].family}, {a[0].given}, " + ", ".join(rest[:6]) + ", et al"
        else:
            authors = _join([f"{a[0].family}, {a[0].given}"] + rest, "and")
    year = str(src.year) if src.year else "n.d."
    lead = f"{_e(_end(authors))} {year}." if authors else ""
    link = _doi_url(src)
    if src.type == "book":
        body = f"{_i(_end(src.title))}" + (f" {_e(_end(src.publisher))}" if src.publisher else "")
    else:
        vol = f" {_e(src.volume)}" if src.volume else ""
        iss = f" ({_e(src.issue)})" if src.issue else ""
        pages = f": {_e(src.pages)}" if src.pages else ""
        body = f"“{_e(_end(src.title))}” {_i(src.container)}{vol}{iss}{pages}".strip() + "."
    if not authors:
        return f"{body} {year}. {_e(link)}".strip()
    return f"{lead} {body} {_e(link)}".strip()


def _harvard(src: CitationSource) -> str:
    names = [_last_first_initials(x.model_dump(), spaced=False) for x in src.authors if x.family]
    authors = _join(names, "and", oxford=False)
    year = str(src.year) if src.year else "n.d."
    lead = f"{_e(authors)} ({year})" if authors else f"{_i(src.title)} ({year})"
    if src.type == "book":
        body = (f"{_i(src.title)}. " if authors else "") + (f"{_e(src.publisher)}." if src.publisher else "")
    elif src.type == "website":
        body = (f"{_i(src.title)}. " if authors else "") + (f"Available at: {_e(src.url)}" if src.url else "") + (f" (Accessed: {_e(src.accessed)})" if src.accessed else "") + "."
    else:
        vol = f", {_e(src.volume)}" if src.volume else ""
        iss = f"({_e(src.issue)})" if src.issue else ""
        pages = f", pp. {_e(src.pages)}" if src.pages else ""
        body = (f"‘{_e(src.title)}’, " if authors else "") + f"{_i(src.container)}{vol}{iss}{pages}."
        if src.doi:
            body += f" doi:{_e(src.doi)}."
    return f"{lead} {body}".strip().replace(" .", ".")


_FORMATTERS = {"apa": _apa, "mla": _mla, "ieee": _ieee, "chicago": _chicago, "harvard": _harvard}


def _in_text(src: CitationSource, style: str) -> str:
    fams = [a.family for a in src.authors if a.family]
    year = str(src.year) if src.year else "n.d."
    short_title = src.title.split(":")[0][:40]
    if style == "ieee":
        return "[1]"
    if style == "mla":
        name = fams[0] if len(fams) == 1 else f"{fams[0]} and {fams[1]}" if len(fams) == 2 else f"{fams[0]} et al." if fams else f"“{short_title}”"
        return f"({name}{' ' + src.pages.split('–')[0] if src.pages else ''})"
    if not fams:
        name = f"“{short_title}”" if style != "apa" else short_title
    elif len(fams) == 1:
        name = fams[0]
    elif len(fams) == 2:
        name = f"{fams[0]} & {fams[1]}" if style == "apa" else f"{fams[0]} and {fams[1]}"
    else:
        name = f"{fams[0]} et al."
    return f"({name} {year})" if style == "chicago" else f"({name}, {year})"


def _plain(s: str) -> str:
    return html.unescape(re.sub(r"<[^>]+>", "", s)).replace("  ", " ").strip()


def render_reference(src: CitationSource, style: str, index: int = 1) -> dict[str, str]:
    rendered = _FORMATTERS[style](src)
    in_text = f"[{index}]" if style == "ieee" else _in_text(src, style)
    return {
        "citation": _plain(rendered),
        "html": rendered,
        "in_text": in_text,
    }


def format_citation(req: CitationFormatRequest, db: Session | None = None) -> dict:
    src = req.source
    if src.type == "website" and not src.accessed:
        src = src.model_copy(update={"accessed": date.today().strftime("%d %B %Y").lstrip("0")})
    rendered = {style: _FORMATTERS[style](src) for style in CITATION_STYLES}
    plain = {k: _plain(v) for k, v in rendered.items()}
    result = {
        "style": req.style, "citation": plain[req.style], "html": rendered[req.style],
        "in_text": _in_text(src, req.style), "all_styles": plain,
    }
    result["document_id"] = persist(
        db, save=req.save, tool="citation", input_text=src.title, output_text=plain[req.style],
        options={"style": req.style}, meta={"source": src.model_dump(), "in_text": result["in_text"]},
        engine="crossref" if src.doi else "manual", duration_ms=0, title=src.title[:255],
    )
    return result
