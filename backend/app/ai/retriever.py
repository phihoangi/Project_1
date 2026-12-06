"""Tầng truy xuất ngữ cảnh (Retrieval) cho AI RAG (`UC-11`) theo mẫu Strategy + Singleton.

Bao gồm:
- `Clause` (Value Object): đại diện 1 điều khoản `[Đ.x]` trong `data/regulations.md`.
- `BaseRetriever` (`<<interface>>`): giao diện chuẩn (OCP/LSP/DIP) để dễ hoán đổi BM25 / Hybrid / Vector.
- `BM25Retriever`: lập chỉ mục `BM25Okapi` tiếng Việt (chuẩn hóa Unicode NFC, hỗ trợ gõ không dấu,
  ưu tiên khớp tiêu đề) kèm cơ chế **Hot-Reload + Atomic Swap** an toàn đa luồng (`RLock`).
"""

from __future__ import annotations

import hashlib
import re
import threading
import unicodedata
from abc import ABC, abstractmethod
from dataclasses import dataclass
from pathlib import Path
from typing import ClassVar

from rank_bm25 import BM25Okapi

from backend.app.config import get_config

# Khớp tiêu đề chuẩn trong `regulations.md`: "## [Đ.1] Quy định giờ thi công..."
_SECTION_HEADER_RE = re.compile(r"^## \[(Đ\.\d+)\]\s*(.+)$", re.MULTILINE)
_VALID_CODE_RE = re.compile(r"^Đ\.\d+$")
_SOURCE_LINE_RE = re.compile(r"^\*\(Nguồn:.*\)\*\s*\n?", re.MULTILINE)
_SOURCE_EXTRACT_RE = re.compile(r"^\*\(Nguồn:\s*(.+?)\)\*", re.MULTILINE)
_TOKEN_RE = re.compile(r"[^\W_]+", re.UNICODE)

# Stopwords tiếng Việt cơ bản (chủ ý GIỮ LẠI từ phủ định như 'không', 'cấm' vì mang nghĩa quy định)
_VI_STOPWORDS: frozenset[str] = frozenset(
    {
        "và",
        "của",
        "là",
        "có",
        "các",
        "những",
        "một",
        "được",
        "cho",
        "với",
        "trong",
        "để",
        "tại",
        "theo",
        "về",
        "khi",
        "này",
        "đó",
        "thì",
        "mà",
        "như",
        "vào",
        "ra",
        "nào",
        "gì",
        "thế",
        "sao",
        "nhé",
        "ạ",
        "ơi",
        "tôi",
        "mình",
        "em",
        "anh",
        "chị",
        "bạn",
        "hãy",
        "vui",
        "lòng",
        "xin",
        "hỏi",
        "rằng",
        "hay",
        "hoặc",
        "cũng",
        "đã",
        "đang",
        "sẽ",
        "từ",
        "đến",
        "tới",
        "trên",
        "dưới",
        "còn",
        "nếu",
        "thì",
        "bằng",
        "vì",
        "do",
        "nên",
        "nhưng",
        "tuy",
        "vậy",
        "nhiều",
        "ít",
        "rất",
        "quá",
        "lắm",
        "ở",
        "đi",
        "lại",
        "làm",
        "cần",
        "phải",
    }
)


# Stopwords cho chế độ không dấu (tránh các âm tiết dễ đụng từ chuyên ngành như 'thi' trong 'thi cong')
_VI_ASCII_STOPWORDS: frozenset[str] = frozenset(
    {
        "va",
        "cua",
        "la",
        "cac",
        "nhung",
        "mot",
        "duoc",
        "cho",
        "voi",
        "trong",
        "de",
        "tai",
        "theo",
        "ve",
        "khi",
        "nay",
        "ma",
        "nhu",
        "vao",
        "nao",
        "the",
        "sao",
        "nhe",
        "toi",
        "minh",
        "anh",
        "chi",
        "ban",
        "hay",
        "vui",
        "long",
        "xin",
        "hoi",
        "rang",
        "hoac",
        "cung",
        "dang",
        "den",
        "toi",
        "tren",
        "duoi",
        "neu",
        "bang",
        "nen",
        "nhung",
        "tuy",
        "vay",
        "nhieu",
        "rat",
        "qua",
        "lam",
        "can",
        "phai",
    }
)


