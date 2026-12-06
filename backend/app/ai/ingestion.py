"""Offline & Event-Driven Ingestion Pipeline cho kho tri thức AI RAG (UC-11).

Luồng xử lý chuẩn theo thiết kế Project_1:
    Raw Docs (.pdf / .docx / .md / .txt)
        -> extract_text()        : Trích xuất văn bản (gồm cả bảng biểu trong .docx)
        -> clean_text()          : Chuẩn hóa Unicode NFC tiếng Việt, xóa rác/số trang
        -> split_into_clauses()  : Tách theo cấu trúc Điều khoản & chia nhỏ điều quá dài
        -> run_quality_gate()    : Kiểm duyệt bắt buộc (UTF-8/NFC, không trùng mã, độ dài)
        -> publish_regulations() : Idempotency (SHA-256) + Backup bản cũ + Atomic Write
"""

from __future__ import annotations

import hashlib
import os
import re
import shutil
import unicodedata
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from pathlib import Path

from backend.app.config import get_config

VN_TZ = timezone(timedelta(hours=7))

SUPPORTED_EXTENSIONS: frozenset[str] = frozenset({".pdf", ".docx", ".md", ".txt"})

# Khớp tiêu đề điều khoản: "## [Đ.1] ...", "## Điều 1. ...", "Điều 1: ...", "Điều 1 - ..."
_CLAUSE_HEADER_RE = re.compile(
    r"^(?:#{1,3}\s*)?(?:\[(Đ\.\d+)\]\s*|Điều\s+(\d+)\s*[\.\:\-\–]\s*)(.+)$",
    re.MULTILINE | re.IGNORECASE,
)

# Khớp số trang đứng riêng một dòng: "1", "Trang 2", "Trang 2/15", "Page 3 of 10", "- 4 -"
_PAGE_NUMBER_RE = re.compile(
    r"^\s*(?:[-\–]\s*\d+\s*[-\–]|(?:trang|page)\s*\d+(?:\s*(?:/|of)\s*\d+)?|\d{1,3})\s*$",
    re.IGNORECASE,
)

# Khớp đánh số khoản con để tách điều khoản quá dài một cách tự nhiên (1.1., 1., a), - )
_SUB_ITEM_RE = re.compile(r"^(?:\d+\.\d+\.|\d+\.|[a-z]\))\s+", re.IGNORECASE)

# Khớp mã điều khoản hợp lệ trong kho chuẩn hóa
_VALID_CODE_RE = re.compile(r"^Đ\.\d+$")


class QualityGateError(ValueError):
    """Ném ra khi dữ liệu sau khi parse/chunk không đạt tiêu chuẩn Quality Gate."""


@dataclass(frozen=True)
class RawClause:
    """Một điều khoản nội quy đã tách và chuẩn hóa, sẵn sàng xuất ra `regulations.md`."""

    code: str
    title: str
    content: str
    source: str


@dataclass(frozen=True)
class IngestionResult:
    """Kết quả tổng hợp sau một lần chạy Ingestion Pipeline."""

    clauses_count: int
    files_processed: tuple[str, ...]
    output_path: str
    sha256: str
    updated: bool
    backup_path: str | None = None


