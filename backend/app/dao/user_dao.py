"""Tầng truy cập dữ liệu `UserDAO` cho 3 bảng `users`, `apartments`, `user_apartments`.

Tuân thủ mẫu DAO trong `docs/02-thietke/02-thiet-ke-csdl.md` & `03-thiet-ke-lop-va-ai.md`:
- Toàn bộ câu SQL dùng tham số `?` (prepared statement) chống SQL Injection.
- Cô lập hoàn toàn SQLite khỏi tầng nghiệp vụ `AuthService`, `BookingService`, `TicketService`.
"""

from __future__ import annotations

from typing import Any

from backend.app.database import get_connection


class UserDAO:
    """DAO phụ trách truy vấn tài khoản người dùng và quan hệ N-N với căn hộ."""

    def __init__(self, db_path: str | None = None) -> None:
        self.db_path = db_path

    def get_by_username(self, identifier: str) -> dict[str, Any] | None:
        """Tìm tài khoản theo `username` hoặc `email` (đều UNIQUE trong bảng `users`)."""
        conn = get_connection(self.db_path)
        try:
            row = conn.execute(
                """
                SELECT id, username, password_hash, full_name, phone, email, role, is_active, created_at
                FROM users
                WHERE username = ? OR email = ?
                LIMIT 1;
                """,
                (identifier, identifier),
            ).fetchone()
            return dict(row) if row is not None else None
        finally:
            conn.close()

    def get_by_id(self, user_id: int) -> dict[str, Any] | None:
        """Tìm tài khoản theo mã định danh `users.id`."""
        conn = get_connection(self.db_path)
        try:
            row = conn.execute(
                """
                SELECT id, username, password_hash, full_name, phone, email, role, is_active, created_at
                FROM users
                WHERE id = ?
                LIMIT 1;
                """,
                (user_id,),
            ).fetchone()
            return dict(row) if row is not None else None
        finally:
            conn.close()

    def get_user_apartments(self, user_id: int) -> list[dict[str, Any]]:
        """Lấy danh sách căn hộ gắn với tài khoản, ưu tiên căn mặc định (`is_default=1`) lên đầu."""
        conn = get_connection(self.db_path)
        try:
            rows = conn.execute(
                """
                SELECT a.id AS apartment_id,
                       a.apartment_code,
                       a.zone,
                       a.building,
                       a.floor,
                       ua.relation_type,
                       ua.is_default
                FROM user_apartments ua
                JOIN apartments a ON a.id = ua.apartment_id
                WHERE ua.user_id = ?
                ORDER BY ua.is_default DESC, a.id ASC;
                """,
                (user_id,),
            ).fetchall()
            return [
                {
                    "apartment_id": row["apartment_id"],
                    "apartment_code": row["apartment_code"],
                    "zone": row["zone"],
                    "building": row["building"],
                    "floor": row["floor"],
                    "relation_type": row["relation_type"],
                    "is_default": bool(row["is_default"]),
                }
                for row in rows
            ]
        finally:
            conn.close()

    def user_owns_apartment(self, user_id: int, apartment_id: int) -> dict[str, Any] | None:
        """Kiểm tra cư dân có gắn với căn hộ hay không; trả thông tin căn hộ (gồm `zone`) nếu hợp lệ."""
        conn = get_connection(self.db_path)
        try:
            row = conn.execute(
                """
                SELECT a.id AS apartment_id,
                       a.apartment_code,
                       a.zone,
                       a.building,
                       a.floor,
                       ua.relation_type,
                       ua.is_default
                FROM user_apartments ua
                JOIN apartments a ON a.id = ua.apartment_id
                WHERE ua.user_id = ? AND ua.apartment_id = ?
                LIMIT 1;
                """,
                (user_id, apartment_id),
            ).fetchone()
            if row is None:
                return None
            return {
                "apartment_id": row["apartment_id"],
                "apartment_code": row["apartment_code"],
                "zone": row["zone"],
                "building": row["building"],
                "floor": row["floor"],
                "relation_type": row["relation_type"],
                "is_default": bool(row["is_default"]),
            }
        finally:
            conn.close()
