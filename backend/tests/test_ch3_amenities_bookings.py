"""Kiểm thử tự động Chặng 3 — UC-02, UC-03, UC-04, UC-05 (Tiện ích, Đặt & Hủy lịch).

Bao phủ toàn bộ Test Case API & Concurrency (đa luồng) trong:
- `docs/03-kiemthu/use-cases/UC-02-tra-cuu-tien-ich/test-cases.md`
- `docs/03-kiemthu/use-cases/UC-03-dat-tien-ich/test-cases.md`
- `docs/03-kiemthu/use-cases/UC-04-xem-lich-dat/test-cases.md`
- `docs/03-kiemthu/use-cases/UC-05-huy-lich-dat/test-cases.md`
"""

from __future__ import annotations

from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone

import pytest
from fastapi.testclient import TestClient

from backend.app.config import AppConfig
from backend.app.database import get_connection
from backend.app.main import create_app

VN_TZ = timezone(timedelta(hours=7))


def _future_date(days: int) -> str:
    return (datetime.now(VN_TZ).date() + timedelta(days=days)).isoformat()


@pytest.fixture()
def env(tmp_path, monkeypatch):
    """Tạo TestClient và các token đăng nhập sẵn trên CSDL SQLite tạm."""
    db_file = tmp_path / "ch3_test.db"
    upload_dir = tmp_path / "uploads" / "tickets"
    monkeypatch.setenv("DATABASE_PATH", str(db_file))
    monkeypatch.setenv("UPLOAD_DIR", str(upload_dir))
    AppConfig.reset_instance()

    app = create_app()
    with TestClient(app) as client:
        s203 = client.post(
            "/api/auth/login",
            json={"username": "cudan.s203", "password": "Password123!"},
        ).json()
        s101 = client.post(
            "/api/auth/login",
            json={"username": "cudan.s101", "password": "Password123!"},
        ).json()
        noapt = client.post(
            "/api/auth/login",
            json={"username": "cudan.noapt", "password": "Password123!"},
        ).json()
        bql = client.post(
            "/api/auth/login",
            json={"username": "bql.admin", "password": "Admin123!"},
        ).json()

        yield {
            "client": client,
            "db_path": str(db_file),
            "s203": s203,
            "s101": s101,
            "noapt": noapt,
            "bql": bql,
            "h_s203": {"Authorization": f"Bearer {s203['access_token']}"},
            "h_s101": {"Authorization": f"Bearer {s101['access_token']}"},
            "h_noapt": {"Authorization": f"Bearer {noapt['access_token']}"},
            "h_bql": {"Authorization": f"Bearer {bql['access_token']}"},
            "apt_s203_s2": s203["apartments"][0]["apartment_id"],
            "apt_s203_nt": s203["apartments"][1]["apartment_id"],
            "apt_s101_s1": s101["apartments"][0]["apartment_id"],
        }

    AppConfig.reset_instance()


# =====================================================================
# UC-02: Tra cứu tiện ích & lịch trống (DayTimeline)
# =====================================================================


def test_tc_02_1_1_and_2_filter_amenities_and_empty_keyword(env):
    """TC-02.1.1 & TC-02.1.2: Lọc theo zone/category (ẩn is_active=0) và keyword rỗng."""
    client: TestClient = env["client"]

    res = client.get(
        "/api/amenities",
        params={"zone": "Sapphire 2", "category": "sports"},
        headers=env["h_s203"],
    )
    assert res.status_code == 200
    body = res.json()
    assert body["total"] >= 2
    for item in body["items"]:
        assert item["category"] == "sports"
        assert item["zone"] in ("Sapphire 2", "ALL")
        assert "Bảo trì" not in item["name"]

    empty = client.get(
        "/api/amenities",
        params={"keyword": "bóng chuyền bãi biển"},
        headers=env["h_s203"],
    )
    assert empty.status_code == 200
    assert empty.json() == {"items": [], "total": 0}


