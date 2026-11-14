import uuid
from typing import Any
from langchain_core.runnables import RunnableConfig
from langchain_core.tools import tool
from langgraph.types import interrupt

from app.db import session_scope
from app.models import Booking, Resource, User
from app.services import (
    amenity_service,
    booking_service,
     report_service,
    ticket_service,
)
from app.services.knowledge_service import knowledge_service
from sqlalchemy.orm import joinedload


def _get_user_from_config(db, config: RunnableConfig) -> User:
    configurable = (config or {}).get("configurable", {})
    user_id = configurable.get("user_id")
    if not user_id:
        raise ValueError("Missing user_id in server RunnableConfig.")
    user = (
        db.query(User)
        .options(joinedload(User.apartment))
        .filter(User.id == int(user_id))
        .first()
    )
    if not user:
        raise ValueError(f"User ID {user_id} not found.")
    return user


def _is_approved(decision: Any) -> bool:
    if isinstance(decision, bool):
        return decision
    if isinstance(decision, dict):
        return bool(decision.get("approved"))
    if isinstance(decision, str):
        return decision.strip().lower() in {"true", "yes", "ok", "approved", "1", "dong y", "đồng ý"}
    return False


@tool
def search_amenities(query: str | None = None, category: str | None = None) -> dict[str, Any]:
    """Tìm kiếm danh mục tiện ích khu đô thị (sân cầu lông, tennis, bóng rổ, bóng chuyền, pickleball, BBQ, bể bơi, gym), giờ mở cửa, biểu phí và quy tắc riêng."""
    with session_scope() as db:
        items = amenity_service.search_amenities(db, query=query, category=category)
        return {"ok": True, "count": len(items), "amenities": items}


@tool
def search_regulations(query: str, top_k: int = 4) -> dict[str, Any]:
    """Tra cứu nội quy, quy định chung của khu đô thị Vinhomes Ocean Park 1 (thi công sửa chữa, tiếng ồn, thú cưng, gửi xe, thẻ cư dân, khách, quy định tiện ích & hủy lịch) từ Sổ tay nội quy (Knowledge Base / RAG)."""
    chunks = knowledge_service.search_regulations(query=query, top_k=top_k)
    return {
        "ok": True,
        "query": query,
        "found": len(chunks) > 0,
        "regulations": chunks,
        "note": (
            "Hãy trích dẫn rõ mã Điều (ví dụ Điều Đ.2) và nêu rõ đây là quy định mô phỏng."
            if chunks
            else "Không tìm thấy điều khoản phù hợp trong Sổ tay nội quy mô phỏng hiện tại."
        ),
    }


@tool
def check_availability(
    amenity: str,
    date: str,
    start_time: str | None = None,
    duration_min: int | None = None,
    resource: str | None = None,
    config: RunnableConfig = None,
) -> dict[str, Any]:
    """Kiểm tra lịch trống của tiện ích theo ngày (YYYY-MM-DD) và khung giờ (HH:MM). Trả về danh sách sân/bếp còn trống và đề xuất phương án thay thế nếu đã kín."""
    with session_scope() as db:
        user = _get_user_from_config(db, config)
        user_zone = user.apartment.zone if user.apartment else None
        return booking_service.check_availability(
            db=db,
            amenity_identifier=amenity,
            target_date_str=date,
            start_time_str=start_time,
            duration_min=duration_min,
            resource_identifier=resource,
            user_zone=user_zone,
        )


