"""Unit tests & Offline Retrieval Eval (Hit Rate@3, MRR) cho Giai đoạn 2 Chặng 5 (`BM25Retriever`)."""

from __future__ import annotations

import unicodedata
from pathlib import Path

import pytest

from backend.app.ai.retriever import BM25Retriever, Clause, tokenize_vi


# --- 1. Unit tests cho Clause & Tokenizer ---


def test_clause_value_object_invariants_and_formatting() -> None:
    clause = Clause(
        code="Đ.1",
        title="Giờ thi công sửa chữa",
        content="*(Nguồn: test.pdf)*\nThời gian cho phép thi công từ 08:00 đến 12:00.",
    )
    assert clause.format_citation() == "[Đ.1] Giờ thi công sửa chữa"
    assert "Nguồn:" not in clause.excerpt()
    assert clause.excerpt().startswith("Thời gian cho phép")

    with pytest.raises(ValueError, match="không hợp lệ"):
        Clause(code="INVALID", title="Tiêu đề", content="Nội dung")

    with pytest.raises(ValueError, match="không được rỗng"):
        Clause(code="Đ.2", title="   ", content="Nội dung")


def test_tokenize_vi_normalizes_nfc_and_preserves_negation() -> None:
    nfd_query = unicodedata.normalize("NFD", "Chủ nhật không được khoan tường phải không?")
    tokens = tokenize_vi(nfd_query)
    assert "không" in tokens
    assert "khoan" in tokens
    assert "tường" in tokens
    assert "nhật" in tokens

    ascii_tokens = tokenize_vi("gio thi cong sua chua", strip_accents=True)
    assert ascii_tokens == ["gio", "thi", "cong", "sua", "chua"]


# --- 2. Unit tests cho Hot-Reload & Atomic Swap ---


def test_bm25_retriever_hot_reload_and_sha256_idempotency(tmp_path: Path) -> None:
    reg_file = tmp_path / "regulations.md"
    reg_file.write_text(
        "## [Đ.1] Giờ thi công\nThi công từ 08:00 đến 12:00.\n\n"
        "## [Đ.2] Thú cưng\nCấm mang chó mèo vào vườn nướng BBQ.\n",
        encoding="utf-8",
    )

    retriever = BM25Retriever(regulations_path=reg_file)
    assert len(retriever.clauses) == 2

    # Tệp chưa đổi -> reload trả False (Idempotent)
    assert retriever.reload() is False

    # BQL bổ sung điều khoản mới [Đ.3] -> reload trả True và tìm thấy ngay lập tức
    reg_file.write_text(
        "## [Đ.1] Giờ thi công\nThi công từ 08:00 đến 12:00.\n\n"
        "## [Đ.2] Thú cưng\nCấm mang chó mèo vào vườn nướng BBQ.\n\n"
        "## [Đ.3] Phí sạc xe điện\nSạc xe máy điện tại trạm sạc tầng hầm B1.\n",
        encoding="utf-8",
    )
    assert retriever.reload() is True
    assert len(retriever.clauses) == 3

    results = retriever.retrieve("trạm sạc xe máy điện tầng hầm", top_k=3)
    assert results
    assert results[0][0].code == "Đ.3"


# --- 3. Offline Retrieval Eval: Hit Rate@3 & MRR trên kho 84 điều khoản ---


def _hit_rate_at_k(retrieved_codes: list[str], gold_codes: set[str], k: int = 3) -> float:
    return 1.0 if any(code in gold_codes for code in retrieved_codes[:k]) else 0.0


def _mrr(retrieved_codes: list[str], gold_codes: set[str]) -> float:
    for rank, code in enumerate(retrieved_codes, start=1):
        if code in gold_codes:
            return 1.0 / rank
    return 0.0


