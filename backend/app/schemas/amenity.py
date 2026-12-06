"""Pydantic DTO cho nhóm API Tiện ích & Lịch trống (`UC-02`: `/api/amenities/*`)."""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel


class AmenitySummary(BaseModel):
    """Thông tin tóm tắt một tiện ích đang phục vụ (`is_active = 1`)."""

    id: int
    name: str
    category: Literal["sports", "bbq", "pool", "gym", "lake"]
    zone: str
    open_time: str
    close_time: str
    min_duration_min: int
    max_duration_min: int
    slot_step_min: int
    max_guests: int
    requires_booking: bool
    day_fee_per_hour: int
    evening_fee_per_hour: int
    flat_fee: int
    description: str | None = None


class AmenityListResponse(BaseModel):
    """Kết quả trả về của `GET /api/amenities`."""

    items: list[AmenitySummary]
    total: int


class BookedRangeOut(BaseModel):
    """Một khoảng thời gian đã có lịch `confirmed` trong ngày."""

    start_time: str
    end_time: str


class SlotOut(BaseModel):
    """Một ô khung giờ trên `DayTimeline`."""

    start_time: str
    end_time: str
    status: Literal["available", "booked", "past"]


class SlotAvailabilityResponse(BaseModel):
    """Kết quả trả về của `GET /api/amenities/{amenity_id}/slots`."""

    amenity_id: int
    amenity_name: str
    date: str
    open_time: str
    close_time: str
    slot_step_min: int
    requires_booking: bool
    booked_ranges: list[BookedRangeOut]
    slots: list[SlotOut]
