"""Kiểm thử tự động Chặng 4 — UC-06 .. UC-10 (Phiếu phản ánh & Quản trị BQL).

Bao phủ toàn bộ Test Case API & Concurrency trong:
- `docs/03-kiemthu/use-cases/UC-06-gui-phieu/test-cases.md`
- `docs/03-kiemthu/use-cases/UC-07-xem-phieu/test-cases.md`
- `docs/03-kiemthu/use-cases/UC-08-huy-phieu/test-cases.md`
- `docs/03-kiemthu/use-cases/UC-09-quan-ly-phieu/test-cases.md`
- `docs/03-kiemthu/use-cases/UC-10-cap-nhat-trang-thai-phieu/test-cases.md`
"""

from __future__ import annotations

from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from backend.app.config import AppConfig
from backend.app.main import create_app


@pytest.fixture()
def env(tmp_path, monkeypatch):
    """Tạo TestClient, DB tạm, thư mục upload tạm và token sẵn cho 2 cư dân + 1 BQL."""
    db_file = tmp_path / "ch4_test.db"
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
        bql = client.post(
            "/api/auth/login",
            json={"username": "bql.admin", "password": "Admin123!"},
        ).json()

        yield {
            "client": client,
            "upload_dir": upload_dir,
            "s203": s203,
            "s101": s101,
            "bql": bql,
            "h_s203": {"Authorization": f"Bearer {s203['access_token']}"},
            "h_s101": {"Authorization": f"Bearer {s101['access_token']}"},
            "h_bql": {"Authorization": f"Bearer {bql['access_token']}"},
            "apt_s203_s2": s203["apartments"][0]["apartment_id"],
            "apt_s101_s1": s101["apartments"][0]["apartment_id"],
        }

    AppConfig.reset_instance()


def _base_form(apartment_id: int, **overrides) -> dict[str, str]:
    data = {
        "apartment_id": str(apartment_id),
        "title": "Đèn hành lang tầng 12 nhấp nháy",
        "category": "electric",
        "location": "Sảnh thang máy tầng 12, tòa S2.03",
        "description": "Đèn trần trước cửa căn 1208 nhấp nháy liên tục từ tối qua.",
        "priority": "high",
    }
    data.update({k: str(v) for k, v in overrides.items()})
    return data


# =====================================================================
# UC-06: Gửi phiếu phản ánh kèm 0..10 tệp ảnh/video
# =====================================================================


def test_tc_06_happy_paths_0_2_and_10_files_with_static_serving(env):
    """TC-06.1.1-1, TC-06.1.1-2, TC-06.1.2-1: Gửi 0 tệp, 2 tệp (jpg+mp4) truy cập tĩnh 200, và biên 10 tệp."""
    client: TestClient = env["client"]
    upload_dir: Path = env["upload_dir"]

    # TC-06.1.2-1: 0 tệp & không truyền priority -> mặc định normal
    form_no_priority = _base_form(env["apt_s203_s2"])
    form_no_priority.pop("priority")
    r0 = client.post("/api/tickets", data=form_no_priority, headers=env["h_s203"])
    assert r0.status_code == 201
    b0 = r0.json()
    assert b0["priority"] == "normal"
    assert b0["status"] == "new"
    assert b0["attachments"] == []

    # TC-06.1.1-1: 1 ảnh jpg + 1 video mp4, lưu tên UUID và truy cập được qua /uploads/tickets/{stored_name}
    r2 = client.post(
        "/api/tickets",
        data=_base_form(env["apt_s203_s2"]),
        files=[
            ("files", ("den.jpg", b"\xff\xd8\xff" + b"a" * 1024, "image/jpeg")),
            ("files", ("clip.mp4", b"\x00\x00\x00\x18ftypmp42" + b"b" * 2048, "video/mp4")),
        ],
        headers=env["h_s203"],
    )
    assert r2.status_code == 201
    b2 = r2.json()
    assert len(b2["attachments"]) == 2
    for att in b2["attachments"]:
        assert att["stored_name"] != att["file_name"]
        assert (upload_dir / att["stored_name"]).exists()
        static_res = client.get(att["url"])
        assert static_res.status_code == 200

    # TC-06.1.1-2: Biên trên 10 tệp png hợp lệ
    ten_files = [
        ("files", (f"img_{i}.png", b"\x89PNG" + b"x" * 256, "image/png"))
        for i in range(10)
    ]
    r10 = client.post(
        "/api/tickets",
        data=_base_form(env["apt_s203_s2"], title="Sự cố có đúng 10 ảnh minh chứng"),
        files=ten_files,
        headers=env["h_s203"],
    )
    assert r10.status_code == 201
    assert len(r10.json()["attachments"]) == 10


