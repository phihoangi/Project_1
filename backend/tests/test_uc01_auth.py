"""Kiểm thử tự động Chặng 2 — UC-01: Đăng nhập / Đăng xuất & Phân quyền JWT.

Truy vết trực tiếp tới `docs/03-kiemthu/use-cases/UC-01-dang-nhap/test-cases.md`.
"""

from __future__ import annotations

import pytest
from fastapi.testclient import TestClient

from backend.app.config import AppConfig
from backend.app.main import create_app
from backend.app.security import create_access_token


@pytest.fixture()
def client(tmp_path, monkeypatch):
    """Khởi tạo FastAPI TestClient với CSDL SQLite tạm độc lập cho mỗi test."""
    db_file = tmp_path / "uc01_test.db"
    upload_dir = tmp_path / "uploads" / "tickets"
    monkeypatch.setenv("DATABASE_PATH", str(db_file))
    monkeypatch.setenv("UPLOAD_DIR", str(upload_dir))
    AppConfig.reset_instance()

    app = create_app()
    with TestClient(app) as test_client:
        yield test_client

    AppConfig.reset_instance()


def test_tc_01_1_1_1_resident_login_by_username_and_email(client: TestClient):
    """TC-01.1.1-1: Cư dân đăng nhập thành công bằng cả username và email, trả đủ 2 căn hộ."""
    for identifier in ("cudan.s203", "minhanh.s203@demo.vn"):
        res = client.post(
            "/api/auth/login",
            json={"username": identifier, "password": "Password123!"},
        )
        assert res.status_code == 200
        body = res.json()
        assert body["token_type"] == "bearer"
        assert body["access_token"]
        assert body["user"]["username"] == "cudan.s203"
        assert body["user"]["email"] == "minhanh.s203@demo.vn"
        assert body["user"]["role"] == "resident"
        assert "password_hash" not in body["user"]

        apartments = body["apartments"]
        assert len(apartments) == 2
        assert apartments[0]["apartment_code"] == "S2.03-1208"
        assert apartments[0]["zone"] == "Sapphire 2"
        assert apartments[0]["is_default"] is True
        assert apartments[1]["apartment_code"] == "NT05-12"
        assert apartments[1]["zone"] == "Ngọc Trai"
        assert apartments[1]["is_default"] is False


def test_tc_01_1_1_2_manager_login(client: TestClient):
    """TC-01.1.1-2: Ban quản lý đăng nhập thành công, role='manager', apartments=[]."""
    res = client.post(
        "/api/auth/login",
        json={"username": "bql.admin", "password": "Admin123!"},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["user"]["role"] == "manager"
    assert body["user"]["email"] == "bql@demo.vn"
    assert body["apartments"] == []


def test_tc_01_1_2_resident_without_apartment(client: TestClient):
    """TC-01.1.2: Cư dân chưa gắn căn hộ vẫn đăng nhập được với apartments=[]."""
    res = client.post(
        "/api/auth/login",
        json={"username": "cudan.noapt", "password": "Password123!"},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["user"]["role"] == "resident"
    assert body["apartments"] == []


@pytest.mark.parametrize(
    "payload",
    [
        {"username": "", "password": "Password123!"},
        {"username": "   ", "password": "Password123!"},
        {"username": "cudan.s203", "password": ""},
        {"username": "cudan.s203", "password": "   "},
    ],
)
def test_tc_01_1_3_1_empty_credentials_return_422(client: TestClient, payload: dict):
    """TC-01.1.3-1: Đầu vào rỗng trả HTTP 422 với error.code = VALIDATION_ERROR."""
    res = client.post("/api/auth/login", json=payload)
    assert res.status_code == 422
    assert res.json()["error"]["code"] == "VALIDATION_ERROR"


def test_tc_01_1_3_2_wrong_password_returns_401(client: TestClient):
    """TC-01.1.3-2: Sai mật khẩu trả HTTP 401 AUTH_INVALID_CREDENTIALS."""
    res = client.post(
        "/api/auth/login",
        json={"username": "cudan.s203", "password": "WrongPass999"},
    )
    assert res.status_code == 401
    assert res.json()["error"]["code"] == "AUTH_INVALID_CREDENTIALS"


def test_tc_01_1_3_3_locked_account_returns_401(client: TestClient):
    """TC-01.1.3-3: Tài khoản bị khóa (is_active=0) bị từ chối với 401 AUTH_INVALID_CREDENTIALS."""
    res = client.post(
        "/api/auth/login",
        json={"username": "cudan.locked", "password": "Password123!"},
    )
    assert res.status_code == 401
    assert res.json()["error"]["code"] == "AUTH_INVALID_CREDENTIALS"


def test_tc_01_1_4_1_expired_jwt_returns_401(client: TestClient):
    """TC-01.1.4-1: Token hết hạn gọi GET /api/auth/me trả 401 AUTH_REQUIRED."""
    expired_token = create_access_token(user_id=2, role="resident", expires_delta_sec=-60)
    res = client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {expired_token}"},
    )
    assert res.status_code == 401
    assert res.json()["error"]["code"] == "AUTH_REQUIRED"


def test_tc_01_1_5_multiple_sessions_for_same_user(client: TestClient):
    """TC-01.1.5: Hai phiên đăng nhập cùng tài khoản đều hoạt động độc lập, không xung đột."""
    login1 = client.post(
        "/api/auth/login",
        json={"username": "cudan.s203", "password": "Password123!"},
    )
    login2 = client.post(
        "/api/auth/login",
        json={"username": "minhanh.s203@demo.vn", "password": "Password123!"},
    )
    assert login1.status_code == 200
    assert login2.status_code == 200

    for tok in (login1.json()["access_token"], login2.json()["access_token"]):
        me = client.get("/api/auth/me", headers={"Authorization": f"Bearer {tok}"})
        assert me.status_code == 200
        assert me.json()["user"]["username"] == "cudan.s203"
        assert len(me.json()["apartments"]) == 2


def test_tc_01_3_1_1_logout_success(client: TestClient):
    """TC-01.3.1-1: Đăng xuất với JWT hợp lệ trả 200 OK."""
    token = client.post(
        "/api/auth/login",
        json={"username": "cudan.s203", "password": "Password123!"},
    ).json()["access_token"]

    res = client.post("/api/auth/logout", headers={"Authorization": f"Bearer {token}"})
    assert res.status_code == 200
    assert res.json() == {"message": "Đăng xuất thành công."}


def test_tc_01_3_1_2_unauthenticated_me_and_logout_return_401(client: TestClient):
    """TC-01.3.1-2: Chưa gửi Bearer token gọi /me hoặc /logout đều trả 401 AUTH_REQUIRED."""
    me_res = client.get("/api/auth/me")
    logout_res = client.post("/api/auth/logout")

    assert me_res.status_code == 401
    assert me_res.json()["error"]["code"] == "AUTH_REQUIRED"
    assert logout_res.status_code == 401
    assert logout_res.json()["error"]["code"] == "AUTH_REQUIRED"
