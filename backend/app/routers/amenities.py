"""Router điều hướng API nhóm Tiện ích & Lịch trống (`UC-02` — `/api/amenities`)."""

from __future__ import annotations

from datetime import date
from typing import Any, Literal

from fastapi import APIRouter, Depends, Query

from backend.app.schemas.amenity import AmenityListResponse, SlotAvailabilityResponse
from backend.app.security import get_current_user
from backend.app.services.amenity_service import AmenityService

router = APIRouter(prefix="/api/amenities", tags=["Amenities"])


def get_amenity_service() -> AmenityService:
    return AmenityService()


@router.get("", response_model=AmenityListResponse)
def list_amenities(
    zone: str | None = Query(default=None),
    category: Literal["sports", "bbq", "pool", "gym", "lake"] | None = Query(default=None),
    keyword: str | None = Query(default=None),
    _current_user: dict[str, Any] = Depends(get_current_user),
    service: AmenityService = Depends(get_amenity_service),
) -> AmenityListResponse:
    """Liệt kê tiện ích đang hoạt động (`is_active = 1`) theo phân khu, nhóm, từ khóa."""
    return service.list_amenities(zone=zone, category=category, keyword=keyword)


@router.get("/{amenity_id}/slots", response_model=SlotAvailabilityResponse)
def get_amenity_slots(
    amenity_id: int,
    booking_date: date = Query(..., alias="date"),
    _current_user: dict[str, Any] = Depends(get_current_user),
    service: AmenityService = Depends(get_amenity_service),
) -> SlotAvailabilityResponse:
    """Lấy danh sách khoảng giờ đã đặt và lưới `slots[]` theo ngày cho `DayTimeline`."""
    return service.get_available_slots(amenity_id=amenity_id, booking_date=booking_date)
