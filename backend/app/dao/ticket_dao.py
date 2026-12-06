"""Tầng truy cập dữ liệu `TicketDAO` cho 2 bảng `tickets` và `ticket_attachments`.

Tuân thủ thiết kế tại `docs/02-thietke/02-thiet-ke-csdl.md` & `03-thiet-ke-lop-va-ai.md`:
- `create_with_attachments(...)` chèn phiếu và danh sách tệp trong cùng 1 transaction.
- `cancel_if_new(...)` và `update_status_if_matches(...)` dùng câu lệnh `UPDATE` nguyên tử
  kiểm tra trạng thái hiện tại ở mệnh đề `WHERE` để chống xung đột đồng thời (`UC-08` vs `UC-10`).
"""

from __future__ import annotations

from typing import Any

from backend.app.database import get_connection


class TicketDAO:
    """DAO phụ trách truy vấn và cập nhật phiếu phản ánh / báo hỏng."""

    def __init__(self, db_path: str | None = None) -> None:
        self.db_path = db_path

    def create_with_attachments(
        self,
        ticket_data: dict[str, Any],
        attachments: list[dict[str, Any]],
    ) -> int:
        """Chèn phiếu mới cùng toàn bộ tệp đính kèm trong 1 giao dịch duy nhất; trả về `ticket_id`."""
        conn = get_connection(self.db_path)
        try:
            cursor = conn.execute(
                """
                INSERT INTO tickets (
                    user_id, apartment_id, title, category, location, description,
                    priority, status, manager_note, cancel_reason, updated_by,
                    created_at, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, 'new', NULL, NULL, NULL, ?, ?);
                """,
                (
                    ticket_data["user_id"],
                    ticket_data["apartment_id"],
                    ticket_data["title"],
                    ticket_data["category"],
                    ticket_data["location"],
                    ticket_data["description"],
                    ticket_data["priority"],
                    ticket_data["created_at"],
                    ticket_data["updated_at"],
                ),
            )
            ticket_id = int(cursor.lastrowid)

            if attachments:
                conn.executemany(
                    """
                    INSERT INTO ticket_attachments (
                        ticket_id, file_name, stored_name, file_type,
                        mime_type, file_size, created_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?);
                    """,
                    [
                        (
                            ticket_id,
                            att["file_name"],
                            att["stored_name"],
                            att["file_type"],
                            att["mime_type"],
                            att["file_size"],
                            att["created_at"],
                        )
                        for att in attachments
                    ],
                )

            conn.commit()
            return ticket_id
        except Exception:
            conn.rollback()
            raise
        finally:
            conn.close()

    def list_by_user(
        self,
        user_id: int,
        status: str | None = None,
    ) -> list[dict[str, Any]]:
        """Lấy danh sách phiếu phản ánh của cư dân kèm số lượng tệp đính kèm."""
        conditions = ["t.user_id = ?"]
        params: list[Any] = [user_id]
        if status:
            conditions.append("t.status = ?")
            params.append(status)

        sql = f"""
            SELECT t.id, t.user_id, t.apartment_id, a.apartment_code, a.zone,
                   t.title, t.category, t.location, t.priority, t.status,
                   t.manager_note, t.cancel_reason, t.updated_by,
                   t.created_at, t.updated_at,
                   COUNT(ta.id) AS attachment_count
            FROM tickets t
            JOIN apartments a ON a.id = t.apartment_id
            LEFT JOIN ticket_attachments ta ON ta.ticket_id = t.id
            WHERE {' AND '.join(conditions)}
            GROUP BY t.id
            ORDER BY t.created_at DESC, t.id DESC;
        """

        conn = get_connection(self.db_path)
        try:
            rows = conn.execute(sql, params).fetchall()
            return [dict(row) for row in rows]
        finally:
            conn.close()

    def list_all(
        self,
        status: str | None = None,
        category: str | None = None,
        zone: str | None = None,
        keyword: str | None = None,
    ) -> list[dict[str, Any]]:
        """Ban quản lý lọc danh sách toàn bộ phiếu phản ánh trên khu đô thị."""
        conditions: list[str] = ["1 = 1"]
        params: list[Any] = []

        if status:
            conditions.append("t.status = ?")
            params.append(status)
        if category:
            conditions.append("t.category = ?")
            params.append(category)
        if zone and zone.strip():
            conditions.append("a.zone = ?")
            params.append(zone.strip())

        sql = f"""
            SELECT t.id, t.user_id, u.full_name AS resident_name,
                   t.apartment_id, a.apartment_code, a.zone,
                   t.title, t.category, t.location, t.priority, t.status,
                   t.manager_note, t.cancel_reason, t.updated_by,
                   t.created_at, t.updated_at,
                   COUNT(ta.id) AS attachment_count
            FROM tickets t
            JOIN users u ON u.id = t.user_id
            JOIN apartments a ON a.id = t.apartment_id
            LEFT JOIN ticket_attachments ta ON ta.ticket_id = t.id
            WHERE {' AND '.join(conditions)}
            GROUP BY t.id
            ORDER BY t.created_at DESC, t.id DESC;
        """

        conn = get_connection(self.db_path)
        try:
            rows = conn.execute(sql, params).fetchall()
            items = [dict(row) for row in rows]
        finally:
            conn.close()

        if keyword and keyword.strip():
            kw = keyword.strip().casefold()
            items = [
                item
                for item in items
                if kw in item["title"].casefold()
                or kw in item["location"].casefold()
                or kw in item["apartment_code"].casefold()
                or kw in item["resident_name"].casefold()
            ]
        return items

    def count_by_status(self) -> dict[str, int]:
        """Thống kê số lượng phiếu theo 4 trạng thái trên toàn khu đô thị."""
        summary = {"new": 0, "in_progress": 0, "done": 0, "cancelled": 0}
        conn = get_connection(self.db_path)
        try:
            rows = conn.execute(
                "SELECT status, COUNT(*) AS cnt FROM tickets GROUP BY status;"
            ).fetchall()
            for row in rows:
                if row["status"] in summary:
                    summary[row["status"]] = int(row["cnt"])
            return summary
        finally:
            conn.close()

    def get_detail_by_id(self, ticket_id: int) -> dict[str, Any] | None:
        """Lấy chi tiết đầy đủ 1 phiếu kèm danh sách `attachments[]`."""
        conn = get_connection(self.db_path)
        try:
            row = conn.execute(
                """
                SELECT t.id, t.user_id, u.full_name AS resident_name,
                       t.apartment_id, a.apartment_code, a.zone,
                       t.title, t.category, t.location, t.description,
                       t.priority, t.status, t.manager_note, t.cancel_reason,
                       t.updated_by, t.created_at, t.updated_at
                FROM tickets t
                JOIN users u ON u.id = t.user_id
                JOIN apartments a ON a.id = t.apartment_id
                WHERE t.id = ?
                LIMIT 1;
                """,
                (ticket_id,),
            ).fetchone()
            if row is None:
                return None

            att_rows = conn.execute(
                """
                SELECT id, file_name, stored_name, file_type, mime_type, file_size, created_at
                FROM ticket_attachments
                WHERE ticket_id = ?
                ORDER BY id ASC;
                """,
                (ticket_id,),
            ).fetchall()

            detail = dict(row)
            detail["attachments"] = [
                {
                    **dict(att),
                    "url": f"/uploads/tickets/{att['stored_name']}",
                }
                for att in att_rows
            ]
            return detail
        finally:
            conn.close()

    def cancel_if_new(
        self,
        ticket_id: int,
        cancel_reason: str | None,
        updated_at: str,
    ) -> int:
        """Cư dân hủy mềm nguyên tử chỉ khi `status = 'new'`; trả về `rowcount` (0 hoặc 1)."""
        conn = get_connection(self.db_path)
        try:
            cursor = conn.execute(
                """
                UPDATE tickets
                SET status = 'cancelled',
                    cancel_reason = ?,
                    updated_at = ?
                WHERE id = ? AND status = 'new';
                """,
                (cancel_reason, updated_at, ticket_id),
            )
            conn.commit()
            return cursor.rowcount
        finally:
            conn.close()

    def update_status_if_matches(
        self,
        ticket_id: int,
        expected_statuses: list[str],
        new_status: str,
        priority: str | None,
        manager_note: str | None,
        updated_by: int,
        updated_at: str,
    ) -> int:
        """BQL cập nhật trạng thái nguyên tử `WHERE id = ? AND status IN (...)`; trả `rowcount`."""
        placeholders = ", ".join("?" for _ in expected_statuses)
        set_clauses = [
            "status = ?",
            "updated_by = ?",
            "updated_at = ?",
        ]
        params: list[Any] = [new_status, updated_by, updated_at]

        if priority is not None:
            set_clauses.append("priority = ?")
            params.append(priority)
        if manager_note is not None:
            set_clauses.append("manager_note = ?")
            params.append(manager_note)

        params.append(ticket_id)
        params.extend(expected_statuses)

        sql = f"""
            UPDATE tickets
            SET {', '.join(set_clauses)}
            WHERE id = ? AND status IN ({placeholders});
        """

        conn = get_connection(self.db_path)
        try:
            cursor = conn.execute(sql, params)
            conn.commit()
            return cursor.rowcount
        finally:
            conn.close()
