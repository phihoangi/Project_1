"""Tầng truy cập dữ liệu `BookingDAO` cho bảng `bookings`.

Tuân thủ thiết kế tại `docs/02-thietke/02-thiet-ke-csdl.md` & `03-thiet-ke-lop-va-ai.md`:
- Các hàm kiểm tra hạn mức, kiểm tra trùng lịch và ghi (`count_confirmed_...`,
  `find_overlapping`, `create`) nhận trực tiếp `conn` đang mở giao dịch `BEGIN IMMEDIATE`.
- Hủy lịch dùng câu lệnh nguyên tử `WHERE id = ? AND status = 'confirmed'` để chống hủy đúp đồng thời.
"""

from __future__ import annotations

import sqlite3
from typing import Any

from backend.app.database import get_connection


class BookingDAO:
    """DAO phụ trách truy vấn và cập nhật lịch đặt tiện ích."""

    def __init__(self, db_path: str | None = None) -> None:
        self.db_path = db_path

    def list_confirmed_by_amenity_and_date(
        self, amenity_id: int, booking_date: str
    ) -> list[dict[str, Any]]:
        """Lấy các lịch `confirmed` của một tiện ích trong một ngày (`YYYY-MM-DD`)."""
        conn = get_connection(self.db_path)
        try:
            rows = conn.execute(
                """
                SELECT id, start_at, end_at
                FROM bookings
                WHERE amenity_id = ?
                  AND booking_date = ?
                  AND status = 'confirmed'
                ORDER BY start_at ASC;
                """,
                (amenity_id, booking_date),
            ).fetchall()
            return [dict(row) for row in rows]
        finally:
            conn.close()

    def count_confirmed_by_apartment_category_and_date(
        self,
        conn: sqlite3.Connection,
        apartment_id: int,
        category: str,
        booking_date: str,
    ) -> int:
        """Đếm số lịch `confirmed` trong ngày của một căn hộ theo nhóm tiện ích (`category`)."""
        row = conn.execute(
            """
            SELECT COUNT(*) AS cnt
            FROM bookings b
            JOIN amenities a ON a.id = b.amenity_id
            WHERE b.apartment_id = ?
              AND a.category = ?
              AND b.booking_date = ?
              AND b.status = 'confirmed';
            """,
            (apartment_id, category, booking_date),
        ).fetchone()
        return int(row["cnt"]) if row else 0

    def find_overlapping(
        self,
        conn: sqlite3.Connection,
        amenity_id: int,
        start_at: str,
        end_at: str,
    ) -> dict[str, Any] | None:
        """Tìm một lịch `confirmed` giao nhau với `[start_at, end_at)` trên cùng tiện ích."""
        row = conn.execute(
            """
            SELECT id, start_at, end_at
            FROM bookings
            WHERE amenity_id = ?
              AND status = 'confirmed'
              AND start_at < ?
              AND end_at > ?
            LIMIT 1;
            """,
            (amenity_id, end_at, start_at),
        ).fetchone()
        return dict(row) if row is not None else None

    def create(self, conn: sqlite3.Connection, data: dict[str, Any]) -> dict[str, Any]:
        """Chèn bản ghi lịch đặt mới trong giao dịch đang mở và trả về đầy đủ chi tiết."""
        cursor = conn.execute(
            """
            INSERT INTO bookings (
                user_id, apartment_id, amenity_id, booking_date,
                start_at, end_at, guest_count, fee_amount,
                status, note, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'confirmed', ?, ?, ?);
            """,
            (
                data["user_id"],
                data["apartment_id"],
                data["amenity_id"],
                data["booking_date"],
                data["start_at"],
                data["end_at"],
                data["guest_count"],
                data["fee_amount"],
                data.get("note"),
                data["created_at"],
                data["updated_at"],
            ),
        )
        booking_id = cursor.lastrowid
        row = conn.execute(
            """
            SELECT b.id, b.user_id, b.apartment_id, a.apartment_code,
                   b.amenity_id, am.name AS amenity_name,
                   b.booking_date, b.start_at, b.end_at, b.guest_count,
                   b.fee_amount, b.status, b.note, b.created_at, b.updated_at
            FROM bookings b
            JOIN apartments a ON a.id = b.apartment_id
            JOIN amenities am ON am.id = b.amenity_id
            WHERE b.id = ?
            LIMIT 1;
            """,
            (booking_id,),
        ).fetchone()
        return dict(row)

    def list_by_user(
        self,
        user_id: int,
        status: str | None = None,
        apartment_id: int | None = None,
    ) -> list[dict[str, Any]]:
        """Lấy danh sách lịch đặt của cư dân, hỗ trợ lọc theo `status` và `apartment_id`."""
        conditions = ["b.user_id = ?"]
        params: list[Any] = [user_id]

        if status:
            conditions.append("b.status = ?")
            params.append(status)

        if apartment_id is not None:
            conditions.append("b.apartment_id = ?")
            params.append(apartment_id)

        sql = f"""
            SELECT b.id, b.user_id, b.apartment_id, a.apartment_code,
                   b.amenity_id, am.name AS amenity_name,
                   b.booking_date, b.start_at, b.end_at, b.guest_count,
                   b.fee_amount, b.status, b.note, b.created_at, b.updated_at
            FROM bookings b
            JOIN apartments a ON a.id = b.apartment_id
            JOIN amenities am ON am.id = b.amenity_id
            WHERE {' AND '.join(conditions)}
            ORDER BY b.created_at DESC, b.id DESC;
        """

        conn = get_connection(self.db_path)
        try:
            rows = conn.execute(sql, params).fetchall()
            return [dict(row) for row in rows]
        finally:
            conn.close()

    def get_by_id(self, booking_id: int) -> dict[str, Any] | None:
        """Lấy chi tiết một lịch đặt kèm mã căn hộ và tên tiện ích."""
        conn = get_connection(self.db_path)
        try:
            row = conn.execute(
                """
                SELECT b.id, b.user_id, b.apartment_id, a.apartment_code,
                       b.amenity_id, am.name AS amenity_name,
                       b.booking_date, b.start_at, b.end_at, b.guest_count,
                       b.fee_amount, b.status, b.note, b.created_at, b.updated_at
                FROM bookings b
                JOIN apartments a ON a.id = b.apartment_id
                JOIN amenities am ON am.id = b.amenity_id
                WHERE b.id = ?
                LIMIT 1;
                """,
                (booking_id,),
            ).fetchone()
            return dict(row) if row is not None else None
        finally:
            conn.close()

    def cancel_if_confirmed(self, booking_id: int, updated_at: str) -> int:
        """Hủy lịch nguyên tử nếu đang `confirmed`; trả về số dòng cập nhật (0 hoặc 1)."""
        conn = get_connection(self.db_path)
        try:
            cursor = conn.execute(
                """
                UPDATE bookings
                SET status = 'cancelled', updated_at = ?
                WHERE id = ? AND status = 'confirmed';
                """,
                (updated_at, booking_id),
            )
            conn.commit()
            return cursor.rowcount
        finally:
            conn.close()
