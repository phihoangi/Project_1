"""Router điều hướng API nhóm Đặt & Hủy lịch (`UC-03`, `UC-04`, `UC-05` — `/api/bookings`)."""

from __future__ import annotations

from typing import Any, Literal

from fastapi import APIRouter, Depends, Query, status

from backend.app.schemas.booking import (
    BookingDetailOut,
    BookingListResponse,
    CreateBookingRequest,
)
from backend.app.security import require_resident
from backend.app.services.booking_service import BookingService

router = APIRouter(prefix="/api/bookings", tags=["Bookings"])


def get_booking_service() -> BookingService:
    return BookingService()


@router.post("", response_model=BookingDetailOut, status_code=status.HTTP_201_CREATED)
def create_booking(
    payload: CreateBookingRequest,
    current_user: dict[str, Any] = Depends(require_resident),
    service: BookingService = Depends(get_booking_service),
) -> BookingDetailOut:
    """Tạo lịch đặt tiện ích cho căn hộ của cư dân (`UC-03`)."""
    return service.create_booking(user_id=current_user["id"], req=payload)


@router.get("/me", response_model=BookingListResponse)
def list_my_bookings(
    booking_status: Literal["confirmed", "cancelled"] | None = Query(
        default=None, alias="status"
    ),
    apartment_id: int | None = Query(default=None, ge=1),
    current_user: dict[str, Any] = Depends(require_resident),
    service: BookingService = Depends(get_booking_service),
) -> BookingListResponse:
    """Xem danh sách lịch đặt cá nhân của cư dân (`UC-04`)."""
    return service.list_my_bookings(
        user_id=current_user["id"],
        status=booking_status,
        apartment_id=apartment_id,
    )


@router.patch("/{booking_id}/cancel", response_model=BookingDetailOut)
def cancel_booking(
    booking_id: int,
    current_user: dict[str, Any] = Depends(require_resident),
    service: BookingService = Depends(get_booking_service),
) -> BookingDetailOut:
    """Hủy lịch đặt còn hiệu lực trước giờ bắt đầu (`UC-05`)."""
    return service.cancel_booking(user_id=current_user["id"], booking_id=booking_id)
