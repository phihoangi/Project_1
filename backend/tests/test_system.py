from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, timedelta
from pathlib import Path
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.db import Base, get_db
from app.main import app
from app.models import Booking, Resource, Ticket, User
from app.seed.seed import seed_database
from app.services import (
    amenity_service,
    booking_service,
    report_service,
    ticket_service,
)
from app.services.knowledge_service import knowledge_service


@pytest.fixture()
def test_db(tmp_path: Path):
    db_file = tmp_path / "test_ocean_park.db"
    eng = create_engine(
        f"sqlite:///{db_file.as_posix()}",
        connect_args={"check_same_thread": False, "timeout": 30},
        future=True,
    )
    TestingSessionLocal = sessionmaker(bind=eng, autoflush=False, autocommit=False, expire_on_commit=False)
    Base.metadata.create_all(bind=eng)
    with TestingSessionLocal() as session:
        seed_database(session, reset=True)
    yield TestingSessionLocal
    eng.dispose()


from fastapi import HTTPException
from fastapi.security import HTTPAuthorizationCredentials
from app.api.routes import (
    chat_endpoint,
    confirm_chat_action,
    login,
)
from app.schemas import ChatRequest, ConfirmRequest, LoginRequest
from app.security import get_current_user, require_role


def test_api_rbac_and_chat_human_in_the_loop(test_db):
    with test_db() as db:
        # 1. Login as resident via API handler
        token_resp = login(LoginRequest(email="an.s203@oceanpark.demo", password="demo123"), db=db)
        assert token_resp.access_token
        creds = HTTPAuthorizationCredentials(scheme="Bearer", credentials=token_resp.access_token)
        resident_user = get_current_user(credentials=creds, db=db)
        assert resident_user.role == "resident"

        # 2. Resident attempting Manager-only endpoint -> 403 Forbidden
        manager_guard = require_role("manager")
        with pytest.raises(HTTPException) as exc_info:
            manager_guard(user=resident_user)
        assert exc_info.value.status_code == 403

        # 3. Chat booking flow with Human-in-the-loop ConfirmCard
        body1 = chat_endpoint(
            ChatRequest(message="Đặt sân cầu lông số 2 lúc 19h tối mai trong 1 tiếng"),
            user=resident_user,
            db=db,
        )
        assert body1["pending_action"] is not None
        assert body1["pending_action"]["action_type"] == "create_booking"
        tid = body1["thread_id"]

        # Confirm via /api/chat/confirm handler
        body_conf = confirm_chat_action(
            ConfirmRequest(thread_id=tid, approved=True),
            user=resident_user,
            db=db,
        )
        assert "BK-" in body_conf["reply"]
        assert body_conf["pending_action"] is None

        # 4. Chat ticket flow missing location -> ask location -> provide location -> confirm
        tk_body1 = chat_endpoint(
            ChatRequest(message="Đèn chiếu sáng bị hỏng không sáng"),
            user=resident_user,
            db=db,
        )
        assert tk_body1["pending_action"] is None
        assert "vị trí" in tk_body1["reply"].lower()
        tk_tid = tk_body1["thread_id"]

        tk_body2 = chat_endpoint(
            ChatRequest(thread_id=tk_tid, message="Sân bóng rổ gần tòa S2.03"),
            user=resident_user,
            db=db,
        )
        assert tk_body2["pending_action"] is not None
        assert tk_body2["pending_action"]["action_type"] == "create_ticket"

        tk_conf = confirm_chat_action(
            ConfirmRequest(thread_id=tk_tid, approved=True),
            user=resident_user,
            db=db,
        )
        assert "TK-" in tk_conf["reply"]


# ==================== 1. UNIT TESTS: BOOKING RULES R-01 -> R-09 ====================

