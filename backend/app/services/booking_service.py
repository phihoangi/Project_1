from datetime import date, datetime, time, timedelta
import threading
import uuid
from typing import Any
from sqlalchemy import text
from sqlalchemy.orm import Session, joinedload

from app.models import Amenity, Booking, Resource, User
from app.services.knowledge_service import strip_accents

# Process-wide lock to serialize booking writes when running with SQLite across threads
_BOOKING_WRITE_LOCK = threading.Lock()


def _parse_hhmm(hhmm: str) -> time:
    parts = hhmm.strip().split(":")
    return time(int(parts[0]), int(parts[1]))


def _parse_date(date_str: str | date) -> date:
    if isinstance(date_str, date) and not isinstance(date_str, datetime):
        return date_str
    return datetime.strptime(str(date_str).strip(), "%Y-%m-%d").date()


def resolve_amenity(db: Session, amenity_identifier: str | int | None) -> Amenity | None:
    if amenity_identifier is None:
        return None
    amenities = db.query(Amenity).options(joinedload(Amenity.resources)).all()
    if isinstance(amenity_identifier, int) or str(amenity_identifier).isdigit():
        aid = int(amenity_identifier)
        for a in amenities:
            if a.id == aid:
                return a
    q = strip_accents(str(amenity_identifier).strip().lower())
    for a in amenities:
        if a.code.lower() == q or strip_accents(a.name.lower()) == q:
            return a
    for a in amenities:
        haystack = strip_accents(f"{a.code} {a.name} {a.category}").lower()
        if q in haystack or any(tok in haystack for tok in q.split() if len(tok) >= 3 and tok not in {"san", "khu"}):
            return a
    return None


def resolve_resource(
    db: Session,
    resource_identifier: str | int | None,
    amenity: Amenity | None = None,
) -> Resource | None:
    if resource_identifier is None:
        return None
    query_obj = db.query(Resource).options(joinedload(Resource.amenity))
    if amenity:
        query_obj = query_obj.filter(Resource.amenity_id == amenity.id)
    resources = query_obj.all()

    if isinstance(resource_identifier, int) or str(resource_identifier).isdigit():
        rid = int(resource_identifier)
        for r in resources:
            if r.id == rid:
                return r
    q = strip_accents(str(resource_identifier).strip().lower())
    for r in resources:
        if r.code.lower() == q or strip_accents(r.name.lower()) == q:
            return r
    for r in resources:
        if q in strip_accents(f"{r.code} {r.name} {r.location_detail}").lower():
            return r
    return None


def _is_zone_allowed(user_zone: str | None, amenity: Amenity, resource: Resource) -> bool:
    if user_zone is None:
        return True  # manager or unrestricted context
    allowed = resource.allowed_zones or amenity.allowed_zones
    if not allowed:
        return True
    return user_zone in allowed


def _has_conflict(db: Session, resource_id: int, start_at: datetime, end_at: datetime) -> bool:
    conflict = (
        db.query(Booking)
        .filter(
            Booking.resource_id == resource_id,
            Booking.status == "confirmed",
            Booking.start_at < end_at,
            Booking.end_at > start_at,
        )
        .first()
    )
    return conflict is not None


def _compute_daily_free_slots(
    db: Session,
    amenity: Amenity,
    resource: Resource,
    target_date: date,
    duration_min: int = 60,
) -> list[str]:
    if amenity.slot_mode == "shift" and amenity.shifts:
        free_shifts = []
        for sh in amenity.shifts:
            st = datetime.combine(target_date, _parse_hhmm(sh["start"]))
            et = datetime.combine(target_date, _parse_hhmm(sh["end"]))
            if not _has_conflict(db, resource.id, st, et):
                free_shifts.append(f"{sh['start']}-{sh['end']} ({sh.get('name', 'Ca')})")
        return free_shifts

    open_t = _parse_hhmm(amenity.open_time)
    close_t = _parse_hhmm(amenity.close_time)
    cursor = datetime.combine(target_date, open_t)
    end_limit = datetime.combine(target_date, close_t)
    dur = timedelta(minutes=duration_min)
    step = timedelta(minutes=60)
    slots: list[str] = []
    while cursor + dur <= end_limit:
        slot_end = cursor + dur
        if not _has_conflict(db, resource.id, cursor, slot_end):
            slots.append(f"{cursor.strftime('%H:%M')}-{slot_end.strftime('%H:%M')}")
        cursor += step
    return slots


