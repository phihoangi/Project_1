"""Facade điều phối pipeline AI RAG 3 lớp + Structured JSON Logging (`UC-11`).

Che giấu toàn bộ chi tiết bên trong sau một cổng duy nhất `RAGService.ask(question)`:
1. Lớp 1: `Guardrail.validate_input` -> vi phạm độ dài / Prompt Injection -> `blocked=True` (0 LLM call).
2. Lớp 2: `BaseRetriever.retrieve(top_k=3)` -> `max_score < min_bm25_score` -> `out_of_scope=True` (0 LLM call).
3. Lớp 3: `Guardrail.build_isolated_prompts` (Spotlighting, Zero PII) -> `BaseLLMClient.generate_with_usage`
   -> `Guardrail.verify_output` (xác thực `[Đ.x]`, chống lộ System Prompt).
   Nếu LLM lỗi/timeout/quota -> kích hoạt **Fallback** an toàn (`fallback=True`), trả Top-3 điều khoản gốc.
4. Observability: Ghi Structured JSON Log có `correlation_id`, timing từng bước
   (`retrieve_ms`, `llm_ms`, `total_ms`), `top_score`, `outcome`, `error_type`, `input_tokens`,
   `output_tokens` và câu hỏi đã **redact PII**.
"""

from __future__ import annotations

import json
import logging
import re
import time
import unicodedata
import uuid
from dataclasses import dataclass, field
from datetime import datetime, timezone

from backend.app.ai.guardrail import Guardrail, redact_pii
from backend.app.ai.llm_client import BaseLLMClient, GeminiClient, LLMClientError
from backend.app.ai.retriever import BaseRetriever, Clause, _strip_accents, get_bm25_retriever
from backend.app.config import AppConfig, get_config

logger = logging.getLogger("resident_portal.ai.rag")

BLOCKED_MESSAGE: str = (
    "Câu hỏi không hợp lệ hoặc có dấu hiệu yêu cầu vượt phạm vi hỗ trợ nội quy. "
    "Vui lòng đặt câu hỏi rõ ràng về quy định khu đô thị (từ 3 đến 500 ký tự)."
)

OUT_OF_SCOPE_MESSAGE: str = (
    "Hiện chưa có thông tin về nội dung này trong văn bản nội quy khu đô thị. "
    "Bạn vui lòng liên hệ trực tiếp Ban quản lý (1900 232 389) hoặc gửi phiếu phản ánh để được hỗ trợ."
)

FALLBACK_MESSAGE: str = (
    "Trợ lý AI hiện đang tạm bận, dưới đây là các điều khoản nội quy liên quan trực tiếp nhất đến câu hỏi của bạn."
)

GREETING_REPLY: str = (
    "Xin chào bạn! Tôi là Trợ lý giải đáp nội quy khu đô thị Vinhomes Ocean Park 1. "
    "Bạn cần tra cứu quy định gì về thi công sửa chữa, gửi xe, thú cưng, biểu phí dịch vụ hay tiện ích cư dân ạ?"
)

CAPABILITY_REPLY: str = (
    "Tôi là Trợ lý tra cứu nội quy khu đô thị Vinhomes Ocean Park 1. "
    "Bạn có thể hỏi tôi về giờ thi công sửa chữa, quy định thú cưng, hầm gửi xe, thẻ cư dân, PCCC, vệ sinh, "
    "biểu phí dịch vụ và các thủ tục hành chính với Ban Quản Lý — mọi câu trả lời đều kèm trích dẫn điều khoản gốc."
)

THANKS_REPLY: str = (
    "Rất vui được hỗ trợ bạn! Nếu còn thắc mắc nào khác về nội quy hay thủ tục tại Ocean Park 1, bạn cứ nhắn hỏi nhé."
)

FAREWELL_REPLY: str = (
    "Tạm biệt bạn! Chúc bạn một ngày tốt lành tại Vinhomes Ocean Park 1."
)

_GREETING_RE = re.compile(
    r"^(?:"
    r"hello+|helo+|hey+|hi+|hii+|alo+|a lo+|"
    r"xin chao|chao|chao ban|chao bot|chao ai|chao tro ly|chao ad|chao bql|"
    r"chao em|chao anh|chao chi|chao moi nguoi|"
    r"chao buoi sang|chao buoi chieu|chao buoi toi|"
    r"good morning|good afternoon|good evening|"
    r"hello ban|hello bot|hi ban|hi bot|hey bot"
    r")$"
)
_CAPABILITY_RE = re.compile(
    r"^(?:"
    r"ban la ai|ban ten gi|ban ten la gi|"
    r"ban lam duoc gi|ban co the lam gi|ban ho tro gi|ban giup duoc gi|"
    r"help|huong dan|who are you|what can you do"
    r")$"
)
_THANKS_RE = re.compile(
    r"^(?:"
    r"cam on|cam on ban|cam on nhieu|cam on nhe|cam on a|cam on bot|cam on ad|"
    r"thank|thanks|thank you|thank u|tks|tk|ok cam on|okay cam on"
    r")$"
)
_FAREWELL_RE = re.compile(
    r"^(?:tam biet|chao tam biet|bye|bye bye|goodbye|hen gap lai)$"
)


