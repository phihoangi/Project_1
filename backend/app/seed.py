"""Nạp dữ liệu mẫu chuẩn cho khu đô thị Vinhomes Ocean Park 1.
"""

from __future__ import annotations

from datetime import datetime, timedelta, timezone

import bcrypt

from backend.app.database import get_connection, init_db

VN_TZ = timezone(timedelta(hours=7))


def _now_iso() -> str:
    """Trả về dấu thời gian ISO-8601 theo múi giờ Việt Nam (+07:00), không gồm offset."""
    return datetime.now(VN_TZ).replace(tzinfo=None, microsecond=0).isoformat()


def _hash_password(plain_password: str) -> str:
    """Băm mật khẩu bằng bcrypt."""
    return bcrypt.hashpw(plain_password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def seed_data(db_path: str | None = None) -> bool:
    """Nạp dữ liệu mẫu nếu CSDL chưa có người dùng nào (idempotent).

    Returns:
        `True` nếu đã nạp dữ liệu mới, `False` nếu dữ liệu đã tồn tại từ trước.
    """
    conn = get_connection(db_path)
    try:
        user_count = conn.execute("SELECT COUNT(*) FROM users;").fetchone()[0]
        if user_count > 0:
            return False

        now = _now_iso()

        # 1. Nạp 5 tài khoản chuẩn (khớp bảng Test Seed Data)
        users_seed = [
            (
                "bql.admin",
                _hash_password("Admin123!"),
                "Ban Quản Lý Vinhomes",
                "1900232389",
                "bql@demo.vn",
                "manager",
                1,
                now,
            ),
            (
                "cudan.s203",
                _hash_password("Password123!"),
                "Nguyễn Minh Anh",
                "0912345678",
                "minhanh.s203@demo.vn",
                "resident",
                1,
                now,
            ),
            (
                "cudan.s101",
                _hash_password("Password123!"),
                "Trần Quốc Tuấn",
                "0987654321",
                "tuan.s101@demo.vn",
                "resident",
                1,
                now,
            ),
            (
                "cudan.noapt",
                _hash_password("Password123!"),
                "Lê Hoàng Nam",
                "0901122334",
                "noapt@demo.vn",
                "resident",
                1,
                now,
            ),
            (
                "cudan.locked",
                _hash_password("Password123!"),
                "Phạm Văn Khóa",
                "0909988776",
                "locked@demo.vn",
                "resident",
                0,
                now,
            ),
        ]
        conn.executemany(
            """
            INSERT INTO users (
                username, password_hash, full_name, phone, email, role, is_active, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?);
            """,
            users_seed,
        )

        # Lấy map username -> id
        user_ids = {
            row["username"]: row["id"]
            for row in conn.execute("SELECT id, username FROM users;").fetchall()
        }

        # 2. Nạp căn hộ phủ đủ các phân khu Vinhomes Ocean Park 1 (Cao tầng & Thấp tầng)
        # Giữ nguyên 3 mã căn hộ chuẩn của bộ Test Seed Data: S2.03-1208, S1.01-0805, NT05-12
        apartments_seed = [
            # --- Nhóm 1: Phân khu cao tầng (căn hộ chung cư) ---
            ("S2.03-1208", "Sapphire 2", "S2.03", 12),
            ("S1.01-0805", "Sapphire 1", "S1.01", 8),
            ("R1.02-1506", "The Zenpark", "R1.02", 15),
            ("P1-1008", "The Pavilion", "P1", 10),
            ("ZR1-1804", "The Metropolitan", "ZR1", 18),
            ("M1-2205", "Masteri Waterfront", "M1", 22),
            ("U38-1402", "Masteri Lakeside", "U38", 14),
            ("LOP1-1609", "Lumière Orient Pearl", "LOP1", 16),
            ("SQ1-2003", "The Senique Hanoi", "SQ1", 20),
            # --- Nhóm 2: Phân khu thấp tầng (biệt thự, liền kề, shophouse; floor = NULL) ---
            ("NT05-12", "Ngọc Trai", "NT05", None),
            ("SH02-18", "San Hô", "SH02", None),
            ("HA03-22", "Hải Âu", "HA03", None),
            ("SB09-15", "Sao Biển", "SB09", None),
        ]
        conn.executemany(
            """
            INSERT INTO apartments (apartment_code, zone, building, floor)
            VALUES (?, ?, ?, ?);
            """,
            apartments_seed,
        )

        apt_ids = {
            row["apartment_code"]: row["id"]
            for row in conn.execute("SELECT id, apartment_code FROM apartments;").fetchall()
        }

        # 3. Gắn quan hệ N-N user_apartments (cudan.noapt cố ý không gắn căn nào)
        user_apartments_seed = [
            (user_ids["cudan.s203"], apt_ids["S2.03-1208"], "owner", 1),
            (user_ids["cudan.s203"], apt_ids["NT05-12"], "owner", 0),
            (user_ids["cudan.s101"], apt_ids["S1.01-0805"], "resident", 1),
        ]
        conn.executemany(
            """
            INSERT INTO user_apartments (user_id, apartment_id, relation_type, is_default)
            VALUES (?, ?, ?, ?);
            """,
            user_apartments_seed,
        )

        # 4. Nạp 8 tiện ích phủ đủ 4 category, các phân khu, flat_fee, requires_booking=0 và is_active=0
        amenities_seed = [
            (
                "Sân Cầu lông S2.03 - Sân 1",
                "sports",
                "Sapphire 2",
                "06:00",
                "22:00",
                30,
                120,
                30,
                6,
                1,
                0,
                40000,
                0,
                "Miễn phí ban ngày; từ 17:30 thu phí chiếu sáng 40.000đ/giờ.",
                1,
            ),
            (
                "Sân Cầu lông S2.03 - Sân 2",
                "sports",
                "Sapphire 2",
                "06:00",
                "22:00",
                30,
                120,
                30,
                6,
                1,
                0,
                40000,
                0,
                "Miễn phí ban ngày; từ 17:30 thu phí chiếu sáng 40.000đ/giờ.",
                1,
            ),
            (
                "Vườn nướng BBQ Ven Hồ - Bếp 1",
                "bbq",
                "ALL",
                "09:00",
                "21:00",
                60,
                180,
                30,
                10,
                1,
                0,
                0,
                200000,
                "Phí trọn gói 200.000đ/lượt (tối đa 10 người), cư dân tự chuẩn bị thực phẩm.",
                1,
            ),
            (
                "Khu Gym ngoài trời S2",
                "gym",
                "Sapphire 2",
                "05:00",
                "22:00",
                30,
                120,
                30,
                10,
                0,
                0,
                0,
                0,
                "Khu tập luyện mở tự do, không cần đặt chỗ trước.",
                1,
            ),
            (
                "Bể bơi nội khu Ngọc Trai",
                "pool",
                "Ngọc Trai",
                "06:00",
                "20:00",
                30,
                120,
                30,
                6,
                1,
                0,
                0,
                0,
                "Chỉ phục vụ cư dân phân khu Ngọc Trai.",
                1,
            ),
            (
                "Sân Tennis S1.01 - Sân 1",
                "sports",
                "Sapphire 1",
                "06:00",
                "22:00",
                30,
                120,
                30,
                4,
                1,
                0,
                60000,
                0,
                "Miễn phí ban ngày; từ 17:30 thu phí chiếu sáng 60.000đ/giờ.",
                1,
            ),
            (
                "Sân Bóng rổ Ngọc Trai - Sân 1",
                "sports",
                "Ngọc Trai",
                "06:00",
                "22:00",
                30,
                120,
                30,
                10,
                1,
                0,
                40000,
                0,
                "Miễn phí ban ngày; từ 17:30 thu phí chiếu sáng 40.000đ/giờ.",
                1,
            ),
            (
                "Sân Cầu lông S2.03 - Sân 3 (Bảo trì)",
                "sports",
                "Sapphire 2",
                "06:00",
                "22:00",
                30,
                120,
                30,
                6,
                1,
                0,
                40000,
                0,
                "Tạm đóng để bảo trì mặt sân.",
                0,
            ),
            # --- Tiện ích đại diện các phân khu cao tầng & đối tác khác ---
            (
                "Sân Cầu lông The Zenpark - Sân 1",
                "sports",
                "The Zenpark",
                "06:00",
                "22:00",
                30,
                120,
                30,
                6,
                1,
                0,
                40000,
                0,
                "Miễn phí ban ngày; từ 17:30 thu phí chiếu sáng 40.000đ/giờ.",
                1,
            ),
            (
                "Bể bơi bốn mùa The Pavilion",
                "pool",
                "The Pavilion",
                "06:00",
                "21:00",
                30,
                120,
                30,
                6,
                1,
                0,
                0,
                0,
                "Phục vụ cư dân phân khu The Pavilion.",
                1,
            ),
            (
                "Phòng Gym nội khu The Metropolitan",
                "gym",
                "The Metropolitan",
                "06:00",
                "22:00",
                30,
                120,
                30,
                8,
                0,
                0,
                0,
                0,
                "Mở cửa tự do cho cư dân phân khu The Metropolitan.",
                1,
            ),
            (
                "Bể bơi tầng thượng Masteri Waterfront",
                "pool",
                "Masteri Waterfront",
                "06:00",
                "21:00",
                30,
                120,
                30,
                6,
                1,
                0,
                0,
                0,
                "Bể bơi kính tầng thượng dành riêng cho cư dân Masteri Waterfront.",
                1,
            ),
            (
                "Phòng Gym Masteri Lakeside",
                "gym",
                "Masteri Lakeside",
                "06:00",
                "22:00",
                30,
                120,
                30,
                8,
                0,
                0,
                0,
                0,
                "Mở cửa tự do cho cư dân Masteri Lakeside.",
                1,
            ),
            (
                "Bể bơi nội khu Lumière Orient Pearl",
                "pool",
                "Lumière Orient Pearl",
                "06:00",
                "21:00",
                30,
                120,
                30,
                6,
                1,
                0,
                0,
                0,
                "Phục vụ cư dân Lumière Orient Pearl.",
                1,
            ),
            (
                "Phòng Gym The Senique Hanoi",
                "gym",
                "The Senique Hanoi",
                "06:00",
                "22:00",
                30,
                120,
                30,
                8,
                0,
                0,
                0,
                0,
                "Mở cửa tự do cho cư dân The Senique Hanoi.",
                1,
            ),
            # --- Tiện ích đại diện các phân khu thấp tầng còn lại ---
            (
                "Sân Tennis San Hô - Sân 1",
                "sports",
                "San Hô",
                "06:00",
                "22:00",
                30,
                120,
                30,
                4,
                1,
                0,
                60000,
                0,
                "Miễn phí ban ngày; từ 17:30 thu phí chiếu sáng 60.000đ/giờ.",
                1,
            ),
            (
                "Sân Cầu lông Hải Âu - Sân 1",
                "sports",
                "Hải Âu",
                "06:00",
                "22:00",
                30,
                120,
                30,
                6,
                1,
                0,
                40000,
                0,
                "Miễn phí ban ngày; từ 17:30 thu phí chiếu sáng 40.000đ/giờ.",
                1,
            ),
            (
                "Bể bơi ngoài trời Sao Biển",
                "pool",
                "Sao Biển",
                "06:00",
                "20:00",
                30,
                120,
                30,
                6,
                1,
                0,
                0,
                0,
                "Phục vụ cư dân phân khu thấp tầng Sao Biển.",
                1,
            ),
            # --- Tiện ích mở rộng sát Bản đồ Thành phố Biển Hồ ---
            (
                "Khu nướng BBQ Công viên San Hô - Khu A (Bếp 1)",
                "bbq",
                "ALL",
                "09:30",
                "21:30",
                120,
                180,
                30,
                8,
                1,
                0,
                0,
                200000,
                "Công viên San Hô gần tòa S2.05; phí trọn gói 200.000đ/lượt, tự chuẩn bị thực phẩm & than.",
                1,
            ),
            (
                "Khu nướng BBQ Công viên San Hô - Khu D (Bếp 1)",
                "bbq",
                "ALL",
                "09:30",
                "21:30",
                120,
                180,
                30,
                8,
                1,
                0,
                0,
                200000,
                "Công viên San Hô gần cổng chào San Hô đỏ; phí trọn gói 200.000đ/lượt.",
                1,
            ),
            (
                "Công viên Gym ngoài trời Trung tâm",
                "gym",
                "ALL",
                "05:00",
                "22:00",
                30,
                120,
                30,
                10,
                0,
                0,
                0,
                0,
                "Hệ thống >700 máy tập gym ngoài trời ven sông sinh thái, mở tự do cho mọi cư dân.",
                1,
            ),
            (
                "Bể bơi bốn mùa mái kính Sapphire 2 (Nhà để xe 5 tầng)",
                "pool",
                "Sapphire 2",
                "06:00",
                "21:00",
                30,
                120,
                30,
                6,
                1,
                0,
                0,
                20000,
                "Bể bơi 4 mùa chuẩn Olympic tại nhà để xe nổi S2; phí biểu tượng cư dân 20.000đ/lượt.",
                1,
            ),
            (
                "Bể bơi ngoài trời Resort Sapphire 1",
                "pool",
                "Sapphire 1",
                "06:00",
                "20:00",
                30,
                120,
                30,
                6,
                1,
                0,
                0,
                0,
                "Bể bơi ngoài trời phong cách resort dành cho cư dân phân khu Sapphire 1.",
                1,
            ),
            (
                "Sân Pickleball Ven Hồ - Sân 1",
                "sports",
                "ALL",
                "06:00",
                "22:00",
                30,
                120,
                30,
                4,
                1,
                0,
                40000,
                0,
                "Sân thể thao công cộng ven hồ; miễn phí ban ngày, từ 17:30 thu phí đèn 40.000đ/giờ.",
                1,
            ),
            # --- Nhóm Biển hồ / Chèo thuyền Kayak (lake) ---
            (
                "Chèo thuyền Kayak Hồ Ngọc Trai - Bến 1",
                "lake",
                "ALL",
                "08:00",
                "18:00",
                60,
                120,
                30,
                4,
                1,
                0,
                0,
                100000,
                "Thuê thuyền Kayak dạo Hồ Ngọc Trai (đã bao gồm áo phao an toàn), phí trọn gói 100.000đ/lượt.",
                1,
            ),
            (
                "Chèo thuyền Kayak Hồ Ngọc Trai - Bến 2",
                "lake",
                "ALL",
                "08:00",
                "18:00",
                60,
                120,
                30,
                4,
                1,
                0,
                0,
                100000,
                "Bến thuyền Kayak khu vực Công viên San Hô (đã bao gồm áo phao), phí trọn gói 100.000đ/lượt.",
                1,
            ),
            (
                "Biển hồ nước mặn Crystal Lagoon",
                "lake",
                "ALL",
                "06:00",
                "21:00",
                60,
                180,
                30,
                20,
                0,
                0,
                0,
                0,
                "Bãi cát trắng & Biển hồ nước mặn mở tự do cho cư dân có thẻ cư dân hợp lệ.",
                1,
            ),
        ]
        conn.executemany(
            """
            INSERT INTO amenities (
                name, category, zone, open_time, close_time,
                min_duration_min, max_duration_min, slot_step_min, max_guests,
                requires_booking, day_fee_per_hour, evening_fee_per_hour, flat_fee,
                description, is_active
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);
            """,
            amenities_seed,
        )

        conn.commit()
        return True
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


if __name__ == "__main__":
    init_db()
    inserted = seed_data()
    print("Seed completed:" if inserted else "Seed skipped (data already exists).")