def test_tc_02_1_3_amenities_auth_and_invalid_category(env):
    """TC-02.1.3-1 & TC-02.1.3-2: Chưa đăng nhập -> 401; category sai -> 422."""
    client: TestClient = env["client"]

    no_auth = client.get("/api/amenities")
    assert no_auth.status_code == 401
    assert no_auth.json()["error"]["code"] == "AUTH_REQUIRED"

    bad_cat = client.get(
        "/api/amenities",
        params={"category": "bowling"},
        headers=env["h_s203"],
    )
    assert bad_cat.status_code == 422
    assert bad_cat.json()["error"]["code"] == "VALIDATION_ERROR"


def test_tc_02_2_1_and_2_and_3_slots_generation_and_errors(env):
    """TC-02.2.1, TC-02.2.2-1, TC-02.2.3-1, TC-02.2.3-2: Lưới 32 ô, booked vs cancelled, ngày quá khứ, 404."""
    client: TestClient = env["client"]
    tomorrow = _future_date(1)

    # Tạo 1 lịch 18:00-19:00 rồi hủy, và 1 lịch 19:00-20:00 giữ confirmed
    b1 = client.post(
        "/api/bookings",
        json={
            "amenity_id": 1,
            "apartment_id": env["apt_s203_s2"],
            "booking_date": tomorrow,
            "start_time": "18:00",
            "end_time": "19:00",
            "guest_count": 2,
        },
        headers=env["h_s203"],
    )
    assert b1.status_code == 201
    cancel_res = client.patch(
        f"/api/bookings/{b1.json()['id']}/cancel", headers=env["h_s203"]
    )
    assert cancel_res.status_code == 200

    b2 = client.post(
        "/api/bookings",
        json={
            "amenity_id": 1,
            "apartment_id": env["apt_s203_s2"],
            "booking_date": tomorrow,
            "start_time": "19:00",
            "end_time": "20:00",
            "guest_count": 4,
        },
        headers=env["h_s203"],
    )
    assert b2.status_code == 201

    slots_res = client.get(
        "/api/amenities/1/slots",
        params={"date": tomorrow},
        headers=env["h_s203"],
    )
    assert slots_res.status_code == 200
    data = slots_res.json()
    assert len(data["slots"]) == 32
    slot_map = {s["start_time"]: s["status"] for s in data["slots"]}
    assert slot_map["19:00"] == "booked"
    assert slot_map["19:30"] == "booked"
    assert slot_map["18:00"] == "available"
    assert slot_map["18:30"] == "available"

    # TC-02.2.2-1: Khu Gym ngoài trời S2 (id=4) có requires_booking = False
    gym_slots = client.get(
        "/api/amenities/4/slots",
        params={"date": tomorrow},
        headers=env["h_s203"],
    )
    assert gym_slots.status_code == 200
    assert gym_slots.json()["requires_booking"] is False

    # TC-02.2.3-1: Ngày quá khứ -> 400; sai định dạng -> 422
    past = client.get(
        "/api/amenities/1/slots",
        params={"date": "2020-01-01"},
        headers=env["h_s203"],
    )
    assert past.status_code == 400

    bad_date = client.get(
        "/api/amenities/1/slots",
        params={"date": "05-12-2026"},
        headers=env["h_s203"],
    )
    assert bad_date.status_code == 422

    # TC-02.2.3-2: amenity_id không tồn tại -> 404 AMENITY_NOT_FOUND
    not_found = client.get(
        "/api/amenities/9999/slots",
        params={"date": tomorrow},
        headers=env["h_s203"],
    )
    assert not_found.status_code == 404
    assert not_found.json()["error"]["code"] == "AMENITY_NOT_FOUND"


# =====================================================================
# UC-03: Đặt tiện ích (Phí 17:30 / flat_fee, Hạn mức ngày, Concurrency 409)
# =====================================================================