def check_availability(
    db: Session,
    amenity_identifier: str | int,
    target_date_str: str | date,
    start_time_str: str | None = None,
    duration_min: int | None = None,
    resource_identifier: str | int | None = None,
    user_zone: str | None = None,
) -> dict[str, Any]:
    amenity = resolve_amenity(db, amenity_identifier)
    if not amenity:
        return {
            "ok": False,
            "error_code": "AMENITY_NOT_FOUND",
            "message": f"Không tìm thấy tiện ích phù hợp với '{amenity_identifier}'.",
        }

    # R-09: Amenities that do not require booking
    if not amenity.requires_booking:
        return {
            "ok": True,
            "requires_booking": False,
            "amenity": {
                "id": amenity.id,
                "code": amenity.code,
                "name": amenity.name,
                "open_time": amenity.open_time,
                "close_time": amenity.close_time,
                "fee_note": amenity.fee_note,
                "rules": amenity.rules,
            },
            "message": (
                f"Tiện ích '{amenity.name}' mở cửa từ {amenity.open_time} đến {amenity.close_time}, "
                "phục vụ tự do theo quy định (không cần đặt lịch trước theo sân/bếp)."
            ),
        }

    try:
        target_date = _parse_date(target_date_str)
    except ValueError:
        return {
            "ok": False,
            "error_code": "INVALID_DATE",
            "message": f"Định dạng ngày '{target_date_str}' không hợp lệ (cần YYYY-MM-DD).",
        }

    resources = [r for r in amenity.resources if r.status == "active"]
    if resource_identifier:
        target_res = resolve_resource(db, resource_identifier, amenity=amenity)
        if not target_res:
            return {
                "ok": False,
                "error_code": "RESOURCE_NOT_FOUND",
                "message": f"Không tìm thấy sân/bếp '{resource_identifier}' thuộc '{amenity.name}'.",
            }
    else:
        target_res = None

    # If start_time_str is not provided, return overview of free slots across resources on target_date
    if not start_time_str:
        dur = duration_min or amenity.min_duration_min or 60
        overview = []
        for r in resources:
            zone_ok = _is_zone_allowed(user_zone, amenity, r)
            overview.append(
                {
                    "resource_id": r.id,
                    "resource_code": r.code,
                    "resource_name": r.name,
                    "location": r.location_detail,
                    "capacity": r.capacity,
                    "zone_allowed": zone_ok,
                    "allowed_zones": r.allowed_zones or amenity.allowed_zones,
                    "free_slots": _compute_daily_free_slots(db, amenity, r, target_date, dur) if zone_ok else [],
                }
            )
        return {
            "ok": True,
            "amenity_name": amenity.name,
            "date": target_date.isoformat(),
            "open_time": amenity.open_time,
            "close_time": amenity.close_time,
            "slot_mode": amenity.slot_mode,
            "shifts": amenity.shifts,
            "resources": overview,
        }

    # Specific start_time check
    try:
        start_t = _parse_hhmm(start_time_str)
    except Exception:
        return {
            "ok": False,
            "error_code": "INVALID_TIME",
            "message": f"Giờ bắt đầu '{start_time_str}' không hợp lệ (cần HH:MM).",
        }

    # For shift-based BBQ, auto-adjust duration to 240 mins if user asked 10:00 or 17:00
    if amenity.slot_mode == "shift" and amenity.shifts:
        matched_shift = None
        for sh in amenity.shifts:
            if _parse_hhmm(sh["start"]) == start_t:
                matched_shift = sh
                break
        if not matched_shift:
            shift_desc = ", ".join(f"{s['name']} ({s['start']}-{s['end']})" for s in amenity.shifts)
            return {
                "ok": False,
                "error_code": "INVALID_SHIFT",
                "message": f"'{amenity.name}' chỉ nhận đặt theo ca cố định: {shift_desc}.",
                "shifts": amenity.shifts,
            }
        sh_start = datetime.combine(target_date, _parse_hhmm(matched_shift["start"]))
        sh_end = datetime.combine(target_date, _parse_hhmm(matched_shift["end"]))
        dur = int((sh_end - sh_start).total_seconds() // 60)
    else:
        dur = duration_min or amenity.min_duration_min or 60

    start_at = datetime.combine(target_date, start_t)
    end_at = start_at + timedelta(minutes=dur)
    open_at = datetime.combine(target_date, _parse_hhmm(amenity.open_time))
    close_at = datetime.combine(target_date, _parse_hhmm(amenity.close_time))

    # R-02: Opening hours check
    if start_at < open_at or end_at > close_at:
        return {
            "ok": False,
            "error_code": "OUTSIDE_OPENING_HOURS",
            "message": (
                f"Khung giờ {start_at.strftime('%H:%M')}-{end_at.strftime('%H:%M')} nằm ngoài giờ mở cửa "
                f"của {amenity.name} ({amenity.open_time}-{amenity.close_time})."
            ),
            "open_time": amenity.open_time,
            "close_time": amenity.close_time,
        }

    # R-03: Duration check for courts
    if amenity.slot_mode != "shift":
        if dur < amenity.min_duration_min or dur > amenity.max_duration_min or dur % 30 != 0:
            return {
                "ok": False,
                "error_code": "INVALID_DURATION",
                "message": (
                    f"Thời lượng đặt '{amenity.name}' phải từ {amenity.min_duration_min} đến "
                    f"{amenity.max_duration_min} phút và là bội số của 30 phút."
                ),
            }

    available_resources: list[dict[str, Any]] = []
    busy_resources: list[dict[str, Any]] = []
    zone_restricted_resources: list[dict[str, Any]] = []

    candidates = [target_res] if target_res else resources
    for r in candidates:
        if not _is_zone_allowed(user_zone, amenity, r):
            zone_restricted_resources.append(
                {
                    "resource_id": r.id,
                    "resource_code": r.code,
                    "resource_name": r.name,
                    "allowed_zones": r.allowed_zones or amenity.allowed_zones,
                }
            )
            continue
        if _has_conflict(db, r.id, start_at, end_at):
            busy_resources.append(
                {
                    "resource_id": r.id,
                    "resource_code": r.code,
                    "resource_name": r.name,
                    "location": r.location_detail,
                }
            )
        else:
            available_resources.append(
                {
                    "resource_id": r.id,
                    "resource_code": r.code,
                    "resource_name": r.name,
                    "capacity": r.capacity,
                    "location": r.location_detail,
                }
            )

    # Compute alternative suggestions if target resource or all resources are busy
    alternative_resources: list[dict[str, Any]] = []
    alternative_slots: list[str] = []
    if not available_resources:
        # Check other resources of the same amenity at the same time
        for r in resources:
            if target_res and r.id == target_res.id:
                continue
            if _is_zone_allowed(user_zone, amenity, r) and not _has_conflict(db, r.id, start_at, end_at):
                alternative_resources.append(
                    {
                        "resource_id": r.id,
                        "resource_code": r.code,
                        "resource_name": r.name,
                        "location": r.location_detail,
                    }
                )
        # Check nearest free slots on the same day for target_res (or first allowed resource)
        ref_res = target_res if (target_res and _is_zone_allowed(user_zone, amenity, target_res)) else next(
            (r for r in resources if _is_zone_allowed(user_zone, amenity, r)), None
        )
        if ref_res:
            all_slots = _compute_daily_free_slots(db, amenity, ref_res, target_date, dur)
            alternative_slots = all_slots[:3]

    return {
        "ok": True,
        "amenity_id": amenity.id,
        "amenity_name": amenity.name,
        "date": target_date.isoformat(),
        "start_time": start_at.strftime("%H:%M"),
        "end_time": end_at.strftime("%H:%M"),
        "duration_min": dur,
        "fee_note": amenity.fee_note,
        "available_resources": available_resources,
        "busy_resources": busy_resources,
        "zone_restricted_resources": zone_restricted_resources,
        "alternatives": {
            "other_resources_same_time": alternative_resources,
            "nearest_free_slots_same_day": alternative_slots,
        },
    }


def create_booking(
    db: Session,
    user: User,
    resource_identifier: int | str,
    target_date_str: str | date,
    start_time_str: str,
    duration_min: int = 60,
    participants: int = 2,
    now_override: datetime | None = None,
) -> dict[str, Any]:
    if user.role != "resident":
        return {
            "ok": False,
            "error_code": "FORBIDDEN_ROLE",
            "message": "Chỉ tài khoản Cư dân gắn với căn hộ mới được tạo lịch đặt tiện ích.",
        }

    now = now_override or datetime.now()
    user_zone = user.apartment.zone if user.apartment else None

    with _BOOKING_WRITE_LOCK:
        dialect = db.bind.dialect.name if db.bind else "sqlite"

        res = resolve_resource(db, resource_identifier)
        if not res:
            db.rollback()
            return {
                "ok": False,
                "error_code": "RESOURCE_NOT_FOUND",
                "message": f"Không tìm thấy tài nguyên sân/bếp '{resource_identifier}'.",
            }
        if dialect != "sqlite":
            res = db.query(Resource).filter(Resource.id == res.id).with_for_update().first()

        if res.status != "active":
            db.rollback()
            return {
                "ok": False,
                "error_code": "RESOURCE_UNAVAILABLE",
                "message": f"Tài nguyên '{res.name}' hiện đang tạm ngưng hoạt động để bảo trì.",
            }

        amenity = res.amenity

        # R-09: Requires booking check
        if not amenity.requires_booking:
            db.rollback()
            return {
                "ok": False,
                "error_code": "BOOKING_NOT_REQUIRED",
                "message": f"Tiện ích '{amenity.name}' không cần đặt lịch trước.",
            }

        # R-07: Zone check
        if not _is_zone_allowed(user_zone, amenity, res):
            db.rollback()
            return {
                "ok": False,
                "error_code": "ZONE_RESTRICTED",
                "message": (
                    f"Tài nguyên '{res.name}' thuộc khu khép kín chỉ dành cho phân khu "
                    f"{', '.join(res.allowed_zones or amenity.allowed_zones or [])}. "
                    f"Căn hộ của bạn thuộc phân khu '{user_zone}'."
                ),
            }

        try:
            target_date = _parse_date(target_date_str)
            start_t = _parse_hhmm(start_time_str)
        except Exception:
            db.rollback()
            return {
                "ok": False,
                "error_code": "INVALID_DATETIME",
                "message": "Ngày hoặc giờ bắt đầu không hợp lệ (cần YYYY-MM-DD và HH:MM).",
            }

        # R-04: BBQ shift & participants check
        if amenity.slot_mode == "shift" and amenity.shifts:
            matched_shift = next((s for s in amenity.shifts if _parse_hhmm(s["start"]) == start_t), None)
            if not matched_shift:
                db.rollback()
                shift_desc = ", ".join(f"{s['name']} ({s['start']}-{s['end']})" for s in amenity.shifts)
                return {
                    "ok": False,
                    "error_code": "INVALID_SHIFT",
                    "message": f"'{amenity.name}' chỉ nhận đặt theo ca cố định: {shift_desc}.",
                }
            sh_start = datetime.combine(target_date, _parse_hhmm(matched_shift["start"]))
            sh_end = datetime.combine(target_date, _parse_hhmm(matched_shift["end"]))
            duration_min = int((sh_end - sh_start).total_seconds() // 60)

        if participants < 1 or participants > res.capacity:
            db.rollback()
            return {
                "ok": False,
                "error_code": "INVALID_PARTICIPANTS",
                "message": f"Số người tham gia tại '{res.name}' phải từ 1 đến tối đa {res.capacity} người.",
            }

        start_at = datetime.combine(target_date, start_t)
        end_at = start_at + timedelta(minutes=duration_min)

        # R-05: Past & advance booking window check
        if start_at <= now:
            db.rollback()
            return {
                "ok": False,
                "error_code": "PAST_TIME",
                "message": "Không thể đặt lịch cho thời điểm trong quá khứ.",
            }

        days_ahead = (target_date - now.date()).days
        if days_ahead < amenity.advance_days_min or days_ahead > amenity.advance_days_max:
            db.rollback()
            return {
                "ok": False,
                "error_code": "ADVANCE_WINDOW_VIOLATION",
                "message": (
                    f"Quy định '{amenity.name}' yêu cầu đặt trước từ {amenity.advance_days_min} "
                    f"đến {amenity.advance_days_max} ngày (bạn đang đặt trước {days_ahead} ngày)."
                ),
            }

        # R-02: Opening hours check
        open_at = datetime.combine(target_date, _parse_hhmm(amenity.open_time))
        close_at = datetime.combine(target_date, _parse_hhmm(amenity.close_time))
        if start_at < open_at or end_at > close_at:
            db.rollback()
            return {
                "ok": False,
                "error_code": "OUTSIDE_OPENING_HOURS",
                "message": (
                    f"Khung giờ {start_at.strftime('%H:%M')}-{end_at.strftime('%H:%M')} nằm ngoài giờ mở cửa "
                    f"({amenity.open_time}-{amenity.close_time})."
                ),
            }

        # R-03: Duration check for courts
        if amenity.slot_mode != "shift":
            if (
                duration_min < amenity.min_duration_min
                or duration_min > amenity.max_duration_min
                or duration_min % 30 != 0
            ):
                db.rollback()
                return {
                    "ok": False,
                    "error_code": "INVALID_DURATION",
                    "message": (
                        f"Thời lượng đặt '{amenity.name}' phải từ {amenity.min_duration_min} đến "
                        f"{amenity.max_duration_min} phút và là bội số của 30 phút."
                    ),
                }

        # R-01: Conflict check right before insert
        if _has_conflict(db, res.id, start_at, end_at):
            db.rollback()
            avail_info = check_availability(
                db,
                amenity_identifier=amenity.id,
                target_date_str=target_date,
                start_time_str=start_time_str,
                duration_min=duration_min,
                resource_identifier=res.id,
                user_zone=user_zone,
            )
            return {
                "ok": False,
                "error_code": "CONFLICT",
                "message": (
                    f"Rất tiếc, '{res.name}' đã có người đặt trong khung giờ "
                    f"{start_at.strftime('%H:%M')}-{end_at.strftime('%H:%M')} ngày {target_date.isoformat()}."
                ),
                "alternatives": avail_info.get("alternatives", {}),
            }

        # R-06: Max 1 booking per day per apartment per amenity
        if user.apartment_id:
            day_start = datetime.combine(target_date, time(0, 0))
            day_end = datetime.combine(target_date, time(23, 59, 59))
            existing_apt_bookings = (
                db.query(Booking)
                .join(Resource, Booking.resource_id == Resource.id)
                .filter(
                    Booking.apartment_id == user.apartment_id,
                    Booking.status == "confirmed",
                    Resource.amenity_id == amenity.id,
                    Booking.start_at >= day_start,
                    Booking.start_at <= day_end,
                )
                .count()
            )
            if existing_apt_bookings >= amenity.max_per_day_per_apartment:
                db.rollback()
                return {
                    "ok": False,
                    "error_code": "APARTMENT_DAILY_LIMIT_EXCEEDED",
                    "message": (
                        f"Căn hộ của bạn đã đạt giới hạn tối đa {amenity.max_per_day_per_apartment} lượt đặt "
                        f"'{amenity.name}' trong ngày {target_date.isoformat()}."
                    ),
                }

        code = f"BK-{uuid.uuid4().hex[:6].upper()}"
        booking = Booking(
            code=code,
            resident_id=user.id,
            apartment_id=user.apartment_id,
            resource_id=res.id,
            start_at=start_at,
            end_at=end_at,
            participants=participants,
            status="confirmed",
        )
        db.add(booking)
        db.commit()
        db.refresh(booking)

        return {
            "ok": True,
            "booking": serialize_booking(booking),
            "message": (
                f"Đặt lịch thành công! Mã đặt chỗ: {booking.code} — {res.name} "
                f"({start_at.strftime('%H:%M')}-{end_at.strftime('%H:%M')} ngày {target_date.isoformat()})."
            ),
        }


def cancel_booking(
    db: Session,
    user: User,
    booking_identifier: str | int,
    now_override: datetime | None = None,
) -> dict[str, Any]:
    now = now_override or datetime.now()
    query_obj = db.query(Booking).options(
        joinedload(Booking.resource).joinedload(Resource.amenity),
        joinedload(Booking.resident),
        joinedload(Booking.apartment),
    )
    if isinstance(booking_identifier, int) or str(booking_identifier).isdigit():
        booking = query_obj.filter(Booking.id == int(booking_identifier)).first()
    else:
        bcode = str(booking_identifier).strip().upper().lstrip("#")
        booking = query_obj.filter(Booking.code == bcode).first()

    if not booking:
        return {
            "ok": False,
            "error_code": "BOOKING_NOT_FOUND",
            "message": f"Không tìm thấy lịch đặt với mã '{booking_identifier}'.",
        }

    # R-08: Ownership check (resident can only cancel their own booking)
    if user.role != "manager" and booking.resident_id != user.id:
        return {
            "ok": False,
            "error_code": "FORBIDDEN_NOT_OWNER",
            "message": "Bạn không có quyền hủy lịch đặt của cư dân khác.",
        }

    if booking.status == "cancelled":
        return {
            "ok": False,
            "error_code": "ALREADY_CANCELLED",
            "message": f"Lịch đặt {booking.code} đã được hủy trước đó.",
        }

    if booking.start_at <= now:
        return {
            "ok": False,
            "error_code": "ALREADY_STARTED_OR_PAST",
            "message": f"Không thể hủy lịch đặt {booking.code} vì đã tới hoặc qua giờ bắt đầu.",
        }

    booking.status = "cancelled"
    booking.cancelled_at = now
    db.commit()
    db.refresh(booking)
    return {
        "ok": True,
        "booking": serialize_booking(booking),
        "message": f"Đã hủy thành công lịch đặt {booking.code} ({booking.resource.name}).",
    }


def get_my_bookings(
    db: Session,
    user: User,
    upcoming_only: bool = False,
) -> list[dict[str, Any]]:
    q = (
        db.query(Booking)
        .options(
            joinedload(Booking.resource).joinedload(Resource.amenity),
            joinedload(Booking.resident),
            joinedload(Booking.apartment),
        )
        .filter(Booking.resident_id == user.id)
    )
    if upcoming_only:
        q = q.filter(Booking.status == "confirmed", Booking.end_at >= datetime.now())
    bookings = q.order_by(Booking.start_at.desc()).all()
    return [serialize_booking(b) for b in bookings]


def list_all_bookings(
    db: Session,
    date_filter: str | None = None,
    amenity_id: int | None = None,
    status_filter: str | None = None,
) -> list[dict[str, Any]]:
    q = db.query(Booking).options(
        joinedload(Booking.resource).joinedload(Resource.amenity),
        joinedload(Booking.resident),
        joinedload(Booking.apartment),
    )
    if date_filter:
        d = _parse_date(date_filter)
        q = q.filter(
            Booking.start_at >= datetime.combine(d, time(0, 0)),
            Booking.start_at <= datetime.combine(d, time(23, 59, 59)),
        )
    if amenity_id:
        q = q.join(Resource, Booking.resource_id == Resource.id).filter(Resource.amenity_id == amenity_id)
    if status_filter:
        q = q.filter(Booking.status == status_filter)
    bookings = q.order_by(Booking.start_at.desc()).all()
    return [serialize_booking(b) for b in bookings]


def serialize_booking(b: Booking) -> dict[str, Any]:
    return {
        "id": b.id,
        "code": b.code,
        "resident_id": b.resident_id,
        "resident_name": b.resident.full_name if b.resident else None,
        "apartment_code": b.apartment.code if b.apartment else None,
        "resource_id": b.resource_id,
        "resource_code": b.resource.code if b.resource else None,
        "resource_name": b.resource.name if b.resource else None,
        "amenity_id": b.resource.amenity_id if b.resource else None,
        "amenity_name": b.resource.amenity.name if (b.resource and b.resource.amenity) else None,
        "date": b.start_at.date().isoformat(),
        "start_time": b.start_at.strftime("%H:%M"),
        "end_time": b.end_at.strftime("%H:%M"),
        "start_at": b.start_at.isoformat(),
        "end_at": b.end_at.isoformat(),
        "participants": b.participants,
        "status": b.status,
        "created_at": b.created_at.isoformat() if b.created_at else None,
        "cancelled_at": b.cancelled_at.isoformat() if b.cancelled_at else None,
    }