def _strip_accents(text: str) -> str:
    """Bỏ dấu tiếng Việt để hỗ trợ so khớp khi người dùng gõ không dấu."""
    text = text.replace("đ", "d").replace("Đ", "D")
    nfd = unicodedata.normalize("NFD", text)
    return "".join(ch for ch in nfd if unicodedata.category(ch) != "Mn")


def _has_vi_diacritics(text: str) -> bool:
    """Kiểm tra chuỗi có chứa dấu tiếng Việt hay không."""
    return _strip_accents(text.lower()) != text.lower()


def tokenize_vi(text: str, strip_accents: bool = False) -> list[str]:
    """Chuẩn hóa Unicode NFC, tách từ tiếng Việt và lọc stopword cơ bản.

    Args:
        text: Văn bản đầu vào.
        strip_accents: Nếu `True`, bỏ dấu tiếng Việt (chỉ dùng cho chỉ mục dự phòng khi
            người dùng gõ hoàn toàn không dấu).
    """
    normalized = unicodedata.normalize("NFC", text).lower()
    if strip_accents:
        normalized = _strip_accents(normalized)

    raw_tokens = _TOKEN_RE.findall(normalized)
    stopwords = _VI_ASCII_STOPWORDS if strip_accents else _VI_STOPWORDS

    tokens: list[str] = []
    for tok in raw_tokens:
        if len(tok) < 2 and not tok.isdigit():
            continue
        if tok in stopwords:
            continue
        tokens.append(tok)
    return tokens


@dataclass(frozen=True)
class Clause:
    """Value Object đại diện 1 điều khoản nội quy trong `data/regulations.md`."""

    code: str
    title: str
    content: str

    def __post_init__(self) -> None:
        if not self.code or not _VALID_CODE_RE.match(self.code):
            raise ValueError(f"Mã điều khoản không hợp lệ: '{self.code}' (yêu cầu dạng 'Đ.<số>')")
        if not self.title.strip():
            raise ValueError(f"Tiêu đề điều khoản [{self.code}] không được rỗng.")

    def format_citation(self) -> str:
        """Định dạng nhãn trích dẫn ngắn gọn `[Đ.x] Tiêu đề`."""
        return f"[{self.code}] {self.title}"

    def source_file(self) -> str | None:
        """Trích xuất tên tệp tài liệu gốc từ dòng metadata `*(Nguồn: ...)*`."""
        match = _SOURCE_EXTRACT_RE.search(self.content)
        if not match:
            return None
        name = match.group(1).strip()
        return name or None

    def clean_content(self) -> str:
        """Trả về nội dung điều khoản đã lược dòng metadata `*(Nguồn: ...)*`."""
        return _SOURCE_LINE_RE.sub("", self.content).strip()

    def excerpt(self, max_len: int = 240) -> str:
        """Trích đoạn ngắn sạch sẽ hiển thị trong `citations[].excerpt`."""
        body = re.sub(r"\s+", " ", self.clean_content()).strip()
        if len(body) <= max_len:
            return body
        return body[: max_len - 3].rstrip() + "..."


class BaseRetriever(ABC):
    """Giao diện trừu tượng (`<<interface>>`) cho chiến lược truy xuất ngữ cảnh (Strategy)."""

    @abstractmethod
    def get_clause_with_document(self, code: str) -> tuple[Clause, list[Clause]] | None:
        """Tìm điều khoản theo mã `Đ.x` cùng toàn bộ các điều khoản thuộc cùng tệp tài liệu gốc."""
        normalized_code = unicodedata.normalize("NFC", code.strip())
        with self._lock:
            clauses_snapshot = self._clauses

        target: Clause | None = None
        for clause in clauses_snapshot:
            if clause.code == normalized_code:
                target = clause
                break

        if target is None:
            return None

        src = target.source_file()
        if not src:
            return target, [target]

        doc_clauses = [c for c in clauses_snapshot if c.source_file() == src]
        return target, (doc_clauses or [target])

    def retrieve(self, query: str, top_k: int = 3) -> list[tuple[Clause, float]]:
        """Trả về tối đa `top_k` điều khoản liên quan nhất, sắp xếp giảm dần theo điểm."""