def test_tc_03_fee_calculation_day_evening_split_and_flat_fee(env):
    """TC-03.1.1-1, TC-03.1.1-2, TC-03.2.1: Ban ngày 0đ, xuyên 17:30 = 40.000đ, BBQ flat_fee = 200.000đ."""
    client: TestClient = env["client"]

    # TC-03.1.1-1: 15:00-16:00 (< 17:30) -> 0đ
    r_day = client.post(
        "/api/bookings",
        json={
            "amenity_id": 1,
            "apartment_id": env["apt_s203_s2"],
            "booking_date": _future_date(2),
            "start_time": "15:00",
            "end_time": "16:00",
            "guest_count": 4,
        },
        headers=env["h_s203"],
    )
    assert r_day.status_code == 201
    assert r_day.json()["fee_amount"] == 0

    # TC-03.1.1-2: 17:00-18:30 (30p ngày = 0đ + 60p tối = 40.000đ)
    r_split = client.post(
        "/api/bookings",
        json={
            "amenity_id": 1,
            "apartment_id": env["apt_s203_s2"],
            "booking_date": _future_date(3),
            "start_time": "17:00",
            "end_time": "18:30",
            "guest_count": 4,
        },
        headers=env["h_s203"],
    )
    assert r_split.status_code == 201
    assert r_split.json()["fee_amount"] == 40000

    # TC-03.2.1: Vườn nướng BBQ (id=3, flat_fee=200000)
    r_bbq = client.post(
        "/api/bookings",
        json={
            "amenity_id": 3,
            "apartment_id": env["apt_s203_s2"],
            "booking_date": _future_date(4),
            "start_time": "17:00",
            "end_time": "19:00",
            "guest_count": 6,
        },
        headers=env["h_s203"],
    )
    assert r_bbq.status_code == 201
    assert r_bbq.json()["fee_amount"] == 200000