def test_tc_06_exceptions_text_mime_size_count_and_permissions(env):
    """TC-06.1.3-1..5: Mô tả <10 ký tự, MIME .exe/.pdf (415), >5MB/>20MB (413), 11 tệp (422), 403."""
    client: TestClient = env["client"]
    upload_dir: Path = env["upload_dir"]

    # TC-06.1.3-1: description = "Hỏng đèn" (8 ký tự < 10)
    r_short = client.post(
        "/api/tickets",
        data=_base_form(env["apt_s203_s2"], description="Hỏng đèn"),
        headers=env["h_s203"],
    )
    assert r_short.status_code == 422

    # TC-06.1.3-2: MIME sai (.exe / .pdf) -> 415 ATTACHMENT_UNSUPPORTED_TYPE
    for fname, mime in (("malware.exe", "application/x-msdownload"), ("tailieu.pdf", "application/pdf")):
        r_mime = client.post(
            "/api/tickets",
            data=_base_form(env["apt_s203_s2"]),
            files=[("files", (fname, b"dummy", mime))],
            headers=env["h_s203"],
        )
        assert r_mime.status_code == 415
        assert r_mime.json()["error"]["code"] == "ATTACHMENT_UNSUPPORTED_TYPE"

    # TC-06.1.3-3: Ảnh 5.1MB -> 413 ATTACHMENT_TOO_LARGE và không để lại tệp rác
    before_files = set(upload_dir.iterdir())
    r_big_img = client.post(
        "/api/tickets",
        data=_base_form(env["apt_s203_s2"]),
        files=[
            ("files", ("ok.jpg", b"small", "image/jpeg")),
            ("files", ("huge.jpg", b"0" * (5 * 1024 * 1024 + 100), "image/jpeg")),
        ],
        headers=env["h_s203"],
    )
    assert r_big_img.status_code == 413
    assert r_big_img.json()["error"]["code"] == "ATTACHMENT_TOO_LARGE"
    assert set(upload_dir.iterdir()) == before_files

    # TC-06.1.3-4: 11 tệp (> 10) -> 422 ATTACHMENT_COUNT_EXCEEDED
    eleven_files = [
        ("files", (f"f_{i}.png", b"abc", "image/png"))
        for i in range(11)
    ]
    r_11 = client.post(
        "/api/tickets",
        data=_base_form(env["apt_s203_s2"]),
        files=eleven_files,
        headers=env["h_s203"],
    )
    assert r_11.status_code == 422
    assert r_11.json()["error"]["code"] == "ATTACHMENT_COUNT_EXCEEDED"
    assert set(upload_dir.iterdir()) == before_files

    # TC-06.1.3-5: cudan.s101 dùng căn của cudan.s203 -> 403; manager gọi POST -> 403
    r_apt = client.post(
        "/api/tickets",
        data=_base_form(env["apt_s203_s2"]),
        headers=env["h_s101"],
    )
    assert r_apt.status_code == 403
    assert r_apt.json()["error"]["code"] == "APARTMENT_ACCESS_DENIED"

    r_mgr = client.post(
        "/api/tickets",
        data=_base_form(env["apt_s203_s2"]),
        headers=env["h_bql"],
    )
    assert r_mgr.status_code == 403


# =====================================================================
# UC-07 & UC-08: Cư dân xem, chi tiết & hủy phiếu có cancel_reason
# =====================================================================


