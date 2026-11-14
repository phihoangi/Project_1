from langchain_google_genai import ChatGoogleGenerativeAI
from app.config import settings


def is_llm_configured() -> bool:
    key = (settings.GEMINI_API_KEY or "").strip()
    return bool(key and key != "your_gemini_api_key_here" and len(key) > 10)


def get_chat_model(temperature: float = 0.1):
    """Factory creating the Gemini chat model (easy to swap provider in one place)."""
    if not is_llm_configured():
        return None
    return ChatGoogleGenerativeAI(
        model=settings.GEMINI_MODEL,
        google_api_key=settings.GEMINI_API_KEY,
        temperature=temperature,
        max_retries=2,
    )

