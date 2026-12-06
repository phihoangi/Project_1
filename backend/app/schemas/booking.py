"""Pydantic DTO cho nhóm API Đặt & Hủy lịch tiện ích (`UC-03`, `UC-04`, `UC-05`)."""

from __future__ import annotations

from datetime import date
from typing import Literal

from pydantic import BaseModel, Field, field_validator


class CreateBookingRequest(BaseModel):
    """Dữ liệu đầu vào `POST /api/bookings` (`UC-03`)."""

    amenity_id: int = Field(..., ge=1)
    apartment_id: int = Field(..., ge=1)
    booking_date: date
    start_time: str = Field(..., pattern=r"^\d{2}:\d{2}$")
    end_time: str = Field(..., pattern=r"^\d{2}:\d{2}$")
    guest_count: int = Field(default=1, ge=1)
    note: str | None = Field(default=None, max_length=255)

    @field_validator("note")
    @classmethod
    def _clean_note(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = value.strip()
        return stripped if stripped else None


class BookingDetailOut(BaseModel):
    """Thông tin chi tiết một lịch đặt tiện ích."""

    id: int
    user_id: int
    apartment_id: int
    apartment_code: str
    amenity_id: int
    amenity_name: str
    booking_date: str
    start_at: str
    end_at: str
    guest_count: int
    fee_amount: int
    status: Literal["confirmed", "cancelled"]
    display_status: Literal["confirmed", "in_use", "completed", "cancelled"]
    note: str | None = None
    created_at: str
    updated_at: str


class BookingListResponse(BaseModel):
    """Kết quả trả về của `GET /api/bookings/me` (`UC-04`)."""

    items: list[BookingDetailOut]
    total: int