def test_tc_03_validation_boundaries_and_permissions(env):
    """TC-03.1.3-1..4, TC-03.1.3-7, TC-03.2.2, TC-01.2.2: Toàn bộ kiểm tra biên & phân quyền."""
    client: TestClient = env["client"]
    d = _future_date(5)

    # TC-03.1.3-1: Ngoài giờ mở cửa (05:30-06:30, 21:30-22:30)
    for st, et in (("05:30", "06:30"), ("21:30", "22:30"), ("16:00", "15:30"), ("16:00", "16:00")):
        res = client.post(
            "/api/bookings",
            json={
                "amenity_id": 1,
                "apartment_id": env["apt_s203_s2"],
                "booking_date": d,
                "start_time": st,
                "end_time": et,
                "guest_count": 2,
            },
            headers=env["h_s203"],
        )
        assert res.status_code == 400
        assert res.json()["error"]["code"] == "BOOKING_INVALID_TIME"

    # TC-03.1.3-2: Biên thời lượng 15p (< 30) & 150p (> 120)
    for st, et in (("10:00", "10:15"), ("10:00", "12:30")):
        res = client.post(
            "/api/bookings",
            json={
                "amenity_id": 1,
                "apartment_id": env["apt_s203_s2"],
                "booking_date": d,
                "start_time": st,
                "end_time": et,
                "guest_count": 2,
            },
            headers=env["h_s203"],
        )
        assert res.status_code == 400
        assert res.json()["error"]["code"] == "BOOKING_DURATION_OUT_OF_RANGE"

    # TC-03.1.3-3: Biên guest_count (7 > 6 -> 400; 0 -> 422)
    r_over = client.post(
        "/api/bookings",
        json={
            "amenity_id": 1,
            "apartment_id": env["apt_s203_s2"],
            "booking_date": d,
            "start_time": "10:00",
            "end_time": "11:00",
            "guest_count": 7,
        },
        headers=env["h_s203"],
    )
    assert r_over.status_code == 400
    assert r_over.json()["error"]["code"] == "BOOKING_GUEST_LIMIT_EXCEEDED"

    r_zero = client.post(
        "/api/bookings",
        json={
            "amenity_id": 1,
            "apartment_id": env["apt_s203_s2"],
            "booking_date": d,
            "start_time": "10:00",
            "end_time": "11:00",
            "guest_count": 0,
        },
        headers=env["h_s203"],
    )
    assert r_zero.status_code == 422

    # TC-03.1.3-4: Gym mở tự do (id=4, requires_booking=0)
    r_gym = client.post(
        "/api/bookings",
        json={
            "amenity_id": 4,
            "apartment_id": env["apt_s203_s2"],
            "booking_date": d,
            "start_time": "10:00",
            "end_time": "11:00",
            "guest_count": 1,
        },
        headers=env["h_s203"],
    )
    assert r_gym.status_code == 400
    assert r_gym.json()["error"]["code"] == "AMENITY_NO_BOOKING_REQUIRED"

    # TC-03.1.3-7: Sai phân khu (S2.03-1208 đặt Bể bơi Ngọc Trai id=5) -> 403 AMENITY_ZONE_MISMATCH
    r_zone = client.post(
        "/api/bookings",
        json={
            "amenity_id": 5,
            "apartment_id": env["apt_s203_s2"],
            "booking_date": d,
            "start_time": "10:00",
            "end_time": "11:00",
            "guest_count": 2,
        },
        headers=env["h_s203"],
    )
    assert r_zone.status_code == 403
    assert r_zone.json()["error"]["code"] == "AMENITY_ZONE_MISMATCH"

    # Manager không được đặt sân -> 403
    r_mgr = client.post(
        "/api/bookings",
        json={
            "amenity_id": 1,
            "apartment_id": env["apt_s203_s2"],
            "booking_date": d,
            "start_time": "10:00",
            "end_time": "11:00",
            "guest_count": 2,
        },
        headers=env["h_bql"],
    )
    assert r_mgr.status_code == 403

    # TC-01.2.2: cudan.s101 dùng apartment_id của cudan.s203 -> 403 APARTMENT_ACCESS_DENIED
    r_apt = client.post(
        "/api/bookings",
        json={
            "amenity_id": 1,
            "apartment_id": env["apt_s203_s2"],
            "booking_date": d,
            "start_time": "10:00",
            "end_time": "11:00",
            "guest_count": 2,
        },
        headers=env["h_s101"],
    )
    assert r_apt.status_code == 403
    assert r_apt.json()["error"]["code"] == "APARTMENT_ACCESS_DENIED"


def test_tc_03_1_3_5_and_6_daily_quota_by_category_and_apartment(env):
    """TC-03.1.3-5 & TC-03.1.3-6: Hạn mức 1 đơn/ngày/căn hộ/nhóm tiện ích (category)."""
    client: TestClient = env["client"]
    d = _future_date(6)

    # Đơn 1: S2.03-1208 đặt sports (Sân 1) -> 201
    r1 = client.post(
        "/api/bookings",
        json={
            "amenity_id": 1,
            "apartment_id": env["apt_s203_s2"],
            "booking_date": d,
            "start_time": "08:00",
            "end_time": "09:00",
            "guest_count": 2,
        },
        headers=env["h_s203"],
    )
    assert r1.status_code == 201

    # Đơn 2: Cùng căn S2.03-1208 đặt thêm sports (Sân 2) cùng ngày -> 409 BOOKING_DAILY_QUOTA_EXCEEDED
    r2 = client.post(
        "/api/bookings",
        json={
            "amenity_id": 2,
            "apartment_id": env["apt_s203_s2"],
            "booking_date": d,
            "start_time": "10:00",
            "end_time": "11:00",
            "guest_count": 2,
        },
        headers=env["h_s203"],
    )
    assert r2.status_code == 409
    assert r2.json()["error"]["code"] == "BOOKING_DAILY_QUOTA_EXCEEDED"

    # Đơn 3: Cùng căn S2.03-1208 đặt khác nhóm bbq (id=3) cùng ngày -> 201
    r3 = client.post(
        "/api/bookings",
        json={
            "amenity_id": 3,
            "apartment_id": env["apt_s203_s2"],
            "booking_date": d,
            "start_time": "17:00",
            "end_time": "19:00",
            "guest_count": 4,
        },
        headers=env["h_s203"],
    )
    assert r3.status_code == 201

    # Đơn 4: Căn thứ 2 NT05-12 đặt sports (Sân bóng rổ Ngọc Trai id=7) cùng ngày -> 201
    r4 = client.post(
        "/api/bookings",
        json={
            "amenity_id": 7,
            "apartment_id": env["apt_s203_nt"],
            "booking_date": d,
            "start_time": "16:00",
            "end_time": "17:00",
            "guest_count": 4,
        },
        headers=env["h_s203"],
    )
    assert r4.status_code == 201