def test_booking_rules_r01_to_r09(test_db):
    with test_db() as db:
        sapphire_user = db.query(User).filter(User.email == "an.s203@oceanpark.demo").first()
        other_user = db.query(User).filter(User.email == "ha.s110@oceanpark.demo").first()
        ngoctrai_user = db.query(User).filter(User.email == "huy.ngoctrai@oceanpark.demo").first()

        bad2 = db.query(Resource).filter(Resource.code == "BAD-02").first()
        bad3 = db.query(Resource).filter(Resource.code == "BAD-03").first()
        bbq1 = db.query(Resource).filter(Resource.code == "BBQ-01").first()
        bbq5_nt = db.query(Resource).filter(Resource.code == "BBQ-05").first()
        pool = db.query(Resource).filter(Resource.code == "POOL-S1").first()

        tomorrow = (date.today() + timedelta(days=1)).isoformat()
        day_after = (date.today() + timedelta(days=2)).isoformat()

        # R-09: Non-bookable amenity (Pool / Gym)
        r09 = booking_service.create_booking(db, sapphire_user, pool.id, tomorrow, "08:00", 60)
        assert not r09["ok"]
        assert r09["error_code"] == "BOOKING_NOT_REQUIRED"

        # R-02: Outside opening hours (23:00)
        r02 = booking_service.create_booking(db, sapphire_user, bad2.id, tomorrow, "21:30", 60)
        assert not r02["ok"]
        assert r02["error_code"] == "OUTSIDE_OPENING_HOURS"

        # R-03: Invalid duration (45 mins, 180 mins)
        r03_a = booking_service.create_booking(db, sapphire_user, bad2.id, tomorrow, "08:00", 45)
        assert not r03_a["ok"]
        assert r03_a["error_code"] == "INVALID_DURATION"

        r03_b = booking_service.create_booking(db, sapphire_user, bad2.id, tomorrow, "08:00", 180)
        assert not r03_b["ok"]
        assert r03_b["error_code"] == "INVALID_DURATION"

        # R-04: BBQ shift & participants rule
        r04_shift = booking_service.create_booking(db, sapphire_user, bbq1.id, tomorrow, "12:00", 120, participants=4)
        assert not r04_shift["ok"]
        assert r04_shift["error_code"] == "INVALID_SHIFT"

        r04_part = booking_service.create_booking(db, sapphire_user, bbq1.id, tomorrow, "10:00", 240, participants=12)
        assert not r04_part["ok"]
        assert r04_part["error_code"] == "INVALID_PARTICIPANTS"

        # R-05: Advance window violation (court > 3 days ahead; past date)
        too_far = (date.today() + timedelta(days=5)).isoformat()
        r05_far = booking_service.create_booking(db, sapphire_user, bad2.id, too_far, "09:00", 60)
        assert not r05_far["ok"]
        assert r05_far["error_code"] == "ADVANCE_WINDOW_VIOLATION"

        yesterday = (date.today() - timedelta(days=1)).isoformat()
        r05_past = booking_service.create_booking(db, sapphire_user, bad2.id, yesterday, "09:00", 60)
        assert not r05_past["ok"]
        assert r05_past["error_code"] == "PAST_TIME"

        # R-07: Zone restriction (Sapphire resident cannot book Ngoc Trai compound BBQ-05, Ngoc Trai resident can)
        r07_deny = booking_service.create_booking(db, sapphire_user, bbq5_nt.id, tomorrow, "10:00", 240, participants=4)
        assert not r07_deny["ok"]
        assert r07_deny["error_code"] == "ZONE_RESTRICTED"

        r07_allow = booking_service.create_booking(db, ngoctrai_user, bbq5_nt.id, tomorrow, "17:00", 240, participants=4)
        assert r07_allow["ok"]

        # Valid court booking by sapphire_user on tomorrow 09:00-10:00
        valid_bk = booking_service.create_booking(db, sapphire_user, bad2.id, tomorrow, "09:00", 60, participants=2)
        assert valid_bk["ok"]
        bk_code = valid_bk["booking"]["code"]

        # R-06: Max 1 booking per day per apartment per amenity
        r06 = booking_service.create_booking(db, sapphire_user, bad3.id, tomorrow, "15:00", 60, participants=2)
        assert not r06["ok"]
        assert r06["error_code"] == "APARTMENT_DAILY_LIMIT_EXCEEDED"

        # R-01: Conflict on same resource & overlapping time by another user + alternatives returned
        r01 = booking_service.create_booking(db, other_user, bad2.id, tomorrow, "09:00", 60, participants=2)
        assert not r01["ok"]
        assert r01["error_code"] == "CONFLICT"
        assert "alternatives" in r01

        # R-08: Cancel ownership — other_user cannot cancel sapphire_user's booking
        r08_deny = booking_service.cancel_booking(db, other_user, bk_code)
        assert not r08_deny["ok"]
        assert r08_deny["error_code"] == "FORBIDDEN_NOT_OWNER"

        # Owner can cancel their own booking
        r08_ok = booking_service.cancel_booking(db, sapphire_user, bk_code)
        assert r08_ok["ok"]
        assert r08_ok["booking"]["status"] == "cancelled"

        # Cannot cancel an already cancelled booking
        r08_dup = booking_service.cancel_booking(db, sapphire_user, bk_code)
        assert not r08_dup["ok"]
        assert r08_dup["error_code"] == "ALREADY_CANCELLED"


# ==================== 2. CONCURRENCY TEST (RACE CONDITION) ====================

def test_concurrent_booking_race_condition(test_db):
    day_after = (date.today() + timedelta(days=2)).isoformat()

    with test_db() as db:
        u1 = db.query(User).filter(User.email == "an.s203@oceanpark.demo").first()
        u2 = db.query(User).filter(User.email == "ha.s110@oceanpark.demo").first()
        bad2 = db.query(Resource).filter(Resource.code == "BAD-02").first()
        u1_id, u2_id, res_id = u1.id, u2.id, bad2.id

    def _attempt_book(uid: int):
        with test_db() as session:
            from sqlalchemy.orm import joinedload
            user_obj = session.query(User).options(joinedload(User.apartment)).filter(User.id == uid).first()
            return booking_service.create_booking(
                db=session,
                user=user_obj,
                resource_identifier=res_id,
                target_date_str=day_after,
                start_time_str="18:00",
                duration_min=60,
                participants=2,
            )

    with ThreadPoolExecutor(max_workers=2) as executor:
        f1 = executor.submit(_attempt_book, u1_id)
        f2 = executor.submit(_attempt_book, u2_id)
        res1, res2 = f1.result(), f2.result()

    successes = [r for r in (res1, res2) if r.get("ok")]
    conflicts = [r for r in (res1, res2) if not r.get("ok") and r.get("error_code") == "CONFLICT"]
    assert len(successes) == 1
    assert len(conflicts) == 1


