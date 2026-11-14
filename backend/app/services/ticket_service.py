from datetime import datetime
import uuid
from typing import Any
from sqlalchemy.orm import Session, joinedload

from app.models import Technician, Ticket, TicketAssignment, TicketStatusHistory, User
from app.services.knowledge_service import strip_accents

VALID_CATEGORIES = {"maintenance", "cleaning", "security", "feedback"}
VALID_PRIORITIES = {"low", "medium", "high", "urgent"}
VALID_STATUSES = {"new", "acknowledged", "in_progress", "done", "closed"}

STATUS_LABELS_VI = {
    "new": "mới tạo",
    "acknowledged": "đã tiếp nhận",
    "in_progress": "đang xử lý",
    "done": "hoàn thành",
    "closed": "đã đóng",
}

CATEGORY_LABELS_VI = {
    "maintenance": "bảo trì",
    "cleaning": "vệ sinh",
    "security": "an ninh",
    "feedback": "góp ý",
}

PRIORITY_LABELS_VI = {
    "low": "thấp",
    "medium": "trung bình",
    "high": "cao",
    "urgent": "khẩn cấp",
}

ALLOWED_TRANSITIONS: dict[str, set[str]] = {
    "new": {"acknowledged", "in_progress", "closed"},
    "acknowledged": {"in_progress", "done", "closed"},
    "in_progress": {"done", "closed"},
    "done": {"closed", "in_progress"},
    "closed": {"in_progress"},
}


def _has_phrase(norm_text: str, phrases: list[str]) -> bool:
    import re
    for p in phrases:
        if re.search(rf"\b{re.escape(p)}\b", norm_text):
            return True
    return False


def classify_ticket(description: str, location: str = "") -> dict[str, str]:
    """Rule-based ticket classification & priority suggestion (FR-09)."""
    raw_text = f"{description} {location}".lower()
    norm = strip_accents(raw_text)

    feedback_kw = [
        "gop y", "de xuat", "kien nghi", "mong bql", "nen co",
        "cai thien giao dien", "khen ngoi", "thai do phuc vu",
    ]
    security_kw = [
        "an ninh", "mat trom", "dot nhap", "nguoi la", "gay go", "danh nhau",
        "gay on", "on ao", "karaoke", "do xe sai", "chan loi xe", "the cu dan",
        "khoa the", "mat the", "camera", "bao ve", "tha rong", "khong deo ro mom",
    ]
    plumbing_kw = [
        "ro nuoc", "ro ri", "voi nuoc", "ong nuoc", "vo ong", "mat nuoc", "ngap san",
        "thoat nuoc", "bon rua", "bom nuoc", "voi tam",
    ]
    electric_kw = [
        "den pha", "bong den", "chap dien", "mat dien", "tu dien", "cong tac",
        "o cam", "thang may", "dieu hoa", "khong sang", "nhap nhay", "hong khoa", "khoa tu",
    ]
    landscape_kw = [
        "cay xanh", "canh cay", "gay canh", "tham co", "ghe da", "may tap", "thiet bi gym",
        "luoi tennis", "luoi cau long", "bi rach", "ro bong ro", "cau truot", "xich du",
    ]
    cleaning_kw = [
        "ve sinh", "rac sinh hoat", "rac", "bi ban", "mui hoi", "hoi thoi", "nuoc dong", "san ban",
        "nha ve sinh", "toilet", "thung rac", "chat thai", "phong ue", "don dep",
        "la cay", "bun dat",
    ]

    category = "maintenance"
    specialty = "electric"

    if _has_phrase(norm, feedback_kw):
        category = "feedback"
        specialty = "cleaning"
    elif _has_phrase(norm, plumbing_kw):
        category = "maintenance"
        specialty = "plumbing"
    elif _has_phrase(norm, electric_kw):
        category = "maintenance"
        specialty = "electric"
    elif _has_phrase(norm, landscape_kw):
        category = "maintenance"
        specialty = "landscape"
    elif _has_phrase(norm, security_kw):
        category = "security"
        specialty = "security"
    elif _has_phrase(norm, cleaning_kw):
        category = "cleaning"
        specialty = "cleaning"

    urgent_kw = [
        "boc khoi", "chay no", "chap dien", "toe lua", "ket thang may", "vo ong nuoc",
        "ngap san", "ro dien", "dot nhap", "danh nhau",
    ]
    high_kw = [
        "ro nuoc manh", "ro ri manh", "mat dien", "tat het den", "khong sang",
        "hong khoa", "mat trom", "chan loi", "gay canh", "ro nuoc",
        "2 den pha", "toan bo",
    ]
    low_kw = [
        "gop y", "de xuat", "kien nghi", "nen bo sung", "cai thien", "khen ngoi",
    ]

    if category == "feedback" or _has_phrase(norm, low_kw):
        priority = "low"
    elif _has_phrase(norm, urgent_kw):
        priority = "urgent"
    elif _has_phrase(norm, high_kw):
        priority = "high"
    else:
        priority = "medium"

    return {
        "category": category,
        "category_label_vi": CATEGORY_LABELS_VI[category],
        "priority": priority,
        "priority_label_vi": PRIORITY_LABELS_VI[priority],
        "specialty": specialty,
        "explanation": (
            f"Gợi ý phân loại '{CATEGORY_LABELS_VI[category]}' ({category}), "
            f"mức độ ưu tiên '{PRIORITY_LABELS_VI[priority]}' ({priority}), "
            f"bộ phận kỹ thuật '{specialty}'."
        ),
    }