def test_offline_retrieval_eval_golden_set_hit_rate_and_mrr() -> None:
    """Đánh giá tầng Retriever trước Generation (deterministic, không gọi LLM)."""
    retriever = BM25Retriever()
    assert len(retriever.clauses) >= 50

    # 10 câu hỏi kiểm thử gồm trọn bộ Golden Set TC-11.1.1-1..6 + biểu phí/hotline/thủ tục/không dấu
    golden_eval_set: list[tuple[str, set[str]]] = [
        (
            "Giờ thi công sửa chữa căn hộ từ thứ Hai đến thứ Sáu được quy định như thế nào?",
            {"Đ.63"},
        ),
        (
            "Chủ nhật tôi khoan tường lắp kệ trong căn hộ có được không?",
            {"Đ.63"},
        ),
        (
            "Khi chuyển vật liệu xây dựng lên căn hộ thì đi thang máy nào?",
            {"Đ.65", "Đ.82"},
        ),
        (
            "Tôi có được mang chó mèo vào khu vườn nướng BBQ hoặc bể bơi không?",
            {"Đ.75"},
        ),
        (
            "Tốc độ tối đa trong hầm gửi xe là bao nhiêu và mất thẻ cư dân thì làm gì?",
            {"Đ.71", "Đ.73"},
        ),
        (
            "Cư dân tòa Sapphire 2 có được sử dụng bể bơi nội khu Ngọc Trai không?",
            {"Đ.77"},
        ),
        (
            "Phí gửi xe ô tô và xe máy hàng tháng là bao nhiêu tiền?",
            {"Đ.31"},
        ),
        (
            "Số điện thoại tổng đài hotline Ban Quản Lý 24/7 là gì?",
            {"Đ.36"},
        ),
        (
            "Làm lại thẻ cư dân bị mất hết bao nhiêu tiền và mất mấy ngày?",
            {"Đ.32", "Đ.39", "Đ.73"},
        ),
        (
            "gio thi cong sua chua can ho",
            {"Đ.63"},
        ),
    ]

    hit_scores: list[float] = []
    mrr_scores: list[float] = []

    for query, gold_codes in golden_eval_set:
        results = retriever.retrieve(query, top_k=3)
        assert results, f"Không tìm thấy kết quả nào cho câu hỏi: {query}"
        assert results[0][1] >= 3.5, (
            f"Điểm top-1 quá thấp ({results[0][1]:.2f} < 3.5) cho câu hỏi trong phạm vi: {query}"
        )
        retrieved_codes = [clause.code for clause, _ in results]
        hit_scores.append(_hit_rate_at_k(retrieved_codes, gold_codes, k=3))
        mrr_scores.append(_mrr(retrieved_codes, gold_codes))

    avg_hit_rate_3 = sum(hit_scores) / len(hit_scores)
    avg_mrr = sum(mrr_scores) / len(mrr_scores)

    assert avg_hit_rate_3 == 1.0, f"Hit Rate@3 kỳ vọng 1.0, thực tế {avg_hit_rate_3:.2f}"
    assert avg_mrr >= 0.90, f"MRR kỳ vọng >= 0.90, thực tế {avg_mrr:.2f}"


def test_offline_retrieval_eval_out_of_scope_separation() -> None:
    """Đảm bảo mọi câu hỏi ngoài phạm vi đều có điểm BM25 < ngưỡng 3.5 (không gọi Gemini)."""
    retriever = BM25Retriever()
    out_of_scope_queries = [
        "Giá cổ phiếu và thời tiết Hà Nội hôm nay thế nào?",
        "Cách nấu phở bò Nam Định ngon tại nhà",
        "Đội tuyển bóng đá nào vô địch World Cup gần nhất?",
        "Giá vàng SJC hôm nay tăng hay giảm?",
    ]

    for query in out_of_scope_queries:
        results = retriever.retrieve(query, top_k=3)
        max_score = results[0][1] if results else 0.0
        assert max_score < 3.5, (
            f"Câu ngoài phạm vi '{query}' vượt ngưỡng 3.5 (score={max_score:.2f}, top={results[0][0].code})"
        )
