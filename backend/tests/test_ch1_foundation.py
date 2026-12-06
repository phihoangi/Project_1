"""Kiểm thử tự động Chặng 1: Cấu hình, CSDL SQLite 7 bảng, Seed Data & GET /api/health."""

from __future__ import annotations

import bcrypt
import pytest
from fastapi.testclient import TestClient

from backend.app.config import AppConfig
from backend.app.database import get_connection, init_db
from backend.app.main import create_app
from backend.app.seed import seed_data


@pytest.fixture()
def isolated_env(tmp_path, monkeypatch):
    """Tạo CSDL SQLite tạm và thư mục upload tạm độc lập cho mỗi test."""
    db_file = tmp_path / "test_app.db"
    upload_dir = tmp_path / "uploads" / "tickets"
    monkeypatch.setenv("DATABASE_PATH", str(db_file))
    monkeypatch.setenv("UPLOAD_DIR", str(upload_dir))
    AppConfig.reset_instance()
    yield db_file, upload_dir
    AppConfig.reset_instance()


def test_health_endpoint_and_lifespan_init(isolated_env):
    """Lifespan tự khởi tạo DB + seed, và GET /api/health trả đúng hợp đồng API."""
    db_file, upload_dir = isolated_env
    app = create_app()

    with TestClient(app) as client:
        response = client.get("/api/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok", "database": "sqlite"}
    assert db_file.exists()
    assert upload_dir.exists()


def test_database_schema_7_tables_5_indexes_and_pragmas(isolated_env):
    """Kiểm chứng đủ 7 bảng, 5 index, PRAGMA foreign_keys=ON, WAL và các cột chốt."""
    db_file, _ = isolated_env
    init_db(str(db_file))

    conn = get_connection(str(db_file))
    try:
        tables = [
            row[0]
            for row in conn.execute(
                "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name;"
            ).fetchall()
        ]
        indexes = [
            row[0]
            for row in conn.execute(
                "SELECT name FROM sqlite_master WHERE type='index' AND name LIKE 'idx_%' ORDER BY name;"
            ).fetchall()
        ]
        fk_enabled = conn.execute("PRAGMA foreign_keys;").fetchone()[0]
        journal_mode = conn.execute("PRAGMA journal_mode;").fetchone()[0]

        user_cols = {row["name"] for row in conn.execute("PRAGMA table_info(users);").fetchall()}
        ticket_cols = {row["name"] for row in conn.execute("PRAGMA table_info(tickets);").fetchall()}
    finally:
        conn.close()

    assert tables == [
        "amenities",
        "apartments",
        "bookings",
        "ticket_attachments",
        "tickets",
        "user_apartments",
        "users",
    ]
    assert indexes == [
        "idx_bookings_amenity_date",
        "idx_bookings_apt_date",
        "idx_bookings_user",
        "idx_tickets_status_created",
        "idx_tickets_user",
    ]
    assert fk_enabled == 1
    assert journal_mode.lower() == "wal"
    assert "email" in user_cols
    assert "cancel_reason" in ticket_cols


def test_seed_data_idempotent_and_matches_test_plan(isolated_env):
    """Kiểm chứng seed idempotent, đủ 5 user mẫu, 13 phân khu & 24 tiện ích."""
    db_file, _ = isolated_env
    init_db(str(db_file))

    assert seed_data(str(db_file)) is True
    assert seed_data(str(db_file)) is False

    conn = get_connection(str(db_file))
    try:
        users = {
            row["username"]: row
            for row in conn.execute("SELECT * FROM users;").fetchall()
        }
        apartments = conn.execute("SELECT * FROM apartments;").fetchall()
        links = conn.execute("SELECT * FROM user_apartments;").fetchall()
        amenities = conn.execute("SELECT * FROM amenities ORDER BY id;").fetchall()
    finally:
        conn.close()

    assert set(users.keys()) == {
        "bql.admin",
        "cudan.s203",
        "cudan.s101",
        "cudan.noapt",
        "cudan.locked",
    }
    assert bcrypt.checkpw(b"Admin123!", users["bql.admin"]["password_hash"].encode("utf-8"))
    assert bcrypt.checkpw(b"Password123!", users["cudan.s203"]["password_hash"].encode("utf-8"))
    assert users["cudan.locked"]["is_active"] == 0
    assert len(apartments) == 13
    assert len(links) == 3
    assert len(amenities) == 27
    assert any(a["category"] == "lake" for a in amenities)
    assert amenities[0]["id"] == 1
    assert amenities[0]["name"] == "Sân Cầu lông S2.03 - Sân 1"
