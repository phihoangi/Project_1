"""Tầng giao tiếp mô hình ngôn ngữ (LLM Client) theo mẫu Strategy (`UC-11`).

- `BaseLLMClient` (`<<interface>>`): giao diện chuẩn giúp dễ hoán đổi nhà cung cấp model
  hoặc tiêm Mock LLM khi viết unit test (OCP / LSP / DIP).
- `GeminiClient`: gọi Google Gemini qua SDK `google-genai` với model `gemini-3.5-flash-lite`,
  `temperature = 0.2`, `timeout = 10s`; mọi lỗi mạng/timeout/quota đều ném `LLMClientError`
  để `RAGService` kích hoạt Fallback an toàn, không bao giờ lộ lỗi thô ra HTTP 500.
"""

from __future__ import annotations

from abc import ABC, abstractmethod
from dataclasses import dataclass

from backend.app.config import get_config


class LLMClientError(RuntimeError):
    """Ngoại lệ chuẩn khi gọi LLM thất bại (timeout, quota, mất mạng, thiếu API key)."""

    def __init__(self, message: str, error_type: str = "llm_api_error") -> None:
        super().__init__(message)
        self.error_type = error_type


@dataclass(frozen=True)
class LLMResult:
    """Kết quả trả về từ LLM kèm thông số token phục vụ Structured Logging."""

    text: str
    model: str
    input_tokens: int | None = None
    output_tokens: int | None = None


class BaseLLMClient(ABC):
    """Giao diện trừu tượng (`<<interface>>`) cho mọi LLM Client."""

    model_name: str = "unknown"

    @abstractmethod
    def generate(self, system_prompt: str, user_prompt: str) -> str:
        """Sinh chuỗi văn bản trả lời từ cặp `(system_prompt, user_prompt)`."""

    def generate_with_usage(self, system_prompt: str, user_prompt: str) -> LLMResult:
        """Phiên bản mở rộng trả kèm metadata token; mặc định bọc hàm `generate()`."""
        text = self.generate(system_prompt=system_prompt, user_prompt=user_prompt)
        return LLMResult(text=text, model=self.model_name)


class GeminiClient(BaseLLMClient):
    """Cài đặt `BaseLLMClient` dùng Google GenAI SDK (`gemini-3.5-flash-lite`)."""

    def __init__(
        self,
        api_key: str | None = None,
        model_name: str | None = None,
        timeout_sec: int | None = None,
        temperature: float | None = None,
    ) -> None:
        config = get_config()
        self.api_key = (config.gemini_api_key if api_key is None else api_key).strip()
        self.model_name = (model_name or config.gemini_model).strip()
        self.timeout_sec = config.llm_timeout_sec if timeout_sec is None else timeout_sec
        self.temperature = config.llm_temperature if temperature is None else temperature

    def _validate_api_key(self) -> None:
        if not self.api_key or self.api_key.lower().startswith("your-"):
            raise LLMClientError(
                "Chưa cấu hình GEMINI_API_KEY hợp lệ trong tệp .env.",
                error_type="llm_missing_api_key",
            )

    def generate_with_usage(self, system_prompt: str, user_prompt: str) -> LLMResult:
        """Gọi Gemini API với `temperature=0.2` và `timeout=10s` (tính theo ms trong SDK)."""
        self._validate_api_key()

        try:
            from google import genai
            from google.genai import types
        except ImportError as exc:
            raise LLMClientError(
                "Thiếu thư viện google-genai.", error_type="llm_sdk_missing"
            ) from exc

        try:
            # google-genai HttpOptions nhận timeout theo mili-giây
            client = genai.Client(
                api_key=self.api_key,
                http_options=types.HttpOptions(timeout=self.timeout_sec * 1000),
            )
            response = client.models.generate_content(
                model=self.model_name,
                contents=user_prompt,
                config=types.GenerateContentConfig(
                    system_instruction=system_prompt,
                    temperature=self.temperature,
                    max_output_tokens=700,
                ),
            )
        except TimeoutError as exc:
            raise LLMClientError(
                f"Gemini API quá thời gian chờ ({self.timeout_sec}s).",
                error_type="llm_timeout",
            ) from exc
        except Exception as exc:
            err_msg = str(exc)
            err_lower = err_msg.lower()
            if "timeout" in err_lower or "timed out" in err_lower or "deadline" in err_lower:
                err_type = "llm_timeout"
            elif "429" in err_lower or "quota" in err_lower or "resource_exhausted" in err_lower:
                err_type = "llm_quota_exceeded"
            elif "401" in err_lower or "403" in err_lower or "api_key" in err_lower:
                err_type = "llm_auth_error"
            else:
                err_type = "llm_api_error"
            raise LLMClientError(f"Lỗi gọi Gemini API: {err_msg}", error_type=err_type) from exc

        text = (getattr(response, "text", None) or "").strip()
        if not text:
            raise LLMClientError(
                "Gemini API trả về nội dung rỗng.", error_type="llm_empty_response"
            )

        usage = getattr(response, "usage_metadata", None)
        input_tokens = getattr(usage, "prompt_token_count", None) if usage else None
        output_tokens = getattr(usage, "candidates_token_count", None) if usage else None

        return LLMResult(
            text=text,
            model=self.model_name,
            input_tokens=input_tokens,
            output_tokens=output_tokens,
        )

    def generate(self, system_prompt: str, user_prompt: str) -> str:
        """Gọi `generate_with_usage()` và trả về chuỗi văn bản trả lời."""
        return self.generate_with_usage(system_prompt=system_prompt, user_prompt=user_prompt).text