def test_tc_03_1_5_and_tc_03_2_3_concurrent_overlap_conflict(env):
    """TC-03.1.5 (Concurrency) & TC-03.2.3: 2 luồng đặt giao nhau trên BBQ (ALL) -> đúng 1 cái 201, 1 cái 409."""
    client: TestClient = env["client"]
    d = _future_date(7)

    req_a = (
        {
            "amenity_id": 3,
            "apartment_id": env["apt_s203_s2"],
            "booking_date": d,
            "start_time": "18:00",
            "end_time": "19:30",
            "guest_count": 4,
        },
        env["h_s203"],
    )
    req_b = (
        {
            "amenity_id": 3,
            "apartment_id": env["apt_s101_s1"],
            "booking_date": d,
            "start_time": "19:00",
            "end_time": "20:30",
            "guest_count": 4,
        },
        env["h_s101"],
    )

    def _fire(item):
        payload, headers = item
        return client.post("/api/bookings", json=payload, headers=headers)

    with ThreadPoolExecutor(max_workers=2) as pool:
        results = list(pool.map(_fire, [req_a, req_b]))

    codes = sorted(r.status_code for r in results)
    assert codes == [201, 409]
    conflict_res = next(r for r in results if r.status_code == 409)
    assert conflict_res.json()["error"]["code"] == "BOOKING_TIME_CONFLICT"

    # Xác nhận DB chỉ có đúng 1 bản ghi confirmed cho BBQ ngày d
    conn = get_connection(env["db_path"])
    try:
        cnt = conn.execute(
            "SELECT COUNT(*) FROM bookings WHERE amenity_id = 3 AND booking_date = ? AND status = 'confirmed';",
            (d,),
        ).fetchone()[0]
    finally:
        conn.close()
    assert cnt == 1


# =====================================================================
# UC-04: Xem danh sách lịch đặt cá nhân
# =====================================================================