def extract_text(file_path: Path) -> str:
    """Trích xuất văn bản thuần từ file `.pdf`, `.docx`, `.md` hoặc `.txt`.

    Args:
        file_path: Đường dẫn tới tệp tài liệu gốc.

    Returns:
        Chuỗi văn bản thô trích xuất được.

    Raises:
        FileNotFoundError: Nếu tệp không tồn tại.
        ValueError: Nếu định dạng tệp không được hỗ trợ.
    """
    if not file_path.exists():
        raise FileNotFoundError(f"Không tìm thấy tệp tài liệu: {file_path}")

    ext = file_path.suffix.lower()
    if ext not in SUPPORTED_EXTENSIONS:
        raise ValueError(
            f"Định dạng '{ext}' không được hỗ trợ. Chỉ chấp nhận: {sorted(SUPPORTED_EXTENSIONS)}"
        )

    if ext in {".md", ".txt"}:
        return file_path.read_text(encoding="utf-8")

    if ext == ".pdf":
        from pypdf import PdfReader

        reader = PdfReader(str(file_path))
        pages_text = [(page.extract_text() or "") for page in reader.pages]
        return "\n\n".join(pages_text)

    # ext == ".docx"
    from docx import Document

    doc = Document(str(file_path))
    parts: list[str] = []
    for paragraph in doc.paragraphs:
        if paragraph.text.strip():
            parts.append(paragraph.text)

    # Trích xuất thêm bảng biểu (nếu có) theo dạng dòng đọc được để tránh mất biểu phí/quy định
    for table in doc.tables:
        for row in table.rows:
            cells = [cell.text.strip().replace("\n", " ") for cell in row.cells]
            non_empty = [c for c in cells if c]
            if non_empty:
                parts.append("- " + " | ".join(non_empty))

    return "\n".join(parts)


def clean_text(raw_text: str) -> str:
    """Làm sạch văn bản thô và chuẩn hóa Unicode NFC tiếng Việt.

    - Chuyển toàn bộ chuỗi sang dạng Unicode NFC (tránh lỗi NFD từ PDF cũ làm lệch BM25).
    - Loại bỏ ký tự điều khiển vô hình, chuẩn hóa xuống dòng `\n`, xóa số trang đứng lẻ.
    - Chuẩn hóa ký tự đầu dòng (`○`, `•`, `▪`) về `- ` và gom dòng trống thừa.
    """
    # 1. Bắt buộc chuẩn hóa Unicode NFC
    text = unicodedata.normalize("NFC", raw_text)

    # 2. Chuẩn hóa xuống dòng và loại bỏ BOM / zero-width chars
    text = text.replace("\r\n", "\n").replace("\r", "\n")
    text = re.sub(r"[\ufeff\u200b\u200c\u200d\xa0]", " ", text)

    cleaned_lines: list[str] = []
    for line in text.split("\n"):
        stripped = line.strip()
        if not stripped:
            cleaned_lines.append("")
            continue

        # Bỏ dòng chỉ chứa số trang hoặc đường kẻ ngang Markdown
        if _PAGE_NUMBER_RE.match(stripped) or re.fullmatch(r"[-_=*]{3,}", stripped):
            continue

        # Chuẩn hóa ký tự bullet đặc biệt từ Word/PDF
        stripped = re.sub(r"^[○•▪●◦]\s*", "- ", stripped)
        # Xóa dấu ** thừa từ Markdown chuyển sang PDF nhưng giữ nội dung
        stripped = stripped.replace("**", "")
        # Gom nhiều khoảng trắng liên tiếp thành 1 khoảng trắng
        stripped = re.sub(r"[ \t]{2,}", " ", stripped)
        cleaned_lines.append(stripped)

    result = "\n".join(cleaned_lines)
    # Tối đa 2 dấu xuống dòng liên tiếp
    result = re.sub(r"\n{3,}", "\n\n", result)
    return result.strip()


