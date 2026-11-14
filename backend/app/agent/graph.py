from datetime import date, datetime, timedelta
import re
import sqlite3
import uuid
from typing import Any

from langchain_core.messages import AIMessage, HumanMessage, SystemMessage, ToolMessage
from langgraph.checkpoint.sqlite import SqliteSaver
from langgraph.graph import END, START, MessagesState, StateGraph
from langgraph.prebuilt import ToolNode
from langgraph.types import Command
from sqlalchemy.orm import Session, joinedload

from app.agent.llm import get_chat_model, is_llm_configured
from app.agent.prompts import build_system_prompt
from app.agent.tools import MANAGER_TOOLS, RESIDENT_TOOLS, get_tools_for_role
from app.config import settings
from app.models import Booking, ConversationLog, Resource, User
from app.services import (
    amenity_service,
    booking_service,
    report_service,
    ticket_service,
)
from app.services.knowledge_service import knowledge_service, strip_accents

AFFIRMATIVE_PATTERN = re.compile(
    r"^\s*(đồng ý|dong y|ok|okay|xác nhận|xac nhan|có|co|đặt đi|dat di|duyệt|duyet|chốt|chot|yes|agree|chap nhan|chấp nhận|gửi phiếu|gui phieu|hủy đi|huy di)\b",
    re.IGNORECASE,
)

NEGATIVE_PATTERN = re.compile(
    r"^\s*(không|khong|hủy|huy|thôi|thoi|cancel|no|đừng|dung|bo qua|bỏ qua)\b",
    re.IGNORECASE,
)

# Checkpointer singleton for LangGraph
_sqlite_conn = sqlite3.connect(settings.CHECKPOINT_DB_PATH, check_same_thread=False)
checkpointer = SqliteSaver(_sqlite_conn)

# Fallback state store when GEMINI_API_KEY is not configured or offline
_FALLBACK_PENDING: dict[str, dict[str, Any]] = {}
_FALLBACK_CONTEXT: dict[str, dict[str, Any]] = {}


def is_affirmative_text(text: str) -> bool:
    return bool(AFFIRMATIVE_PATTERN.search(text or ""))


def _build_langgraph():
    all_tools = list({t.name: t for t in (RESIDENT_TOOLS + MANAGER_TOOLS)}.values())
    tool_node = ToolNode(all_tools)

    def call_model(state: MessagesState, config):
        configurable = (config or {}).get("configurable", {})
        user_ctx = configurable.get("user_ctx", {})
        role = user_ctx.get("role", "resident")

        llm = get_chat_model(temperature=0.1)
        tools_for_role = get_tools_for_role(role)
        llm_with_tools = llm.bind_tools(tools_for_role)

        sys_msg = SystemMessage(content=build_system_prompt(user_ctx))
        recent_messages = list(state["messages"][-20:])
        response = llm_with_tools.invoke([sys_msg] + recent_messages, config=config)
        return {"messages": [response]}

    def should_continue(state: MessagesState):
        last_message = state["messages"][-1]
        if isinstance(last_message, AIMessage) and getattr(last_message, "tool_calls", None):
            return "tools"
        return END

    builder = StateGraph(MessagesState)
    builder.add_node("agent", call_model)
    builder.add_node("tools", tool_node)
    builder.add_edge(START, "agent")
    builder.add_conditional_edges("agent", should_continue, {"tools": "tools", END: END})
    builder.add_edge("tools", "agent")
    return builder.compile(checkpointer=checkpointer)


compiled_graph = _build_langgraph()


def _extract_langgraph_output(
    state_snapshot,
    start_msg_idx: int = 0,
) -> tuple[str, dict[str, Any] | None, list[dict[str, Any]]]:
    messages = state_snapshot.values.get("messages", [])
    new_msgs = messages[start_msg_idx:] if start_msg_idx < len(messages) else messages[-4:]

    tool_trace: list[dict[str, Any]] = []
    for m in new_msgs:
        if isinstance(m, AIMessage) and getattr(m, "tool_calls", None):
            for tc in m.tool_calls:
                tool_trace.append(
                    {
                        "tool": tc.get("name"),
                        "args": tc.get("args"),
                    }
                )
        elif isinstance(m, ToolMessage):
            tool_trace.append(
                {
                    "tool": m.name,
                    "output_preview": str(m.content)[:300],
                }
            )

    pending_action = None
    for task in getattr(state_snapshot, "tasks", []) or []:
        for intr in getattr(task, "interrupts", []) or []:
            if isinstance(intr.value, dict) and "action_type" in intr.value:
                pending_action = intr.value
                break

    reply = ""
    if pending_action:
        reply = pending_action.get("message", "Vui lòng xác nhận thao tác.")
    else:
        for m in reversed(messages):
            if isinstance(m, AIMessage) and m.content:
                if isinstance(m.content, list):
                    parts = [p.get("text", "") if isinstance(p, dict) else str(p) for p in m.content]
                    reply = "\n".join(p for p in parts if p).strip()
                else:
                    reply = str(m.content).strip()
                if reply:
                    break

    return reply or "Hệ thống đã xử lý yêu cầu.", pending_action, tool_trace