def test_tc_04_my_bookings_display_status_filters_and_auth(env):
    """TC-04.1.1-1, TC-04.1.2-1..2, TC-04.1.3-1..3: Đủ 4 display_status, cách ly user, lọc & 401/403."""
    client: TestClient = env["client"]
    now = datetime.now(VN_TZ).replace(tzinfo=None, microsecond=0)
    now_iso = now.isoformat(timespec="seconds")

    # Chèn trực tiếp 4 lịch đại diện cho cudan.s203 + 1 lịch của cudan.s101
    s203_id = env["s203"]["user"]["id"]
    s101_id = env["s101"]["user"]["id"]
    rows_to_insert = [
        # (1) confirmed tương lai (căn S2)
        (
            s203_id, env["apt_s203_s2"], 1, (now + timedelta(days=2)).date().isoformat(),
            (now + timedelta(days=2)).isoformat(timespec="seconds"),
            (now + timedelta(days=2, hours=1)).isoformat(timespec="seconds"),
            2, 0, "confirmed", None, now_iso, now_iso,
        ),
        # (2) confirmed đang diễn ra (in_use, căn NT)
        (
            s203_id, env["apt_s203_nt"], 5, now.date().isoformat(),
            (now - timedelta(minutes=15)).isoformat(timespec="seconds"),
            (now + timedelta(minutes=45)).isoformat(timespec="seconds"),
            2, 0, "confirmed", None, now_iso, now_iso,
        ),
        # (3) confirmed đã kết thúc (completed, căn S2)
        (
            s203_id, env["apt_s203_s2"], 1, (now - timedelta(days=1)).date().isoformat(),
            (now - timedelta(days=1, hours=2)).isoformat(timespec="seconds"),
            (now - timedelta(days=1, hours=1)).isoformat(timespec="seconds"),
            2, 0, "confirmed", None, now_iso, now_iso,
        ),
        # (4) cancelled (căn NT)
        (
            s203_id, env["apt_s203_nt"], 7, (now + timedelta(days=3)).date().isoformat(),
            (now + timedelta(days=3)).isoformat(timespec="seconds"),
            (now + timedelta(days=3, hours=1)).isoformat(timespec="seconds"),
            2, 0, "cancelled", None, now_iso, now_iso,
        ),
        # (5) lịch riêng của cudan.s101 (không được lộ sang cudan.s203)
        (
            s101_id, env["apt_s101_s1"], 6, (now + timedelta(days=2)).date().isoformat(),
            (now + timedelta(days=2)).isoformat(timespec="seconds"),
            (now + timedelta(days=2, hours=1)).isoformat(timespec="seconds"),
            2, 0, "confirmed", None, now_iso, now_iso,
        ),
    ]
    conn = get_connection(env["db_path"])
    try:
        conn.executemany(
            """
            INSERT INTO bookings (
                user_id, apartment_id, amenity_id, booking_date, start_at, end_at,
                guest_count, fee_amount, status, note, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);
            """,
            rows_to_insert,
        )
        conn.commit()
    finally:
        conn.close()

    # TC-04.1.1-1
    res_all = client.get("/api/bookings/me", headers=env["h_s203"])
    assert res_all.status_code == 200
    body = res_all.json()
    assert body["total"] == 4
    assert {item["display_status"] for item in body["items"]} == {
        "confirmed",
        "in_use",
        "completed",
        "cancelled",
    }
    assert all(item["user_id"] == s203_id for item in body["items"])

    # TC-04.1.2-1: cudan.noapt rỗng
    res_empty = client.get("/api/bookings/me", headers=env["h_noapt"])
    assert res_empty.status_code == 200
    assert res_empty.json() == {"items": [], "total": 0}

    # TC-04.1.2-2: Lọc theo status và apartment_id
    res_cancelled = client.get(
        "/api/bookings/me", params={"status": "cancelled"}, headers=env["h_s203"]
    )
    assert res_cancelled.status_code == 200
    assert res_cancelled.json()["total"] == 1

    res_nt = client.get(
        "/api/bookings/me",
        params={"apartment_id": env["apt_s203_nt"]},
        headers=env["h_s203"],
    )
    assert res_nt.status_code == 200
    assert res_nt.json()["total"] == 2

    # TC-04.1.3-1: Không token -> 401
    assert client.get("/api/bookings/me").status_code == 401

    # TC-04.1.3-2: Lọc căn hộ của người khác -> 403 APARTMENT_ACCESS_DENIED
    r_other_apt = client.get(
        "/api/bookings/me",
        params={"apartment_id": env["apt_s101_s1"]},
        headers=env["h_s203"],
    )
    assert r_other_apt.status_code == 403
    assert r_other_apt.json()["error"]["code"] == "APARTMENT_ACCESS_DENIED"

    # TC-04.1.3-3: Manager gọi /me -> 403
    assert client.get("/api/bookings/me", headers=env["h_bql"]).status_code == 403


# =====================================================================
# UC-05: Hủy đặt lịch (Giải phóng slot/quota & Concurrency 409)
# =====================================================================


