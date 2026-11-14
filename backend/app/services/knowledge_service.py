from pathlib import Path
import re
import unicodedata
from typing import Any
from rank_bm25 import BM25Okapi
from app.config import settings

STOPWORDS_VI = {
    "la", "va", "cua", "co", "duoc", "khong", "trong", "tai", "cho", "voi", "cac",
    "nhung", "nay", "khi", "neu", "thi", "ma", "de", "tu", "den", "tren", "duoi",
    "ve", "theo", "nhu", "the", "nao", "gi", "ai", "o", "dau", "hom", "nay", "ngay",
    "toi", "ban", "chung", "ta", "ho", "mot", "hai", "ba", "bon", "nam", "sau", "bay",
    "tam", "chin", "muoi", "can", "phai", "se", "da", "dang", "rat", "nhieu", "it",
    "hoi", "xin", "vui", "long", "giup", "quy", "dinh", "noi", "toa", "nha", "khu",
    "do", "thi", "cu", "dan", "san", "gia",
}


def strip_accents(text: str) -> str:
    text = text.replace("đ", "d").replace("Đ", "D")
    normalized = unicodedata.normalize("NFD", text)
    return "".join(ch for ch in normalized if unicodedata.category(ch) != "Mn")


def tokenize_vi(text: str) -> list[str]:
    lowered = text.lower()
    raw_accented = re.findall(r"\w+", lowered)
    raw_unaccented = re.findall(r"\w+", strip_accents(lowered))

    accented_tokens = [
        t for t, u in zip(raw_accented, raw_unaccented)
        if len(u) >= 2 and u not in STOPWORDS_VI
    ]
    unaccented_tokens = [
        u for u in raw_unaccented
        if len(u) >= 2 and u not in STOPWORDS_VI
    ]
    bigrams = [
        f"{unaccented_tokens[i]}_{unaccented_tokens[i + 1]}"
        for i in range(len(unaccented_tokens) - 1)
    ]
    return accented_tokens + unaccented_tokens + bigrams


class KnowledgeService:
    def __init__(self, markdown_path: str | None = None):
        self.markdown_path = Path(markdown_path or settings.REGULATIONS_PATH)
        self.chunks: list[dict[str, Any]] = []
        self.bm25: BM25Okapi | None = None
        self._corpus_tokens: list[list[str]] = []
        self.index_documents()

    def index_documents(self, markdown_path: str | None = None) -> int:
        if markdown_path:
            self.markdown_path = Path(markdown_path)
        if not self.markdown_path.exists():
            self.chunks = []
            self.bm25 = None
            return 0

        raw = self.markdown_path.read_text(encoding="utf-8")
        pattern = re.compile(
            r"^###\s+Điều\s+(Đ\.\d+)\s*:\s*(.+?)(?:\s*\[(.+?)\])?\s*$",
            re.MULTILINE,
        )
        matches = list(pattern.finditer(raw))
        parsed: list[dict[str, Any]] = []

        for idx, match in enumerate(matches):
            section_id = match.group(1).strip()
            title = match.group(2).strip()
            category = (match.group(3) or "Nội quy chung").strip()
            start = match.end()
            end = matches[idx + 1].start() if idx + 1 < len(matches) else len(raw)
            content_block = raw[start:end].strip()
            content_lines = []
            for line in content_block.splitlines():
                if line.strip().startswith("## CHƯƠNG") or line.strip() == "---":
                    break
                content_lines.append(line)
            clean_content = "\n".join(content_lines).strip()

            parsed.append(
                {
                    "section_id": section_id,
                    "title": f"Điều {section_id}: {title}",
                    "category": category,
                    "content": clean_content,
                    "source_label": f"Sổ tay nội quy mô phỏng Vinhomes Ocean Park 1 - Điều {section_id}",
                }
            )

        self.chunks = parsed
        if self.chunks:
            self._corpus_tokens = [
                tokenize_vi(f"{c['section_id']} {c['title']} {c['category']} {c['content']}")
                for c in self.chunks
            ]
            self.bm25 = BM25Okapi(self._corpus_tokens)
        return len(self.chunks)

    def search_regulations(self, query: str, top_k: int = 4, min_score: float = 2.5) -> list[dict[str, Any]]:
        if not query or not query.strip() or not self.bm25 or not self.chunks:
            return []

        q_tokens = tokenize_vi(query)
        if not q_tokens:
            return []

        scores = self.bm25.get_scores(q_tokens)
        q_words = list(
            dict.fromkeys(
                w for w in re.findall(r"\w+", strip_accents(query.lower()))
                if len(w) >= 3 and w not in STOPWORDS_VI
            )
        )
        min_word_matches = 2 if len(q_words) >= 2 else 1

        scored_items: list[tuple[float, dict[str, Any]]] = []
        for idx, chunk in enumerate(self.chunks):
            score = float(scores[idx])
            title_norm = strip_accents(chunk["title"].lower())
            content_norm = strip_accents(chunk["content"].lower())
            full_norm = f"{title_norm} {content_norm}"
            full_words = set(re.findall(r"\w+", full_norm))

            exact_id_match = chunk["section_id"].lower() in query.lower()
            if exact_id_match:
                score += 10.0

            matched_words = 0
            for word in q_words:
                if word in full_words:
                    matched_words += 1
                    if word in title_norm:
                        score += 0.8
                    elif len(word) >= 4:
                        score += 0.25

            if not exact_id_match and matched_words < min_word_matches:
                continue

            scored_items.append((score, chunk))

        scored_items.sort(key=lambda x: x[0], reverse=True)
        results: list[dict[str, Any]] = []
        for score, chunk in scored_items[:top_k]:
            if score < min_score:
                continue
            results.append(
                {
                    "section_id": chunk["section_id"],
                    "title": chunk["title"],
                    "category": chunk["category"],
                    "content": chunk["content"],
                    "score": round(score, 2),
                    "source_label": chunk["source_label"],
                }
            )
        return results


knowledge_service = KnowledgeService()