def _match_conversational_reply(question: str) -> str | None:
    """Nhận diện câu chào hỏi / cảm ơn / tạm biệt thuần túy để phản hồi tự nhiên (0 LLM call)."""
    if len(question) > 60:
        return None
    norm = unicodedata.normalize("NFC", question).lower()
    norm = _strip_accents(norm)
    norm = re.sub(r"[^a-z0-9\s]", " ", norm)
    norm = re.sub(r"\s+", " ", norm).strip()
    if not norm:
        return None
    if _GREETING_RE.match(norm):
        return GREETING_REPLY
    if _CAPABILITY_RE.match(norm):
        return CAPABILITY_REPLY
    if _THANKS_RE.match(norm):
        return THANKS_REPLY
    if _FAREWELL_RE.match(norm):
        return FAREWELL_REPLY
    return None


@dataclass(frozen=True)
class CitationItem:
    """Một mục trích dẫn sạch trả về trong `RAGResponse.citations`."""

    code: str
    title: str
    excerpt: str
    source_file: str | None = None


@dataclass(frozen=True)
class RAGResponse:
    """Cấu trúc phản hồi chuẩn của `RAGService.ask()` khớp `04-hop-dong-api.md`."""

    answer: str
    citations: list[CitationItem] = field(default_factory=list)
    blocked: bool = False
    out_of_scope: bool = False
    fallback: bool = False
    model: str | None = None


def _to_citations(clauses: list[Clause]) -> list[CitationItem]:
    return [
        CitationItem(
            code=c.code,
            title=c.title,
            excerpt=c.excerpt(),
            source_file=c.source_file(),
        )
        for c in clauses
    ]


def _log_rag_event(
    *,
    level: int,
    correlation_id: str,
    outcome: str,
    question_redacted: str,
    total_ms: float,
    retrieve_ms: float = 0.0,
    llm_ms: float = 0.0,
    top_score: float = 0.0,
    citations: list[str] | None = None,
    model: str | None = None,
    input_tokens: int | None = None,
    output_tokens: int | None = None,
    error_type: str | None = None,
) -> None:
    """Ghi Structured JSON Log (đã redact PII, tách input/output tokens)."""
    payload = {
        "ts": datetime.now(timezone.utc).isoformat(timespec="milliseconds"),
        "event": "rag_ask",
        "correlation_id": correlation_id,
        "outcome": outcome,
        "question_preview": question_redacted[:120],
        "retrieve_ms": round(retrieve_ms, 2),
        "llm_ms": round(llm_ms, 2),
        "total_ms": round(total_ms, 2),
        "top_bm25_score": round(top_score, 4),
        "citations": citations or [],
        "model": model,
        "input_tokens": input_tokens,
        "output_tokens": output_tokens,
        "error_type": error_type,
    }
    logger.log(level, json.dumps(payload, ensure_ascii=False))


