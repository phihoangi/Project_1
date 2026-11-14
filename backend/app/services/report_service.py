from datetime import date, datetime, time
from typing import Any
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.models import Amenity, Booking, Report, Resource, Ticket, User
from app.services.ticket_service import CATEGORY_LABELS_VI, PRIORITY_LABELS_VI, STATUS_LABELS_VI


def _parse_date(d: str | date) -> date:
    if isinstance(d, date) and not isinstance(d, datetime):
        return d
    return datetime.strptime(str(d).strip(), "%Y-%m-%d").date()


def get_operational_statistics(
    db: Session,
    start_date_input: str | date,
    end_date_input: str | date,
) -> dict[str, Any]:
    """Query strictly grounded operational metrics from SQLite/Postgres (FR-12, NFR-01)."""
    start_d = _parse_date(start_date_input)
    end_d = _parse_date(end_date_input)
    if end_d < start_d:
        start_d, end_d = end_d, start_d

    start_dt = datetime.combine(start_d, time(0, 0, 0))
    end_dt = datetime.combine(end_d, time(23, 59, 59))

    # 1. Bookings summary
    bookings_in_range = (
        db.query(Booking)
        .filter(Booking.start_at >= start_dt, Booking.start_at <= end_dt)
        .all()
    )
    total_bookings = len(bookings_in_range)
    confirmed_bookings = sum(1 for b in bookings_in_range if b.status == "confirmed")
    cancelled_bookings = sum(1 for b in bookings_in_range if b.status == "cancelled")
    cancellation_rate = round((cancelled_bookings / total_bookings * 100.0), 1) if total_bookings > 0 else 0.0

    # Bookings grouped by amenity
    amenity_rows = (
        db.query(
            Amenity.name,
            Booking.status,
            func.count(Booking.id),
        )
        .join(Resource, Resource.amenity_id == Amenity.id)
        .join(Booking, Booking.resource_id == Resource.id)
        .filter(Booking.start_at >= start_dt, Booking.start_at <= end_dt)
        .group_by(Amenity.name, Booking.status)
        .all()
    )
    by_amenity_map: dict[str, dict[str, int]] = {}
    for am_name, st, cnt in amenity_rows:
        entry = by_amenity_map.setdefault(am_name, {"total": 0, "confirmed": 0, "cancelled": 0})
        entry["total"] += int(cnt)
        if st == "confirmed":
            entry["confirmed"] += int(cnt)
        elif st == "cancelled":
            entry["cancelled"] += int(cnt)

    by_amenity = [
        {"amenity_name": k, **v}
        for k, v in sorted(by_amenity_map.items(), key=lambda item: item[1]["total"], reverse=True)
    ]

    # 2. Tickets summary
    tickets_in_range = (
        db.query(Ticket)
        .filter(Ticket.created_at >= start_dt, Ticket.created_at <= end_dt)
        .all()
    )
    total_tickets = len(tickets_in_range)

    by_category: dict[str, int] = {k: 0 for k in CATEGORY_LABELS_VI}
    by_status: dict[str, int] = {k: 0 for k in STATUS_LABELS_VI}
    by_priority: dict[str, int] = {k: 0 for k in PRIORITY_LABELS_VI}
    location_counts: dict[str, int] = {}

    for t in tickets_in_range:
        by_category[t.category] = by_category.get(t.category, 0) + 1
        by_status[t.status] = by_status.get(t.status, 0) + 1
        by_priority[t.priority] = by_priority.get(t.priority, 0) + 1
        loc_key = t.location.strip()
        location_counts[loc_key] = location_counts.get(loc_key, 0) + 1

    resolved_count = by_status.get("done", 0) + by_status.get("closed", 0)
    pending_count = by_status.get("new", 0) + by_status.get("acknowledged", 0) + by_status.get("in_progress", 0)
    resolution_rate = round((resolved_count / total_tickets * 100.0), 1) if total_tickets > 0 else 0.0

    top_locations = [
        {"location": loc, "ticket_count": cnt}
        for loc, cnt in sorted(location_counts.items(), key=lambda x: x[1], reverse=True)[:5]
    ]

    return {
        "period": {
            "start_date": start_d.isoformat(),
            "end_date": end_d.isoformat(),
        },
        "bookings": {
            "total": total_bookings,
            "confirmed": confirmed_bookings,
            "cancelled": cancelled_bookings,
            "cancellation_rate_percent": cancellation_rate,
            "by_amenity": by_amenity,
        },
        "tickets": {
            "total": total_tickets,
            "resolved": resolved_count,
            "pending": pending_count,
            "resolution_rate_percent": resolution_rate,
            "by_category": by_category,
            "by_status": by_status,
            "by_priority": by_priority,
            "top_locations": top_locations,
        },
        "data_source_note": "Số liệu truy vấn trực tiếp từ CSDL mô phỏng Vinhomes Ocean Park 1 (Grounded SQL).",
    }