def _split_long_content(content: str, max_chars: int) -> list[str]:
    """Chia nội dung một điều khoản quá dài thành nhiều phần sạch theo ranh giới khoản/đoạn."""
    if len(content) <= max_chars:
        return [content]

    # Tách theo các khối tự nhiên (dòng bắt đầu bằng mục con hoặc đoạn trống)
    blocks: list[str] = []
    current_lines: list[str] = []

    for line in content.split("\n"):
        is_new_item = bool(_SUB_ITEM_RE.match(line)) or line == ""
        if is_new_item and current_lines:
            block_text = "\n".join(current_lines).strip()
            if block_text:
                blocks.append(block_text)
            current_lines = []
        if line != "":
            current_lines.append(line)

    if current_lines:
        block_text = "\n".join(current_lines).strip()
        if block_text:
            blocks.append(block_text)

    # Gom các khối lại sao cho mỗi phần <= max_chars
    chunks: list[str] = []
    buffer: list[str] = []
    buffer_len = 0

    for block in blocks:
        # Nếu bản thân 1 khối duy nhất vẫn dài hơn max_chars, cắt theo câu
        if len(block) > max_chars:
            if buffer:
                chunks.append("\n".join(buffer).strip())
                buffer = []
                buffer_len = 0
            sentences = re.split(r"(?<=[\.\!\?])\s+", block)
            sub_buf: list[str] = []
            sub_len = 0
            for sent in sentences:
                if sub_len + len(sent) + 1 > max_chars and sub_buf:
                    chunks.append(" ".join(sub_buf).strip())
                    sub_buf = [sent]
                    sub_len = len(sent)
                else:
                    sub_buf.append(sent)
                    sub_len += len(sent) + 1
            if sub_buf:
                chunks.append(" ".join(sub_buf).strip())
            continue

        if buffer_len + len(block) + 1 > max_chars and buffer:
            chunks.append("\n".join(buffer).strip())
            buffer = [block]
            buffer_len = len(block)
        else:
            buffer.append(block)
            buffer_len += len(block) + 1

    if buffer:
        chunks.append("\n".join(buffer).strip())

    return [c for c in chunks if c]


def split_into_clauses(
    text: str,
    source_name: str,
    start_index: int = 1,
    max_clause_chars: int = 2400,
) -> list[RawClause]:
    """Tách văn bản đã làm sạch thành danh sách `RawClause` với mã `[Đ.x]` tăng dần.

    - Tự động nhận diện tiêu đề `Điều N.` / `Điều N:` / `## [Đ.x]`.
    - Nếu văn bản không có mục `Điều`, coi toàn bộ văn bản là 1 điều khoản (có tự động
      chia nhỏ nếu vượt `max_clause_chars`).
    - Nếu 1 điều khoản dài hơn `max_clause_chars`, tự động tách thành `(Phần 1)`, `(Phần 2)`...
    """
    cleaned = clean_text(text)
    if not cleaned:
        return []

    matches = list(_CLAUSE_HEADER_RE.finditer(cleaned))
    raw_sections: list[tuple[str, str]] = []

    if not matches:
        # Fallback: lấy tên file làm tiêu đề chung
        fallback_title = Path(source_name).stem.lstrip("_").strip()
        raw_sections.append((fallback_title, cleaned))
    else:
        for idx, match in enumerate(matches):
            title = match.group(3).strip().rstrip(".:-")
            body_start = match.end()
            body_end = matches[idx + 1].start() if idx + 1 < len(matches) else len(cleaned)
            body = cleaned[body_start:body_end].strip()

            # Xử lý trường hợp tiêu đề trong PDF bị ngắt dòng sang dòng đầu của body
            if body and not _SUB_ITEM_RE.match(body) and not body.startswith("-"):
                first_nl = body.find("\n")
                if 0 < first_nl <= 70:
                    first_line = body[:first_nl].strip()
                    if first_line and not first_line.endswith(".") and first_line[0].islower():
                        title = f"{title} {first_line}".strip()
                        body = body[first_nl + 1 :].strip()

            if body:
                raw_sections.append((title, body))

    clauses: list[RawClause] = []
    next_idx = start_index

    for title, body in raw_sections:
        # Bỏ qua mục quá ngắn (ví dụ dòng mục lục bị khớp nhầm)
        if len(body) < 30:
            continue

        parts = _split_long_content(body, max_chars=max_clause_chars)
        total_parts = len(parts)
        for part_no, part_body in enumerate(parts, start=1):
            part_title = f"{title} (Phần {part_no}/{total_parts})" if total_parts > 1 else title
            clauses.append(
                RawClause(
                    code=f"Đ.{next_idx}",
                    title=unicodedata.normalize("NFC", part_title),
                    content=unicodedata.normalize("NFC", part_body),
                    source=unicodedata.normalize("NFC", source_name),
                )
            )
            next_idx += 1

    return clauses


