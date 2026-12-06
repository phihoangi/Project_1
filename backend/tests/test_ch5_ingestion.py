"""Unit tests cho Giai đoạn 1 Chặng 5 — Offline Ingestion Pipeline (`backend/app/ai/ingestion.py`)."""

from __future__ import annotations

import unicodedata
from pathlib import Path

import pytest

from backend.app.ai.ingestion import (
    QualityGateError,
    RawClause,
    clean_text,
    ingest_directory,
    publish_regulations,
    run_quality_gate,
    split_into_clauses,
)
from backend.app.config import get_config


def test_clean_text_normalizes_unicode_nfc_and_strips_page_numbers() -> None:
    # Tạo chuỗi tiếng Việt dạng tổ hợp (NFD) giống PDF cũ
    nfd_text = unicodedata.normalize("NFD", "Quy định giờ thi công căn hộ\nTrang 1/10\n• Không gây ồn\n3\n")
    assert not unicodedata.is_normalized("NFC", nfd_text)

    cleaned = clean_text(nfd_text)
    assert unicodedata.is_normalized("NFC", cleaned)
    assert "Trang 1/10" not in cleaned
    assert "\n3\n" not in cleaned
    assert "- Không gây ồn" in cleaned


def test_split_into_clauses_handles_multiple_header_formats_and_long_clauses() -> None:
    long_items = "\n".join(
        f"1.{i}. Quy định chi tiết số {i} về an toàn thi công và bảo vệ kết cấu công trình."
        for i in range(1, 20)
    )
    sample = (
        "Điều 1. Giờ thi công sửa chữa\n"
        "Thời gian thi công từ 08:00 đến 12:00 và từ 13:30 đến 17:30 từ Thứ 2 đến Thứ 6.\n\n"
        f"Điều 2: Quy định chi tiết dài\n{long_items}\n"
    )

    clauses = split_into_clauses(sample, source_name="demo.pdf", start_index=1, max_clause_chars=400)
    assert len(clauses) >= 3
    assert clauses[0].code == "Đ.1"
    assert clauses[0].title == "Giờ thi công sửa chữa"
    assert all(len(c.content) <= 400 for c in clauses)
    assert any("(Phần 1/" in c.title for c in clauses[1:])


def test_quality_gate_rejects_invalid_data() -> None:
    with pytest.raises(QualityGateError, match="Không trích xuất"):
        run_quality_gate([])

    # Trùng mã Đ.1
    dup_clauses = [
        RawClause(code="Đ.1", title="Điều A", content="Nội dung đủ dài trên ba mươi ký tự hợp lệ.", source="a.pdf"),
        RawClause(code="Đ.1", title="Điều B", content="Nội dung thứ hai cũng đủ dài trên ba mươi ký tự.", source="b.pdf"),
    ]
    with pytest.raises(QualityGateError, match="Trùng lặp mã"):
        run_quality_gate(dup_clauses)

    # Quá ngắn
    short_clauses = [
        RawClause(code="Đ.1", title="Ngắn", content="Quá ngắn", source="a.pdf"),
    ]
    with pytest.raises(QualityGateError, match="quá ngắn"):
        run_quality_gate(short_clauses)

    # Không phải NFC
    nfd_title = unicodedata.normalize("NFD", "Quy định tiếng ồn")
    non_nfc = [
        RawClause(
            code="Đ.1",
            title=nfd_title,
            content="Nội dung hợp lệ dài hơn ba mươi ký tự để vượt kiểm tra độ dài.",
            source="a.pdf",
        ),
    ]
    with pytest.raises(QualityGateError, match="Unicode NFC"):
        run_quality_gate(non_nfc)


def test_publish_regulations_is_idempotent_and_creates_backup_on_change(tmp_path: Path) -> None:
    out_file = tmp_path / "regulations.md"
    backup_dir = tmp_path / "backups"

    clauses_v1 = [
        RawClause(
            code="Đ.1",
            title="Giờ thi công",
            content="Thời gian thi công từ 08:00 đến 12:00 và từ 13:30 đến 17:30 (Thứ 2 - Thứ 6).",
            source="v1.md",
        )
    ]

    updated_1, hash_1, backup_1 = publish_regulations(clauses_v1, out_file, backup_dir)
    assert updated_1 is True
    assert backup_1 is None
    assert out_file.exists()

    # Chạy lại đúng dữ liệu cũ -> Idempotent (updated=False)
    updated_2, hash_2, backup_2 = publish_regulations(clauses_v1, out_file, backup_dir)
    assert updated_2 is False
    assert hash_2 == hash_1
    assert backup_2 is None

    # Cập nhật nội dung mới -> tạo bản backup và ghi nguyên tử bản mới
    clauses_v2 = [
        RawClause(
            code="Đ.1",
            title="Giờ thi công (Cập nhật)",
            content="Cấm tuyệt đối khoan cắt gây ồn vào Thứ 7, Chủ nhật và ngày lễ theo quy định.",
            source="v2.md",
        )
    ]
    updated_3, hash_3, backup_3 = publish_regulations(clauses_v2, out_file, backup_dir)
    assert updated_3 is True
    assert hash_3 != hash_1
    assert backup_3 is not None and Path(backup_3).exists()
    assert "Cập nhật" in out_file.read_text(encoding="utf-8")


def test_ingest_real_raw_directory_end_to_end(tmp_path: Path) -> None:
    raw_dir = Path(get_config().regulations_path).parent / "raw"
    out_file = tmp_path / "regulations.md"
    backup_dir = tmp_path / "backups"

    result = ingest_directory(raw_dir=raw_dir, output_path=out_file, backup_dir=backup_dir)
    assert len(result.files_processed) == 14
    assert result.clauses_count >= 50
    assert result.updated is True

    content = out_file.read_text(encoding="utf-8")
    assert unicodedata.is_normalized("NFC", content)
    assert "## [Đ.1]" in content

    # Lần chạy thứ 2 trên cùng raw_dir -> idempotent
    result_2 = ingest_directory(raw_dir=raw_dir, output_path=out_file, backup_dir=backup_dir)
    assert result_2.updated is False
    assert result_2.sha256 == result.sha256
