from datetime import date, datetime, timedelta
from typing import Any
from fastapi import APIRouter, Depends, HTTPException, Query, status
from langchain_core.messages import HumanMessage, SystemMessage
from sqlalchemy.orm import Session, joinedload

from app.agent.graph import confirm_pending_action, process_chat_message
from app.agent.llm import get_chat_model, is_llm_configured
from app.db import get_db
from app.models import ConversationLog, Report, Technician, User
from app.schemas import (
    AssignTicketRequest,
    ChatRequest,
    ConfirmRequest,
    CreateBookingRequest,
    CreateReportDraftRequest,
    CreateTicketRequest,
    LoginRequest,
    QuickSwitchRequest,
    TokenResponse,
    UpdateReportRequest,
    UpdateTicketRequest,
    UserInfoResponse,
)
from app.security import (
    build_user_context,
    create_access_token,
    get_current_user,
    require_role,
    verify_password,
)
from app.services import (
    amenity_service,
    booking_service,
    report_service,
    ticket_service,
)
from app.services.knowledge_service import knowledge_service

router = APIRouter(prefix="/api")


def _to_user_info(u: User) -> UserInfoResponse:
    return UserInfoResponse(
        id=u.id,
        full_name=u.full_name,
        email=u.email,
        role=u.role,
        apartment_id=u.apartment_id,
        apartment_code=u.apartment.code if u.apartment else None,
        building=u.apartment.building if u.apartment else None,
        zone=u.apartment.zone if u.apartment else None,
    )


# ==================== AUTH & DEMO ACCOUNTS (UC-01) ====================

@router.get("/auth/demo-accounts", response_model=list[UserInfoResponse])
def list_demo_accounts(db: Session = Depends(get_db)):
    users = (
        db.query(User)
        .options(joinedload(User.apartment))
        .order_by(User.id)
        .all()
    )
    return [_to_user_info(u) for u in users]


@router.post("/auth/login", response_model=TokenResponse)
def login(req: LoginRequest, db: Session = Depends(get_db)):
    user = (
        db.query(User)
        .options(joinedload(User.apartment))
        .filter(User.email == req.email.strip().lower())
        .first()
    )
    if not user or not verify_password(req.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Email hoặc mật khẩu không đúng (Mật khẩu demo mặc định: demo123).",
        )
    token = create_access_token(user)
    return TokenResponse(access_token=token, user=_to_user_info(user))


@router.post("/auth/switch", response_model=TokenResponse)
def switch_demo_account(req: QuickSwitchRequest, db: Session = Depends(get_db)):
    user = (
        db.query(User)
        .options(joinedload(User.apartment))
        .filter(User.id == req.user_id)
        .first()
    )
    if not user:
        raise HTTPException(status_code=404, detail="Tài khoản demo không tồn tại.")
    token = create_access_token(user)
    return TokenResponse(access_token=token, user=_to_user_info(user))


@router.get("/auth/me", response_model=UserInfoResponse)
def get_me(user: User = Depends(get_current_user)):
    return _to_user_info(user)


# ==================== CHAT & AGENT INTERRUPT (UC-02..05, UC-10) ====================