def _normalize_category(cat: str | None, fallback: str) -> str:
    if not cat:
        return fallback
    c = strip_accents(cat.strip().lower())
    mapping = {
        "maintenance": "maintenance",
        "bao tri": "maintenance",
        "ky thuat": "maintenance",
        "sua chua": "maintenance",
        "cleaning": "cleaning",
        "ve sinh": "cleaning",
        "security": "security",
        "an ninh": "security",
        "feedback": "feedback",
        "gop y": "feedback",
    }
    return mapping.get(c, fallback)


def _normalize_priority(pri: str | None, fallback: str) -> str:
    if not pri:
        return fallback
    p = strip_accents(pri.strip().lower())
    mapping = {
        "low": "low",
        "thap": "low",
        "medium": "medium",
        "trung binh": "medium",
        "high": "high",
        "cao": "high",
        "urgent": "urgent",
        "khan cap": "urgent",
    }
    return mapping.get(p, fallback)


def _normalize_status(st: str) -> str | None:
    s = strip_accents(st.strip().lower())
    mapping = {
        "new": "new",
        "moi tao": "new",
        "acknowledged": "acknowledged",
        "da tiep nhan": "acknowledged",
        "in_progress": "in_progress",
        "dang xu ly": "in_progress",
        "done": "done",
        "hoan thanh": "done",
        "closed": "closed",
        "da dong": "closed",
    }
    return mapping.get(s)


def create_ticket(
    db: Session,
    user: User,
    description: str,
    location: str,
    category: str | None = None,
    priority: str | None = None,
) -> dict[str, Any]:
    if not description or len(description.strip()) < 5:
        return {
            "ok": False,
            "error_code": "MISSING_DESCRIPTION",
            "message": "Mô tả sự cố quá ngắn. Vui lòng mô tả chi tiết hơn.",
        }
    if not location or len(location.strip()) < 2:
        return {
            "ok": False,
            "error_code": "MISSING_LOCATION",
            "message": "Thiếu thông tin vị trí sự cố.",
        }

    suggestion = classify_ticket(description, location)
    final_category = _normalize_category(category, suggestion["category"])
    final_priority = _normalize_priority(priority, suggestion["priority"])

    code = f"TK-{uuid.uuid4().hex[:6].upper()}"
    ticket = Ticket(
        code=code,
        resident_id=user.id,
        category=final_category,
        description=description.strip(),
        location=location.strip(),
        priority=final_priority,
        suggested_category=suggestion["category"],
        suggested_priority=suggestion["priority"],
        status="new",
    )
    db.add(ticket)
    db.flush()

    history = TicketStatusHistory(
        ticket_id=ticket.id,
        from_status=None,
        to_status="new",
        changed_by=user.id,
        note="Khởi tạo phiếu yêu cầu",
    )
    db.add(history)
    db.commit()
    db.refresh(ticket)

    return {
        "ok": True,
        "ticket": serialize_ticket(ticket),
        "message": (
            f"Đã tạo phiếu thành công! Mã phiếu: {ticket.code} "
            f"(Loại: {CATEGORY_LABELS_VI[ticket.category]}, Ưu tiên: {PRIORITY_LABELS_VI[ticket.priority]}, "
            f"Trạng thái: {STATUS_LABELS_VI[ticket.status]})."
        ),
    }