@tool
def create_booking(
    resource_id: int | str,
    date: str,
    start_time: str,
    duration_min: int = 60,
    participants: int = 2,
    config: RunnableConfig = None,
) -> dict[str, Any]:
    """Tạo lịch đặt sân thể thao hoặc chòi nướng BBQ. Công cụ này sẽ tự động tạm dừng (Human-in-the-loop interrupt) để yêu cầu cư dân xác nhận trước khi ghi vào CSDL."""
    with session_scope() as db:
        user = _get_user_from_config(db, config)
        res = booking_service.resolve_resource(db, resource_id)
        if not res:
            return {
                "ok": False,
                "error_code": "RESOURCE_NOT_FOUND",
                "message": f"Không tìm thấy sân/bếp '{resource_id}'. Vui lòng gọi check_availability trước.",
            }
        amenity = res.amenity
        user_zone = user.apartment.zone if user.apartment else None

        # Pre-check availability and business rules before triggering interrupt
        avail = booking_service.check_availability(
            db=db,
            amenity_identifier=amenity.id,
            target_date_str=date,
            start_time_str=start_time,
            duration_min=duration_min,
            resource_identifier=res.id,
            user_zone=user_zone,
        )
        if not avail.get("ok"):
            return avail
        if not avail.get("available_resources"):
            if avail.get("zone_restricted_resources"):
                return {
                    "ok": False,
                    "error_code": "ZONE_RESTRICTED",
                    "message": (
                        f"Sân/bếp '{res.name}' chỉ dành riêng cho cư dân phân khu "
                        f"{', '.join(res.allowed_zones or amenity.allowed_zones or [])}."
                    ),
                }
            return {
                "ok": False,
                "error_code": "CONFLICT",
                "message": f"'{res.name}' đã kín trong khung giờ {avail.get('start_time')}-{avail.get('end_time')} ngày {date}.",
                "alternatives": avail.get("alternatives", {}),
            }

        summary = {
            "resource_id": res.id,
            "resource_name": res.name,
            "amenity_name": amenity.name,
            "location": res.location_detail,
            "date": date,
            "start_time": avail["start_time"],
            "end_time": avail["end_time"],
            "duration_min": avail["duration_min"],
            "participants": participants,
            "resident_name": user.full_name,
            "apartment_code": user.apartment.code if user.apartment else None,
            "fee_note": amenity.fee_note,
        }

    # Human-in-the-loop confirmation interrupt
    pending_payload = {
        "action_id": f"act-{uuid.uuid4().hex[:8]}",
        "action_type": "create_booking",
        "title": f"Xác nhận đặt {summary['resource_name']}",
        "summary": summary,
        "message": (
            f"Vui lòng xác nhận đặt **{summary['resource_name']}** ({summary['amenity_name']}) "
            f"vào ngày **{summary['date']}** từ **{summary['start_time']} đến {summary['end_time']}** "
            f"(Số người: {participants}, Căn hộ: {summary['apartment_code']})."
        ),
    }
    decision = interrupt(pending_payload)
    if not _is_approved(decision):
        return {
            "ok": False,
            "cancelled_by_user": True,
            "message": "Đã hủy thao tác đặt chỗ theo yêu cầu của cư dân.",
        }

    # Execute actual DB transaction after user confirms
    with session_scope() as db:
        user = _get_user_from_config(db, config)
        return booking_service.create_booking(
            db=db,
            user=user,
            resource_identifier=res.id,
            target_date_str=date,
            start_time_str=start_time,
            duration_min=summary["duration_min"],
            participants=participants,
        )


@tool
def cancel_booking(booking_code: str, config: RunnableConfig = None) -> dict[str, Any]:
    """Hủy một lịch đặt tiện ích của chính cư dân theo mã đặt chỗ (ví dụ BK-0001). Tự động yêu cầu cư dân xác nhận trước khi hủy."""
    with session_scope() as db:
        user = _get_user_from_config(db, config)
        bcode = booking_code.strip().upper().lstrip("#")
        booking = (
            db.query(Booking)
            .options(joinedload(Booking.resource).joinedload(Resource.amenity))
            .filter(Booking.code == bcode)
            .first()
        )
        if not booking:
            return {
                "ok": False,
                "error_code": "BOOKING_NOT_FOUND",
                "message": f"Không tìm thấy lịch đặt với mã '{booking_code}'.",
            }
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
        summary = booking_service.serialize_booking(booking)

    pending_payload = {
        "action_id": f"act-{uuid.uuid4().hex[:8]}",
        "action_type": "cancel_booking",
        "title": f"Xác nhận hủy lịch đặt {summary['code']}",
        "summary": summary,
        "message": (
            f"Bạn có chắc chắn muốn hủy lịch đặt **{summary['code']}** — **{summary['resource_name']}** "
            f"({summary['start_time']}–{summary['end_time']} ngày {summary['date']}) không?"
        ),
    }
    decision = interrupt(pending_payload)
    if not _is_approved(decision):
        return {
            "ok": False,
            "cancelled_by_user": True,
            "message": f"Đã giữ nguyên lịch đặt {summary['code']} (không hủy).",
        }

    with session_scope() as db:
        user = _get_user_from_config(db, config)
        return booking_service.cancel_booking(db=db, user=user, booking_identifier=bcode)


@tool
def get_my_bookings(upcoming_only: bool = False, config: RunnableConfig = None) -> dict[str, Any]:
    """Xem danh sách các lịch đặt tiện ích của cư dân đang đăng nhập."""
    with session_scope() as db:
        user = _get_user_from_config(db, config)
        items = booking_service.get_my_bookings(db=db, user=user, upcoming_only=upcoming_only)
        return {"ok": True, "count": len(items), "bookings": items}


@tool
def suggest_ticket_classification(description: str, location: str = "") -> dict[str, Any]:
    """Phân tích mô tả sự cố/phản ánh để gợi ý phân loại (maintenance, cleaning, security, feedback), mức độ ưu tiên (low, medium, high, urgent) và bộ phận kỹ thuật."""
    return {"ok": True, **ticket_service.classify_ticket(description, location)}


