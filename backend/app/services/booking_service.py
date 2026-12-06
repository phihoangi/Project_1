"""Tầng nghiệp vụ `BookingService` cho `UC-03`, `UC-04`, `UC-05`.

Tuân thủ thiết kế tại `docs/02-thietke/03-thiet-ke-lop-va-ai.md`:
- Biểu phí: ưu tiên `flat_fee > 0`, ngược lại tách khoảng `[start_at, end_at)` theo mốc `17:30`.
- Hạn mức: tối đa `1` đơn `confirmed` / ngày / căn hộ / nhóm tiện ích (`category`).
- Chống đặt trùng giờ 2 lớp: `threading.Lock` + giao dịch SQLite `BEGIN IMMEDIATE`.
- Hủy lịch nguyên tử (`WHERE id = ? AND status = 'confirmed'`) chỉ khi `now < start_at`.
"""

from __future__ import annotations

import threading
from datetime import date, datetime, timedelta, timezone
from typing import Any

from fastapi import HTTPException

from backend.app.config import AppConfig, get_config
from backend.app.dao.amenity_dao import AmenityDAO
from backend.app.dao.booking_dao import BookingDAO
from backend.app.dao.user_dao import UserDAO
from backend.app.database import booking_write_lock, get_connection
from backend.app.schemas.booking import (
    BookingDetailOut,
    BookingListResponse,
    CreateBookingRequest,
)

VN_TZ = timezone(timedelta(hours=7))


def _now_vn() -> datetime:
    return datetime.now(VN_TZ).replace(tzinfo=None, microsecond=0)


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


def _parse_hhmm(target_date: date, hhmm: str) -> datetime:
    try:
        hour, minute = map(int, hhmm.split(":"))
        return datetime(target_date.year, target_date.month, target_date.day, hour, minute)
    except ValueError as exc:
        raise _api_error(
            400,
            "BOOKING_INVALID_TIME",
            "Định dạng giờ đặt không hợp lệ.",
            {"time": hhmm},
        ) from exc