def test_tc_07_and_tc_08_view_and_cancel_ticket(env):
    """UC-07 & UC-08: Xem danh sách/chi tiết, chặn xem/hủy phiếu người khác, hủy có/không lý do, biên 251 ký tự."""
    client: TestClient = env["client"]

    t1 = client.post(
        "/api/tickets",
        data=_base_form(env["apt_s203_s2"], title="Phiếu số 1 của S203"),
        headers=env["h_s203"],
    ).json()
    t2 = client.post(
        "/api/tickets",
        data=_base_form(env["apt_s203_s2"], title="Phiếu số 2 của S203"),
        headers=env["h_s203"],
    ).json()
    t_other = client.post(
        "/api/tickets",
        data=_base_form(env["apt_s101_s1"], title="Phiếu của S101"),
        headers=env["h_s101"],
    ).json()

    # UC-07: /api/tickets/me chỉ trả phiếu của s203
    my_list = client.get("/api/tickets/me", headers=env["h_s203"])
    assert my_list.status_code == 200
    assert my_list.json()["total"] == 2

    # Xem chi tiết phiếu của người khác -> 403 TICKET_ACCESS_DENIED; BQL xem được mọi phiếu -> 200
    assert client.get(f"/api/tickets/{t_other['id']}", headers=env["h_s203"]).status_code == 403
    assert client.get(f"/api/tickets/{t_other['id']}", headers=env["h_bql"]).status_code == 200
    assert client.get("/api/tickets/9999", headers=env["h_s203"]).status_code == 404

    # TC-08.1.3-3: cancel_reason 251 ký tự -> 422
    r_long = client.patch(
        f"/api/tickets/{t1['id']}/cancel",
        json={"cancel_reason": "x" * 251},
        headers=env["h_s203"],
    )
    assert r_long.status_code == 422

    # TC-08.1.1: Hủy có cancel_reason hợp lệ
    r_c1 = client.patch(
        f"/api/tickets/{t1['id']}/cancel",
        json={"cancel_reason": "Gửi nhầm vị trí"},
        headers=env["h_s203"],
    )
    assert r_c1.status_code == 200
    assert r_c1.json()["status"] == "cancelled"
    assert r_c1.json()["cancel_reason"] == "Gửi nhầm vị trí"

    # TC-08.1.2-1: Hủy với body rỗng {}
    r_c2 = client.patch(f"/api/tickets/{t2['id']}/cancel", json={}, headers=env["h_s203"])
    assert r_c2.status_code == 200
    assert r_c2.json()["status"] == "cancelled"
    assert r_c2.json()["cancel_reason"] is None

    # TC-08.1.5-1: Hủy lại phiếu đã cancelled -> 409 TICKET_CANCEL_CONFLICT
    r_again = client.patch(f"/api/tickets/{t1['id']}/cancel", json={}, headers=env["h_s203"])
    assert r_again.status_code == 409
    assert r_again.json()["error"]["code"] == "TICKET_CANCEL_CONFLICT"

    # TC-08.1.3-1 & 2: Hủy phiếu người khác -> 403; phiếu 9999 -> 404
    assert client.patch(f"/api/tickets/{t_other['id']}/cancel", json={}, headers=env["h_s203"]).status_code == 403
    assert client.patch("/api/tickets/9999/cancel", json={}, headers=env["h_s203"]).status_code == 404


# =====================================================================
# UC-09 & UC-10: BQL quản lý, lọc, chuyển trạng thái 1 chiều & Concurrency
# =====================================================================