def _parse_natural_date(text: str, base_date: date | None = None) -> date | None:
    today = base_date or date.today()
    norm = strip_accents(text.lower())

    m_iso = re.search(r"\b(20\d{2}-\d{2}-\d{2})\b", norm)
    if m_iso:
        try:
            return datetime.strptime(m_iso.group(1), "%Y-%m-%d").date()
        except ValueError:
            pass

    m_dmy = re.search(r"\b(\d{1,2})[/-](\d{1,2})(?:[/-](20\d{2}))?\b", norm)
    if m_dmy:
        day_v, mon_v, yr_v = int(m_dmy.group(1)), int(m_dmy.group(2)), int(m_dmy.group(3) or today.year)
        try:
            return date(yr_v, mon_v, day_v)
        except ValueError:
            pass

    if "ngay kia" in norm or "ốt" in text.lower():
        return today + timedelta(days=2)
    if (
        "ngay mai" in norm
        or "toi mai" in norm
        or "sang mai" in norm
        or "chieu mai" in norm
        or re.search(r"\bmai\b", norm)
    ):
        return today + timedelta(days=1)
    if "hom nay" in norm or "toi nay" in norm or "chieu nay" in norm:
        return today

    weekday_map = {
        "thu 2": 0,
        "thu hai": 0,
        "thu 3": 1,
        "thu ba": 1,
        "thu 4": 2,
        "thu tu": 2,
        "thu 5": 3,
        "thu nam": 3,
        "thu 6": 4,
        "thu sau": 4,
        "thu 7": 5,
        "thu bay": 5,
        "chu nhat": 6,
        "cn": 6,
        "cuoi tuan": 5,
    }
    for kw, wd in weekday_map.items():
        if kw in norm:
            days_ahead = (wd - today.weekday()) % 7
            if days_ahead == 0:
                days_ahead = 7
            return today + timedelta(days=days_ahead)
    return None


def _parse_natural_time(text: str) -> tuple[str | None, int | None]:
    norm = strip_accents(text.lower())

    duration_min: int | None = None
    m_min = re.search(r"(\d+)\s*phut", norm)
    if m_min:
        duration_min = int(m_min.group(1))
    m_hr = re.search(r"trong\s*(\d+(?:[.,]\d+)?)\s*(?:tieng|gio|h)\b", norm)
    if m_hr:
        val = float(m_hr.group(1).replace(",", "."))
        duration_min = int(val * 60)

    m_range = re.search(
        r"(?:tu\s*)?(\d{1,2})(?:[:h](\d{2}))?\s*(?:h|gio)?\s*(?:den|-|toi)\s*(\d{1,2})(?:[:h](\d{2}))?\s*(?:h|gio)?",
        norm,
    )
    if m_range:
        h1, m1 = int(m_range.group(1)), int(m_range.group(2) or 0)
        h2, m2 = int(m_range.group(3)), int(m_range.group(4) or 0)
        if 0 <= h1 <= 23 and 0 <= h2 <= 23:
            dur = (h2 * 60 + m2) - (h1 * 60 + m1)
            if dur > 0:
                return f"{h1:02d}:{m1:02d}", dur

    m_time = re.search(r"\b(\d{1,2})\s*(?:h|:|gio)\s*(\d{2})?\b", norm)
    if m_time:
        hr = int(m_time.group(1))
        mn = int(m_time.group(2) or 0)
        if hr < 12 and ("toi" in norm or "chieu" in norm) and hr >= 1:
            hr += 12
        if 0 <= hr <= 23:
            return f"{hr:02d}:{mn:02d}", duration_min

    if "ca trua" in norm:
        return "10:00", 240
    if "ca toi" in norm:
        return "17:00", 240
    return None, duration_min


def _detect_amenity_keyword(text: str) -> str | None:
    norm = strip_accents(text.lower())
    mapping = [
        ("cau long", "badminton"),
        ("tennis", "tennis"),
        ("bong ro", "basketball"),
        ("bong chuyen", "volleyball"),
        ("pickleball", "pickleball"),
        ("bbq", "bbq"),
        ("nuong", "bbq"),
        ("be boi 4 mua", "pool_indoor"),
        ("be boi bon mua", "pool_indoor"),
        ("be boi", "pool_outdoor"),
        ("gym", "gym"),
        ("may tap", "gym"),
    ]
    for kw, code in mapping:
        if kw in norm:
            return code
    return None


def _detect_specific_resource_number(text: str) -> int | None:
    norm = strip_accents(text.lower())
    m = re.search(r"(?:san|so|bep|choi)\s*(?:[a-z]+\s*)?(?:so\s*)?(\d+)", norm)
    if m:
        return int(m.group(1))
    return None


