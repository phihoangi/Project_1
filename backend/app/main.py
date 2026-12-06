"""Điểm khởi chạy máy chủ FastAPI cho Cổng Cư Dân
Vai trò:
- Khởi tạo thư mục lưu tệp đính kèm, tạo CSDL SQLite 7 bảng và nạp dữ liệu mẫu khi start (`lifespan`).
- Bật CORS cho Frontend Vite cục bộ và mount tệp tĩnh `/uploads/tickets`.
- Cung cấp endpoint công khai `GET /api/health` kiểm tra trạng thái máy chủ & kết nối SQLite.
"""

from __future__ import annotations

from contextlib import asynccontextmanager
from pathlib import Path
from typing import Any

from fastapi import FastAPI, HTTPException
from fastapi.encoders import jsonable_encoder
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

from backend.app.config import get_config
from backend.app.database import check_db_connection, init_db
from backend.app.routers.ai import router as ai_router
from backend.app.routers.amenities import router as amenities_router
from backend.app.routers.auth import router as auth_router
from backend.app.routers.bookings import router as bookings_router
from backend.app.routers.tickets import router as tickets_router
from backend.app.seed import seed_data


def _ensure_upload_dir() -> Path:
    """Đảm bảo thư mục `uploads/tickets/` luôn tồn tại trước khi mount StaticFiles."""
    upload_path = Path(get_config().upload_dir)
    upload_path.mkdir(parents=True, exist_ok=True)
    return upload_path


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Vòng đời ứng dụng: khởi tạo CSDL và nạp dữ liệu mẫu idempotent khi server bật."""
    _ensure_upload_dir()
    init_db()
    seed_data()
    yield


def create_app() -> FastAPI:
    """Factory khởi tạo ứng dụng FastAPI (tiện cho cả `uvicorn` lẫn `pytest`)."""
    config = get_config()
    upload_path = _ensure_upload_dir()

    application = FastAPI(
        title="Resident Portal API — Vinhomes Ocean Park 1",
        version="0.1.0",
        lifespan=lifespan,
    )

    application.add_middleware(
        CORSMiddleware,
        allow_origins=list(config.cors_origins),
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    application.mount(
        "/uploads/tickets",
        StaticFiles(directory=str(upload_path)),
        name="ticket_uploads",
    )

    # Gắn các router nghiệp vụ
    application.include_router(auth_router)
    application.include_router(amenities_router)
    application.include_router(bookings_router)
    application.include_router(tickets_router)
    application.include_router(ai_router)

    @application.get("/api/health", tags=["System"])
    def health_check() -> dict[str, str]:
        """Kiểm tra trạng thái máy chủ & kết nối SQLite theo `04-hop-dong-api.md`."""
        try:
            if not check_db_connection():
                raise RuntimeError("SQLite SELECT 1 failed")
        except Exception as exc:
            raise HTTPException(
                status_code=500,
                detail={
                    "error": {
                        "code": "DATABASE_UNAVAILABLE",
                        "message": "Không thể kết nối cơ sở dữ liệu SQLite.",
                        "details": {"reason": str(exc)},
                    }
                },
            ) from exc
        return {"status": "ok", "database": "sqlite"}

    @application.exception_handler(HTTPException)
    async def unified_http_exception_handler(_request: Any, exc: HTTPException) -> JSONResponse:
        """Chuẩn hóa JSON lỗi theo khuôn `{"error": {"code", "message", "details"}}`."""
        if isinstance(exc.detail, dict) and "error" in exc.detail:
            payload = exc.detail
        else:
            payload = {
                "error": {
                    "code": f"HTTP_{exc.status_code}",
                    "message": str(exc.detail),
                    "details": {},
                }
            }
        return JSONResponse(status_code=exc.status_code, content=payload)

    @application.exception_handler(RequestValidationError)
    async def unified_validation_exception_handler(
        _request: Any, exc: RequestValidationError
    ) -> JSONResponse:
        """Chuẩn hóa lỗi kiểm tra schema Pydantic (HTTP 422) theo hợp đồng API."""
        return JSONResponse(
            status_code=422,
            content={
                "error": {
                    "code": "VALIDATION_ERROR",
                    "message": "Dữ liệu đầu vào không hợp lệ.",
                    "details": {"errors": jsonable_encoder(exc.errors())},
                }
            },
        )

    return application


app = create_app()