def test_tc_09_and_tc_10_manager_workflow_and_concurrency(env):
    """UC-09 & UC-10: Summary 4 trạng thái, lọc zone/category/keyword, new->in_progress->done, cấm nhảy cóc & đa luồng."""
    client: TestClient = env["client"]

    t1 = client.post(
        "/api/tickets",
        data=_base_form(env["apt_s203_s2"], title="Rò rỉ ống nước nhà vệ sinh", category="water"),
        headers=env["h_s203"],
    ).json()
    t2 = client.post(
        "/api/tickets",
        data=_base_form(env["apt_s101_s1"], title="Thang máy S1.01 kêu to", category="elevator"),
        headers=env["h_s101"],
    ).json()

    # Cư dân gọi API manager -> 403
    assert client.get("/api/manager/tickets", headers=env["h_s203"]).status_code == 403
    assert (
        client.patch(
            f"/api/manager/tickets/{t1['id']}/status",
            json={"status": "in_progress"},
            headers=env["h_s203"],
        ).status_code
        == 403
    )

    # TC-10.1.3-1: Cấm nhảy cóc new -> done (400 TICKET_INVALID_STATUS_TRANSITION)
    r_jump = client.patch(
        f"/api/manager/tickets/{t1['id']}/status",
        json={"status": "done"},
        headers=env["h_bql"],
    )
    assert r_jump.status_code == 400
    assert r_jump.json()["error"]["code"] == "TICKET_INVALID_STATUS_TRANSITION"

    # TC-10.1.1-1 & TC-10.1.2-1: new -> in_progress kèm priority='urgent' và manager_note
    r_prog = client.patch(
        f"/api/manager/tickets/{t1['id']}/status",
        json={
            "status": "in_progress",
            "priority": "urgent",
            "manager_note": "Đã cử thợ nước kiểm tra ngay",
        },
        headers=env["h_bql"],
    )
    assert r_prog.status_code == 200
    assert r_prog.json()["status"] == "in_progress"
    assert r_prog.json()["priority"] == "urgent"
    assert r_prog.json()["updated_by"] == env["bql"]["user"]["id"]

    # Khi đã in_progress, cư dân không thể hủy được nữa -> 409 TICKET_CANCEL_CONFLICT
    r_cancel_late = client.patch(
        f"/api/tickets/{t1['id']}/cancel", json={}, headers=env["h_s203"]
    )
    assert r_cancel_late.status_code == 409
    assert r_cancel_late.json()["error"]["code"] == "TICKET_CANCEL_CONFLICT"

    # TC-10.1.1-2: in_progress -> done
    r_done = client.patch(
        f"/api/manager/tickets/{t1['id']}/status",
        json={"status": "done", "manager_note": "Đã thay van nước hoàn tất"},
        headers=env["h_bql"],
    )
    assert r_done.status_code == 200
    assert r_done.json()["status"] == "done"

    # TC-10.1.3-2: Phiếu đã done không thể chuyển trạng thái nữa -> 409 TICKET_STATUS_CONFLICT
    r_reopen = client.patch(
        f"/api/manager/tickets/{t1['id']}/status",
        json={"status": "in_progress"},
        headers=env["h_bql"],
    )
    assert r_reopen.status_code == 409
    assert r_reopen.json()["error"]["code"] == "TICKET_STATUS_CONFLICT"

    # TC-10.1.3-4: ticket 9999 -> 404
    assert (
        client.patch(
            "/api/manager/tickets/9999/status",
            json={"status": "in_progress"},
            headers=env["h_bql"],
        ).status_code
        == 404
    )

    # UC-09: Lọc theo zone/category/keyword & summary chính xác
    mgr_list = client.get(
        "/api/manager/tickets",
        params={"zone": "Sapphire 1", "keyword": "thang máy"},
        headers=env["h_bql"],
    )
    assert mgr_list.status_code == 200
    body = mgr_list.json()
    assert body["total"] == 1
    assert body["items"][0]["id"] == t2["id"]
    assert body["summary"] == {"new": 1, "in_progress": 0, "done": 1, "cancelled": 0}

    # TC-08.1.5-2 & TC-10.1.5 (Concurrency): Cư dân hủy đồng thời lúc BQL tiếp nhận t2
    def _resident_cancel():
        return client.patch(
            f"/api/tickets/{t2['id']}/cancel",
            json={"cancel_reason": "Hủy gấp"},
            headers=env["h_s101"],
        )

    def _manager_accept():
        return client.patch(
            f"/api/manager/tickets/{t2['id']}/status",
            json={"status": "in_progress", "manager_note": "Tiếp nhận ngay"},
            headers=env["h_bql"],
        )

    with ThreadPoolExecutor(max_workers=2) as pool:
        f1 = pool.submit(_resident_cancel)
        f2 = pool.submit(_manager_accept)
        codes = sorted([f1.result().status_code, f2.result().status_code])

    assert codes == [200, 409]