def _execute_fallback_pending(
    db: Session,
    thread_id: str,
    user: User,
    approved: bool,
) -> tuple[str, dict[str, Any] | None, list[dict[str, Any]]]:
    pending = _FALLBACK_PENDING.pop(thread_id, None)
    if not pending:
        return "Hiện không có thao tác nào đang chờ xác nhận.", None, []

    act_type = pending["action_type"]
    summary = pending["summary"]

    if not approved:
        return (
            f"Đã hủy thao tác **{pending['title']}** theo yêu cầu của bạn.",
            None,
            [{"tool": act_type, "status": "cancelled_by_user"}],
        )

    db_user = db.query(User).options(joinedload(User.apartment)).filter(User.id == user.id).first()
    if act_type == "create_booking":
        res = booking_service.create_booking(
            db=db,
            user=db_user,
            resource_identifier=summary["resource_id"],
            target_date_str=summary["date"],
            start_time_str=summary["start_time"],
            duration_min=summary["duration_min"],
            participants=summary.get("participants", 2),
        )
        trace = [{"tool": "create_booking", "args": summary, "result": res}]
        if res.get("ok"):
            bk = res["booking"]
            return (
                f"Đặt lịch thành công! Mã đặt chỗ của bạn là **`{bk['code']}`**:\n"
                f"- **Tài nguyên:** {bk['resource_name']} ({bk['amenity_name']})\n"
                f"- **Thời gian:** {bk['start_time']} – {bk['end_time']} ngày {bk['date']}\n"
                f"- **Căn hộ:** {bk['apartment_code']} (Số người: {bk['participants']})",
                None,
                trace,
            )
        alts = res.get("alternatives", {})
        alt_msg = ""
        if alts.get("other_resources_same_time"):
            names = ", ".join(r["resource_name"] for r in alts["other_resources_same_time"])
            alt_msg += f"\n- **Sân/bếp khác còn trống cùng giờ:** {names}"
        if alts.get("nearest_free_slots_same_day"):
            slots = ", ".join(alts["nearest_free_slots_same_day"])
            alt_msg += f"\n- **Khung giờ trống lân cận trong ngày:** {slots}"
        return f"Không thể hoàn tất đặt lịch: {res.get('message')}{alt_msg}", None, trace

    if act_type == "cancel_booking":
        res = booking_service.cancel_booking(db=db, user=db_user, booking_identifier=summary["code"])
        trace = [{"tool": "cancel_booking", "args": {"booking_code": summary["code"]}, "result": res}]
        return res.get("message", "Đã xử lý hủy lịch."), None, trace

    if act_type == "create_ticket":
        res = ticket_service.create_ticket(
            db=db,
            user=db_user,
            description=summary["description"],
            location=summary["location"],
            category=summary["category"],
            priority=summary["priority"],
        )
        trace = [{"tool": "create_ticket", "args": summary, "result": res}]
        if res.get("ok"):
            tk = res["ticket"]
            return (
                f"Đã tạo phiếu thành công! Mã phiếu của bạn là **`{tk['code']}`**:\n"
                f"- **Phân loại:** {tk['category_label_vi'].capitalize()} (`{tk['category']}`)\n"
                f"- **Mức độ ưu tiên:** {tk['priority_label_vi'].capitalize()} (`{tk['priority']}`)\n"
                f"- **Vị trí:** {tk['location']}\n"
                f"- **Trạng thái:** {tk['status_label_vi'].capitalize()}",
                None,
                trace,
            )
        return f"Không thể tạo phiếu: {res.get('message')}", None, trace

    return "Đã xử lý xác nhận.", None, []


