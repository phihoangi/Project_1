"""Router điều hướng API nhóm Phiếu phản ánh & Quản trị BQL (`UC-06` .. `UC-10`)."""

from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Body, Depends, File, Form, Query, UploadFile, status

from backend.app.schemas.ticket import (
    CancelTicketRequest,
    ManagerTicketListResponse,
    TicketCategory,
    TicketDetailOut,
    TicketListResponse,
    TicketStatus,
    UpdateTicketStatusRequest,
)
from backend.app.security import get_current_user, require_manager, require_resident
from backend.app.services.ticket_service import TicketService

router = APIRouter(tags=["Tickets"])


def get_ticket_service() -> TicketService:
    return TicketService()


@router.post("/api/tickets", response_model=TicketDetailOut, status_code=status.HTTP_201_CREATED)
async def create_ticket(
    apartment_id: int = Form(...),
    title: str = Form(...),
    category: str = Form(...),
    location: str = Form(...),
    description: str = Form(...),
    priority: str = Form(default="normal"),
    files: list[UploadFile] | None = File(default=None),
    current_user: dict[str, Any] = Depends(require_resident),
    service: TicketService = Depends(get_ticket_service),
) -> TicketDetailOut:
    """Cư dân gửi phiếu phản ánh / báo hỏng kèm `0..10` tệp ảnh/video (`UC-06`)."""
    return await service.create_ticket(
        user_id=current_user["id"],
        apartment_id=apartment_id,
        title=title,
        category=category,
        location=location,
        description=description,
        priority=priority,
        files=files,
    )


@router.get("/api/tickets/me", response_model=TicketListResponse)
def list_my_tickets(
    ticket_status: TicketStatus | None = Query(default=None, alias="status"),
    current_user: dict[str, Any] = Depends(require_resident),
    service: TicketService = Depends(get_ticket_service),
) -> TicketListResponse:
    """Cư dân xem danh sách phiếu phản ánh đã gửi (`UC-07`)."""
    return service.list_my_tickets(user_id=current_user["id"], status=ticket_status)


@router.get("/api/tickets/{ticket_id}", response_model=TicketDetailOut)
def get_ticket_detail(
    ticket_id: int,
    current_user: dict[str, Any] = Depends(get_current_user),
    service: TicketService = Depends(get_ticket_service),
) -> TicketDetailOut:
    """Xem chi tiết 1 phiếu phản ánh kèm danh sách tệp đính kèm (`UC-07`, `UC-09`)."""
    return service.get_ticket_detail(actor=current_user, ticket_id=ticket_id)


@router.patch("/api/tickets/{ticket_id}/cancel", response_model=TicketDetailOut)
def cancel_my_ticket(
    ticket_id: int,
    payload: CancelTicketRequest | None = Body(default=None),
    current_user: dict[str, Any] = Depends(require_resident),
    service: TicketService = Depends(get_ticket_service),
) -> TicketDetailOut:
    """Cư dân tự hủy phiếu của mình khi đang ở trạng thái `new` (`UC-08`)."""
    return service.cancel_my_ticket(
        user_id=current_user["id"],
        ticket_id=ticket_id,
        req=payload,
    )


@router.get("/api/manager/tickets", response_model=ManagerTicketListResponse)
def list_all_tickets_for_manager(
    ticket_status: TicketStatus | None = Query(default=None, alias="status"),
    category: TicketCategory | None = Query(default=None),
    zone: str | None = Query(default=None),
    keyword: str | None = Query(default=None),
    _manager: dict[str, Any] = Depends(require_manager),
    service: TicketService = Depends(get_ticket_service),
) -> ManagerTicketListResponse:
    """Ban quản lý xem, lọc và thống kê toàn bộ phiếu phản ánh (`UC-09`)."""
    return service.list_all_tickets(
        status=ticket_status,
        category=category,
        zone=zone,
        keyword=keyword,
    )


@router.patch("/api/manager/tickets/{ticket_id}/status", response_model=TicketDetailOut)
def update_ticket_status_for_manager(
    ticket_id: int,
    payload: UpdateTicketStatusRequest,
    manager: dict[str, Any] = Depends(require_manager),
    service: TicketService = Depends(get_ticket_service),
) -> TicketDetailOut:
    """Ban quản lý chuyển trạng thái 1 chiều `new -> in_progress -> done` (`UC-10`)."""
    return service.update_ticket_status(
        manager_id=manager["id"],
        ticket_id=ticket_id,
        req=payload,
    )