def render_grounded_markdown_report(stats: dict[str, Any]) -> str:
    """Deterministic grounded template fallback / baseline for operational reports (FR-13, NFR-01)."""
    p = stats["period"]
    bk = stats["bookings"]
    tk = stats["tickets"]

    amenity_lines = "\n".join(
        f"| {item['amenity_name']} | {item['total']} | {item['confirmed']} | {item['cancelled']} |"
        for item in bk["by_amenity"]
    ) or "| (Không phát sinh lượt đặt) | 0 | 0 | 0 |"

    cat_lines = "\n".join(
        f"- **{CATEGORY_LABELS_VI.get(cat, cat).capitalize()} (`{cat}`):** {cnt} phiếu"
        for cat, cnt in tk["by_category"].items()
    )
    status_lines = "\n".join(
        f"- **{STATUS_LABELS_VI.get(st, st).capitalize()} (`{st}`):** {cnt} phiếu"
        for st, cnt in tk["by_status"].items()
    )
    loc_lines = "\n".join(
        f"- {item['location']}: **{item['ticket_count']} phiếu**"
        for item in tk["top_locations"]
    ) or "- Không có điểm nóng sự cố nổi bật."

    return f"""# BÁO CÁO VẬN HÀNH DỊCH VỤ CƯ DÂN & TIỆN ÍCH (BẢN NHÁP)
**Kỳ báo cáo:** Từ ngày `{p['start_date']}` đến ngày `{p['end_date']}`
**Bối cảnh dữ liệu:** Khu đô thị Vinhomes Ocean Park 1 *(Dữ liệu mô phỏng từ CSDL)*

---

## 1. Thống kê sử dụng tiện ích
- **Tổng số lượt đặt chỗ:** **{bk['total']}** lượt
- **Số lượt xác nhận sử dụng (`confirmed`):** **{bk['confirmed']}** lượt
- **Số lượt hủy (`cancelled`):** **{bk['cancelled']}** lượt
- **Tỷ lệ hủy lịch:** **{bk['cancellation_rate_percent']}%**

| Tiện ích | Tổng lượt đặt | Xác nhận (`confirmed`) | Đã hủy (`cancelled`) |
|---|---:|---:|---:|
{amenity_lines}

---

## 2. Tình hình tiếp nhận & xử lý phiếu phản ánh / bảo trì
- **Tổng số phiếu tiếp nhận:** **{tk['total']}** phiếu
- **Số phiếu đã xử lý xong (`done` + `closed`):** **{tk['resolved']}** phiếu (Tỷ lệ hoàn thành: **{tk['resolution_rate_percent']}%**)
- **Số phiếu đang tồn đọng (`new` + `acknowledged` + `in_progress`):** **{tk['pending']}** phiếu

### Phân bố theo nhóm vấn đề:
{cat_lines}

### Phân bố theo trạng thái xử lý:
{status_lines}

### Khu vực / vị trí ghi nhận nhiều phản ánh nhất:
{loc_lines}

---

## 3. Nhận xét & Đề xuất vận hành
1. **Về tiện ích:** Tổng cộng có **{bk['total']}** lượt đăng ký trong kỳ (tỷ lệ hủy **{bk['cancellation_rate_percent']}%**). Ban Quản lý cần duy trì kiểm tra vệ sinh và thiết bị chiếu sáng tại các cụm sân có nhu cầu cao.
2. **Về bảo trì & phản ánh:** Đã hoàn thành **{tk['resolved']}/{tk['total']}** phiếu (**{tk['resolution_rate_percent']}%**), hiện còn **{tk['pending']}** phiếu cần đôn đốc kỹ thuật viên xử lý dứt điểm, ưu tiên các phiếu mức độ khẩn cấp (`{tk['by_priority'].get('urgent', 0)}` phiếu) và cao (`{tk['by_priority'].get('high', 0)}` phiếu).
"""


def create_report_draft(
    db: Session,
    manager: User,
    start_date_input: str | date,
    end_date_input: str | date,
    ai_markdown: str | None = None,
) -> dict[str, Any]:
    stats = get_operational_statistics(db, start_date_input, end_date_input)
    draft_md = ai_markdown.strip() if (ai_markdown and ai_markdown.strip()) else render_grounded_markdown_report(stats)

    report = Report(
        period_start=_parse_date(stats["period"]["start_date"]),
        period_end=_parse_date(stats["period"]["end_date"]),
        stats_json=stats,
        draft_markdown=draft_md,
        final_markdown=draft_md,
        status="draft",
        created_by=manager.id,
    )
    db.add(report)
    db.commit()
    db.refresh(report)
    return serialize_report(report)


def serialize_report(r: Report) -> dict[str, Any]:
    return {
        "id": r.id,
        "period_start": r.period_start.isoformat(),
        "period_end": r.period_end.isoformat(),
        "stats_json": r.stats_json,
        "draft_markdown": r.draft_markdown,
        "final_markdown": r.final_markdown,
        "status": r.status,
        "created_by": r.created_by,
        "created_at": r.created_at.isoformat() if r.created_at else None,
        "updated_at": r.updated_at.isoformat() if r.updated_at else None,
    }

