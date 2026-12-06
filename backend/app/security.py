"""Tầng bảo mật: băm/kiểm tra mật khẩu (`bcrypt`), tạo/giải mã JWT và phân quyền FastAPI.

Tuân thủ hợp đồng API (`docs/02-thietke/04-hop-dong-api.md`):
- Thiếu token, token sai hoặc hết hạn -> `401` với `error.code = "AUTH_REQUIRED"`.
- Sai vai trò (`resident` / `manager`) -> `403` với `error.code = "FORBIDDEN"`.
"""

from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import Any, Callable

import bcrypt
import jwt
from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from backend.app.config import get_config

bearer_scheme = HTTPBearer(auto_error=False)


def _auth_required_error(message: str = "Phiên đăng nhập không hợp lệ hoặc đã hết hạn.") -> HTTPException:
    """Tạo lỗi chuẩn 401 AUTH_REQUIRED theo khuôn JSON thống nhất."""
    return HTTPException(
        status_code=401,
        detail={
            "error": {
                "code": "AUTH_REQUIRED",
                "message": message,
                "details": {},
            }
        },
    )


def hash_password(plain_password: str) -> str:
    """Băm mật khẩu văn bản thuần bằng bcrypt."""
    return bcrypt.hashpw(plain_password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(plain_password: str, password_hash: str) -> bool:
    """So khớp mật khẩu nhập vào với chuỗi băm bcrypt trong CSDL."""
    try:
        return bcrypt.checkpw(plain_password.encode("utf-8"), password_hash.encode("utf-8"))
    except ValueError:
        return False


def create_access_token(
    user_id: int,
    role: str,
    *,
    expires_delta_sec: int | None = None,
) -> str:
    """Sinh JWT Bearer token chứa `sub` (user_id) và `role`.

    Tham số `expires_delta_sec` cho phép kiểm thử (`pytest`) tạo token đã hết hạn
    (ví dụ truyền `-60` cho `TC-01.1.4-1`).
    """
    config = get_config()
    now = datetime.now(timezone.utc)
    delta = (
        timedelta(seconds=expires_delta_sec)
        if expires_delta_sec is not None
        else timedelta(hours=config.jwt_expire_hours)
    )
    payload = {
        "sub": str(user_id),
        "role": role,
        "iat": int(now.timestamp()),
        "exp": int((now + delta).timestamp()),
    }
    return jwt.encode(payload, config.jwt_secret, algorithm=config.jwt_algorithm)


def decode_access_token(token: str) -> dict[str, Any]:
    """Giải mã và xác thực JWT; ném `401 AUTH_REQUIRED` nếu sai chữ ký hoặc hết hạn."""
    config = get_config()
    try:
        payload = jwt.decode(
            token,
            config.jwt_secret,
            algorithms=[config.jwt_algorithm],
        )
    except jwt.ExpiredSignatureError as exc:
        raise _auth_required_error("Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.") from exc
    except jwt.InvalidTokenError as exc:
        raise _auth_required_error("Token xác thực không hợp lệ.") from exc

    sub = payload.get("sub")
    role = payload.get("role")
    if not sub or role not in ("resident", "manager"):
        raise _auth_required_error("Token xác thực thiếu thông tin người dùng.")
    return payload


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> dict[str, Any]:
    """FastAPI Dependency xác thực Bearer Token và trả về hồ sơ người dùng đang hoạt động."""
    if credentials is None or credentials.scheme.lower() != "bearer" or not credentials.credentials:
        raise _auth_required_error("Vui lòng đăng nhập để tiếp tục.")

    payload = decode_access_token(credentials.credentials)
    try:
        user_id = int(payload["sub"])
    except (TypeError, ValueError) as exc:
        raise _auth_required_error("Mã người dùng trong token không hợp lệ.") from exc

    # Import lười để tách biệt vòng đời module và luôn đi qua tầng DAO
    from backend.app.dao.user_dao import UserDAO

    user = UserDAO().get_by_id(user_id)
    if user is None or user["is_active"] != 1:
        raise _auth_required_error("Tài khoản không tồn tại hoặc đã bị khóa.")

    return {
        "id": user["id"],
        "username": user["username"],
        "full_name": user["full_name"],
        "email": user["email"],
        "phone": user["phone"],
        "role": user["role"],
    }


def require_role(*allowed_roles: str) -> Callable[..., dict[str, Any]]:
    """Tạo FastAPI Dependency kiểm tra vai trò (`resident` / `manager`)."""

    def _role_checker(current_user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
        if current_user["role"] not in allowed_roles:
            raise HTTPException(
                status_code=403,
                detail={
                    "error": {
                        "code": "FORBIDDEN",
                        "message": "Bạn không có quyền thực hiện thao tác này.",
                        "details": {"required_roles": list(allowed_roles)},
                    }
                },
            )
        return current_user

    return _role_checker


require_resident = require_role("resident")
require_manager = require_role("manager")
