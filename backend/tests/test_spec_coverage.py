"""
Automated Spec Coverage Tests — Completes 100% (57/57) TC automation for Project_1.

Mapped Test Cases:
- TC-01.01.01.02: test_ft01_login_invalid_password_returns_401
- TC-01.01.02.01: test_ft01_quick_switch_to_manager_updates_jwt
- TC-01.02.02.01: test_ft01_thread_history_forbidden_for_other_resident
- TC-03.01.01.05: test_ft02_reject_confirm_card_does_not_create_booking
- TC-07.01.01.01: test_ft02_manager_list_and_filter_all_bookings
- TC-06.01.01.02: test_ft04_resident_cannot_view_other_resident_ticket
- TC-09.02.01.03: test_ft05_manager_edit_and_approve_report
"""

from datetime import date, timedelta
from pathlib import Path
import pytest
from fastapi import HTTPException
from fastapi.security import HTTPAuthorizationCredentials
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.api.routes import (
    approve_report_endpoint,
    chat_endpoint,
    confirm_chat_action,
    create_report_draft_endpoint,
    get_chat_thread,
    get_me,
    list_all_bookings_endpoint,
    list_demo_accounts,
    login,
    switch_demo_account,
    update_report_endpoint,
)
from app.db import Base
from app.models import Booking, User
from app.schemas import (
    ChatRequest,
    ConfirmRequest,
    CreateReportDraftRequest,
    LoginRequest,
    QuickSwitchRequest,
    UpdateReportRequest,
)
from app.security import get_current_user
from app.seed.seed import seed_database
from app.services import ticket_service


@pytest.fixture()
def spec_db(tmp_path: Path):
    db_file = tmp_path / "test_spec_coverage.db"
    eng = create_engine(
        f"sqlite:///{db_file.as_posix()}",
        connect_args={"check_same_thread": False, "timeout": 30},
        future=True,
    )
    TestingSessionLocal = sessionmaker(
        bind=eng, autoflush=False, autocommit=False, expire_on_commit=False
    )
    Base.metadata.create_all(bind=eng)
    with TestingSessionLocal() as session:
        seed_database(session, reset=True)
    yield TestingSessionLocal
    eng.dispose()


def test_ft01_login_invalid_password_returns_401(spec_db):
    """[TC-01.01.01.02] Đăng nhập sai mật khẩu bị từ chối với HTTP 401."""
    with spec_db() as db:
        with pytest.raises(HTTPException) as exc_info:
            login(
                LoginRequest(email="an.s203@oceanpark.demo", password="wrong_password"),
                db=db,
            )
        assert exc_info.value.status_code == 401


def test_ft01_quick_switch_to_manager_updates_jwt(spec_db):
    """[TC-01.01.02.01] Chuyển nhanh từ tài khoản Cư dân sang tài khoản Ban quản lý."""
    with spec_db() as db:
        accounts = list_demo_accounts(db=db)
        manager_acc = next(a for a in accounts if a.role == "manager")

        switched = switch_demo_account(QuickSwitchRequest(user_id=manager_acc.id), db=db)
        assert switched.access_token
        assert switched.user.role == "manager"

        creds = HTTPAuthorizationCredentials(
            scheme="Bearer", credentials=switched.access_token
        )
        resolved_user = get_current_user(credentials=creds, db=db)
        me = get_me(user=resolved_user)
        assert me.id == manager_acc.id
        assert me.role == "manager"


def test_ft01_thread_history_forbidden_for_other_resident(spec_db):
    """[TC-01.02.02.01] Cư dân B không được xem lịch sử hội thoại của Cư dân A."""
    with spec_db() as db:
        res_a = db.query(User).filter(User.email == "an.s203@oceanpark.demo").first()
        res_b = db.query(User).filter(User.email == "ha.s110@oceanpark.demo").first()

        chat_res = chat_endpoint(
            ChatRequest(message="Cho tôi hỏi giờ mở cửa bể bơi bốn mùa"),
            user=res_a,
            db=db,
        )
        tid = chat_res["thread_id"]

        # Owner can read own thread
        own_hist = get_chat_thread(thread_id=tid, user=res_a, db=db)
        assert own_hist["thread_id"] == tid
        assert len(own_hist["messages"]) >= 1

        # Another resident is blocked with 403
        with pytest.raises(HTTPException) as exc_info:
            get_chat_thread(thread_id=tid, user=res_b, db=db)
        assert exc_info.value.status_code == 403