def run_quality_gate(
    clauses: list[RawClause],
    min_chars: int = 30,
    max_chars: int = 3000,
) -> None:
    """Quality Gate kiểm duyệt bắt buộc trước khi ghi ra `regulations.md`.

    Kiểm tra:
    1. Kho tri thức không được rỗng.
    2. Mã điều khoản đúng chuẩn `Đ.<số>` và không trùng lặp.
    3. Tiêu đề không rỗng, nội dung nằm trong ngưỡng `[min_chars, max_chars]`.
    4. Toàn bộ tiêu đề & nội dung đều đạt chuẩn Unicode NFC.

    Raises:
        QualityGateError: Nếu phát hiện bất kỳ lỗi nào.
    """
    errors: list[str] = []

    if not clauses:
        raise QualityGateError("Quality Gate FAILED: Không trích xuất được điều khoản nào.")

    seen_codes: set[str] = set()
    for clause in clauses:
        if not _VALID_CODE_RE.match(clause.code):
            errors.append(f"Mã điều khoản không hợp lệ: '{clause.code}'")
        if clause.code in seen_codes:
            errors.append(f"Trùng lặp mã điều khoản: '{clause.code}'")
        seen_codes.add(clause.code)

        if not clause.title.strip():
            errors.append(f"[{clause.code}] Tiêu đề bị rỗng.")

        content_len = len(clause.content.strip())
        if content_len < min_chars:
            errors.append(
                f"[{clause.code}] Nội dung quá ngắn ({content_len} < {min_chars} ký tự) "
                f"— nguồn: {clause.source}"
            )
        if content_len > max_chars:
            errors.append(
                f"[{clause.code}] Nội dung quá dài ({content_len} > {max_chars} ký tự) "
                f"— nguồn: {clause.source}"
            )

        if not unicodedata.is_normalized("NFC", clause.title) or not unicodedata.is_normalized(
            "NFC", clause.content
        ):
            errors.append(f"[{clause.code}] Chưa chuẩn hóa Unicode NFC.")

    if errors:
        summary = "\n- ".join(errors[:15])
        raise QualityGateError(
            f"Quality Gate FAILED ({len(errors)} lỗi):\n- {summary}"
        )


def format_regulations_markdown(clauses: list[RawClause]) -> str:
    """Kết xuất danh sách `RawClause` thành nội dung Markdown chuẩn `## [Đ.x] ...`."""
    lines: list[str] = [
        "# SỔ TAY NỘI QUY & TRI THỨC CƯ DÂN KHU ĐÔ THỊ VINHOMES OCEAN PARK 1",
        "*(Tệp được tổng hợp tự động bởi Ingestion Pipeline — chuẩn hóa Unicode NFC cho AI RAG)*",
        "",
    ]
    for clause in clauses:
        lines.append(f"## [{clause.code}] {clause.title}")
        lines.append(f"*(Nguồn: {clause.source})*")
        lines.append(clause.content)
        lines.append("")

    return unicodedata.normalize("NFC", "\n".join(lines).rstrip() + "\n")


