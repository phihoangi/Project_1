"""Tầng nghiệp vụ `AmenityService` cho `UC-02` (Tra cứu tiện ích & Lịch trống `DayTimeline`)."""

from __future__ import annotations

from datetime import date, datetime, timedelta, timezone

from fastapi import HTTPException

from backend.app.dao.amenity_dao import AmenityDAO
from backend.app.dao.booking_dao import BookingDAO
from backend.app.schemas.amenity import (
    AmenityListResponse,
    AmenitySummary,
    BookedRangeOut,
    SlotAvailabilityResponse,
    SlotOut,
)

VN_TZ = timezone(timedelta(hours=7))


def _now_vn() -> datetime:
    """Thời điểm hiện tại theo múi giờ Việt Nam (+07:00), dạng naive datetime."""
    return datetime.now(VN_TZ).replace(tzinfo=None, microsecond=0)


def _parse_hhmm(target_date: date, hhmm: str) -> datetime:
    hour, minute = map(int, hhmm.split(":"))
    return datetime(target_date.year, target_date.month, target_date.day, hour, minute)


class AmenityService:
    """Xử lý tra cứu tiện ích và sinh lưới khung giờ trống theo ngày."""

    def __init__(
        self,
        amenity_dao: AmenityDAO | None = None,
        booking_dao: BookingDAO | None = None,
    ) -> None:
        self.amenity_dao = amenity_dao or AmenityDAO()
        self.booking_dao = booking_dao or BookingDAO()

    def list_amenities(
        self,
        zone: str | None = None,
        category: str | None = None,
        keyword: str | None = None,
    ) -> AmenityListResponse:
        """Lọc danh sách tiện ích đang hoạt động (`is_active = 1`)."""
        rows = self.amenity_dao.list_by_zone(zone=zone, category=category, keyword=keyword)
        items = [AmenitySummary(**row) for row in rows]
        return AmenityListResponse(items=items, total=len(items))

    def get_available_slots(
        self,
        amenity_id: int,
        booking_date: date,
        *,
        now: datetime | None = None,
    ) -> SlotAvailabilityResponse:
        """Trả về các khoảng giờ đã đặt và lưới `slots[]` của tiện ích trong ngày."""
        current_now = now or _now_vn()
        if booking_date < current_now.date():
            raise HTTPException(
                status_code=400,
                detail={
                    "error": {
                        "code": "BOOKING_INVALID_TIME",
                        "message": "Không thể tra cứu lịch đặt cho ngày trong quá khứ.",
                        "details": {"date": booking_date.isoformat()},
                    }
                },
            )

        amenity = self.amenity_dao.get_by_id(amenity_id)
        if amenity is None or not amenity["is_active"]:
            raise HTTPException(
                status_code=404,
                detail={
                    "error": {
                        "code": "AMENITY_NOT_FOUND",
                        "message": "Không tìm thấy tiện ích hoặc tiện ích đang tạm bảo trì.",
                        "details": {"amenity_id": amenity_id},
                    }
                },
            )

        date_str = booking_date.isoformat()
        confirmed_bookings = self.booking_dao.list_confirmed_by_amenity_and_date(
            amenity_id=amenity_id,
            booking_date=date_str,
        )

        booked_intervals: list[tuple[datetime, datetime]] = []
        booked_ranges: list[BookedRangeOut] = []
        for item in confirmed_bookings:
            b_start = datetime.fromisoformat(item["start_at"])
            b_end = datetime.fromisoformat(item["end_at"])
            booked_intervals.append((b_start, b_end))
            booked_ranges.append(
                BookedRangeOut(
                    start_time=b_start.strftime("%H:%M"),
                    end_time=b_end.strftime("%H:%M"),
                )
            )

        step = timedelta(minutes=amenity["slot_step_min"])
        cursor = _parse_hhmm(booking_date, amenity["open_time"])
        close_dt = _parse_hhmm(booking_date, amenity["close_time"])

        slots: list[SlotOut] = []
        while cursor + step <= close_dt:
            slot_end = cursor + step
            is_booked = any(
                cursor < b_end and slot_end > b_start
                for b_start, b_end in booked_intervals
            )
            if is_booked:
                status = "booked"
            elif booking_date == current_now.date() and cursor <= current_now:
                status = "past"
            else:
                status = "available"

            slots.append(
                SlotOut(
                    start_time=cursor.strftime("%H:%M"),
                    end_time=slot_end.strftime("%H:%M"),
                    status=status,
                )
            )
            cursor = slot_end

        return SlotAvailabilityResponse(
            amenity_id=amenity["id"],
            amenity_name=amenity["name"],
            date=date_str,
            open_time=amenity["open_time"],
            close_time=amenity["close_time"],
            slot_step_min=amenity["slot_step_min"],
            requires_booking=amenity["requires_booking"],
            booked_ranges=booked_ranges,
            slots=slots,
        )