@tool
def create_ticket(
    category: str,
    description: str,
    location: str,
    priority: str,
    config: RunnableConfig = None,
) -> dict[str, Any]:
    """Tạo phiếu yêu cầu bảo trì hoặc phản ánh sau khi đã có đủ mô tả sự cố và vị trí cụ thể. Tự động yêu cầu cư dân xác nhận trước khi lưu phiếu."""
    if not location or len(location.strip()) < 3:
        return {
            "ok": False,
            "error_code": "MISSING_LOCATION",
            "message": "Thiếu thông tin vị trí cụ thể. Vui lòng hỏi lại cư dân vị trí sự cố.",
        }
    if not description or len(description.strip()) < 5:
        return {
            "ok": False,
            "error_code": "MISSING_DESCRIPTION",
            "message": "Mô tả sự cố chưa đủ chi tiết. Vui lòng hỏi rõ thiết bị hoặc vấn đề gặp phải.",
        }

    suggestion = ticket_service.classify_ticket(description, location)
    with session_scope() as db:
        user = _get_user_from_config(db, config)
        apt_code = user.apartment.code if user.apartment else "N/A"
        res_name = user.full_name

    summary = {
        "category": category or suggestion["category"],
        "category_label_vi": ticket_service.CATEGORY_LABELS_VI.get(category, suggestion["category_label_vi"]),
        "priority": priority or suggestion["priority"],
        "priority_label_vi": ticket_service.PRIORITY_LABELS_VI.get(priority, suggestion["priority_label_vi"]),
        "description": description.strip(),
        "location": location.strip(),
        "resident_name": res_name,
        "apartment_code": apt_code,
    }

    pending_payload = {
        "action_id": f"act-{uuid.uuid4().hex[:8]}",
        "action_type": "create_ticket",
        "title": "Xác nhận gửi phiếu bảo trì / phản ánh",
        "summary": summary,
        "message": (
            f"Vui lòng xác nhận tạo phiếu: **[{summary['category_label_vi'].upper()} - Ưu tiên: {summary['priority_label_vi']}]** "
            f"tại **{summary['location']}** — Nội dung: *{summary['description']}*."
        ),
    }
    decision = interrupt(pending_payload)
    if not _is_approved(decision):
        return {
            "ok": False,
            "cancelled_by_user": True,
            "message": "Đã hủy thao tác tạo phiếu phản ánh theo yêu cầu của người dùng.",
        }

    with session_scope() as db:
        user = _get_user_from_config(db, config)
        return ticket_service.create_ticket(
            db=db,
            user=user,
            description=description,
            location=location,
            category=summary["category"],
            priority=summary["priority"],
        )


@tool
def get_ticket_status(
    ticket_code: str | None = None,
    status_filter: str | None = None,
    config: RunnableConfig = None,
) -> dict[str, Any]:
    """Tra cứu danh sách và trạng thái xử lý các phiếu bảo trì/phản ánh (Cư dân xem phiếu của mình; BQL xem toàn khu đô thị)."""
    with session_scope() as db:
        user = _get_user_from_config(db, config)
        return ticket_service.get_ticket_status(
            db=db,
            user=user,
            ticket_code=ticket_code,
            status_filter=status_filter,
        )


@tool
def assign_ticket(
    ticket_code: str,
    technician_id: int,
    note: str = "",
    config: RunnableConfig = None,
) -> dict[str, Any]:
    """[Chỉ dành cho BQL] Phân công kỹ thuật viên xử lý phiếu bảo trì/phản ánh."""
    with session_scope() as db:
        user = _get_user_from_config(db, config)
        return ticket_service.assign_ticket(
            db=db,
            manager=user,
            ticket_identifier=ticket_code,
            technician_id=technician_id,
            note=note,
        )


@tool
def update_ticket_status(
    ticket_code: str,
    status: str,
    priority: str | None = None,
    note: str = "",
    config: RunnableConfig = None,
) -> dict[str, Any]:
    """[Chỉ dành cho BQL] Cập nhật trạng thái xử lý phiếu (new, acknowledged, in_progress, done, closed) hoặc điều chỉnh mức độ ưu tiên."""
    with session_scope() as db:
        user = _get_user_from_config(db, config)
        return ticket_service.update_ticket_status(
            db=db,
            manager=user,
            ticket_identifier=ticket_code,
            status=status,
            priority=priority,
            note=note,
        )


@tool
def get_operational_statistics(
    start_date: str,
    end_date: str,
    config: RunnableConfig = None,
) -> dict[str, Any]:
    """[Chỉ dành cho BQL] Truy vấn số liệu thống kê thực tế từ CSDL (lượt đặt/hủy tiện ích, số phiếu theo loại/trạng thái/mức ưu tiên) trong khoảng [start_date, end_date] (YYYY-MM-DD) để lập báo cáo vận hành."""
    with session_scope() as db:
        user = _get_user_from_config(db, config)
        if user.role != "manager":
            return {
                "ok": False,
                "error_code": "FORBIDDEN_ROLE",
                "message": "Chỉ Ban quản lý mới có quyền truy vấn thống kê vận hành toàn khu.",
            }
        stats = report_service.get_operational_statistics(db, start_date, end_date)
        return {"ok": True, "statistics": stats}


RESIDENT_TOOLS = [
    search_amenities,
    search_regulations,
    check_availability,
    create_booking,
    cancel_booking,
    get_my_bookings,
    suggest_ticket_classification,
    create_ticket,
    get_ticket_status,
]

MANAGER_TOOLS = [
    search_amenities,
    search_regulations,
    check_availability,
    get_ticket_status,
    suggest_ticket_classification,
    assign_ticket,
    update_ticket_status,
    get_operational_statistics,
]


def get_tools_for_role(role: str) -> list:
    if role == "manager":
        return MANAGER_TOOLS
    return RESIDENT_TOOLS