def test_ft02_reject_confirm_card_does_not_create_booking(spec_db):
    """[TC-03.01.01.05] Từ chối xác nhận trên ConfirmCard không ghi booking vào CSDL."""
    with spec_db() as db:
        resident = db.query(User).filter(User.email == "an.s203@oceanpark.demo").first()
        before_count = db.query(Booking).count()

        chat1 = chat_endpoint(
            ChatRequest(message="Đặt sân cầu lông số 2 lúc 19h tối mai trong 1 tiếng"),
            user=resident,
            db=db,
        )
        assert chat1["pending_action"] is not None
        assert chat1["pending_action"]["action_type"] == "create_booking"

        rejected = confirm_chat_action(
            ConfirmRequest(thread_id=chat1["thread_id"], approved=False),
            user=resident,
            db=db,
        )
        assert rejected["pending_action"] is None
        after_count = db.query(Booking).count()
        assert after_count == before_count


def test_ft02_manager_list_and_filter_all_bookings(spec_db):
    """[TC-07.01.01.01] BQL truy vấn và lọc toàn bộ lịch đặt theo trạng thái."""
    with spec_db() as db:
        manager = db.query(User).filter(User.role == "manager").first()
        confirmed_list = list_all_bookings_endpoint(
            date=None,
            amenity_id=None,
            status="confirmed",
            manager=manager,
            db=db,
        )
        assert len(confirmed_list) > 0
        assert all(item["status"] == "confirmed" for item in confirmed_list)


def test_ft04_resident_cannot_view_other_resident_ticket(spec_db):
    """[TC-06.01.01.02] Cư dân không thể xem chi tiết phiếu của cư dân khác qua mã phiếu."""
    with spec_db() as db:
        res_a = db.query(User).filter(User.email == "an.s203@oceanpark.demo").first()
        res_b = db.query(User).filter(User.email == "ha.s110@oceanpark.demo").first()

        created = ticket_service.create_ticket(
            db,
            user=res_a,
            description="Vòi nước tại chòi BBQ số 2 bị rò rỉ nước",
            location="BBQ 02 Hồ Ngọc Trai",
        )
        assert created["ok"]
        tcode = created["ticket"]["code"]

        denied = ticket_service.get_ticket_status(db, user=res_b, ticket_code=tcode)
        assert not denied["ok"]
        assert denied["error_code"] == "FORBIDDEN_NOT_OWNER"


def test_ft05_manager_edit_and_approve_report(spec_db):
    """[TC-09.02.01.03] BQL chỉnh sửa nội dung báo cáo nháp và duyệt sang trạng thái approved."""
    with spec_db() as db:
        manager = db.query(User).filter(User.role == "manager").first()
        start_d = date.today() - timedelta(days=14)
        end_d = date.today()

        draft = create_report_draft_endpoint(
            CreateReportDraftRequest(start_date=start_d, end_date=end_d, use_ai=False),
            manager=manager,
            db=db,
        )
        report_id = draft["id"]
        assert draft["status"] == "draft"

        edited_md = draft["draft_markdown"] + "\n\n## Ghi chú BQL\nĐã rà soát số liệu."
        updated = update_report_endpoint(
            report_id=report_id,
            req=UpdateReportRequest(final_markdown=edited_md),
            manager=manager,
            db=db,
        )
        assert updated["final_markdown"] == edited_md

        approved = approve_report_endpoint(
            report_id=report_id,
            manager=manager,
            db=db,
        )
        assert approved["status"] == "approved"
        assert approved["final_markdown"] == edited_md