def compute_sha256(text: str) -> str:
    """Tính mã băm SHA-256 của chuỗi UTF-8 để đảm bảo Idempotency."""
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def publish_regulations(
    clauses: list[RawClause],
    output_path: Path,
    backup_dir: Path | None = None,
) -> tuple[bool, str, str | None]:
    """Chạy Quality Gate và xuất `regulations.md` theo cơ chế Idempotent + Backup + Atomic Write.

    Returns:
        Tuple `(updated, new_sha256, backup_path_str)`:
        - `updated`: `False` nếu nội dung mới có SHA-256 giống hệt tệp hiện tại.
        - `new_sha256`: Mã băm SHA-256 của nội dung chuẩn hóa.
        - `backup_path_str`: Đường dẫn bản sao lưu cũ (nếu có).
    """
    run_quality_gate(clauses)
    markdown = format_regulations_markdown(clauses)
    new_hash = compute_sha256(markdown)

    output_path.parent.mkdir(parents=True, exist_ok=True)

    # Idempotency check: nội dung không đổi -> không ghi đè
    if output_path.exists():
        current_text = output_path.read_text(encoding="utf-8")
        if compute_sha256(current_text) == new_hash:
            return False, new_hash, None

    # Sao lưu bản cũ trước khi ghi đè để dễ Rollback
    backup_path_str: str | None = None
    if output_path.exists():
        resolved_backup_dir = backup_dir or (output_path.parent / "backups")
        resolved_backup_dir.mkdir(parents=True, exist_ok=True)
        stamp = datetime.now(VN_TZ).strftime("%Y%m%d_%H%M%S")
        backup_file = resolved_backup_dir / f"regulations_{stamp}.md"
        shutil.copy2(output_path, backup_file)
        backup_path_str = str(backup_file.resolve())

    # Atomic Write: ghi tệp tạm rồi tráo nguyên tử bằng os.replace
    tmp_path = output_path.with_suffix(".md.tmp")
    tmp_path.write_text(markdown, encoding="utf-8")
    os.replace(tmp_path, output_path)

    return True, new_hash, backup_path_str


def ingest_directory(
    raw_dir: Path,
    output_path: Path,
    backup_dir: Path | None = None,
    max_clause_chars: int = 2400,
) -> IngestionResult:
    """Quét toàn bộ tài liệu hợp lệ trong `raw_dir`, chuẩn hóa và xuất ra `output_path`."""
    if not raw_dir.exists() or not raw_dir.is_dir():
        raise FileNotFoundError(f"Thư mục tài liệu gốc không tồn tại: {raw_dir}")

    raw_files = sorted(
        f for f in raw_dir.iterdir() if f.is_file() and f.suffix.lower() in SUPPORTED_EXTENSIONS
    )
    if not raw_files:
        raise QualityGateError(f"Không có tệp hợp lệ nào trong thư mục: {raw_dir}")

    all_clauses: list[RawClause] = []
    processed_names: list[str] = []
    next_index = 1

    for file_path in raw_files:
        raw_text = extract_text(file_path)
        file_clauses = split_into_clauses(
            raw_text,
            source_name=file_path.name,
            start_index=next_index,
            max_clause_chars=max_clause_chars,
        )
        if file_clauses:
            all_clauses.extend(file_clauses)
            processed_names.append(file_path.name)
            next_index += len(file_clauses)

    updated, sha256_hash, backup_path = publish_regulations(
        clauses=all_clauses,
        output_path=output_path,
        backup_dir=backup_dir,
    )

    return IngestionResult(
        clauses_count=len(all_clauses),
        files_processed=tuple(processed_names),
        output_path=str(output_path.resolve()),
        sha256=sha256_hash,
        updated=updated,
        backup_path=backup_path,
    )


def main() -> None:
    """Điểm chạy CLI: `python -m backend.app.ai.ingestion`."""
    config = get_config()
    output_path = Path(config.regulations_path)
    raw_dir = output_path.parent / "raw"
    backup_dir = output_path.parent / "backups"

    result = ingest_directory(raw_dir=raw_dir, output_path=output_path, backup_dir=backup_dir)
    status = "ĐÃ CẬP NHẬT" if result.updated else "KHÔNG ĐỔI (Idempotent)"
    print(f"[Ingestion] Trạng thái : {status}")
    print(f"[Ingestion] Số tệp     : {len(result.files_processed)}")
    print(f"[Ingestion] Số điều    : {result.clauses_count} điều khoản [Đ.1..Đ.{result.clauses_count}]")
    print(f"[Ingestion] Đầu ra     : {result.output_path}")
    print(f"[Ingestion] SHA-256    : {result.sha256[:16]}...")
    if result.backup_path:
        print(f"[Ingestion] Bản backup : {result.backup_path}")


if __name__ == "__main__":
    main()