class BookingService:
    """Xử lý toàn bộ nghiệp vụ đặt, xem và hủy lịch tiện ích."""

    def __init__(
        self,
        booking_dao: BookingDAO | None = None,
        amenity_dao: AmenityDAO | None = None,
        user_dao: UserDAO | None = None,
        write_lock: threading.Lock | None = None,
        config: AppConfig | None = None,
    ) -> None:
        self.booking_dao = booking_dao or BookingDAO()
        self.amenity_dao = amenity_dao or AmenityDAO()
        self.user_dao = user_dao or UserDAO()
        self.write_lock = write_lock or booking_write_lock
        self.config = config or get_config()

    def calculate_fee(
        self,
        amenity: dict[str, Any],
        start_at: datetime,
        end_at: datetime,
    ) -> int:
        """Tính phí đặt chỗ: `flat_fee` hoặc tách phút theo mốc `17:30`."""
        if amenity["flat_fee"] > 0:
            return int(amenity["flat_fee"])

        cutoff_h, cutoff_m = map(int, self.config.evening_cutoff_time.split(":"))
        cutoff = datetime(start_at.year, start_at.month, start_at.day, cutoff_h, cutoff_m)

        day_end = min(end_at, cutoff)
        day_minutes = max(0, int((day_end - start_at).total_seconds() // 60))

        evening_start = max(start_at, cutoff)
        evening_minutes = max(0, int((end_at - evening_start).total_seconds() // 60))

        total = (
            (day_minutes / 60.0) * amenity["day_fee_per_hour"]
            + (evening_minutes / 60.0) * amenity["evening_fee_per_hour"]
        )
        return int(round(total))

    @staticmethod
    def derive_display_status(booking: dict[str, Any], now: datetime) -> str:
        """Suy diễn trạng thái hiển thị thời gian thực từ `status` và mốc `now`."""
        if booking["status"] == "cancelled":
            return "cancelled"
        start_at = datetime.fromisoformat(booking["start_at"])
        end_at = datetime.fromisoformat(booking["end_at"])
        if now >= end_at:
            return "completed"
        if start_at <= now < end_at:
            return "in_use"
        return "confirmed"

    def _to_detail_out(self, row: dict[str, Any], now: datetime) -> BookingDetailOut:
        return BookingDetailOut(
            **row,
            display_status=self.derive_display_status(row, now),
        )

    def create_booking(
        self,
        user_id: int,
        req: CreateBookingRequest,
        *,
        now: datetime | None = None,
    ) -> BookingDetailOut:
        """Tạo lịch đặt tiện ích (`UC-03`) với khóa đồng thời 2 lớp."""
        current_now = now or _now_vn()

        # 1. Kiểm tra quyền sở hữu căn hộ (403)
        apt = self.user_dao.user_owns_apartment(user_id, req.apartment_id)
        if apt is None:
            raise _api_error(
                403,
                "APARTMENT_ACCESS_DENIED",
                "Bạn không có quyền thao tác với căn hộ này.",
                {"apartment_id": req.apartment_id},
            )

        # 2. Kiểm tra tiện ích & phân khu (404 / 403 / 400)
        amenity = self.amenity_dao.get_by_id(req.amenity_id)
        if amenity is None or not amenity["is_active"]:
            raise _api_error(
                404,
                "AMENITY_NOT_FOUND",
                "Không tìm thấy tiện ích hoặc tiện ích đang tạm bảo trì.",
                {"amenity_id": req.amenity_id},
            )

        if amenity["zone"] != "ALL" and amenity["zone"] != apt["zone"]:
            raise _api_error(
                403,
                "AMENITY_ZONE_MISMATCH",
                "Tiện ích này chỉ phục vụ cư dân thuộc phân khu tương ứng.",
                {"amenity_zone": amenity["zone"], "apartment_zone": apt["zone"]},
            )

        if not amenity["requires_booking"]:
            raise _api_error(
                400,
                "AMENITY_NO_BOOKING_REQUIRED",
                "Tiện ích này mở tự do, không cần đặt chỗ trước.",
                {"amenity_id": req.amenity_id},
            )

        # 3. Kiểm tra thời gian, thời lượng & số người (400)
        start_at = _parse_hhmm(req.booking_date, req.start_time)
        end_at = _parse_hhmm(req.booking_date, req.end_time)
        open_dt = _parse_hhmm(req.booking_date, amenity["open_time"])
        close_dt = _parse_hhmm(req.booking_date, amenity["close_time"])

        if start_at >= end_at or start_at <= current_now or start_at < open_dt or end_at > close_dt:
            raise _api_error(
                400,
                "BOOKING_INVALID_TIME",
                "Khung giờ đặt phải nằm trong giờ mở cửa, ở tương lai và giờ kết thúc sau giờ bắt đầu.",
                {
                    "open_time": amenity["open_time"],
                    "close_time": amenity["close_time"],
                    "start_time": req.start_time,
                    "end_time": req.end_time,
                },
            )

        duration_min = int((end_at - start_at).total_seconds() // 60)
        if (
            duration_min < amenity["min_duration_min"]
            or duration_min > amenity["max_duration_min"]
        ):
            raise _api_error(
                400,
                "BOOKING_DURATION_OUT_OF_RANGE",
                f"Thời lượng đặt phải từ {amenity['min_duration_min']} đến {amenity['max_duration_min']} phút.",
                {
                    "duration_min": duration_min,
                    "min_duration_min": amenity["min_duration_min"],
                    "max_duration_min": amenity["max_duration_min"],
                },
            )

        if req.guest_count > amenity["max_guests"]:
            raise _api_error(
                400,
                "BOOKING_GUEST_LIMIT_EXCEEDED",
                f"Số người tham gia tối đa của tiện ích này là {amenity['max_guests']}.",
                {"guest_count": req.guest_count, "max_guests": amenity["max_guests"]},
            )

        # 4. Tính phí chốt (snapshot) tại thời điểm đặt
        fee_amount = self.calculate_fee(amenity, start_at, end_at)
        date_str = req.booking_date.isoformat()
        start_iso = start_at.isoformat(timespec="seconds")
        end_iso = end_at.isoformat(timespec="seconds")
        now_iso = current_now.isoformat(timespec="seconds")

        # 5. Khóa đồng thời 2 lớp: threading.Lock + SQLite BEGIN IMMEDIATE
        with self.write_lock:
            conn = get_connection(self.booking_dao.db_path, isolation_level=None)
            try:
                conn.execute("BEGIN IMMEDIATE;")

                quota_count = self.booking_dao.count_confirmed_by_apartment_category_and_date(
                    conn=conn,
                    apartment_id=req.apartment_id,
                    category=amenity["category"],
                    booking_date=date_str,
                )
                if quota_count >= 1:
                    conn.execute("ROLLBACK;")
                    raise _api_error(
                        409,
                        "BOOKING_DAILY_QUOTA_EXCEEDED",
                        "Mỗi căn hộ chỉ được giữ tối đa 1 lượt đặt còn hiệu lực/ngày cho mỗi nhóm tiện ích.",
                        {
                            "apartment_id": req.apartment_id,
                            "category": amenity["category"],
                            "booking_date": date_str,
                        },
                    )

                overlap = self.booking_dao.find_overlapping(
                    conn=conn,
                    amenity_id=req.amenity_id,
                    start_at=start_iso,
                    end_at=end_iso,
                )
                if overlap is not None:
                    conn.execute("ROLLBACK;")
                    raise _api_error(
                        409,
                        "BOOKING_TIME_CONFLICT",
                        f"Khung giờ {req.start_time} - {req.end_time} vừa có người đặt trước.",
                        {
                            "amenity_id": req.amenity_id,
                            "booking_date": date_str,
                        },
                    )

                created = self.booking_dao.create(
                    conn,
                    {
                        "user_id": user_id,
                        "apartment_id": req.apartment_id,
                        "amenity_id": req.amenity_id,
                        "booking_date": date_str,
                        "start_at": start_iso,
                        "end_at": end_iso,
                        "guest_count": req.guest_count,
                        "fee_amount": fee_amount,
                        "note": req.note,
                        "created_at": now_iso,
                        "updated_at": now_iso,
                    },
                )
                conn.execute("COMMIT;")
            except HTTPException:
                raise
            except Exception:
                if conn.in_transaction:
                    conn.execute("ROLLBACK;")
                raise
            finally:
                conn.close()

        return self._to_detail_out(created, current_now)

    def list_my_bookings(
        self,
        user_id: int,
        status: str | None = None,
        apartment_id: int | None = None,
        *,
        now: datetime | None = None,
    ) -> BookingListResponse:
        """Lấy danh sách lịch đặt cá nhân (`UC-04`) kèm `display_status` thời gian thực."""
        if apartment_id is not None:
            if self.user_dao.user_owns_apartment(user_id, apartment_id) is None:
                raise _api_error(
                    403,
                    "APARTMENT_ACCESS_DENIED",
                    "Bạn không có quyền xem lịch đặt của căn hộ này.",
                    {"apartment_id": apartment_id},
                )

        current_now = now or _now_vn()
        rows = self.booking_dao.list_by_user(
            user_id=user_id,
            status=status,
            apartment_id=apartment_id,
        )
        items = [self._to_detail_out(row, current_now) for row in rows]
        return BookingListResponse(items=items, total=len(items))

    def cancel_booking(
        self,
        user_id: int,
        booking_id: int,
        *,
        now: datetime | None = None,
    ) -> BookingDetailOut:
        """Hủy lịch đặt của bản thân khi chưa đến giờ bắt đầu (`UC-05`)."""
        current_now = now or _now_vn()
        booking = self.booking_dao.get_by_id(booking_id)
        if booking is None:
            raise _api_error(
                404,
                "BOOKING_NOT_FOUND",
                "Không tìm thấy lịch đặt tiện ích.",
                {"booking_id": booking_id},
            )

        if booking["user_id"] != user_id:
            raise _api_error(
                403,
                "BOOKING_ACCESS_DENIED",
                "Bạn không có quyền hủy lịch đặt của người khác.",
                {"booking_id": booking_id},
            )

        if booking["status"] == "cancelled":
            raise _api_error(
                409,
                "BOOKING_ALREADY_CANCELLED",
                "Lịch đặt này đã được hủy trước đó.",
                {"booking_id": booking_id},
            )

        start_at = datetime.fromisoformat(booking["start_at"])
        if current_now >= start_at:
            raise _api_error(
                400,
                "BOOKING_ALREADY_COMPLETED",
                "Không thể hủy lịch đặt đã đến hoặc đã qua giờ bắt đầu.",
                {"booking_id": booking_id},
            )

        updated_at = current_now.isoformat(timespec="seconds")
        updated_rows = self.booking_dao.cancel_if_confirmed(booking_id, updated_at)
        if updated_rows == 0:
            raise _api_error(
                409,
                "BOOKING_ALREADY_CANCELLED",
                "Lịch đặt vừa được hủy bởi một thao tác khác.",
                {"booking_id": booking_id},
            )

        refreshed = self.booking_dao.get_by_id(booking_id)
        return self._to_detail_out(refreshed, current_now)