def _run_fallback_turn(
    db: Session,
    thread_id: str,
    user: User,
    message: str,
) -> tuple[str, dict[str, Any] | None, list[dict[str, Any]]]:
    norm = strip_accents(message.strip().lower())
    tool_trace: list[dict[str, Any]] = []

    if thread_id in _FALLBACK_PENDING:
        if is_affirmative_text(message):
            return _execute_fallback_pending(db, thread_id, user, approved=True)
        if NEGATIVE_PATTERN.search(message):
            return _execute_fallback_pending(db, thread_id, user, approved=False)
        _FALLBACK_PENDING.pop(thread_id, None)

    ctx = _FALLBACK_CONTEXT.setdefault(thread_id, {})

    if ctx.get("awaiting") == "ticket_location":
        desc = ctx.pop("draft_description", "")
        ctx.pop("awaiting", None)
        loc = message.strip()
        suggestion = ticket_service.classify_ticket(desc, loc)
        tool_trace.append(
            {
                "tool": "suggest_ticket_classification",
                "args": {"description": desc, "location": loc},
                "result": suggestion,
            }
        )
        summary = {
            "category": suggestion["category"],
            "category_label_vi": suggestion["category_label_vi"],
            "priority": suggestion["priority"],
            "priority_label_vi": suggestion["priority_label_vi"],
            "description": desc,
            "location": loc,
            "resident_name": user.full_name,
            "apartment_code": user.apartment.code if user.apartment else "N/A",
        }
        pending = {
            "action_id": f"act-{uuid.uuid4().hex[:8]}",
            "action_type": "create_ticket",
            "title": "Xác nhận gửi phiếu bảo trì / phản ánh",
            "summary": summary,
            "message": (
                f"Đã ghi nhận bổ sung vị trí **{loc}**.\n\n"
                f"Hệ thống gợi ý phân loại: **{summary['category_label_vi'].upper()}** (`{summary['category']}`) — "
                f"Mức độ ưu tiên: **{summary['priority_label_vi'].upper()}** (`{summary['priority']}`).\n"
                f"Vui lòng xác nhận để hệ thống tạo phiếu."
            ),
        }
        _FALLBACK_PENDING[thread_id] = pending
        return pending["message"], pending, tool_trace

    if ctx.get("awaiting") == "booking_params":
        prev_text = ctx.get("partial_booking_text", "")
        combined_text = f"{prev_text} {message}"
        ctx.pop("awaiting", None)
        ctx.pop("partial_booking_text", None)
        message = combined_text
        norm = strip_accents(message.lower())

    if any(k in norm for k in ["thong ke", "bao cao", "tong hop tinh hinh", "so lieu van hanh"]):
        if user.role != "manager":
            return (
                "Chức năng thống kê và tạo báo cáo vận hành toàn khu chỉ dành cho tài khoản **Ban quản lý (BQL)**.",
                None,
                [],
            )
        end_d = date.today()
        start_d = end_d - timedelta(days=7)
        stats = report_service.get_operational_statistics(db, start_d, end_d)
        tool_trace.append(
            {
                "tool": "get_operational_statistics",
                "args": {"start_date": start_d.isoformat(), "end_date": end_d.isoformat()},
                "result": stats,
            }
        )
        draft_md = report_service.render_grounded_markdown_report(stats)
        return draft_md, None, tool_trace

    m_tk = re.search(r"\b(tk-[a-z0-9]+)\b", norm)
    if (
        user.role == "manager"
        and m_tk
        and any(k in norm for k in ["phan cong", "cap nhat", "chuyen trang thai", "hoan thanh", "dang xu ly", "da dong"])
    ):
        tcode = m_tk.group(1).upper()
        if "phan cong" in norm:
            m_tech = re.search(r"ktv\s*(\d+)|id\s*(\d+)|so\s*(\d+)", norm)
            tech_id = int(m_tech.group(1) or m_tech.group(2) or m_tech.group(3)) if m_tech else 1
            res = ticket_service.assign_ticket(db, user, tcode, tech_id)
            tool_trace.append({"tool": "assign_ticket", "args": {"ticket_code": tcode, "technician_id": tech_id}, "result": res})
            return res.get("message", ""), None, tool_trace
        new_st = "in_progress"
        if "hoan thanh" in norm or "done" in norm:
            new_st = "done"
        elif "da dong" in norm or "closed" in norm:
            new_st = "closed"
        elif "tiep nhan" in norm:
            new_st = "acknowledged"
        res = ticket_service.update_ticket_status(db, user, tcode, status=new_st)
        tool_trace.append({"tool": "update_ticket_status", "args": {"ticket_code": tcode, "status": new_st}, "result": res})
        return res.get("message", ""), None, tool_trace

    if any(k in norm for k in ["huy lich", "huy san", "huy dat", "huy cho", "huy bk-"]):
        m_bk = re.search(r"\b(bk-[a-z0-9]+)\b", norm)
        if not m_bk:
            my_bks = booking_service.get_my_bookings(db, user, upcoming_only=True)
            tool_trace.append({"tool": "get_my_bookings", "args": {"upcoming_only": True}, "result": my_bks})
            if not my_bks:
                return "Bạn hiện không có lịch đặt tiện ích nào sắp tới để hủy.", None, tool_trace
            target_bk = my_bks[0]
        else:
            bcode = m_bk.group(1).upper()
            booking_obj = (
                db.query(Booking)
                .options(
                    joinedload(Booking.resource).joinedload(Resource.amenity),
                    joinedload(Booking.resident),
                    joinedload(Booking.apartment),
                )
                .filter(Booking.code == bcode)
                .first()
            )
            if not booking_obj:
                return f"Không tìm thấy lịch đặt có mã `{bcode}`.", None, tool_trace
            if user.role != "manager" and booking_obj.resident_id != user.id:
                return f"Từ chối thao tác: Bạn không có quyền hủy lịch đặt `{bcode}` của cư dân khác.", None, tool_trace
            target_bk = booking_service.serialize_booking(booking_obj)

        pending = {
            "action_id": f"act-{uuid.uuid4().hex[:8]}",
            "action_type": "cancel_booking",
            "title": f"Xác nhận hủy lịch đặt {target_bk['code']}",
            "summary": target_bk,
            "message": (
                f"Bạn có chắc chắn muốn hủy lịch đặt **`{target_bk['code']}`** — **{target_bk['resource_name']}** "
                f"({target_bk['start_time']}–{target_bk['end_time']} ngày {target_bk['date']}) không?"
            ),
        }
        _FALLBACK_PENDING[thread_id] = pending
        return pending["message"], pending, tool_trace

    if any(k in norm for k in ["lich da dat", "lich cua toi", "xem lich dat", "lich đặt của tôi"]):
        bks = booking_service.get_my_bookings(db, user, upcoming_only=False)
        tool_trace.append({"tool": "get_my_bookings", "args": {"upcoming_only": False}, "result": {"count": len(bks)}})
        if not bks:
            return "Bạn chưa có lịch đặt tiện ích nào.", None, tool_trace
        lines = [
            f"- **`{b['code']}`** | **{b['resource_name']}** | {b['date']} ({b['start_time']}–{b['end_time']}) | Trạng thái: `{b['status']}`"
            for b in bks[:8]
        ]
        return "Danh sách lịch đặt tiện ích của bạn:\n" + "\n".join(lines), None, tool_trace

    if any(k in norm for k in ["trang thai phieu", "phieu cua toi", "kiem tra phieu", "xem phieu", "danh sach phieu"]) or (
        m_tk and not any(k in norm for k in ["phan cong", "cap nhat"])
    ):
        tcode = m_tk.group(1).upper() if m_tk else None
        res = ticket_service.get_ticket_status(db, user, ticket_code=tcode)
        tool_trace.append({"tool": "get_ticket_status", "args": {"ticket_code": tcode}, "result": res})
        if not res.get("ok"):
            return res.get("message", "Không tìm thấy phiếu."), None, tool_trace
        tks = res.get("tickets", [])
        if not tks:
            return "Hiện chưa có phiếu yêu cầu bảo trì/phản ánh nào.", None, tool_trace
        lines = [
            f"- **`{t['code']}`** | [{t['category_label_vi'].upper()} - Ưu tiên: {t['priority_label_vi']}] "
            f"{t['location']}: *{t['description']}* → Trạng thái: **{t['status_label_vi']}**"
            for t in tks[:8]
        ]
        return "Thông tin trạng thái phiếu yêu cầu:\n" + "\n".join(lines), None, tool_trace

    reg_triggers = [
        "noi quy", "quy dinh", "khoan tuong", "sua chua", "thi cong", "tieng on", "karaoke",
        "thu cung", "nuoi cho", "cho canh", "nuoi meo", "gui xe", "toc do ham", "the cu dan", "mat the",
        "khach", "chuyen do", "chuyen nha", "ao phao", "kayak", "cau ca", "tam trang", "tre em",
        "no-show", "bo lich", "co duoc khong", "qui dinh", "pccc", "dot vang ma", "phoi do", "co tuc", "co phieu",
    ]
    if any(k in norm for k in reg_triggers) and not any(k in norm for k in ["dat san", "dat choi", "dat bep", "bi hong", "bi chay", "ro nuoc"]):
        chunks = knowledge_service.search_regulations(query=message, top_k=3)
        tool_trace.append({"tool": "search_regulations", "args": {"query": message}, "result": chunks})
        if not chunks:
            return (
                "Hiện tại tôi chưa tìm thấy quy định cụ thể cho câu hỏi này trong **Sổ tay nội quy mô phỏng Vinhomes Ocean Park 1**. "
                "Bạn vui lòng liên hệ trực tiếp Quầy Lễ tân hoặc Hotline Ban Quản lý để được hướng dẫn chi tiết."
            ), None, tool_trace
        top = chunks[0]
        other_refs = ", ".join(c["section_id"] for c in chunks[1:])
        ref_line = f" (Xem thêm: {other_refs})" if other_refs else ""
        return (
            f"Theo **{top['title']}** *(Sổ tay nội quy mô phỏng Ocean Park 1)*:\n\n"
            f"> {top['content']}\n\n"
            f"*Trích dẫn: `{top['section_id']}` — Nhóm: {top['category']}{ref_line}. Lưu ý: Đây là quy tắc mô phỏng phục vụ học tập.*"
        ), None, tool_trace

    issue_triggers = [
        "bi hong", "hong roi", "hong voi", "khong sang", "bi chay", "ro nuoc", "ro ri", "mat dien",
        "chap dien", "rac", "ban qua", "mui hoi", "gay on", "mat trom", "bao tri",
        "phan anh", "bao hong", "gop y", "ket thang may", "vo ong", "ngap nuoc", "tat den",
    ]
    if any(k in norm for k in issue_triggers):
        loc_match = re.search(
            r"((?:gan\s+)?(?:toa|sanh|tang|ham)\s+[a-z0-9._-]+|(?:san|bep|choi)\s+[a-z0-9\s]+?\s*(?:so\s*\d+|gan\s+[a-z0-9._-]+)|khu\s+bbq\s+so\s*\d+|cong vien\s+[a-z\s]+|be boi\s+[a-z0-9\s]+)",
            norm,
        )
        if not loc_match:
            ctx["awaiting"] = "ticket_location"
            ctx["draft_description"] = message.strip()
            return (
                "Tôi đã ghi nhận sự cố bạn phản ánh. Tuy nhiên thông tin **vị trí cụ thể** còn thiếu "
                "(ví dụ: gần tòa nào như `S2.03`, sân số mấy, hay chòi nướng BBQ số mấy?). "
                "Bạn vui lòng cho biết vị trí chính xác để tôi lập phiếu báo Ban Quản lý nhé!"
            ), None, tool_trace

        location_str = message[loc_match.start() : loc_match.end()].strip()
        suggestion = ticket_service.classify_ticket(message, location_str)
        tool_trace.append(
            {
                "tool": "suggest_ticket_classification",
                "args": {"description": message, "location": location_str},
                "result": suggestion,
            }
        )
        summary = {
            "category": suggestion["category"],
            "category_label_vi": suggestion["category_label_vi"],
            "priority": suggestion["priority"],
            "priority_label_vi": suggestion["priority_label_vi"],
            "description": message.strip(),
            "location": location_str,
            "resident_name": user.full_name,
            "apartment_code": user.apartment.code if user.apartment else "N/A",
        }
        pending = {
            "action_id": f"act-{uuid.uuid4().hex[:8]}",
            "action_type": "create_ticket",
            "title": "Xác nhận gửi phiếu bảo trì / phản ánh",
            "summary": summary,
            "message": (
                f"Tôi đã trích xuất thông tin phiếu yêu cầu:\n"
                f"- **Phân loại gợi ý:** {summary['category_label_vi'].capitalize()} (`{summary['category']}`)\n"
                f"- **Mức độ ưu tiên gợi ý:** {summary['priority_label_vi'].capitalize()} (`{summary['priority']}`)\n"
                f"- **Vị trí:** {summary['location']}\n"
                f"- **Mô tả:** {summary['description']}\n\n"
                f"Bạn vui lòng bấm **Xác nhận** (hoặc trả lời *\"Đồng ý\"*) để gửi phiếu tới Ban Quản lý."
            ),
        }
        _FALLBACK_PENDING[thread_id] = pending
        return pending["message"], pending, tool_trace

    amenity_code = _detect_amenity_keyword(message)
    target_date = _parse_natural_date(message)
    start_time_str, duration_min = _parse_natural_time(message)
    res_num = _detect_specific_resource_number(message)
    wants_booking = any(k in norm for k in ["dat ", "đặt ", "book", "giu cho", "dang ky"])
    wants_check = any(k in norm for k in ["trong khong", "con trong", "lich trong", "kiem tra", "tra cuu", "gio mo cua", "phi", "gia"])

    if wants_booking or wants_check or amenity_code:
        if not amenity_code:
            ctx["awaiting"] = "booking_params"
            ctx["partial_booking_text"] = message
            return (
                "Bạn muốn đặt hoặc kiểm tra loại tiện ích nào (ví dụ: **Sân cầu lông**, **Sân tennis**, **Sân bóng rổ**, **Pickleball**, hay **Vườn nướng BBQ**) "
                "và vào ngày/khung giờ nào ạ?"
            ), None, tool_trace

        amenity_obj = booking_service.resolve_amenity(db, amenity_code)
        if not amenity_obj:
            items = amenity_service.search_amenities(db, query=amenity_code)
            tool_trace.append({"tool": "search_amenities", "args": {"query": amenity_code}, "result": items})
            return "Không tìm thấy tiện ích phù hợp.", None, tool_trace

        if not amenity_obj.requires_booking or (
            not target_date and not wants_booking and any(k in norm for k in ["gio mo cua", "thong tin", "gia", "phi"])
        ):
            info = amenity_service.serialize_amenity(amenity_obj)
            tool_trace.append({"tool": "search_amenities", "args": {"query": amenity_obj.name}, "result": info})
            return (
                f"**{amenity_obj.name}** *(Dữ liệu mô phỏng Ocean Park 1)*:\n"
                f"- **Giờ mở cửa:** `{amenity_obj.open_time} – {amenity_obj.close_time}`\n"
                f"- **Yêu cầu đặt chỗ trước:** {'Có' if amenity_obj.requires_booking else 'Không cần đặt trước (mở cửa tự do theo quy định)'}\n"
                f"- **Chi phí tham khảo:** {amenity_obj.fee_note}\n"
                f"- **Quy tắc:** {amenity_obj.rules}"
            ), None, tool_trace

        if wants_booking and (not target_date or not start_time_str):
            ctx["awaiting"] = "booking_params"
            ctx["partial_booking_text"] = message
            missing_parts = []
            if not target_date:
                missing_parts.append("**ngày sử dụng** (ví dụ: ngày mai, ngày `YYYY-MM-DD`)")
            if not start_time_str:
                if amenity_obj.slot_mode == "shift":
                    missing_parts.append("**ca nướng** (Ca trưa `10:00–14:00` hoặc Ca tối `17:00–21:00`)")
                else:
                    missing_parts.append("**khung giờ bắt đầu** (ví dụ: `19:00` trong `60` phút)")
            return (
                f"Để đặt **{amenity_obj.name}**, bạn vui lòng cho biết thêm {', '.join(missing_parts)} nhé!"
            ), None, tool_trace

        check_date = target_date or (date.today() + timedelta(days=1))
        user_zone = user.apartment.zone if user.apartment else None

        res_filter = None
        if res_num is not None:
            for r in amenity_obj.resources:
                if r.code.endswith(f"-0{res_num}") or r.code.endswith(f"-{res_num}") or f" {res_num}" in r.name or f"0{res_num}" in r.name:
                    res_filter = r.code
                    break

        avail = booking_service.check_availability(
            db=db,
            amenity_identifier=amenity_obj.id,
            target_date_str=check_date,
            start_time_str=start_time_str,
            duration_min=duration_min,
            resource_identifier=res_filter,
            user_zone=user_zone,
        )
        tool_trace.append(
            {
                "tool": "check_availability",
                "args": {
                    "amenity": amenity_obj.code,
                    "date": check_date.isoformat(),
                    "start_time": start_time_str,
                    "duration_min": duration_min,
                    "resource": res_filter,
                },
                "result": avail,
            }
        )

        if not avail.get("ok"):
            return avail.get("message", "Không thể kiểm tra lịch trống."), None, tool_trace

        if not start_time_str:
            lines = []
            for r in avail.get("resources", []):
                if not r.get("zone_allowed"):
                    lines.append(
                        f"- **{r['resource_name']}** ({r['location']}): *Chỉ dành cho cư dân phân khu {', '.join(r.get('allowed_zones') or [])}*"
                    )
                else:
                    sample_slots = ", ".join(r["free_slots"][:5]) or "Đã kín"
                    lines.append(f"- **{r['resource_name']}** ({r['location']}): Khung trống tiêu biểu: `{sample_slots}`")
            return (
                f"Lịch trống **{amenity_obj.name}** ngày **{check_date.isoformat()}** (Giờ mở cửa `{amenity_obj.open_time}–{amenity_obj.close_time}`):\n"
                + "\n".join(lines)
                + "\n\nBạn muốn đặt sân/bếp nào và vào khung giờ nào?"
            ), None, tool_trace

        avail_res_list = avail.get("available_resources", [])
        if not avail_res_list:
            if avail.get("zone_restricted_resources"):
                return (
                    f"Sân/bếp bạn chọn thuộc khu khép kín chỉ dành cho phân khu "
                    f"`{', '.join(avail['zone_restricted_resources'][0].get('allowed_zones') or [])}`."
                ), None, tool_trace
            alts = avail.get("alternatives", {})
            alt_lines = []
            if alts.get("other_resources_same_time"):
                names = ", ".join(r["resource_name"] for r in alts["other_resources_same_time"])
                alt_lines.append(
                    f"- **Sân/bếp khác còn trống cùng khung giờ ({avail['start_time']}–{avail['end_time']}):** {names}"
                )
            if alts.get("nearest_free_slots_same_day"):
                slots = ", ".join(alts["nearest_free_slots_same_day"])
                alt_lines.append(f"- **Khung giờ trống khác trong ngày {check_date.isoformat()}:** {slots}")
            alt_text = "\n".join(alt_lines) if alt_lines else "Hiện không còn khung giờ thay thế phù hợp."
            return (
                f"Khung giờ **{avail['start_time']}–{avail['end_time']}** ngày **{check_date.isoformat()}** đã kín.\n"
                f"**Đề xuất thay thế:**\n{alt_text}\n\nBạn có muốn chuyển sang một trong các lựa chọn trên không?"
            ), None, tool_trace

        if not wants_booking:
            avail_names = ", ".join(f"**{r['resource_name']}**" for r in avail_res_list)
            busy_names = ", ".join(r["resource_name"] for r in avail.get("busy_resources", []))
            busy_note = f" (Đã đặt: {busy_names})" if busy_names else ""
            return (
                f"Vào **{avail['start_time']}–{avail['end_time']}** ngày **{check_date.isoformat()}**, "
                f"hiện còn trống: {avail_names}{busy_note}.\n"
                f"Bạn có muốn đặt **{avail_res_list[0]['resource_name']}** trong khung giờ này không?"
            ), None, tool_trace

        chosen = avail_res_list[0]
        m_part = re.search(r"(\d+)\s*nguoi", norm)
        participants = int(m_part.group(1)) if m_part else (4 if amenity_obj.category == "bbq" else 2)
        summary = {
            "resource_id": chosen["resource_id"],
            "resource_name": chosen["resource_name"],
            "amenity_name": amenity_obj.name,
            "location": chosen["location"],
            "date": check_date.isoformat(),
            "start_time": avail["start_time"],
            "end_time": avail["end_time"],
            "duration_min": avail["duration_min"],
            "participants": participants,
            "resident_name": user.full_name,
            "apartment_code": user.apartment.code if user.apartment else "N/A",
            "fee_note": amenity_obj.fee_note,
        }
        pending = {
            "action_id": f"act-{uuid.uuid4().hex[:8]}",
            "action_type": "create_booking",
            "title": f"Xác nhận đặt {summary['resource_name']}",
            "summary": summary,
            "message": (
                f"**{summary['resource_name']}** hiện còn trống! Vui lòng kiểm tra và xác nhận thông tin đặt chỗ:\n"
                f"- **Tiện ích:** {summary['resource_name']} ({summary['location']})\n"
                f"- **Ngày & Giờ:** `{summary['date']}` từ `{summary['start_time']}` đến `{summary['end_time']}` ({summary['duration_min']} phút)\n"
                f"- **Căn hộ đặt:** `{summary['apartment_code']}` — Số người: `{summary['participants']}`\n"
                f"- **Biểu phí mô phỏng:** {summary['fee_note']}\n\n"
                f"Bấm **Xác nhận** (hoặc trả lời *\"Đồng ý\"*) để hoàn tất đặt lịch."
            ),
        }
        _FALLBACK_PENDING[thread_id] = pending
        return pending["message"], pending, tool_trace

    amenities = amenity_service.search_amenities(db)
    tool_trace.append({"tool": "search_amenities", "args": {}, "result": {"count": len(amenities)}})
    return (
        f"Xin chào **{user.full_name}** ({user.apartment.code if user.apartment else 'Ban Quản Lý'})! "
        "Tôi là Trợ lý AI Dịch vụ Cư dân Vinhomes Ocean Park 1 *(Bản mô phỏng)*. Tôi có thể hỗ trợ bạn:\n"
        "1. **Tra cứu & Đặt tiện ích:** Sân cầu lông, tennis, bóng rổ, bóng chuyền, pickleball, vườn nướng BBQ, bể bơi, gym ngoài trời.\n"
        "2. **Hỏi đáp Sổ tay nội quy (RAG):** Quy định giờ thi công sửa chữa, tiếng ồn, nuôi thú cưng, gửi xe, đăng ký khách, quy định hủy lịch.\n"
        "3. **Gửi phiếu bảo trì / phản ánh:** Báo hỏng đèn, rò rỉ nước, vệ sinh, an ninh và theo dõi trạng thái xử lý.\n"
        + (
            "4. **Dành cho BQL:** Giám sát lịch đặt toàn khu, phân công kỹ thuật viên và tổng hợp báo cáo vận hành tuần."
            if user.role == "manager"
            else ""
        )
    ), None, tool_trace


