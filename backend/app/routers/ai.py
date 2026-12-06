"""Router điều hướng API nhóm AI RAG Hỏi đáp Nội quy (`UC-11`) và tái nạp nội quy BQL."""

from __future__ import annotations

from dataclasses import asdict
from pathlib import Path
import re
from typing import Any
import unicodedata

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import FileResponse
from pypdf import PdfReader

from backend.app.ai.ingestion import QualityGateError, ingest_directory
from backend.app.ai.rag_service import RAGService
from backend.app.ai.retriever import get_bm25_retriever
from backend.app.config import get_config
from backend.app.schemas.ai import (
    AIAskRequest,
    AIAskResponse,
    DocumentClauseSchema,
    RegulationClauseDetailResponse,
    RegulationsReloadResponse,
)
from backend.app.security import get_current_user, require_manager

router = APIRouter(tags=["AI RAG"])

_PART_SUFFIX_RE = re.compile(r"\s*\(Phần\s+\d+/\d+\)\s*$", re.IGNORECASE)
_PDF_PAGE_TEXT_CACHE: dict[tuple[str, float], list[str]] = {}


def _norm_for_match(text: str) -> str:
    s = unicodedata.normalize("NFC", text).lower()
    return re.sub(r"[^\w]+", " ", s, flags=re.UNICODE).strip()


def _extract_highlight_lines(title: str, clean_content: str) -> list[str]:
    """Tách danh sách các dòng văn bản sạch của điều khoản để highlight trực tiếp trên PDF/DOCX."""
    lines: list[str] = []
    base_title = _PART_SUFFIX_RE.sub("", title).strip()
    is_continuation = bool(re.search(r"\(Phần\s+[2-9]\d*/\d+\)\s*$", title))
    if base_title and not is_continuation:
        lines.append(base_title)

    for raw_ln in clean_content.splitlines():
        ln = raw_ln.strip()
        if ln:
            lines.append(ln)
    return lines


