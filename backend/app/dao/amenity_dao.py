"""Tầng truy cập dữ liệu `AmenityDAO` cho bảng `amenities`.

Tuân thủ thiết kế tại `docs/02-thietke/02-thiet-ke-csdl.md` & `03-thiet-ke-lop-va-ai.md`:
- `list_by_zone(...)` luôn chỉ trả các tiện ích đang phục vụ (`is_active = 1`).
- Toàn bộ câu SQL dùng tham số `?` (prepared statement); riêng lọc `keyword` tiếng Việt
  có dấu được so khớp không phân biệt hoa thường bằng Unicode Python để khắc phục giới hạn
  `LOWER()` chỉ hỗ trợ ASCII của SQLite.
"""

from __future__ import annotations

import sqlite3
from typing import Any

from backend.app.database import get_connection


class AmenityDAO:
    """DAO phụ trách truy vấn danh mục tiện ích khu đô thị."""

    def __init__(self, db_path: str | None = None) -> None:
        self.db_path = db_path

    @staticmethod
    def _row_to_dict(row: sqlite3.Row) -> dict[str, Any]:
        return {
            "id": row["id"],
            "name": row["name"],
            "category": row["category"],
            "zone": row["zone"],
            "open_time": row["open_time"],
            "close_time": row["close_time"],
            "min_duration_min": row["min_duration_min"],
            "max_duration_min": row["max_duration_min"],
            "slot_step_min": row["slot_step_min"],
            "max_guests": row["max_guests"],
            "requires_booking": bool(row["requires_booking"]),
            "day_fee_per_hour": row["day_fee_per_hour"],
            "evening_fee_per_hour": row["evening_fee_per_hour"],
            "flat_fee": row["flat_fee"],
            "description": row["description"],
            "is_active": bool(row["is_active"]),
        }

    def list_by_zone(
        self,
        zone: str | None = None,
        category: str | None = None,
        keyword: str | None = None,
    ) -> list[dict[str, Any]]:
        """Liệt kê tiện ích đang hoạt động (`is_active = 1`) theo phân khu, nhóm và từ khóa."""
        conditions = ["is_active = 1"]
        params: list[Any] = []

        if zone and zone.strip():
            conditions.append("(zone = ? OR zone = 'ALL')")
            params.append(zone.strip())

        if category and category.strip():
            conditions.append("category = ?")
            params.append(category.strip())

        sql = f"""
            SELECT id, name, category, zone, open_time, close_time,
                   min_duration_min, max_duration_min, slot_step_min, max_guests,
                   requires_booking, day_fee_per_hour, evening_fee_per_hour, flat_fee,
                   description, is_active
            FROM amenities
            WHERE {' AND '.join(conditions)}
            ORDER BY id ASC;
        """

        conn = get_connection(self.db_path)
        try:
            rows = conn.execute(sql, params).fetchall()
            items = [self._row_to_dict(row) for row in rows]
        finally:
            conn.close()

        if keyword and keyword.strip():
            kw = keyword.strip().casefold()
            items = [
                item
                for item in items
                if kw in item["name"].casefold()
                or kw in (item["description"] or "").casefold()
            ]

        return items

    def get_by_id(self, amenity_id: int) -> dict[str, Any] | None:
        """Lấy chi tiết một tiện ích theo `amenities.id`."""
        conn = get_connection(self.db_path)
        try:
            row = conn.execute(
                """
                SELECT id, name, category, zone, open_time, close_time,
                       min_duration_min, max_duration_min, slot_step_min, max_guests,
                       requires_booking, day_fee_per_hour, evening_fee_per_hour, flat_fee,
                       description, is_active
                FROM amenities
                WHERE id = ?
                LIMIT 1;
                """,
                (amenity_id,),
            ).fetchone()
            return self._row_to_dict(row) if row is not None else None
        finally:
            conn.close()