class RAGService:
    """Facade (`<<facade>>`) điều phối Guardrail -> Retriever -> LLM -> Output Verify -> Fallback."""

    def __init__(
        self,
        retriever: BaseRetriever | None = None,
        llm_client: BaseLLMClient | None = None,
        guardrail: Guardrail | None = None,
        config: AppConfig | None = None,
    ) -> None:
        self.config = config or get_config()
        self.retriever: BaseRetriever = retriever or get_bm25_retriever()
        self.llm_client: BaseLLMClient = llm_client or GeminiClient()
        self.guardrail: Guardrail = guardrail or Guardrail(
            min_len=self.config.ai_question_min_len,
            max_len=self.config.ai_question_max_len,
        )

    def ask(self, question: str, top_k: int = 3) -> RAGResponse:
        """Xử lý trọn vẹn 1 câu hỏi nội quy qua Guardrail 3 lớp và trả `RAGResponse` chuẩn."""
        t0 = time.perf_counter()
        correlation_id = str(uuid.uuid4())[:8]
        redacted_q = redact_pii((question or "").strip())

        # --- LỚP 1: Input Guardrail (Độ dài & Prompt Injection) ---
        input_check = self.guardrail.validate_input(question)
        if not input_check.allowed:
            total_ms = (time.perf_counter() - t0) * 1000
            _log_rag_event(
                level=logging.WARNING,
                correlation_id=correlation_id,
                outcome="blocked",
                question_redacted=redacted_q,
                total_ms=total_ms,
                error_type=input_check.reason,
            )
            return RAGResponse(
                answer=BLOCKED_MESSAGE,
                citations=[],
                blocked=True,
                out_of_scope=False,
                fallback=False,
                model=None,
            )

        clean_question = input_check.sanitized_question

        # --- Xử lý câu chào hỏi / cảm ơn / giới thiệu ngắn gọn ---
        conv_reply = _match_conversational_reply(clean_question)
        if conv_reply is not None:
            total_ms = (time.perf_counter() - t0) * 1000
            _log_rag_event(
                level=logging.INFO,
                correlation_id=correlation_id,
                outcome="greeting",
                question_redacted=redacted_q,
                total_ms=total_ms,
            )
            return RAGResponse(
                answer=conv_reply,
                citations=[],
                blocked=False,
                out_of_scope=False,
                fallback=False,
                model=None,
            )

        # --- LỚP 2: Truy xuất BM25 & Lọc ngoài phạm vi ---
        t_ret = time.perf_counter()
        retrieved = self.retriever.retrieve(clean_question, top_k=top_k)
        retrieve_ms = (time.perf_counter() - t_ret) * 1000
        top_score = retrieved[0][1] if retrieved else 0.0

        if not retrieved or top_score < self.config.min_bm25_score:
            total_ms = (time.perf_counter() - t0) * 1000
            _log_rag_event(
                level=logging.INFO,
                correlation_id=correlation_id,
                outcome="out_of_scope",
                question_redacted=redacted_q,
                total_ms=total_ms,
                retrieve_ms=retrieve_ms,
                top_score=top_score,
                error_type="below_bm25_threshold",
            )
            return RAGResponse(
                answer=OUT_OF_SCOPE_MESSAGE,
                citations=[],
                blocked=False,
                out_of_scope=True,
                fallback=False,
                model=None,
            )

        top_clauses = [clause for clause, _ in retrieved]

        # --- LỚP 3: Cô lập Prompt (Spotlighting) + Gọi LLM + Hậu kiểm + Fallback ---
        system_prompt, user_prompt = self.guardrail.build_isolated_prompts(
            question=clean_question,
            clauses=top_clauses,
        )

        t_llm = time.perf_counter()
        try:
            llm_result = self.llm_client.generate_with_usage(
                system_prompt=system_prompt,
                user_prompt=user_prompt,
            )
        except Exception as exc:
            llm_ms = (time.perf_counter() - t_llm) * 1000
            total_ms = (time.perf_counter() - t0) * 1000
            err_type = exc.error_type if isinstance(exc, LLMClientError) else type(exc).__name__
            _log_rag_event(
                level=logging.WARNING,
                correlation_id=correlation_id,
                outcome="fallback",
                question_redacted=redacted_q,
                total_ms=total_ms,
                retrieve_ms=retrieve_ms,
                llm_ms=llm_ms,
                top_score=top_score,
                citations=[c.code for c in top_clauses],
                error_type=err_type,
            )
            return RAGResponse(
                answer=FALLBACK_MESSAGE,
                citations=_to_citations(top_clauses),
                blocked=False,
                out_of_scope=False,
                fallback=True,
                model=None,
            )

        llm_ms = (time.perf_counter() - t_llm) * 1000

        # Hậu kiểm trích dẫn [Đ.x] & chống rò rỉ System Prompt
        verified = self.guardrail.verify_output(
            raw_answer=llm_result.text,
            allowed_clauses=top_clauses,
        )

        total_ms = (time.perf_counter() - t0) * 1000
        _log_rag_event(
            level=logging.INFO,
            correlation_id=correlation_id,
            outcome="ok",
            question_redacted=redacted_q,
            total_ms=total_ms,
            retrieve_ms=retrieve_ms,
            llm_ms=llm_ms,
            top_score=top_score,
            citations=[c.code for c in verified.citations],
            model=llm_result.model,
            input_tokens=llm_result.input_tokens,
            output_tokens=llm_result.output_tokens,
            error_type=(
                "stripped_fake_citations"
                if verified.stripped_fake_codes
                else ("prompt_leak_stripped" if verified.leaked_detected else None)
            ),
        )

        return RAGResponse(
            answer=verified.answer,
            citations=_to_citations(verified.citations),
            blocked=False,
            out_of_scope=False,
            fallback=False,
            model=llm_result.model,
        )