def _locate_pdf_pages(pdf_path: Path, highlight_lines: list[str]) -> list[int]:
    """Xác định các số trang (1-based) chứa nội dung điều khoản trong tệp PDF gốc."""
    cache_key = (str(pdf_path), pdf_path.stat().st_mtime)
    page_texts = _PDF_PAGE_TEXT_CACHE.get(cache_key)
    if page_texts is None:
        reader = PdfReader(str(pdf_path))
        page_texts = [_norm_for_match(pg.extract_text() or "") for pg in reader.pages]
        _PDF_PAGE_TEXT_CACHE[cache_key] = page_texts

    phrases: list[str] = []
    for ln in highlight_lines:
        n = _norm_for_match(ln)
        words = n.split()
        if len(words) >= 5:
            phrases.append(" ".join(words[:6]))
            if len(words) >= 12:
                phrases.append(" ".join(words[-6:]))
        elif len(words) >= 3 and len(n) >= 14:
            phrases.append(n)

    if not phrases:
        joined = _norm_for_match(" ".join(highlight_lines))
        if joined:
            phrases = [" ".join(joined.split()[:6])]

    scored: list[tuple[int, int]] = []
    for page_idx, ptext in enumerate(page_texts, start=1):
        hits = sum(1 for ph in phrases if ph in ptext)
        if hits > 0:
            scored.append((page_idx, hits))

    if not scored:
        return [1] if page_texts else []

    max_hits = max(h for _, h in scored)
    threshold = max(1, max_hits // 3)
    matched_pages = [pg for pg, h in scored if h >= threshold]
    return matched_pages or [scored[0][0]]


def get_rag_service() -> RAGService:
    """FastAPI Dependency trả về `RAGService` dùng Singleton `BM25Retriever` và `GeminiClient`."""
    return RAGService()


@router.post("/api/ai/ask", response_model=AIAskResponse)
def ask_regulations(
    payload: AIAskRequest,
    _current_user: dict[str, Any] = Depends(get_current_user),
    rag_service: RAGService = Depends(get_rag_service),
) -> AIAskResponse:
    """Hỏi đáp nội quy khu đô thị qua Guardrail 3 lớp + BM25 + `gemini-3.5-flash-lite`.

    Lưu ý: Tuyệt đối không truyền `_current_user` (PII) vào `rag_service.ask()`.
    """
    result = rag_service.ask(payload.question)
    return AIAskResponse(**asdict(result))


@router.get("/api/ai/regulations/clause/{code}", response_model=RegulationClauseDetailResponse)
def get_regulation_clause_detail(
    code: str,
    _current_user: dict[str, Any] = Depends(get_current_user),
) -> RegulationClauseDetailResponse:
    """Trả về toàn văn điều khoản `[Đ.x]` và toàn bộ ngữ cảnh tài liệu gốc chứa điều khoản đó."""
    retriever = get_bm25_retriever()
    found = retriever.get_clause_with_document(code)
    if found is None:
        raise HTTPException(
            status_code=404,
            detail={
                "error": {
                    "code": "CLAUSE_NOT_FOUND",
                    "message": f"Không tìm thấy điều khoản [{code}] trong kho nội quy hiện hành.",
                    "details": {"code": code},
                }
            },
        )

    target, doc_clauses = found
    src_file = target.source_file()
    raw_dir = (Path(get_config().regulations_path).parent / "raw").resolve()
    has_raw = False
    file_type = "other"
    target_pages: list[int] = []
    clean_body = target.clean_content()
    highlight_lines = _extract_highlight_lines(target.title, clean_body)

    if src_file:
        candidate = (raw_dir / src_file).resolve()
        has_raw = candidate.is_file() and candidate.parent == raw_dir
        suffix = candidate.suffix.lower()
        if suffix == ".pdf":
            file_type = "pdf"
            if has_raw:
                target_pages = _locate_pdf_pages(candidate, highlight_lines)
        elif suffix in (".docx", ".doc"):
            file_type = "docx"

    return RegulationClauseDetailResponse(
        code=target.code,
        title=target.title,
        source_file=src_file,
        file_type=file_type,
        has_raw_file=has_raw,
        target_pages=target_pages,
        highlight_lines=highlight_lines,
        clause_content=clean_body,
        document_clauses=[
            DocumentClauseSchema(
                code=c.code,
                title=c.title,
                content=c.clean_content(),
                is_target=(c.code == target.code),
            )
            for c in doc_clauses
        ],
    )


@router.get("/api/ai/regulations/raw/{filename}")
def download_raw_regulation_file(
    filename: str,
    _current_user: dict[str, Any] = Depends(get_current_user),
) -> FileResponse:
    """Cung cấp tệp văn bản gốc (.pdf / .docx) trong `backend/data/raw/` cho người dùng đối chiếu."""
    if "/" in filename or "\\" in filename or ".." in filename:
        raise HTTPException(
            status_code=400,
            detail={
                "error": {
                    "code": "INVALID_FILENAME",
                    "message": "Tên tệp không hợp lệ.",
                    "details": {},
                }
            },
        )

    raw_dir = (Path(get_config().regulations_path).parent / "raw").resolve()
    candidate = (raw_dir / filename).resolve()
    if not candidate.is_file() or candidate.parent != raw_dir:
        raise HTTPException(
            status_code=404,
            detail={
                "error": {
                    "code": "SOURCE_FILE_NOT_FOUND",
                    "message": "Không tìm thấy tệp tài liệu gốc tương ứng.",
                    "details": {"filename": filename},
                }
            },
        )

    suffix = candidate.suffix.lower()
    media_type = (
        "application/pdf"
        if suffix == ".pdf"
        else "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        if suffix == ".docx"
        else "application/octet-stream"
    )
    return FileResponse(path=candidate, filename=candidate.name, media_type=media_type)


@router.post("/api/manager/regulations/reload", response_model=RegulationsReloadResponse)
def reload_regulations(
    _manager: dict[str, Any] = Depends(require_manager),
) -> RegulationsReloadResponse:
    """Cho phép Ban quản lý chạy lại Ingestion Pipeline từ `backend/data/raw/` và Hot-Reload BM25."""
    config = get_config()
    output_path = Path(config.regulations_path)
    raw_dir = output_path.parent / "raw"
    backup_dir = output_path.parent / "backups"

    try:
        ingest_result = ingest_directory(
            raw_dir=raw_dir,
            output_path=output_path,
            backup_dir=backup_dir,
        )
        get_bm25_retriever().reload(output_path)
    except (FileNotFoundError, QualityGateError, ValueError) as exc:
        raise HTTPException(
            status_code=400,
            detail={
                "error": {
                    "code": "REGULATIONS_INGESTION_FAILED",
                    "message": str(exc),
                    "details": {},
                }
            },
        ) from exc

    return RegulationsReloadResponse(
        updated=ingest_result.updated,
        clauses_count=ingest_result.clauses_count,
        files_processed=list(ingest_result.files_processed),
        sha256=ingest_result.sha256,
        backup_path=ingest_result.backup_path,
    )
