"""Tầng nghiệp vụ `AuthService` cho `UC-01` (Đăng nhập, Hồ sơ hiện tại, Đăng xuất).

Tuân thủ thiết kế lớp tại `docs/02-thietke/03-thiet-ke-lop-va-ai.md`:
- Nhận `UserDAO` và `AppConfig` qua Dependency Injection.
- Bất biến: mật khẩu (`password_hash`) không bao giờ đi ra khỏi lớp; tài khoản bị khóa
  (`is_active = 0`) bị từ chối với `401 AUTH_INVALID_CREDENTIALS`.
"""

from __future__ import annotations

from fastapi import HTTPException

from backend.app.config import AppConfig, get_config
from backend.app.dao.user_dao import UserDAO
from backend.app.schemas.auth import (
    ApartmentOut,
    LoginResponse,
    MeResponse,
    UserOut,
)
from backend.app.security import create_access_token, verify_password


class AuthService:
    """Xử lý nghiệp vụ xác thực người dùng và nạp ngữ cảnh căn hộ."""

    def __init__(
        self,
        user_dao: UserDAO | None = None,
        config: AppConfig | None = None,
    ) -> None:
        self.user_dao = user_dao or UserDAO()
        self.config = config or get_config()

    def login(self, identifier: str, password: str) -> LoginResponse:
        """Xác thực tài khoản bằng `username` hoặc `email` và phát hành JWT."""
        user = self.user_dao.get_by_username(identifier)
        if (
            user is None
            or user["is_active"] != 1
            or not verify_password(password, user["password_hash"])
        ):
            raise HTTPException(
                status_code=401,
                detail={
                    "error": {
                        "code": "AUTH_INVALID_CREDENTIALS",
                        "message": "Tên đăng nhập hoặc mật khẩu không chính xác, hoặc tài khoản đã bị khóa.",
                        "details": {},
                    }
                },
            )

        apartments_raw = self.user_dao.get_user_apartments(user["id"])
        token = create_access_token(user_id=user["id"], role=user["role"])

        return LoginResponse(
            access_token=token,
            user=UserOut(
                id=user["id"],
                username=user["username"],
                full_name=user["full_name"],
                email=user["email"],
                phone=user["phone"],
                role=user["role"],
            ),
            apartments=[ApartmentOut(**apt) for apt in apartments_raw],
        )

    def get_current_profile(self, user_id: int) -> MeResponse:
        """Lấy hồ sơ người dùng hiện tại cùng danh sách căn hộ gắn kèm."""
        user = self.user_dao.get_by_id(user_id)
        if user is None or user["is_active"] != 1:
            raise HTTPException(
                status_code=401,
                detail={
                    "error": {
                        "code": "AUTH_REQUIRED",
                        "message": "Tài khoản không tồn tại hoặc đã bị khóa.",
                        "details": {},
                    }
                },
            )

        apartments_raw = self.user_dao.get_user_apartments(user["id"])
        return MeResponse(
            user=UserOut(
                id=user["id"],
                username=user["username"],
                full_name=user["full_name"],
                email=user["email"],
                phone=user["phone"],
                role=user["role"],
            ),
            apartments=[ApartmentOut(**apt) for apt in apartments_raw],
        )