def process_chat_message(
    db: Session,
    user: User,
    message: str,
    thread_id: str | None = None,
) -> dict[str, Any]:
    tid = thread_id or f"thread-{user.id}-{uuid.uuid4().hex[:8]}"
    user_ctx = {
        "user_id": user.id,
        "full_name": user.full_name,
        "email": user.email,
        "role": user.role,
        "apartment_id": user.apartment_id,
        "apartment_code": user.apartment.code if user.apartment else None,
        "building": user.apartment.building if user.apartment else None,
        "zone": user.apartment.zone if user.apartment else None,
    }

    db.add(ConversationLog(user_id=user.id, thread_id=tid, role="user", content=message))
    db.commit()

    config = {
        "configurable": {
            "thread_id": tid,
            "user_id": user.id,
            "role": user.role,
            "apartment_id": user.apartment_id,
            "user_ctx": user_ctx,
        }
    }

    reply = ""
    pending_action = None
    tool_trace: list[dict[str, Any]] = []

    if is_llm_configured():
        try:
            current_state = compiled_graph.get_state(config)
            has_interrupt = any(
                getattr(t, "interrupts", None) for t in (getattr(current_state, "tasks", None) or [])
            )
            prev_len = len(current_state.values.get("messages", [])) if current_state and current_state.values else 0

            if has_interrupt:
                if is_affirmative_text(message):
                    compiled_graph.invoke(Command(resume={"approved": True}), config=config)
                else:
                    compiled_graph.invoke(Command(resume={"approved": False, "note": message}), config=config)
                    if not NEGATIVE_PATTERN.search(message):
                        compiled_graph.invoke({"messages": [HumanMessage(content=message)]}, config=config)
            else:
                compiled_graph.invoke({"messages": [HumanMessage(content=message)]}, config=config)

            new_state = compiled_graph.get_state(config)
            reply, pending_action, tool_trace = _extract_langgraph_output(new_state, start_msg_idx=prev_len)
        except Exception as exc:
            reply, pending_action, tool_trace = _run_fallback_turn(db, tid, user, message)
            tool_trace.insert(0, {"tool": "llm_fallback_notice", "reason": str(exc)[:200]})
    else:
        reply, pending_action, tool_trace = _run_fallback_turn(db, tid, user, message)

    db.add(
        ConversationLog(
            user_id=user.id,
            thread_id=tid,
            role="assistant",
            content=reply,
            tool_name=tool_trace[0].get("tool") if tool_trace else None,
        )
    )
    db.commit()

    return {
        "thread_id": tid,
        "reply": reply,
        "pending_action": pending_action,
        "tool_trace": tool_trace,
    }


