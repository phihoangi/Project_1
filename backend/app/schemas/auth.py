"""Pydantic DTO cho nhóm API Xác thực (`UC-01`: `/api/auth/*`)."""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field, field_validator


class LoginRequest(BaseModel):
    """Dữ liệu đầu vào `POST /api/auth/login` (hỗ trợ đăng nhập bằng `username` hoặc `email`)."""

    username: str = Field(..., description="Tên đăng nhập hoặc email đã đăng ký")
    password: str = Field(..., description="Mật khẩu tài khoản")

    @field_validator("username")
    @classmethod
    def _validate_username(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Vui lòng nhập tên đăng nhập hoặc email.")
        return cleaned

    @field_validator("password")
    @classmethod
    def _validate_password(cls, value: str) -> str:
        if not value or not value.strip():
            raise ValueError("Vui lòng nhập mật khẩu.")
        return value


class UserOut(BaseModel):
    """Thông tin hồ sơ người dùng trả về cho client (tuyệt đối không có `password_hash`)."""

    id: int
    username: str
    full_name: str
    email: str | None = None
    phone: str | None = None
    role: Literal["resident", "manager"]


class ApartmentOut(BaseModel):
    """Thông tin căn hộ gắn với tài khoản cư dân (quan hệ N-N `user_apartments`)."""

    apartment_id: int
    apartment_code: str
    zone: str
    building: str
    floor: int | None = None
    relation_type: Literal["owner", "resident"]
    is_default: bool


class LoginResponse(BaseModel):
    """Kết quả trả về khi đăng nhập thành công (`200 OK`)."""

    access_token: str
    token_type: Literal["bearer"] = "bearer"
    user: UserOut
    apartments: list[ApartmentOut]


class MeResponse(BaseModel):
    """Kết quả trả về của `GET /api/auth/me`."""

    user: UserOut
    apartments: list[ApartmentOut]


class LogoutResponse(BaseModel):
    """Kết quả trả về của `POST /api/auth/logout`."""

    message: str