# ==================== 3. TICKET CLASSIFICATION, TRANSITIONS & RBAC ====================

def test_ticket_workflow_and_transitions(test_db):
    # Classification checks
    c1 = ticket_service.classify_ticket("Tủ điện hành lang chập điện tóe lửa và có khói", "Tầng 5 S2.03")
    assert c1["category"] == "maintenance"
    assert c1["priority"] == "urgent"

    c2 = ticket_service.classify_ticket("Rác sinh hoạt bốc mùi hôi chưa dọn ở chòi nướng", "BBQ 01")
    assert c2["category"] == "cleaning"

    c3 = ticket_service.classify_ticket("Căn hộ mở karaoke gây ồn sau 23h đêm", "Tòa S1.10")
    assert c3["category"] == "security"

    with test_db() as db:
        resident = db.query(User).filter(User.role == "resident").first()
        manager = db.query(User).filter(User.role == "manager").first()

        created = ticket_service.create_ticket(
            db,
            user=resident,
            description="Đèn pha sân bóng rổ số 1 không sáng",
            location="Sân bóng rổ 1 gần S2.03",
        )
        assert created["ok"]
        tcode = created["ticket"]["code"]

        # Resident cannot assign or update ticket status
        deny_assign = ticket_service.assign_ticket(db, resident, tcode, technician_id=1)
        assert not deny_assign["ok"]
        assert deny_assign["error_code"] == "FORBIDDEN_ROLE"

        # Invalid status transition (new -> done directly is not allowed)
        bad_trans = ticket_service.update_ticket_status(db, manager, tcode, status="done")
        assert not bad_trans["ok"]
        assert bad_trans["error_code"] == "INVALID_STATUS_TRANSITION"

        # Valid assign transitions new -> acknowledged
        ok_assign = ticket_service.assign_ticket(db, manager, tcode, technician_id=1)
        assert ok_assign["ok"]
        assert ok_assign["ticket"]["status"] == "acknowledged"

        # Valid transition acknowledged -> in_progress -> done -> closed
        st1 = ticket_service.update_ticket_status(db, manager, tcode, status="in_progress")
        assert st1["ok"] and st1["ticket"]["status"] == "in_progress"
        st2 = ticket_service.update_ticket_status(db, manager, tcode, status="done")
        assert st2["ok"] and st2["ticket"]["status"] == "done"
        st3 = ticket_service.update_ticket_status(db, manager, tcode, status="closed")
        assert st3["ok"] and st3["ticket"]["status"] == "closed"


# ==================== 4. KNOWLEDGE BASE (RAG) & OPERATIONAL STATS ====================

def test_knowledge_rag_and_grounded_reports(test_db):
    # Query weekend drilling -> should match Điều Đ.2
    r_drill = knowledge_service.search_regulations("Cuối tuần khoan tường sửa căn hộ có được không?")
    assert len(r_drill) > 0
    assert any(c["section_id"] == "Đ.2" for c in r_drill)

    # Query BBQ rules -> should match Điều Đ.18
    r_bbq = knowledge_service.search_regulations("Quy định đặt vườn nướng BBQ và số người tối đa")
    assert len(r_bbq) > 0
    assert any(c["section_id"] == "Đ.18" for c in r_bbq)

    # Out-of-scope query -> empty
    r_empty = knowledge_service.search_regulations("Giá cổ phiếu Bitcoin trên sàn chứng khoán hôm nay")
    assert r_empty == []

    # Grounded operational statistics match exact SQL counts
    with test_db() as db:
        start_d = date.today() - timedelta(days=30)
        end_d = date.today() + timedelta(days=5)
        stats = report_service.get_operational_statistics(db, start_d, end_d)

        sql_booking_count = (
            db.query(Booking)
            .filter(
                Booking.start_at >= datetime.combine(start_d, datetime.min.time()),
                Booking.start_at <= datetime.combine(end_d, datetime.max.time()),
            )
            .count()
        )
        sql_ticket_count = (
            db.query(Ticket)
            .filter(
                Ticket.created_at >= datetime.combine(start_d, datetime.min.time()),
                Ticket.created_at <= datetime.combine(end_d, datetime.max.time()),
            )
            .count()
        )
        assert stats["bookings"]["total"] == sql_booking_count
        assert stats["tickets"]["total"] == sql_ticket_count

        manager = db.query(User).filter(User.role == "manager").first()
        draft = report_service.create_report_draft(db, manager, start_d, end_d)
        assert str(sql_booking_count) in draft["draft_markdown"]
        assert str(sql_ticket_count) in draft["draft_markdown"]