def test_tc_05_cancel_happy_path_and_exceptions_and_concurrency(env):
    """TC-05.1.1, TC-05.1.3-1..3, TC-05.1.5: Hủy giải phóng slot & quota, chặn 403/400/404, hủy đúp 409."""
    client: TestClient = env["client"]
    d = _future_date(8)

    # Tạo lịch cho cudan.s203
    b = client.post(
        "/api/bookings",
        json={
            "amenity_id": 1,
            "apartment_id": env["apt_s203_s2"],
            "booking_date": d,
            "start_time": "19:00",
            "end_time": "20:00",
            "guest_count": 4,
        },
        headers=env["h_s203"],
    ).json()
    booking_id = b["id"]

    # TC-05.1.3-1: cudan.s101 cố hủy lịch của cudan.s203 -> 403 BOOKING_ACCESS_DENIED
    r_forbid = client.patch(
        f"/api/bookings/{booking_id}/cancel", headers=env["h_s101"]
    )
    assert r_forbid.status_code == 403
    assert r_forbid.json()["error"]["code"] == "BOOKING_ACCESS_DENIED"

    # TC-05.1.3-3: booking_id không tồn tại -> 404 BOOKING_NOT_FOUND
    r_404 = client.patch("/api/bookings/9999/cancel", headers=env["h_s203"])
    assert r_404.status_code == 404
    assert r_404.json()["error"]["code"] == "BOOKING_NOT_FOUND"

    # TC-05.1.5 (Concurrency): 2 luồng hủy đồng thời -> đúng 1 cái 200, 1 cái 409 BOOKING_ALREADY_CANCELLED
    def _cancel(_):
        return client.patch(f"/api/bookings/{booking_id}/cancel", headers=env["h_s203"])

    with ThreadPoolExecutor(max_workers=2) as pool:
        results = list(pool.map(_cancel, [1, 2]))

    assert sorted(r.status_code for r in results) == [200, 409]
    conflict = next(r for r in results if r.status_code == 409)
    assert conflict.json()["error"]["code"] == "BOOKING_ALREADY_CANCELLED"

    # TC-05.1.1: Sau khi hủy, slot 19:00-20:00 trở về available và đặt lại cùng ngày trả 201 (quota được giải phóng)
    slots = client.get(
        "/api/amenities/1/slots", params={"date": d}, headers=env["h_s203"]
    ).json()["slots"]
    slot_map = {s["start_time"]: s["status"] for s in slots}
    assert slot_map["19:00"] == "available"
    assert slot_map["19:30"] == "available"

    rebook = client.post(
        "/api/bookings",
        json={
            "amenity_id": 1,
            "apartment_id": env["apt_s203_s2"],
            "booking_date": d,
            "start_time": "20:00",
            "end_time": "21:00",
            "guest_count": 2,
        },
        headers=env["h_s203"],
    )
    assert rebook.status_code == 201

    # TC-05.1.3-2: Cố hủy lịch đã tới / qua giờ bắt đầu (in_use) -> 400 BOOKING_ALREADY_COMPLETED
    now = datetime.now(VN_TZ).replace(tzinfo=None, microsecond=0)
    now_iso = now.isoformat(timespec="seconds")
    conn = get_connection(env["db_path"])
    try:
        cur = conn.execute(
            """
            INSERT INTO bookings (
                user_id, apartment_id, amenity_id, booking_date, start_at, end_at,
                guest_count, fee_amount, status, note, created_at, updated_at
            ) VALUES (?, ?, 1, ?, ?, ?, 2, 0, 'confirmed', NULL, ?, ?);
            """,
            (
                env["s203"]["user"]["id"],
                env["apt_s203_s2"],
                now.date().isoformat(),
                (now - timedelta(minutes=10)).isoformat(timespec="seconds"),
                (now + timedelta(minutes=50)).isoformat(timespec="seconds"),
                now_iso,
                now_iso,
            ),
        )
        in_use_id = cur.lastrowid
        conn.commit()
    finally:
        conn.close()

    r_started = client.patch(
        f"/api/bookings/{in_use_id}/cancel", headers=env["h_s203"]
    )
    assert r_started.status_code == 400
    assert r_started.json()["error"]["code"] == "BOOKING_ALREADY_COMPLETED"