class BM25Retriever(BaseRetriever):
    """Retriever sử dụng thuật toán BM25Okapi trên kho `data/regulations.md`.

    Hỗ trợ:
    - Singleton toàn tiến trình (tránh đọc & dựng lại chỉ mục trên mỗi request).
    - Hot-Reload an toàn đa luồng bằng `RLock` + Atomic Swap (không trộn bản cũ–mới).
    - Kiểm tra `sha256` để bỏ qua việc dựng lại chỉ mục nếu tệp chưa thay đổi.
    """

    _instance: ClassVar[BM25Retriever | None] = None
    _instance_lock: ClassVar[threading.Lock] = threading.Lock()

    def __init__(self, regulations_path: str | Path | None = None) -> None:
        self._lock = threading.RLock()
        self._path: Path = Path(regulations_path or get_config().regulations_path)
        self._clauses: list[Clause] = []
        self._bm25_index: BM25Okapi | None = None
        self._bm25_ascii_index: BM25Okapi | None = None
        self._doc_token_sets: list[frozenset[str]] = []
        self._doc_ascii_token_sets: list[frozenset[str]] = []
        self._content_sha256: str | None = None

        if self._path.exists():
            self.load_from_markdown(self._path)

    @classmethod
    def get_instance(cls, regulations_path: str | Path | None = None) -> BM25Retriever:
        """Trả về thể hiện Singleton của `BM25Retriever`."""
        with cls._instance_lock:
            if cls._instance is None:
                cls._instance = cls(regulations_path=regulations_path)
            return cls._instance

    @classmethod
    def reset_instance(cls) -> None:
        """Xóa cache Singleton (dùng trong `pytest` hoặc khi đổi đường dẫn cấu hình)."""
        with cls._instance_lock:
            cls._instance = None

    @property
    def clauses(self) -> list[Clause]:
        """Trả về bản sao danh sách điều khoản đang được nạp."""
        with self._lock:
            return list(self._clauses)

    @property
    def content_sha256(self) -> str | None:
        """Mã băm SHA-256 của tệp `regulations.md` đang nằm trong bộ nhớ."""
        with self._lock:
            return self._content_sha256

    @staticmethod
    def tokenize_vi(text: str, strip_accents: bool = False) -> list[str]:
        """Tách từ tiếng Việt chuẩn hóa Unicode NFC (phương thức công khai theo thiết kế)."""
        return tokenize_vi(text, strip_accents=strip_accents)

    @staticmethod
    def _parse_markdown(markdown_text: str) -> list[Clause]:
        """Phân tách nội dung `regulations.md` theo regex `^## \\[(Đ\\.\\d+)\\]\\s*(.+)$`."""
        normalized = unicodedata.normalize("NFC", markdown_text)
        matches = list(_SECTION_HEADER_RE.finditer(normalized))
        parsed: list[Clause] = []

        for idx, match in enumerate(matches):
            code = match.group(1).strip()
            title = match.group(2).strip()
            body_start = match.end()
            body_end = matches[idx + 1].start() if idx + 1 < len(matches) else len(normalized)
            content = normalized[body_start:body_end].strip()
            if content:
                parsed.append(Clause(code=code, title=title, content=content))

        return parsed

    def load_from_markdown(self, path: str | Path) -> None:
        """Đọc tệp `regulations.md`, dựng chỉ mục BM25Okapi mới và Atomic Swap vào RAM."""
        target = Path(path)
        if not target.exists():
            raise FileNotFoundError(f"Không tìm thấy tệp nội quy: {target}")

        raw_text = target.read_text(encoding="utf-8")
        new_sha256 = hashlib.sha256(raw_text.encode("utf-8")).hexdigest()
        new_clauses = self._parse_markdown(raw_text)
        if not new_clauses:
            raise ValueError(f"Tệp nội quy không có điều khoản hợp lệ nào dạng '## [Đ.x]': {target}")

        # Ưu tiên trọng số tiêu đề (lặp 2 lần) để câu hỏi khớp chủ đề được đẩy lên đầu
        tokenized_accented = [
            self.tokenize_vi(f"{clause.title} {clause.title} {clause.clean_content()}", strip_accents=False)
            for clause in new_clauses
        ]
        tokenized_ascii = [
            self.tokenize_vi(f"{clause.title} {clause.title} {clause.clean_content()}", strip_accents=True)
            for clause in new_clauses
        ]
        new_index = BM25Okapi(tokenized_accented)
        new_ascii_index = BM25Okapi(tokenized_ascii)
        new_token_sets = [frozenset(toks) for toks in tokenized_accented]
        new_ascii_token_sets = [frozenset(toks) for toks in tokenized_ascii]

        # Atomic Swap dưới RLock: đảm bảo các luồng đang retrieve() không thấy trạng thái nửa vời
        with self._lock:
            self._path = target
            self._clauses = new_clauses
            self._bm25_index = new_index
            self._bm25_ascii_index = new_ascii_index
            self._doc_token_sets = new_token_sets
            self._doc_ascii_token_sets = new_ascii_token_sets
            self._content_sha256 = new_sha256

    def reload(self, path: str | Path | None = None) -> bool:
        """Nạp lại chỉ mục nếu tệp `regulations.md` đã thay đổi (kiểm tra bằng SHA-256).

        Returns:
            `True` nếu đã dựng và tráo sang chỉ mục mới; `False` nếu tệp không đổi.
        """
        target = Path(path) if path is not None else self._path
        if not target.exists():
            raise FileNotFoundError(f"Không tìm thấy tệp nội quy để reload: {target}")

        raw_text = target.read_text(encoding="utf-8")
        file_sha256 = hashlib.sha256(raw_text.encode("utf-8")).hexdigest()
        with self._lock:
            if file_sha256 == self._content_sha256 and self._bm25_index is not None:
                return False

        self.load_from_markdown(target)
        return True

    def get_clause_with_document(self, code: str) -> tuple[Clause, list[Clause]] | None:
        """Tìm điều khoản theo mã `Đ.x` cùng toàn bộ các điều khoản thuộc cùng tệp tài liệu gốc."""
        normalized_code = unicodedata.normalize("NFC", code.strip())
        with self._lock:
            clauses_snapshot = self._clauses

        target: Clause | None = None
        for clause in clauses_snapshot:
            if clause.code == normalized_code:
                target = clause
                break

        if target is None:
            return None

        src = target.source_file()
        if not src:
            return target, [target]

        doc_clauses = [c for c in clauses_snapshot if c.source_file() == src]
        return target, (doc_clauses or [target])

    def retrieve(self, query: str, top_k: int = 3) -> list[tuple[Clause, float]]:
        """Tìm tối đa `top_k` điều khoản có điểm BM25 (có trọng số độ phủ từ khóa) cao nhất.

        - Nếu câu hỏi có dấu tiếng Việt -> tìm trên chỉ mục có dấu (chống trùng âm sai nghĩa
          như `bò`/`bỏ`, `đá`/`đã`).
        - Nếu câu hỏi gõ không dấu -> tự động chuyển sang chỉ mục không dấu.
        - Điểm cuối cùng = `bm25_raw * (số từ khớp / tổng số từ duy nhất của câu hỏi)`
          để phân tách rõ câu hỏi trong phạm vi với câu hỏi ngoài phạm vi (`out_of_scope`).
        """
        if top_k <= 0:
            return []

        use_ascii = not _has_vi_diacritics(query)
        query_tokens = self.tokenize_vi(query, strip_accents=use_ascii)
        if not query_tokens:
            return []

        unique_query_terms = set(query_tokens)

        # Lấy snapshot tham chiếu bất biến dưới lock để đọc an toàn không chặn luồng khác
        with self._lock:
            clauses_snapshot = self._clauses
            index_snapshot = self._bm25_ascii_index if use_ascii else self._bm25_index
            token_sets_snapshot = self._doc_ascii_token_sets if use_ascii else self._doc_token_sets

        if not clauses_snapshot or index_snapshot is None:
            return []

        raw_scores = index_snapshot.get_scores(query_tokens)
        scored_pairs: list[tuple[Clause, float]] = []
        for i in range(len(clauses_snapshot)):
            raw_score = float(raw_scores[i])
            if raw_score <= 0.0:
                continue
            matched = len(unique_query_terms & token_sets_snapshot[i])
            if matched == 0:
                continue
            coverage = matched / len(unique_query_terms)
            weighted_score = raw_score * coverage
            scored_pairs.append((clauses_snapshot[i], round(weighted_score, 4)))

        scored_pairs.sort(key=lambda item: item[1], reverse=True)
        return scored_pairs[:top_k]


def get_bm25_retriever() -> BM25Retriever:
    """Hàm tiện ích trả về Singleton `BM25Retriever` (dùng cho FastAPI DI / RAGService)."""
    return BM25Retriever.get_instance()
