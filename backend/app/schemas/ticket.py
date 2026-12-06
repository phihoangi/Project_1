"""Pydantic DTO cho nhóm API Phiếu phản ánh & Quản trị BQL (`UC-06` .. `UC-10`)."""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field, field_validator

TicketCategory = Literal["electric", "water", "elevator", "sanitation", "security", "other"]
TicketPriority = Literal["low", "normal", "high", "urgent"]
TicketStatus = Literal["new", "in_progress", "done", "cancelled"]


class AttachmentOut(BaseModel):
    """Thông tin một tệp ảnh/video đính kèm của phiếu phản ánh."""

    id: int
    file_name: str
    stored_name: str
    file_type: Literal["image", "video"]
    mime_type: str
    file_size: int
    url: str


class TicketDetailOut(BaseModel):
    """Chi tiết đầy đủ một phiếu phản ánh kèm danh sách tệp đính kèm."""

    id: int
    user_id: int
    resident_name: str
    apartment_id: int
    apartment_code: str
    zone: str
    title: str
    category: TicketCategory
    location: str
    description: str
    priority: TicketPriority
    status: TicketStatus
    manager_note: str | None = None
    cancel_reason: str | None = None
    updated_by: int | None = None
    attachments: list[AttachmentOut]
    created_at: str
    updated_at: str


class TicketSummaryOut(BaseModel):
    """Tóm tắt một phiếu phản ánh trong danh sách của cư dân (`GET /api/tickets/me`)."""

    id: int
    apartment_id: int
    apartment_code: str
    zone: str
    title: str
    category: TicketCategory
    location: str
    priority: TicketPriority
    status: TicketStatus
    manager_note: str | None = None
    cancel_reason: str | None = None
    attachment_count: int
    created_at: str
    updated_at: str


class TicketListResponse(BaseModel):
    """Kết quả trả về của `GET /api/tickets/me`."""

    items: list[TicketSummaryOut]
    total: int


class CancelTicketRequest(BaseModel):
    """Dữ liệu đầu vào tùy chọn khi cư dân tự hủy phiếu (`UC-08`)."""

    cancel_reason: str | None = Field(default=None, max_length=250)

    @field_validator("cancel_reason")
    @classmethod
    def _clean_reason(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = value.strip()
        return stripped if stripped else None


class TicketStatusSummary(BaseModel):
    """Thống kê số lượng phiếu theo 4 trạng thái cho BQL (`UC-09`)."""

    new: int = 0
    in_progress: int = 0
    done: int = 0
    cancelled: int = 0


class ManagerTicketItemOut(BaseModel):
    """Một dòng phiếu trong bảng điều phối của BQL (`GET /api/manager/tickets`)."""

    id: int
    apartment_code: str
    zone: str
    resident_name: str
    title: str
    category: TicketCategory
    location: str
    priority: TicketPriority
    status: TicketStatus
    attachment_count: int
    created_at: str


class ManagerTicketListResponse(BaseModel):
    """Kết quả trả về của `GET /api/manager/tickets`."""

    summary: TicketStatusSummary
    items: list[ManagerTicketItemOut]
    total: int


class UpdateTicketStatusRequest(BaseModel):
    """Dữ liệu đầu vào `PATCH /api/manager/tickets/{ticket_id}/status` (`UC-10`)."""

    status: Literal["in_progress", "done"]
    priority: TicketPriority | None = None
    manager_note: str | None = Field(default=None, max_length=1000)

    @field_validator("manager_note")
    @classmethod
    def _clean_note(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = value.strip()
        return stripped if stripped else None
