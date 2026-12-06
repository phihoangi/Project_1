"""Router điều hướng API nhóm Xác thực (`UC-01` — `/api/auth`)."""

from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Depends

from backend.app.schemas.auth import (
    LoginRequest,
    LoginResponse,
    LogoutResponse,
    MeResponse,
)
from backend.app.security import get_current_user
from backend.app.services.auth_service import AuthService

router = APIRouter(prefix="/api/auth", tags=["Auth"])


def get_auth_service() -> AuthService:
    """Khởi tạo `AuthService` cho từng request."""
    return AuthService()


@router.post("/login", response_model=LoginResponse)
def login(
    payload: LoginRequest,
    auth_service: AuthService = Depends(get_auth_service),
) -> LoginResponse:
    """Đăng nhập bằng `username` hoặc `email` và nhận JWT + danh sách căn hộ."""
    return auth_service.login(payload.username, payload.password)


@router.get("/me", response_model=MeResponse)
def get_me(
    current_user: dict[str, Any] = Depends(get_current_user),
    auth_service: AuthService = Depends(get_auth_service),
) -> MeResponse:
    """Lấy thông tin người dùng hiện tại và danh sách căn hộ đang liên kết."""
    return auth_service.get_current_profile(current_user["id"])


@router.post("/logout", response_model=LogoutResponse)
def logout(
    _current_user: dict[str, Any] = Depends(get_current_user),
) -> LogoutResponse:
    """Đăng xuất phiên hiện tại (client xóa JWT và `current_apartment_id`)."""
    return LogoutResponse(message="Đăng xuất thành công.")