def _find_ticket(db: Session, ticket_identifier: str | int) -> Ticket | None:
    q = db.query(Ticket).options(
        joinedload(Ticket.resident).joinedload(User.apartment),
        joinedload(Ticket.assignments).joinedload(TicketAssignment.technician),
        joinedload(Ticket.status_history),
    )
    if isinstance(ticket_identifier, int) or str(ticket_identifier).isdigit():
        return q.filter(Ticket.id == int(ticket_identifier)).first()
    tcode = str(ticket_identifier).strip().upper().lstrip("#")
    return q.filter(Ticket.code == tcode).first()


def get_ticket_status(
    db: Session,
    user: User,
    ticket_code: str | None = None,
    status_filter: str | None = None,
    category_filter: str | None = None,
) -> dict[str, Any]:
    if ticket_code and ticket_code.strip():
        t = _find_ticket(db, ticket_code)
        if not t:
            return {
                "ok": False,
                "error_code": "TICKET_NOT_FOUND",
                "message": f"Không tìm thấy phiếu với mã '{ticket_code}'.",
            }
        if user.role != "manager" and t.resident_id != user.id:
            return {
                "ok": False,
                "error_code": "FORBIDDEN_NOT_OWNER",
                "message": "Bạn chỉ được phép xem trạng thái phiếu của chính mình.",
            }
        return {"ok": True, "tickets": [serialize_ticket(t)]}

    q = db.query(Ticket).options(
        joinedload(Ticket.resident).joinedload(User.apartment),
        joinedload(Ticket.assignments).joinedload(TicketAssignment.technician),
        joinedload(Ticket.status_history),
    )
    if user.role != "manager":
        q = q.filter(Ticket.resident_id == user.id)
    if status_filter:
        norm_st = _normalize_status(status_filter)
        if norm_st:
            q = q.filter(Ticket.status == norm_st)
    if category_filter:
        norm_cat = _normalize_category(category_filter, "")
        if norm_cat:
            q = q.filter(Ticket.category == norm_cat)

    tickets = q.order_by(Ticket.created_at.desc()).all()
    return {"ok": True, "tickets": [serialize_ticket(t) for t in tickets]}


def assign_ticket(
    db: Session,
    manager: User,
    ticket_identifier: str | int,
    technician_id: int,
    note: str = "",
) -> dict[str, Any]:
    if manager.role != "manager":
        return {
            "ok": False,
            "error_code": "FORBIDDEN_ROLE",
            "message": "Chỉ Ban quản lý (manager) mới có quyền phân công kỹ thuật viên.",
        }

    ticket = _find_ticket(db, ticket_identifier)
    if not ticket:
        return {
            "ok": False,
            "error_code": "TICKET_NOT_FOUND",
            "message": f"Không tìm thấy phiếu '{ticket_identifier}'.",
        }

    tech = db.query(Technician).filter(Technician.id == int(technician_id)).first()
    if not tech:
        return {
            "ok": False,
            "error_code": "TECHNICIAN_NOT_FOUND",
            "message": f"Không tìm thấy kỹ thuật viên có ID={technician_id}.",
        }

    assignment = TicketAssignment(
        ticket_id=ticket.id,
        technician_id=tech.id,
        assigned_by=manager.id,
        note=note or f"Phân công cho {tech.full_name} ({tech.specialty})",
    )
    db.add(assignment)

    if ticket.status == "new":
        old_status = ticket.status
        ticket.status = "acknowledged"
        ticket.updated_at = datetime.now()
        db.add(
            TicketStatusHistory(
                ticket_id=ticket.id,
                from_status=old_status,
                to_status="acknowledged",
                changed_by=manager.id,
                note=f"Tiếp nhận và phân công KTV {tech.full_name}",
            )
        )

    db.commit()
    db.refresh(ticket)
    return {
        "ok": True,
        "ticket": serialize_ticket(ticket),
        "message": (
            f"Đã phân công kỹ thuật viên {tech.full_name} ({tech.specialty}) xử lý phiếu {ticket.code}. "
            f"Trạng thái hiện tại: {STATUS_LABELS_VI[ticket.status]}."
        ),
    }


