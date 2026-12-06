"""Cấu hình trung tâm của Backend theo mẫu Singleton (`AppConfig`).

Đọc biến môi trường từ tệp `.env` ở thư mục gốc dự án một lần duy nhất khi khởi động,
đồng thời chuẩn hóa các đường dẫn tương đối (`DATABASE_PATH`, `UPLOAD_DIR`, `REGULATIONS_PATH`)
theo `PROJECT_ROOT` và gom các hằng số nghiệp vụ đã chốt trong tài liệu thiết kế.
"""

from __future__ import annotations

import os
from dataclasses import dataclass, field
from pathlib import Path
from typing import ClassVar

from dotenv import load_dotenv

# backend/app/config.py -> lùi 3 cấp lên thư mục gốc Project_1/
PROJECT_ROOT: Path = Path(__file__).resolve().parents[2]


def _resolve_path(raw_path: str) -> str:
    """Chuyển đường dẫn tương đối thành đường dẫn tuyệt đối theo `PROJECT_ROOT`."""
    path = Path(raw_path)
    if not path.is_absolute():
        path = PROJECT_ROOT / path
    return str(path.resolve())


@dataclass(frozen=True)
class AppConfig:
    """Lớp cấu hình Singleton (`<<singleton>>`) theo `docs/02-thietke/03-thiet-ke-lop-va-ai.md`."""

    # Môi trường & đường dẫn lưu trữ cục bộ
    project_root: Path
    app_env: str
    db_path: str
    upload_dir: str
    regulations_path: str

    # Xác thực JWT
    jwt_secret: str
    jwt_expire_hours: int
    jwt_algorithm: str = "HS256"

    # AI RAG & Google Gemini (UC-11)
    gemini_api_key: str = ""
    gemini_model: str = "gemini-3.5-flash-lite"
    min_bm25_score: float = 3.5
    llm_timeout_sec: int = 10
    llm_temperature: float = 0.2
    ai_question_min_len: int = 3
    ai_question_max_len: int = 500

    # Hằng số nghiệp vụ Booking (UC-03) & Ticket (UC-06, UC-08)
    evening_cutoff_time: str = "17:30"
    max_ticket_attachments: int = 10
    max_image_bytes: int = 5 * 1024 * 1024   # 5 MB
    max_video_bytes: int = 20 * 1024 * 1024  # 20 MB
    allowed_image_mimes: tuple[str, ...] = (
        "image/jpeg",
        "image/png",
        "image/webp",
    )
    allowed_video_mimes: tuple[str, ...] = (
        "video/mp4",
        "video/webm",
    )
    max_cancel_reason_len: int = 250

    # CORS cho Frontend Vite cục bộ
    cors_origins: tuple[str, ...] = field(
        default_factory=lambda: (
            "http://localhost:5173",
            "http://127.0.0.1:5173",
        )
    )

    _instance: ClassVar[AppConfig | None] = None

    @classmethod
    def get_instance(cls) -> AppConfig:
        """Trả về thể hiện Singleton duy nhất của `AppConfig`."""
        if cls._instance is None:
            cls._instance = cls._load_from_env()
        return cls._instance

    @classmethod
    def reset_instance(cls) -> None:
        """Xóa cache Singleton (chủ yếu dùng trong `pytest` khi ghi đè biến môi trường)."""
        cls._instance = None

    @classmethod
    def _load_from_env(cls) -> AppConfig:
        """Nạp `.env` (không ghi đè biến môi trường đã có) và khởi tạo `AppConfig`."""
        env_file = PROJECT_ROOT / ".env"
        if env_file.exists():
            load_dotenv(dotenv_path=env_file, override=False)

        return cls(
            project_root=PROJECT_ROOT,
            app_env=os.getenv("APP_ENV", "development").strip(),
            db_path=_resolve_path(os.getenv("DATABASE_PATH", "backend/app.db")),
            upload_dir=_resolve_path(os.getenv("UPLOAD_DIR", "backend/uploads/tickets")),
            regulations_path=_resolve_path(
                os.getenv("REGULATIONS_PATH", "backend/data/regulations.md")
            ),
            jwt_secret=os.getenv("JWT_SECRET", "change-this-secret-in-local-env"),
            jwt_expire_hours=int(os.getenv("JWT_EXPIRE_HOURS", "24")),
            gemini_api_key=os.getenv("GEMINI_API_KEY", "").strip(),
            gemini_model=os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite").strip()
            or "gemini-3.5-flash-lite",
            min_bm25_score=float(os.getenv("MIN_BM25_SCORE", "3.5")),
            llm_timeout_sec=int(os.getenv("LLM_TIMEOUT_SEC", "10")),
        )


def get_config() -> AppConfig:
    """Hàm tiện ích trả về Singleton `AppConfig` (dùng cho FastAPI DI hoặc gọi trực tiếp)."""
    return AppConfig.get_instance()
