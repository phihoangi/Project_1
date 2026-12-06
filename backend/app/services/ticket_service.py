"""Tầng nghiệp vụ `TicketService` cho `UC-06` .. `UC-10`.

Tuân thủ thiết kế tại `docs/02-thietke/03-thiet-ke-lop-va-ai.md` & `04-hop-dong-api.md`:
- `create_ticket`: kiểm tra quyền sở hữu căn hộ, độ dài trường văn bản, số tệp `0..10`,
  MIME (`image/jpeg|png|webp <= 5MB`, `video/mp4|webm <= 20MB`), đổi tên UUID lưu trong
  `uploads/tickets/` và xóa sạch tệp đã ghi nếu giao dịch DB thất bại.
- `cancel_my_ticket`: hủy mềm nguyên tử chỉ khi `status == 'new'`, lưu `cancel_reason`.
- `update_ticket_status`: máy trạng thái 1 chiều nghiêm ngặt `new -> in_progress -> done`
  với câu lệnh cập nhật nguyên tử chống xung đột đồng thời (`409 TICKET_STATUS_CONFLICT`).
"""

from __future__ import annotations

import uuid
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any

from fastapi import HTTPException, UploadFile

from backend.app.config import AppConfig, get_config
from backend.app.dao.ticket_dao import TicketDAO
from backend.app.dao.user_dao import UserDAO
from backend.app.schemas.ticket import (
    CancelTicketRequest,
    ManagerTicketItemOut,
    ManagerTicketListResponse,
    TicketDetailOut,
    TicketListResponse,
    TicketStatusSummary,
    TicketSummaryOut,
    UpdateTicketStatusRequest,
)

VN_TZ = timezone(timedelta(hours=7))

MIME_TO_EXT: dict[str, tuple[str, str]] = {
    "image/jpeg": ("image", ".jpg"),
    "image/png": ("image", ".png"),
    "image/webp": ("image", ".webp"),
    "video/mp4": ("video", ".mp4"),
    "video/webm": ("video", ".webm"),
}

ALLOWED_TRANSITIONS: set[tuple[str, str]] = {
    ("new", "in_progress"),
    ("in_progress", "done"),
}

VALID_CATEGORIES = {"electric", "water", "elevator", "sanitation", "security", "other"}
VALID_PRIORITIES = {"low", "normal", "high", "urgent"}


def _now_iso() -> str:
    return datetime.now(VN_TZ).replace(tzinfo=None, microsecond=0).isoformat(timespec="seconds")


def _api_error(
    status_code: int,
    code: str,
    message: str,
    details: dict[str, Any] | None = None,
) -> HTTPException:
    return HTTPException(
        status_code=status_code,
        detail={
            "error": {
                "code": code,
                "message": message,
                "details": details or {},
            }
        },
    )