def update_ticket_status(
    db: Session,
    manager: User,
    ticket_identifier: str | int,
    status: str | None = None,
    priority: str | None = None,
    category: str | None = None,
    note: str = "",
) -> dict[str, Any]:
    if manager.role != "manager":
        return {
            "ok": False,
            "error_code": "FORBIDDEN_ROLE",
            "message": "Chỉ Ban quản lý (manager) mới có quyền cập nhật trạng thái/mức độ ưu tiên của phiếu.",
        }

    ticket = _find_ticket(db, ticket_identifier)
    if not ticket:
        return {
            "ok": False,
            "error_code": "TICKET_NOT_FOUND",
            "message": f"Không tìm thấy phiếu '{ticket_identifier}'.",
        }

    if priority:
        norm_p = _normalize_priority(priority, "")
        if norm_p not in VALID_PRIORITIES:
            return {
                "ok": False,
                "error_code": "INVALID_PRIORITY",
                "message": f"Mức ưu tiên '{priority}' không hợp lệ.",
            }
        ticket.priority = norm_p

    if category:
        norm_c = _normalize_category(category, "")
        if norm_c not in VALID_CATEGORIES:
            return {
                "ok": False,
                "error_code": "INVALID_CATEGORY",
                "message": f"Phân loại '{category}' không hợp lệ.",
            }
        ticket.category = norm_c

    if status:
        norm_st = _normalize_status(status)
        if not norm_st or norm_st not in VALID_STATUSES:
            return {
                "ok": False,
                "error_code": "INVALID_STATUS",
                "message": f"Trạng thái '{status}' không hợp lệ.",
            }
        if norm_st != ticket.status:
            allowed = ALLOWED_TRANSITIONS.get(ticket.status, set())
            if norm_st not in allowed:
                return {
                    "ok": False,
                    "error_code": "INVALID_STATUS_TRANSITION",
                    "message": (
                        f"Không thể chuyển trạng thái trực tiếp từ '{ticket.status}' sang '{norm_st}'. "
                        f"Các trạng thái hợp lệ tiếp theo: {', '.join(sorted(allowed))}."
                    ),
                }
            old_status = ticket.status
            ticket.status = norm_st
            db.add(
                TicketStatusHistory(
                    ticket_id=ticket.id,
                    from_status=old_status,
                    to_status=norm_st,
                    changed_by=manager.id,
                    note=note or f"Cập nhật trạng thái sang {STATUS_LABELS_VI[norm_st]}",
                )
            )

    ticket.updated_at = datetime.now()
    db.commit()
    db.refresh(ticket)
    return {
        "ok": True,
        "ticket": serialize_ticket(ticket),
        "message": (
            f"Đã cập nhật phiếu {ticket.code}: Trạng thái = {STATUS_LABELS_VI[ticket.status]}, "
            f"Ưu tiên = {PRIORITY_LABELS_VI[ticket.priority]}."
        ),
    }


def serialize_ticket(t: Ticket) -> dict[str, Any]:
    latest_assign = t.assignments[-1] if t.assignments else None
    return {
        "id": t.id,
        "code": t.code,
        "resident_id": t.resident_id,
        "resident_name": t.resident.full_name if t.resident else None,
        "apartment_code": (t.resident.apartment.code if (t.resident and t.resident.apartment) else None),
        "category": t.category,
        "category_label_vi": CATEGORY_LABELS_VI.get(t.category, t.category),
        "description": t.description,
        "location": t.location,
        "priority": t.priority,
        "priority_label_vi": PRIORITY_LABELS_VI.get(t.priority, t.priority),
        "suggested_category": t.suggested_category,
        "suggested_priority": t.suggested_priority,
        "status": t.status,
        "status_label_vi": STATUS_LABELS_VI.get(t.status, t.status),
        "assigned_technician": (
            {
                "id": latest_assign.technician.id,
                "full_name": latest_assign.technician.full_name,
                "specialty": latest_assign.technician.specialty,
                "assigned_at": latest_assign.assigned_at.isoformat(),
                "note": latest_assign.note,
            }
            if latest_assign and latest_assign.technician
            else None
        ),
        "history": [
            {
                "from_status": h.from_status,
                "to_status": h.to_status,
                "to_status_label_vi": STATUS_LABELS_VI.get(h.to_status, h.to_status),
                "note": h.note,
                "changed_at": h.changed_at.isoformat(),
            }
            for h in t.status_history
        ],
        "created_at": t.created_at.isoformat() if t.created_at else None,
        "updated_at": t.updated_at.isoformat() if t.updated_at else None,
    }