@router.post("/chat")
def chat_endpoint(
    req: ChatRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    return process_chat_message(
        db=db,
        user=user,
        message=req.message,
        thread_id=req.thread_id,
    )


@router.post("/chat/confirm")
def confirm_chat_action(
    req: ConfirmRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    return confirm_pending_action(
        db=db,
        user=user,
        thread_id=req.thread_id,
        approved=req.approved,
        note=req.note,
    )


@router.get("/chat/threads/{thread_id}")
def get_chat_thread(
    thread_id: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    logs = (
        db.query(ConversationLog)
        .filter(ConversationLog.thread_id == thread_id)
        .order_by(ConversationLog.id.asc())
        .all()
    )
    if logs and user.role != "manager" and any(l.user_id != user.id for l in logs):
        raise HTTPException(status_code=403, detail="Bạn không có quyền xem lịch sử hội thoại của người khác.")
    return {
        "thread_id": thread_id,
        "messages": [
            {
                "id": l.id,
                "role": l.role,
                "content": l.content,
                "tool_name": l.tool_name,
                "created_at": l.created_at.isoformat(),
            }
            for l in logs
        ],
    }


# ==================== AMENITIES & REGULATIONS (UC-02, UC-10) ====================

@router.get("/amenities")
def get_amenities(
    query: str | None = None,
    category: str | None = None,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[dict[str, Any]]:
    return amenity_service.search_amenities(db, query=query, category=category)


@router.get("/amenities/{amenity_id}/availability")
def get_amenity_availability(
    amenity_id: int,
    date: str = Query(default_factory=lambda: (datetime.now().date() + timedelta(days=1)).isoformat()),
    start_time: str | None = None,
    duration_min: int | None = None,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    user_zone = user.apartment.zone if user.apartment else None
    res = booking_service.check_availability(
        db=db,
        amenity_identifier=amenity_id,
        target_date_str=date,
        start_time_str=start_time,
        duration_min=duration_min,
        user_zone=user_zone,
    )
    if not res.get("ok"):
        raise HTTPException(status_code=400, detail=res.get("message", "Lỗi kiểm tra lịch trống"))
    return res


@router.get("/regulations")
def list_or_search_regulations(
    q: str | None = None,
    user: User = Depends(get_current_user),
) -> dict[str, Any]:
    if q and q.strip():
        items = knowledge_service.search_regulations(q.strip(), top_k=6)
    else:
        items = knowledge_service.chunks
    return {"count": len(items), "items": items}


# ==================== BOOKINGS (UC-03, UC-04, UC-07) ====================

@router.get("/bookings/me")
def get_my_bookings_endpoint(
    upcoming_only: bool = False,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[dict[str, Any]]:
    return booking_service.get_my_bookings(db, user=user, upcoming_only=upcoming_only)


@router.post("/bookings")
def create_booking_endpoint(
    req: CreateBookingRequest,
    user: User = Depends(require_role("resident")),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    res = booking_service.create_booking(
        db=db,
        user=user,
        resource_identifier=req.resource_id,
        target_date_str=req.date,
        start_time_str=req.start_time,
        duration_min=req.duration_min,
        participants=req.participants,
    )
    if not res.get("ok"):
        raise HTTPException(status_code=400, detail=res)
    return res


@router.post("/bookings/{booking_id}/cancel")
def cancel_booking_endpoint(
    booking_id: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    res = booking_service.cancel_booking(db=db, user=user, booking_identifier=booking_id)
    if not res.get("ok"):
        status_code = 403 if res.get("error_code") == "FORBIDDEN_NOT_OWNER" else 400
        raise HTTPException(status_code=status_code, detail=res.get("message"))
    return res


@router.get("/bookings")
def list_all_bookings_endpoint(
    date: str | None = None,
    amenity_id: int | None = None,
    status: str | None = None,
    manager: User = Depends(require_role("manager")),
    db: Session = Depends(get_db),
) -> list[dict[str, Any]]:
    return booking_service.list_all_bookings(
        db=db,
        date_filter=date,
        amenity_id=amenity_id,
        status_filter=status,
    )


# ==================== TICKETS & TECHNICIANS (UC-05, UC-06, UC-08) ====================

@router.get("/tickets/me")
def get_my_tickets_endpoint(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[dict[str, Any]]:
    res = ticket_service.get_ticket_status(db=db, user=user)
    return res.get("tickets", [])


@router.post("/tickets/classify")
def classify_ticket_endpoint(
    description: str,
    location: str = "",
    user: User = Depends(get_current_user),
) -> dict[str, Any]:
    return ticket_service.classify_ticket(description, location)


@router.post("/tickets")
def create_ticket_endpoint(
    req: CreateTicketRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    res = ticket_service.create_ticket(
        db=db,
        user=user,
        description=req.description,
        location=req.location,
        category=req.category,
        priority=req.priority,
    )
    if not res.get("ok"):
        raise HTTPException(status_code=400, detail=res.get("message"))
    return res


@router.get("/tickets")
def list_all_tickets_endpoint(
    status: str | None = None,
    category: str | None = None,
    manager: User = Depends(require_role("manager")),
    db: Session = Depends(get_db),
) -> list[dict[str, Any]]:
    res = ticket_service.get_ticket_status(
        db=db,
        user=manager,
        status_filter=status,
        category_filter=category,
    )
    return res.get("tickets", [])


@router.post("/tickets/{ticket_id}/assign")
def assign_ticket_endpoint(
    ticket_id: str,
    req: AssignTicketRequest,
    manager: User = Depends(require_role("manager")),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    res = ticket_service.assign_ticket(
        db=db,
        manager=manager,
        ticket_identifier=ticket_id,
        technician_id=req.technician_id,
        note=req.note,
    )
    if not res.get("ok"):
        raise HTTPException(status_code=400, detail=res.get("message"))
    return res


@router.patch("/tickets/{ticket_id}")
def update_ticket_endpoint(
    ticket_id: str,
    req: UpdateTicketRequest,
    manager: User = Depends(require_role("manager")),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    res = ticket_service.update_ticket_status(
        db=db,
        manager=manager,
        ticket_identifier=ticket_id,
        status=req.status,
        priority=req.priority,
        category=req.category,
        note=req.note,
    )
    if not res.get("ok"):
        raise HTTPException(status_code=400, detail=res.get("message"))
    return res


@router.get("/technicians")
def list_technicians_endpoint(
    manager: User = Depends(require_role("manager")),
    db: Session = Depends(get_db),
) -> list[dict[str, Any]]:
    techs = db.query(Technician).order_by(Technician.id).all()
    return [
        {
            "id": t.id,
            "full_name": t.full_name,
            "specialty": t.specialty,
            "is_available": t.is_available,
        }
        for t in techs
    ]


# ==================== REPORTS & ANALYTICS (UC-09, FR-12, FR-13) ====================

@router.get("/reports/stats")
def get_report_stats_endpoint(
    from_date: date = Query(alias="from", default_factory=lambda: date.today() - timedelta(days=14)),
    to_date: date = Query(alias="to", default_factory=date.today),
    manager: User = Depends(require_role("manager")),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    return report_service.get_operational_statistics(db, from_date, to_date)


@router.post("/reports/draft")
def create_report_draft_endpoint(
    req: CreateReportDraftRequest,
    manager: User = Depends(require_role("manager")),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    stats = report_service.get_operational_statistics(db, req.start_date, req.end_date)
    ai_md = None
    if req.use_ai and is_llm_configured():
        try:
            llm = get_chat_model(temperature=0.1)
            prompt = (
                "Bạn là trợ lý phân tích vận hành cho Ban Quản lý Vinhomes Ocean Park 1 (Bản mô phỏng).\n"
                "Hãy viết bản báo cáo vận hành bằng tiếng Việt (định dạng Markdown) dựa TUYỆT ĐỐI trên JSON số liệu thực tế dưới đây. "
                "Tuyệt đối không tự bịa thêm bất kỳ con số nào ngoài JSON.\n\n"
                f"JSON Số liệu:\n{stats}"
            )
            resp = llm.invoke([SystemMessage(content="Chỉ dùng số liệu trong JSON."), HumanMessage(content=prompt)])
            ai_md = str(resp.content) if resp and resp.content else None
        except Exception:
            ai_md = None
    return report_service.create_report_draft(
        db=db,
        manager=manager,
        start_date_input=req.start_date,
        end_date_input=req.end_date,
        ai_markdown=ai_md,
    )


@router.get("/reports")
def list_reports_endpoint(
    manager: User = Depends(require_role("manager")),
    db: Session = Depends(get_db),
) -> list[dict[str, Any]]:
    reports = db.query(Report).order_by(Report.created_at.desc()).all()
    return [report_service.serialize_report(r) for r in reports]


@router.put("/reports/{report_id}")
def update_report_endpoint(
    report_id: int,
    req: UpdateReportRequest,
    manager: User = Depends(require_role("manager")),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    r = db.query(Report).filter(Report.id == report_id).first()
    if not r:
        raise HTTPException(status_code=404, detail="Không tìm thấy báo cáo.")
    r.final_markdown = req.final_markdown
    r.updated_at = datetime.now()
    db.commit()
    db.refresh(r)
    return report_service.serialize_report(r)


@router.post("/reports/{report_id}/approve")
def approve_report_endpoint(
    report_id: int,
    manager: User = Depends(require_role("manager")),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    r = db.query(Report).filter(Report.id == report_id).first()
    if not r:
        raise HTTPException(status_code=404, detail="Không tìm thấy báo cáo.")
    r.status = "approved"
    r.updated_at = datetime.now()
    db.commit()
    db.refresh(r)
    return report_service.serialize_report(r)