class TicketService:
    """Xử lý nghiệp vụ gửi, xem, hủy và quản trị phiếu phản ánh / báo hỏng."""

    def __init__(
        self,
        ticket_dao: TicketDAO | None = None,
        user_dao: UserDAO | None = None,
        config: AppConfig | None = None,
    ) -> None:
        self.ticket_dao = ticket_dao or TicketDAO()
        self.user_dao = user_dao or UserDAO()
        self.config = config or get_config()

    async def create_ticket(
        self,
        user_id: int,
        *,
        apartment_id: int,
        title: str,
        category: str,
        location: str,
        description: str,
        priority: str = "normal",
        files: list[UploadFile] | None = None,
    ) -> TicketDetailOut:
        """Tạo phiếu phản ánh mới kèm `0..10` tệp ảnh/video đính kèm (`UC-06`)."""
        # 1. Kiểm tra quyền sở hữu căn hộ (403)
        if self.user_dao.user_owns_apartment(user_id, apartment_id) is None:
            raise _api_error(
                403,
                "APARTMENT_ACCESS_DENIED",
                "Bạn không có quyền gửi phản ánh cho căn hộ này.",
                {"apartment_id": apartment_id},
            )

        # 2. Kiểm tra dữ liệu đầu vào văn bản (422)
        clean_title = title.strip()
        clean_location = location.strip()
        clean_desc = description.strip()
        clean_category = category.strip()
        clean_priority = (priority or "normal").strip()

        if len(clean_title) < 5 or len(clean_title) > 150:
            raise _api_error(
                422,
                "VALIDATION_ERROR",
                "Tiêu đề phải dài từ 5 đến 150 ký tự.",
                {"field": "title"},
            )
        if not clean_location or len(clean_location) > 200:
            raise _api_error(
                422,
                "VALIDATION_ERROR",
                "Vui lòng nhập vị trí cụ thể xảy ra sự cố.",
                {"field": "location"},
            )
        if len(clean_desc) < 10:
            raise _api_error(
                422,
                "VALIDATION_ERROR",
                "Mô tả chi tiết sự cố phải có ít nhất 10 ký tự.",
                {"field": "description"},
            )
        if clean_category not in VALID_CATEGORIES:
            raise _api_error(
                422,
                "VALIDATION_ERROR",
                "Danh mục sự cố không hợp lệ.",
                {"field": "category"},
            )
        if clean_priority not in VALID_PRIORITIES:
            raise _api_error(
                422,
                "VALIDATION_ERROR",
                "Mức độ ưu tiên không hợp lệ.",
                {"field": "priority"},
            )

        # 3. Kiểm tra số lượng tệp đính kèm (0..10)
        upload_list = [f for f in (files or []) if f is not None and f.filename]
        if len(upload_list) > self.config.max_ticket_attachments:
            raise _api_error(
                422,
                "ATTACHMENT_COUNT_EXCEEDED",
                f"Chỉ được đính kèm tối đa {self.config.max_ticket_attachments} tệp ảnh/video.",
                {"count": len(upload_list), "max": self.config.max_ticket_attachments},
            )

        # 4. Kiểm tra MIME & dung lượng toàn bộ tệp trước khi ghi đĩa
        now_iso = _now_iso()
        staged_files: list[tuple[dict[str, Any], bytes]] = []
        for upload in upload_list:
            mime = (upload.content_type or "").lower().strip()
            if mime not in MIME_TO_EXT:
                raise _api_error(
                    415,
                    "ATTACHMENT_UNSUPPORTED_TYPE",
                    f"Định dạng tệp '{upload.filename}' không được hỗ trợ.",
                    {"file_name": upload.filename, "mime_type": mime},
                )

            file_type, ext = MIME_TO_EXT[mime]
            max_bytes = (
                self.config.max_image_bytes
                if file_type == "image"
                else self.config.max_video_bytes
            )
            content = await upload.read()
            file_size = len(content)
            if file_size > max_bytes:
                limit_mb = max_bytes // (1024 * 1024)
                raise _api_error(
                    413,
                    "ATTACHMENT_TOO_LARGE",
                    f"Tệp '{upload.filename}' vượt quá dung lượng tối đa {limit_mb}MB.",
                    {
                        "file_name": upload.filename,
                        "file_size": file_size,
                        "max_bytes": max_bytes,
                    },
                )

            stored_name = f"{uuid.uuid4()}{ext}"
            staged_files.append(
                (
                    {
                        "file_name": upload.filename,
                        "stored_name": stored_name,
                        "file_type": file_type,
                        "mime_type": mime,
                        "file_size": file_size,
                        "created_at": now_iso,
                    },
                    content,
                )
            )

        # 5. Ghi tệp xuống `uploads/tickets/` và lưu DB trong 1 transaction; xóa tệp nếu lỗi
        upload_dir = Path(self.config.upload_dir)
        upload_dir.mkdir(parents=True, exist_ok=True)
        written_paths: list[Path] = []
        try:
            attachments_meta: list[dict[str, Any]] = []
            for meta, content in staged_files:
                dest = upload_dir / meta["stored_name"]
                dest.write_bytes(content)
                written_paths.append(dest)
                attachments_meta.append(meta)

            ticket_id = self.ticket_dao.create_with_attachments(
                ticket_data={
                    "user_id": user_id,
                    "apartment_id": apartment_id,
                    "title": clean_title,
                    "category": clean_category,
                    "location": clean_location,
                    "description": clean_desc,
                    "priority": clean_priority,
                    "created_at": now_iso,
                    "updated_at": now_iso,
                },
                attachments=attachments_meta,
            )
        except Exception:
            for path in written_paths:
                try:
                    path.unlink(missing_ok=True)
                except OSError:
                    pass
            raise

        detail = self.ticket_dao.get_detail_by_id(ticket_id)
        return TicketDetailOut(**detail)

    def list_my_tickets(
        self,
        user_id: int,
        status: str | None = None,
    ) -> TicketListResponse:
        """Lấy danh sách phiếu phản ánh của cư dân (`UC-07`)."""
        rows = self.ticket_dao.list_by_user(user_id=user_id, status=status)
        items = [TicketSummaryOut(**row) for row in rows]
        return TicketListResponse(items=items, total=len(items))

    def get_ticket_detail(
        self,
        actor: dict[str, Any],
        ticket_id: int,
    ) -> TicketDetailOut:
        """Xem chi tiết 1 phiếu (chủ phiếu `resident` hoặc `manager`) (`UC-07`, `UC-09`)."""
        detail = self.ticket_dao.get_detail_by_id(ticket_id)
        if detail is None:
            raise _api_error(
                404,
                "TICKET_NOT_FOUND",
                "Không tìm thấy phiếu phản ánh.",
                {"ticket_id": ticket_id},
            )

        if actor["role"] != "manager" and detail["user_id"] != actor["id"]:
            raise _api_error(
                403,
                "TICKET_ACCESS_DENIED",
                "Bạn không có quyền xem phiếu phản ánh của người khác.",
                {"ticket_id": ticket_id},
            )

        return TicketDetailOut(**detail)

    def cancel_my_ticket(
        self,
        user_id: int,
        ticket_id: int,
        req: CancelTicketRequest | None = None,
    ) -> TicketDetailOut:
        """Cư dân tự hủy mềm phiếu khi đang ở trạng thái `new` (`UC-08`)."""
        detail = self.ticket_dao.get_detail_by_id(ticket_id)
        if detail is None:
            raise _api_error(
                404,
                "TICKET_NOT_FOUND",
                "Không tìm thấy phiếu phản ánh.",
                {"ticket_id": ticket_id},
            )

        if detail["user_id"] != user_id:
            raise _api_error(
                403,
                "TICKET_ACCESS_DENIED",
                "Bạn không có quyền hủy phiếu phản ánh của người khác.",
                {"ticket_id": ticket_id},
            )

        if detail["status"] != "new":
            raise _api_error(
                409,
                "TICKET_CANCEL_CONFLICT",
                "Chỉ có thể hủy phiếu khi Ban quản lý chưa tiếp nhận (trạng thái Mới).",
                {"ticket_id": ticket_id, "current_status": detail["status"]},
            )

        cancel_reason = req.cancel_reason if req is not None else None
        updated_rows = self.ticket_dao.cancel_if_new(
            ticket_id=ticket_id,
            cancel_reason=cancel_reason,
            updated_at=_now_iso(),
        )
        if updated_rows == 0:
            raise _api_error(
                409,
                "TICKET_CANCEL_CONFLICT",
                "Trạng thái phiếu vừa thay đổi đồng thời, không thể hủy.",
                {"ticket_id": ticket_id},
            )

        refreshed = self.ticket_dao.get_detail_by_id(ticket_id)
        return TicketDetailOut(**refreshed)

    def list_all_tickets(
        self,
        status: str | None = None,
        category: str | None = None,
        zone: str | None = None,
        keyword: str | None = None,
    ) -> ManagerTicketListResponse:
        """Ban quản lý lọc toàn bộ phiếu phản ánh và lấy thống kê 4 trạng thái (`UC-09`)."""
        summary = TicketStatusSummary(**self.ticket_dao.count_by_status())
        rows = self.ticket_dao.list_all(
            status=status,
            category=category,
            zone=zone,
            keyword=keyword,
        )
        items = [ManagerTicketItemOut(**row) for row in rows]
        return ManagerTicketListResponse(summary=summary, items=items, total=len(items))

    def update_ticket_status(
        self,
        manager_id: int,
        ticket_id: int,
        req: UpdateTicketStatusRequest,
    ) -> TicketDetailOut:
        """Ban quản lý cập nhật trạng thái theo luồng 1 chiều `new -> in_progress -> done` (`UC-10`)."""
        detail = self.ticket_dao.get_detail_by_id(ticket_id)
        if detail is None:
            raise _api_error(
                404,
                "TICKET_NOT_FOUND",
                "Không tìm thấy phiếu phản ánh.",
                {"ticket_id": ticket_id},
            )

        current_status = detail["status"]
        if current_status in ("done", "cancelled"):
            raise _api_error(
                409,
                "TICKET_STATUS_CONFLICT",
                "Phiếu đã hoàn thành hoặc đã bị cư dân hủy, không thể cập nhật thêm.",
                {"ticket_id": ticket_id, "current_status": current_status},
            )

        if (current_status, req.status) not in ALLOWED_TRANSITIONS:
            raise _api_error(
                400,
                "TICKET_INVALID_STATUS_TRANSITION",
                "Chuyển trạng thái không hợp lệ; quy trình chỉ đi 1 chiều Mới -> Đang xử lý -> Hoàn thành.",
                {"current_status": current_status, "target_status": req.status},
            )

        updated_rows = self.ticket_dao.update_status_if_matches(
            ticket_id=ticket_id,
            expected_statuses=[current_status],
            new_status=req.status,
            priority=req.priority,
            manager_note=req.manager_note,
            updated_by=manager_id,
            updated_at=_now_iso(),
        )
        if updated_rows == 0:
            raise _api_error(
                409,
                "TICKET_STATUS_CONFLICT",
                "Trạng thái phản ánh vừa thay đổi đồng thời, vui lòng tải lại.",
                {"ticket_id": ticket_id},
            )

        refreshed = self.ticket_dao.get_detail_by_id(ticket_id)
        return TicketDetailOut(**refreshed)
