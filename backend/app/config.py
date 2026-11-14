from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    APP_NAME: str = "Ocean Park 1 Resident AI Service (Simulation)"
    APP_ENV: str = "development"

    DATABASE_URL: str = f"sqlite:///{(BASE_DIR / 'ocean_park_demo.db').as_posix()}"
    CHECKPOINT_DB_PATH: str = str(BASE_DIR / "agent_checkpoints.db")
    REGULATIONS_PATH: str = str(BASE_DIR / "knowledge" / "regulations.md")

    JWT_SECRET_KEY: str = "ocean-park-1-demo-secret-key-2026-project1"
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRE_MINUTES: int = 1440

    LLM_PROVIDER: str = "gemini"
    GEMINI_API_KEY: str = ""
    GEMINI_MODEL: str = "gemini-2.5-flash"

    TIMEZONE: str = "Asia/Ho_Chi_Minh"

    model_config = SettingsConfigDict(
        env_file=str(BASE_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )


settings = Settings()

