"""Pydantic schemas cho nhóm API AI RAG Hỏi đáp Nội quy (`UC-11` — `/api/ai/ask`)."""

from __future__ import annotations

from pydantic import BaseModel, Field, field_validator


class AIAskRequest(BaseModel):
    """Request body cho `POST /api/ai/ask`.

    - Chuỗi rỗng hoặc chỉ toàn khoảng trắng bị Pydantic từ chối bằng HTTP `422 VALIDATION_ERROR`.
    - Chuỗi quá ngắn (`< 3` ký tự) hoặc quá dài (`> 500` ký tự) được chuyển xuống Lớp 1
      `Guardrail.validate_input()` để xử lý đồng nhất (`blocked = true`, 0 LLM call).
    """

    question: str = Field(..., min_length=1, description="Câu hỏi về nội quy khu đô thị")

    @field_validator("question")
    @classmethod
    def _reject_blank(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("Câu hỏi không được để trống.")
        return value


class AICitationSchema(BaseModel):
    """Một điều khoản trích dẫn trả về trong `citations[]`."""

    code: str
    title: str
    excerpt: str
    source_file: str | None = None


class DocumentClauseSchema(BaseModel):
    """Một điều khoản nằm trong ngữ cảnh tài liệu gốc khi xem chi tiết trích dẫn."""

    code: str
    title: str
    content: str
    is_target: bool = False


class RegulationClauseDetailResponse(BaseModel):
    """Chi tiết điều khoản và thông tin neo đối chiếu trên tệp tài liệu gốc (.pdf / .docx)."""

    code: str
    title: str
    source_file: str | None = None
    file_type: str = "other"
    has_raw_file: bool = False
    target_pages: list[int] = Field(default_factory=list)
    highlight_lines: list[str] = Field(default_factory=list)
    clause_content: str
    document_clauses: list[DocumentClauseSchema] = Field(default_factory=list)


class AIAskResponse(BaseModel):
    """Response chuẩn cho `POST /api/ai/ask` khớp `04-hop-dong-api.md`."""

    answer: str
    citations: list[AICitationSchema] = Field(default_factory=list)
    blocked: bool = False
    out_of_scope: bool = False
    fallback: bool = False
    model: str | None = None


class RegulationsReloadResponse(BaseModel):
    """Response cho API Ban quản lý tái nạp kho nội quy (`POST /api/manager/regulations/reload`)."""

    updated: bool
    clauses_count: int
    files_processed: list[str]
    sha256: str
    backup_path: str | None = None