def confirm_pending_action(
    db: Session,
    user: User,
    thread_id: str,
    approved: bool,
    note: str | None = None,
) -> dict[str, Any]:
    user_ctx = {
        "user_id": user.id,
        "full_name": user.full_name,
        "email": user.email,
        "role": user.role,
        "apartment_id": user.apartment_id,
        "apartment_code": user.apartment.code if user.apartment else None,
        "building": user.apartment.building if user.apartment else None,
        "zone": user.apartment.zone if user.apartment else None,
    }
    config = {
        "configurable": {
            "thread_id": thread_id,
            "user_id": user.id,
            "role": user.role,
            "apartment_id": user.apartment_id,
            "user_ctx": user_ctx,
        }
    }

    reply = ""
    pending_action = None
    tool_trace: list[dict[str, Any]] = []

    if thread_id in _FALLBACK_PENDING:
        reply, pending_action, tool_trace = _execute_fallback_pending(db, thread_id, user, approved=approved)
    elif is_llm_configured():
        try:
            current_state = compiled_graph.get_state(config)
            prev_len = len(current_state.values.get("messages", [])) if current_state and current_state.values else 0
            compiled_graph.invoke(Command(resume={"approved": approved, "note": note}), config=config)
            new_state = compiled_graph.get_state(config)
            reply, pending_action, tool_trace = _extract_langgraph_output(new_state, start_msg_idx=prev_len)
        except Exception as exc:
            reply = f"Lỗi khi xử lý xác nhận: {exc}"
    else:
        reply = "Không tìm thấy thao tác đang chờ xác nhận cho phiên hội thoại này."

    db.add(
        ConversationLog(
            user_id=user.id,
            thread_id=thread_id,
            role="assistant",
            content=reply,
            tool_name="confirm_action",
        )
    )
    db.commit()

    return {
        "thread_id": thread_id,
        "reply": reply,
        "pending_action": pending_action,
        "tool_trace": tool_trace,
    }
