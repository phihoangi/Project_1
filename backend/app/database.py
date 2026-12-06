"""Quản lý kết nối SQLite và khởi tạo lược đồ 7 bảng chuẩn 3NF + 5 chỉ mục.
- Bật `PRAGMA foreign_keys = ON` và `PRAGMA journal_mode = WAL` trên mọi kết nối.
- Cung cấp `booking_write_lock` (`threading.Lock`) cấp tiến trình phục vụ cơ chế
  chống đặt trùng khung giờ 2 lớp cùng giao dịch `BEGIN IMMEDIATE`.
"""

from __future__ import annotations

import sqlite3
import threading
from pathlib import Path

from backend.app.config import get_config

# Khóa ghi cấp tiến trình (Singleton) phục vụ tuần tự hóa thao tác đặt tiện ích (UC-03)
booking_write_lock = threading.Lock()

SCHEMA_SQL = """
-- 1. Bảng tài khoản người dùng
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    full_name TEXT NOT NULL,
    phone TEXT,
    email TEXT UNIQUE,
    role TEXT NOT NULL CHECK(role IN ('resident', 'manager')),
    is_active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL
);

-- 2. Bảng căn hộ
CREATE TABLE IF NOT EXISTS apartments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    apartment_code TEXT NOT NULL UNIQUE,
    zone TEXT NOT NULL,
    building TEXT NOT NULL,
    floor INTEGER
);

-- 3. Bảng liên kết N-N Người dùng - Căn hộ
CREATE TABLE IF NOT EXISTS user_apartments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    apartment_id INTEGER NOT NULL,
    relation_type TEXT NOT NULL DEFAULT 'owner' CHECK(relation_type IN ('owner', 'resident')),
    is_default INTEGER NOT NULL DEFAULT 0,
    UNIQUE(user_id, apartment_id),
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (apartment_id) REFERENCES apartments(id)
);

-- 4. Bảng tiện ích khu đô thị
CREATE TABLE IF NOT EXISTS amenities (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    category TEXT NOT NULL CHECK(category IN ('sports', 'bbq', 'pool', 'gym', 'lake')),
    zone TEXT NOT NULL,
    open_time TEXT NOT NULL,
    close_time TEXT NOT NULL,
    min_duration_min INTEGER NOT NULL DEFAULT 30,
    max_duration_min INTEGER NOT NULL DEFAULT 120,
    slot_step_min INTEGER NOT NULL DEFAULT 30,
    max_guests INTEGER NOT NULL DEFAULT 8,
    requires_booking INTEGER NOT NULL DEFAULT 1,
    day_fee_per_hour INTEGER NOT NULL DEFAULT 0,
    evening_fee_per_hour INTEGER NOT NULL DEFAULT 0,
    flat_fee INTEGER NOT NULL DEFAULT 0,
    description TEXT,
    is_active INTEGER NOT NULL DEFAULT 1
);

-- 5. Bảng lịch đặt tiện ích
CREATE TABLE IF NOT EXISTS bookings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    apartment_id INTEGER NOT NULL,
    amenity_id INTEGER NOT NULL,
    booking_date TEXT NOT NULL,
    start_at TEXT NOT NULL,
    end_at TEXT NOT NULL,
    guest_count INTEGER NOT NULL DEFAULT 1 CHECK(guest_count >= 1),
    fee_amount INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'confirmed' CHECK(status IN ('confirmed', 'cancelled')),
    note TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    CHECK(end_at > start_at),
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (apartment_id) REFERENCES apartments(id),
    FOREIGN KEY (amenity_id) REFERENCES amenities(id)
);

-- 6. Bảng phiếu phản ánh / báo hỏng
CREATE TABLE IF NOT EXISTS tickets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    apartment_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    category TEXT NOT NULL CHECK(category IN ('electric', 'water', 'elevator', 'sanitation', 'security', 'other')),
    location TEXT NOT NULL,
    description TEXT NOT NULL,
    priority TEXT NOT NULL DEFAULT 'normal' CHECK(priority IN ('low', 'normal', 'high', 'urgent')),
    status TEXT NOT NULL DEFAULT 'new' CHECK(status IN ('new', 'in_progress', 'done', 'cancelled')),
    manager_note TEXT,
    cancel_reason TEXT,
    updated_by INTEGER,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (apartment_id) REFERENCES apartments(id),
    FOREIGN KEY (updated_by) REFERENCES users(id)
);

-- 7. Bảng tệp đính kèm phiếu phản ánh (0..10 tệp/phiếu, ON DELETE CASCADE)
CREATE TABLE IF NOT EXISTS ticket_attachments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ticket_id INTEGER NOT NULL,
    file_name TEXT NOT NULL,
    stored_name TEXT NOT NULL UNIQUE,
    file_type TEXT NOT NULL CHECK(file_type IN ('image', 'video')),
    mime_type TEXT NOT NULL,
    file_size INTEGER NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY (ticket_id) REFERENCES tickets(id) ON DELETE CASCADE
);

-- 5 chỉ mục tối ưu truy vấn theo Mục 4.2
CREATE INDEX IF NOT EXISTS idx_bookings_amenity_date
    ON bookings(amenity_id, booking_date, status);

CREATE INDEX IF NOT EXISTS idx_bookings_apt_date
    ON bookings(apartment_id, booking_date, status);

CREATE INDEX IF NOT EXISTS idx_bookings_user
    ON bookings(user_id, created_at);

CREATE INDEX IF NOT EXISTS idx_tickets_user
    ON tickets(user_id, created_at);

CREATE INDEX IF NOT EXISTS idx_tickets_status_created
    ON tickets(status, created_at);
"""


def get_connection(
    db_path: str | None = None,
    *,
    isolation_level: str | None = "",
) -> sqlite3.Connection:
    """Mở kết nối SQLite với `row_factory`, `foreign_keys=ON` và `journal_mode=WAL`.

    Truyền `isolation_level=None` (autocommit) khi tầng Service cần tự điều khiển
    giao dịch tường minh bằng `BEGIN IMMEDIATE` / `COMMIT` / `ROLLBACK`.
    """
    resolved_path = db_path or get_config().db_path
    if resolved_path != ":memory:":
        Path(resolved_path).parent.mkdir(parents=True, exist_ok=True)

    conn = sqlite3.connect(
        resolved_path,
        timeout=10.0,
        isolation_level=isolation_level,
        check_same_thread=False,
    )
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    conn.execute("PRAGMA journal_mode = WAL;")
    conn.execute("PRAGMA busy_timeout = 5000;")
    return conn


def init_db(db_path: str | None = None) -> None:
    """Khởi tạo đầy đủ 7 bảng và 5 chỉ mục nếu chưa tồn tại."""
    conn = get_connection(db_path)
    try:
        conn.executescript(SCHEMA_SQL)
        conn.commit()
    finally:
        conn.close()


def check_db_connection(db_path: str | None = None) -> bool:
    """Kiểm tra nhanh kết nối SQLite phục vụ endpoint `GET /api/health`."""
    conn = get_connection(db_path)
    try:
        row = conn.execute("SELECT 1 AS ok;").fetchone()
        return bool(row and row["ok"] == 1)
    finally:
        conn.close()
