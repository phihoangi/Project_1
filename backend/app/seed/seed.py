import argparse
from datetime import date, datetime, time, timedelta
from sqlalchemy.orm import Session

from app.db import Base, SessionLocal, engine
from app.models import (
    Amenity,
    Apartment,
    Booking,
    Resource,
    Technician,
    Ticket,
    TicketAssignment,
    TicketStatusHistory,
    User,
)
from app.security import hash_password


def seed_database(db: Session, reset: bool = False) -> dict[str, int]:
    if reset:
        Base.metadata.drop_all(bind=db.get_bind())
    Base.metadata.create_all(bind=db.get_bind())

    if db.query(User).count() > 0 and not reset:
        return {
            "apartments": db.query(Apartment).count(),
            "users": db.query(User).count(),
            "amenities": db.query(Amenity).count(),
            "resources": db.query(Resource).count(),
            "bookings": db.query(Booking).count(),
            "tickets": db.query(Ticket).count(),
        }

    pwd_hash = hash_password("demo123")

    # 1. Create 12 Apartments across 4 zones
    apt_specs = [
        ("S1.10-0802", "S1.10", "sapphire"),
        ("S1.06-1510", "S1.06", "sapphire"),
        ("S1.12-2005", "S1.12", "sapphire"),
        ("S2.03-1205", "S2.03", "sapphire"),
        ("S2.03-0912", "S2.03", "sapphire"),
        ("S2.15-1808", "S2.15", "sapphire"),
        ("R1.02-1508", "R1.02", "ruby"),
        ("R1.05-2201", "R1.05", "ruby"),
        ("BE2-1012", "BE2", "metropolitan"),
        ("P1-0608", "P1", "metropolitan"),
        ("NT-08-12", "Đảo Ngọc Trai 08", "ngoc_trai"),
        ("NT-15-03", "Đảo Ngọc Trai 15", "ngoc_trai"),
    ]
    apartments: list[Apartment] = []
    for code, building, zone in apt_specs:
        apt = Apartment(code=code, building=building, zone=zone)
        db.add(apt)
        apartments.append(apt)
    db.flush()

    # 2. Create 10 Residents + 2 Managers
    user_specs = [
        # Featured demo accounts (First 5 shown prominently on Login page)
        ("Nguyễn Minh An", "an.s203@oceanpark.demo", "resident", apartments[3].id),      # S2.03-1205 (Sapphire 2)
        ("Trần Thu Hà", "ha.s110@oceanpark.demo", "resident", apartments[0].id),          # S1.10-0802 (Sapphire 1)
        ("Lê Hoàng Nam", "nam.r102@oceanpark.demo", "resident", apartments[6].id),        # R1.02-1508 (Ruby/Zenpark)
        ("Phạm Gia Huy", "huy.ngoctrai@oceanpark.demo", "resident", apartments[10].id),   # NT-08-12 (Ngọc Trai Compound)
        ("Vũ Quốc Khánh (BQL)", "bql@oceanpark.demo", "manager", None),                   # Ban quản lý chính
        # Additional residents & manager
        ("Đỗ Lan Anh", "lananh.s203@oceanpark.demo", "resident", apartments[4].id),
        ("Hoàng Đức Thịnh", "thinh.s106@oceanpark.demo", "resident", apartments[1].id),
        ("Bùi Thanh Tùng", "tung.s215@oceanpark.demo", "resident", apartments[5].id),
        ("Ngô Phương Thảo", "thao.r105@oceanpark.demo", "resident", apartments[7].id),
        ("Đặng Quốc Bảo", "bao.be2@oceanpark.demo", "resident", apartments[8].id),
        ("Trịnh Mai Hương", "huong.nt15@oceanpark.demo", "resident", apartments[11].id),
        ("Nguyễn Thị Mai (BQL Ca trực)", "mai.bql@oceanpark.demo", "manager", None),
    ]
    users: list[User] = []
    for full_name, email, role, apt_id in user_specs:
        u = User(
            full_name=full_name,
            email=email,
            password_hash=pwd_hash,
            role=role,
            apartment_id=apt_id,
        )
        db.add(u)
        users.append(u)
    db.flush()

    # 3. Create 6 Technicians
    tech_specs = [
        ("Nguyễn Văn Điện", "electric", True),
        ("Trần Minh Quang", "electric", True),
        ("Lê Văn Nước", "plumbing", True),
        ("Phạm Thị Sạch", "cleaning", True),
        ("Hoàng Văn An Ninh", "security", True),
        ("Vũ Cây Xanh", "landscape", True),
    ]
    technicians: list[Technician] = []
    for name, spec, avail in tech_specs:
        t = Technician(full_name=name, specialty=spec, is_available=avail)
        db.add(t)
        technicians.append(t)
    db.flush()

    # 4. Create Amenities & Resources
    amenities_data = [
        {
            "code": "badminton",
            "name": "Sân Cầu lông",
            "category": "court",
            "open_time": "06:00",
            "close_time": "22:00",
            "requires_booking": True,
            "min_duration_min": 60,
            "max_duration_min": 120,
            "advance_days_min": 0,
            "advance_days_max": 3,
            "max_per_day_per_apartment": 1,
            "slot_mode": "free",
            "shifts": None,
            "allowed_zones": None,
            "fee_note": "Ban ngày (06:00-17:30): Miễn phí; Buổi tối bật đèn (17:30-22:00): 30.000đ/giờ (Mô phỏng [R9]).",
            "rules": "Đặt trước 0-3 ngày, thời lượng 60-120 phút (bội số 30 phút), tối đa 1 lượt/ngày/căn hộ. Bắt buộc đi giày thể thao đế mềm (Điều Đ.17).",
            "resources": [
                ("BAD-01", "Sân cầu lông 1", 4, "Cụm thể thao nội khu gần tòa S2.03 (Sapphire 2)", None),
                ("BAD-02", "Sân cầu lông 2", 4, "Cụm thể thao nội khu gần tòa S2.03 (Sapphire 2)", None),
                ("BAD-03", "Sân cầu lông 3", 4, "Cụm thể thao nội khu gần tòa S1.10 (Sapphire 1)", None),
                ("BAD-04", "Sân cầu lông 4", 4, "Cụm thể thao nội khu The Zenpark (R1.02)", None),
            ],
        },
        {
            "code": "tennis",
            "name": "Sân Tennis",
            "category": "court",
            "open_time": "06:00",
            "close_time": "22:00",
            "requires_booking": True,
            "min_duration_min": 60,
            "max_duration_min": 120,
            "advance_days_min": 0,
            "advance_days_max": 3,
            "max_per_day_per_apartment": 1,
            "slot_mode": "free",
            "shifts": None,
            "allowed_zones": None,
            "fee_note": "Ban ngày (06:00-17:30): Miễn phí; Buổi tối bật đèn (17:30-22:00): 50.000đ/giờ (Mô phỏng [R9]).",
            "rules": "Đặt trước 0-3 ngày, thời lượng 60-120 phút, tối đa 1 lượt/ngày/căn hộ. Riêng Sân Tennis 2 Đảo Ngọc Trai chỉ dành cho cư dân Ngọc Trai (Điều Đ.17, Đ.23).",
            "resources": [
                ("TEN-01", "Sân Tennis 1 (Sapphire 2)", 4, "Cụm sân thể thao ven sông gần S2.03", None),
                ("TEN-02", "Sân Tennis 2 (Nội khu Ngọc Trai)", 4, "Công viên nội khu Compound Đảo Ngọc Trai", ["ngoc_trai"]),
            ],
        },
        {
            "code": "basketball",
            "name": "Sân Bóng rổ",
            "category": "court",
            "open_time": "06:00",
            "close_time": "22:00",
            "requires_booking": True,
            "min_duration_min": 60,
            "max_duration_min": 120,
            "advance_days_min": 0,
            "advance_days_max": 3,
            "max_per_day_per_apartment": 1,
            "slot_mode": "free",
            "shifts": None,
            "allowed_zones": None,
            "fee_note": "Ban ngày: Miễn phí; Buổi tối bật đèn (17:30-22:00): 40.000đ/giờ (Mô phỏng [R9]).",
            "rules": "Đặt trước 0-3 ngày, thời lượng 60-120 phút, sức chứa tối đa 12 người/sân (Điều Đ.17).",
            "resources": [
                ("BAS-01", "Sân bóng rổ 1 (S2.03)", 12, "Cụm sân thể thao đối diện tòa S2.03", None),
                ("BAS-02", "Sân bóng rổ 2 (S1.10)", 12, "Cụm sân thể thao nội khu tòa S1.10", None),
            ],
        },
        {
            "code": "volleyball",
            "name": "Sân Bóng chuyền hơi",
            "category": "court",
            "open_time": "06:00",
            "close_time": "22:00",
            "requires_booking": True,
            "min_duration_min": 60,
            "max_duration_min": 120,
            "advance_days_min": 0,
            "advance_days_max": 3,
            "max_per_day_per_apartment": 1,
            "slot_mode": "free",
            "shifts": None,
            "allowed_zones": None,
            "fee_note": "Ban ngày: Miễn phí; Buổi tối: 30.000đ/giờ (Mô phỏng [R9]).",
            "rules": "Đặt trước 0-3 ngày, thời lượng 60-120 phút, sức chứa tối đa 12 người/sân (Điều Đ.17).",
            "resources": [
                ("VOL-01", "Sân bóng chuyền 1 (Sapphire 2)", 12, "Cụm sân thể thao nội khu Sapphire 2", None),
            ],
        },
        {
            "code": "pickleball",
            "name": "Sân Pickleball",
            "category": "court",
            "open_time": "06:00",
            "close_time": "22:00",
            "requires_booking": True,
            "min_duration_min": 60,
            "max_duration_min": 120,
            "advance_days_min": 0,
            "advance_days_max": 3,
            "max_per_day_per_apartment": 1,
            "slot_mode": "free",
            "shifts": None,
            "allowed_zones": None,
            "fee_note": "Ban ngày: Miễn phí; Buổi tối: 40.000đ/giờ (Mô phỏng [R5, R9]).",
            "rules": "Đặt trước 0-3 ngày, thời lượng 60-120 phút, tối đa 1 lượt/ngày/căn hộ (Điều Đ.17).",
            "resources": [
                ("PIC-01", "Sân Pickleball 1", 4, "Cụm thể thao ven Hồ Ngọc Trai", None),
                ("PIC-02", "Sân Pickleball 2", 4, "Cụm thể thao ven Hồ Ngọc Trai", None),
            ],
        },
        {
            "code": "bbq",
            "name": "Vườn nướng BBQ",
            "category": "bbq",
            "open_time": "09:30",
            "close_time": "21:30",
            "requires_booking": True,
            "min_duration_min": 240,
            "max_duration_min": 240,
            "advance_days_min": 1,
            "advance_days_max": 7,
            "max_per_day_per_apartment": 1,
            "slot_mode": "shift",
            "shifts": [
                {"name": "Ca Trưa", "start": "10:00", "end": "14:00"},
                {"name": "Ca Tối", "start": "17:00", "end": "21:00"},
            ],
            "allowed_zones": None,
            "fee_note": "200.000 VNĐ / chòi / ca 4 giờ (tiêu chuẩn <= 5 người, tối đa 8 người/chòi - Mô phỏng [R6, R7, R9]).",
            "rules": "Chia 2 ca cố định: Ca trưa (10:00-14:00) và Ca tối (17:00-21:00). Đặt trước 1-7 ngày, số người từ 1-8 người. Cấm mang thú cưng (Điều Đ.18).",
            "resources": [
                ("BBQ-01", "Bếp nướng BBQ 01 (Hồ Ngọc Trai)", 8, "Công viên BBQ ven Hồ Ngọc Trai trung tâm", None),
                ("BBQ-02", "Bếp nướng BBQ 02 (Hồ Ngọc Trai)", 8, "Công viên BBQ ven Hồ Ngọc Trai trung tâm", None),
                ("BBQ-03", "Bếp nướng BBQ 03 (Công viên San Hô)", 8, "Vườn nướng BBQ Công viên San Hô (gần Sapphire 2)", None),
                ("BBQ-04", "Bếp nướng BBQ 04 (Công viên San Hô)", 8, "Vườn nướng BBQ Công viên San Hô (gần Sapphire 2)", None),
                ("BBQ-05", "Bếp nướng BBQ 05 (Nội khu Ngọc Trai)", 8, "Vườn BBQ Compound Đảo Ngọc Trai", ["ngoc_trai"]),
                ("BBQ-06", "Bếp nướng BBQ 06 (Nội khu Ngọc Trai)", 8, "Vườn BBQ Compound Đảo Ngọc Trai", ["ngoc_trai"]),
            ],
        },
        {
            "code": "pool_outdoor",
            "name": "Bể bơi ngoài trời nội khu",
            "category": "pool",
            "open_time": "06:00",
            "close_time": "21:00",
            "requires_booking": False,
            "min_duration_min": 60,
            "max_duration_min": 120,
            "advance_days_min": 0,
            "advance_days_max": 0,
            "max_per_day_per_apartment": 0,
            "slot_mode": "free",
            "shifts": None,
            "allowed_zones": None,
            "fee_note": "Cư dân nội khu: Miễn phí/ưu đãi theo thẻ; Khách đi cùng cư dân bảo lãnh: 200.000đ/lượt (Mô phỏng [R6, R11]).",
            "rules": "Mở cửa Sáng 06:00-12:00, Chiều 14:00-21:00 (nghỉ trưa 12:00-14:00 vệ sinh nước). Không cần đặt lịch trước; quét Thẻ cư dân/FaceID tại cổng. Trẻ em <12 tuổi phải có người lớn đi kèm (Điều Đ.19).",
            "resources": [
                ("POOL-S1", "Bể bơi ngoài trời Cá Voi (Sapphire 1)", 80, "Nội khu cụm tòa S1.08 - S1.10", None),
                ("POOL-S2", "Bể bơi ngoài trời Sapphire 2", 80, "Nội khu cụm tòa S2.03 - S2.05", None),
            ],
        },
        {
            "code": "pool_indoor",
            "name": "Bể bơi bốn mùa mái kính S2",
            "category": "pool",
            "open_time": "06:00",
            "close_time": "21:00",
            "requires_booking": False,
            "min_duration_min": 60,
            "max_duration_min": 120,
            "advance_days_min": 0,
            "advance_days_max": 0,
            "max_per_day_per_apartment": 0,
            "slot_mode": "free",
            "shifts": None,
            "allowed_zones": None,
            "fee_note": "Cư dân Sapphire: ~30.000đ/lượt (400.000đ/tháng); Khách có cư dân bảo lãnh: 200.000đ/lượt (Mô phỏng [R3, R6]).",
            "rules": "Tầng 6 nhà để xe nổi 5 tầng phân khu Sapphire 2. Mở cửa 06:00-12:00 và 14:00-21:00. Mặc đồ bơi chuyên dụng và tắm tráng trước khi xuống bể (Điều Đ.19).",
            "resources": [
                ("POOL-4S", "Bể bơi bốn mùa mái kính Tầng 6 Nhà xe S2", 60, "Tầng 6 Nhà để xe nổi Sapphire 2 (gần S2.03)", None),
            ],
        },
        {
            "code": "gym",
            "name": "Công viên Gym ngoài trời",
            "category": "gym",
            "open_time": "05:00",
            "close_time": "22:00",
            "requires_booking": False,
            "min_duration_min": 60,
            "max_duration_min": 120,
            "advance_days_min": 0,
            "advance_days_max": 0,
            "max_per_day_per_apartment": 0,
            "slot_mode": "free",
            "shifts": None,
            "allowed_zones": None,
            "fee_note": "Miễn phí 100% cho cư dân (Mô phỏng [R1, R3]).",
            "rules": "Mở cửa tự do 05:00-22:00 hàng ngày, không cần đặt lịch trước. Nếu phát hiện máy tập hỏng/rỉ sét, vui lòng gửi phiếu báo hỏng qua AI Agent (Điều Đ.20).",
            "resources": [
                ("GYM-01", "Công viên Gym ngoài trời trung tâm", 100, "Ven sông phân khu Sapphire 2 (đối diện S2.03)", None),
                ("GYM-02", "Cụm máy tập Gym nội khu S1.10", 40, "Nội khu tòa S1.10 Sapphire 1", None),
            ],
        },
    ]

    all_resources: list[Resource] = []
    for am_spec in amenities_data:
        res_specs = am_spec.pop("resources")
        am = Amenity(**am_spec)
        db.add(am)
        db.flush()
        for rcode, rname, cap, loc, rzones in res_specs:
            r = Resource(
                amenity_id=am.id,
                code=rcode,
                name=rname,
                capacity=cap,
                location_detail=loc,
                allowed_zones=rzones,
                status="active",
            )
            db.add(r)
            all_resources.append(r)
    db.flush()

    res_by_code = {r.code: r for r in all_resources}
    resident_users = [u for u in users if u.role == "resident"]
    manager_user = next(u for u in users if u.role == "manager")

    # 5. Seed ~60 historical & upcoming Bookings across the last 21 days + tomorrow
    today = date.today()
    tomorrow = today + timedelta(days=1)
    booking_counter = 100

    # Key demo scenario booking: Tomorrow 19:00-20:00 on Sân cầu lông 1 (BAD-01) is BOOKED by Trần Thu Hà (resident_users[1])
    # So when Nguyễn Minh An (resident_users[0]) asks for tomorrow 19:00 badminton, BAD-01 is busy and BAD-02 is free!
    demo_bookings_spec = [
        (resident_users[1], res_by_code["BAD-01"], tomorrow, "19:00", "20:00", 2, "confirmed"),
        (resident_users[2], res_by_code["BAD-03"], tomorrow, "19:00", "20:00", 4, "confirmed"),
        (resident_users[0], res_by_code["TEN-01"], tomorrow + timedelta(days=1), "18:00", "19:00", 2, "confirmed"),
        (resident_users[1], res_by_code["BBQ-01"], tomorrow + timedelta(days=1), "17:00", "21:00", 5, "confirmed"),
        (resident_users[3], res_by_code["BBQ-05"], tomorrow + timedelta(days=2), "10:00", "14:00", 6, "confirmed"),
    ]

    for u, r, d, st_str, et_str, part, st_val in demo_bookings_spec:
        booking_counter += 1
        st_dt = datetime.combine(d, datetime.strptime(st_str, "%H:%M").time())
        et_dt = datetime.combine(d, datetime.strptime(et_str, "%H:%M").time())
        db.add(
            Booking(
                code=f"BK-{booking_counter:04d}",
                resident_id=u.id,
                apartment_id=u.apartment_id,
                resource_id=r.id,
                start_at=st_dt,
                end_at=et_dt,
                participants=part,
                status=st_val,
                created_at=datetime.now() - timedelta(hours=3),
            )
        )

    # Historical bookings over last 20 days (~55 records)
    bookable_codes = ["BAD-01", "BAD-02", "BAD-03", "BAD-04", "TEN-01", "BAS-01", "BAS-02", "VOL-01", "PIC-01", "PIC-02", "BBQ-01", "BBQ-02", "BBQ-03"]
    court_hours = [("06:00", "07:00"), ("07:00", "08:00"), ("17:30", "18:30"), ("18:30", "19:30"), ("19:30", "20:30")]
    for day_offset in range(20, 0, -1):
        d = today - timedelta(days=day_offset)
        for idx in range(3):
            booking_counter += 1
            rcode = bookable_codes[(day_offset * 3 + idx) % len(bookable_codes)]
            r = res_by_code[rcode]
            u = resident_users[(day_offset + idx) % len(resident_users)]
            if rcode.startswith("BBQ"):
                st_s, et_s = ("10:00", "14:00") if idx % 2 == 0 else ("17:00", "21:00")
                part = 5
            else:
                st_s, et_s = court_hours[(day_offset + idx) % len(court_hours)]
                part = 4
            st_dt = datetime.combine(d, datetime.strptime(st_s, "%H:%M").time())
            et_dt = datetime.combine(d, datetime.strptime(et_s, "%H:%M").time())
            status_val = "cancelled" if booking_counter % 7 == 0 else "confirmed"
            db.add(
                Booking(
                    code=f"BK-{booking_counter:04d}",
                    resident_id=u.id,
                    apartment_id=u.apartment_id,
                    resource_id=r.id,
                    start_at=st_dt,
                    end_at=et_dt,
                    participants=part,
                    status=status_val,
                    created_at=st_dt - timedelta(days=1),
                    cancelled_at=st_dt - timedelta(hours=4) if status_val == "cancelled" else None,
                )
            )
    db.flush()

    # 6. Seed 30 Tickets across categories, priorities, and statuses over last 21 days
    ticket_templates = [
        ("maintenance", "high", "2 đèn pha chiếu sáng tại sân bóng rổ bị cháy không sáng vào buổi tối", "Sân bóng rổ 1 gần tòa S2.03", "new", None),
        ("maintenance", "high", "Vòi nước bồn rửa tại chòi nướng bị rò nước mạnh không khóa được", "Bếp nướng BBQ 03 Công viên San Hô", "acknowledged", 2),
        ("maintenance", "urgent", "Tủ điện chiếu sáng hành lang có mùi khét và tia lửa nhỏ", "Hành lang tầng 12 tòa S2.03", "in_progress", 0),
        ("cleaning", "medium", "Rác sinh hoạt và than nướng chưa được dọn sạch sau ca tối", "Bếp nướng BBQ 01 Hồ Ngọc Trai", "done", 3),
        ("security", "high", "Ô tô đỗ chắn ngang lối lên xuống hầm gửi xe gây cản trở giao thông", "Cổng hầm gửi xe tòa S1.10", "done", 4),
        ("maintenance", "medium", "Máy tập đi bộ trên không bị khô dầu kêu cót két và lỏng ốc", "Công viên Gym ngoài trời đối diện S2.03", "in_progress", 5),
        ("cleaning", "medium", "Sàn thang máy chở hàng bị bẩn do rơi vãi cát xây dựng", "Sảnh thang tải tòa S1.06", "closed", 3),
        ("security", "medium", "Căn hộ tầng trên mở loa karaoke ồn ào sau 22h30 đêm", "Tầng 15 tòa R1.02", "done", 4),
        ("feedback", "low", "Đề xuất bổ sung thêm ghế nghỉ có mái che quanh khu sân chơi trẻ em", "Sân chơi nội khu tòa S2.03", "acknowledged", 5),
        ("maintenance", "high", "Lưới sân tennis bị rách và chùng cọc căng lưới bên trái", "Sân Tennis 1 nội khu Sapphire 2", "in_progress", 5),
        ("maintenance", "medium", "Đèn led trang trí lối dạo bộ ven hồ bị nhấp nháy", "Đường dạo Hồ Ngọc Trai gần chòi BBQ 02", "done", 1),
        ("cleaning", "medium", "Thùng rác phân loại tại công viên nội khu đã đầy tràn", "Công viên nội khu S1.10", "closed", 3),
        ("security", "high", "Phát hiện người dắt chó lớn không đeo rọ mõm vào khu vực sân chơi trẻ em", "Sân chơi trẻ em gần tòa S2.03", "done", 4),
        ("maintenance", "urgent", "Đường ống cấp nước khu vệ sinh công cộng bị vỡ gây ngập sàn", "Nhà vệ sinh công cộng Công viên San Hô", "done", 2),
        ("feedback", "low", "Kiến nghị tăng thêm 1 bàn bóng bàn trong nhà sinh hoạt cộng đồng", "Tòa S2.15 Sapphire 2", "new", None),
        ("maintenance", "medium", "Vòi tắm tráng ngoài trời khu bể bơi bị yếu nước", "Bể bơi ngoài trời Sapphire 2", "acknowledged", 2),
        ("cleaning", "medium", "Lá cây rụng nhiều làm tắc rãnh thoát nước mặt sân cầu lông sau mưa", "Sân cầu lông 2 gần tòa S2.03", "done", 3),
        ("maintenance", "high", "Cổng quét thẻ QR tại vườn nướng không nhận diện được mã trên điện thoại", "Cổng Vườn nướng BBQ Hồ Ngọc Trai", "in_progress", 0),
        ("security", "medium", "Nhờ BQL kiểm tra camera khu vực giá để xe đạp học sinh", "Nhà xe nổi S2 tầng 1", "closed", 4),
        ("feedback", "low", "Góp ý BQL thông báo lịch vệ sinh bể bơi bốn mùa sớm hơn trên ứng dụng", "Bể bơi bốn mùa tầng 6 nhà xe S2", "closed", None),
        ("maintenance", "medium", "Bảng rổ bóng rổ số 2 bị bong sơn vạch kẻ và lỏng vành rổ", "Sân bóng rổ 2 gần tòa S1.10", "done", 5),
        ("cleaning", "medium", "Nước đọng trên mặt sân Pickleball 1 sau cơn mưa tối qua", "Sân Pickleball 1 ven Hồ Ngọc Trai", "done", 3),
        ("maintenance", "high", "Đèn chiếu sáng bảng nội quy tại bể bơi ngoài trời bị tắt", "Bể bơi Cá Voi Sapphire 1", "acknowledged", 1),
        ("security", "medium", "Xe máy đỗ sai vạch kẻ trong khu vực trạm sạc xe điện", "Hầm B1 tòa S2.03", "done", 4),
        ("maintenance", "medium", "Cành cây xanh bị nghiêng thấp sát lưới sân cầu lông 3", "Sân cầu lông 3 nội khu S1.10", "done", 5),
        ("cleaning", "low", "Đề nghị bổ sung túi đựng rác tại khu vực ghế đá ven hồ", "Đường dạo bộ Hồ Ngọc Trai", "closed", 3),
        ("maintenance", "high", "Khóa cửa phòng thu gom rác tầng 8 bị kẹt không đóng kín được", "Tầng 8 tòa S1.10", "in_progress", 5),
        ("security", "medium", "Có nhóm thanh niên tụ tập nói chuyện lớn tiếng lúc 23h tại chòi nghỉ", "Chòi nghỉ nội khu S2.03", "closed", 4),
        ("feedback", "low", "Khen ngợi nhân viên cứu hộ bể bơi bốn mùa hỗ trợ cư dân rất nhiệt tình", "Bể bơi bốn mùa S2", "closed", None),
        ("maintenance", "medium", "Bóng đèn hành lang gần thang máy số 3 bị cháy", "Tầng 9 tòa S2.03", "new", None),
    ]

    for idx, (cat, pri, desc, loc, st_val, tech_idx) in enumerate(ticket_templates, start=201):
        u = resident_users[(idx - 201) % len(resident_users)]
        created_time = datetime.now() - timedelta(days=(30 - (idx - 201)) // 2, hours=idx % 6)
        tk = Ticket(
            code=f"TK-{idx:04d}",
            resident_id=u.id,
            category=cat,
            description=desc,
            location=loc,
            priority=pri,
            suggested_category=cat,
            suggested_priority=pri,
            status=st_val,
            created_at=created_time,
            updated_at=created_time + timedelta(hours=2),
        )
        db.add(tk)
        db.flush()

        db.add(
            TicketStatusHistory(
                ticket_id=tk.id,
                from_status=None,
                to_status="new",
                changed_by=u.id,
                note="Cư dân gửi phiếu qua hệ thống",
                changed_at=created_time,
            )
        )

        if tech_idx is not None:
            tech = technicians[tech_idx]
            db.add(
                TicketAssignment(
                    ticket_id=tk.id,
                    technician_id=tech.id,
                    assigned_by=manager_user.id,
                    assigned_at=created_time + timedelta(minutes=30),
                    note=f"BQL phân công KTV {tech.full_name}",
                )
            )
        if st_val != "new":
            db.add(
                TicketStatusHistory(
                    ticket_id=tk.id,
                    from_status="new",
                    to_status=st_val,
                    changed_by=manager_user.id,
                    note="BQL cập nhật tiến độ xử lý",
                    changed_at=created_time + timedelta(hours=2),
                )
            )

    db.commit()
    return {
        "apartments": db.query(Apartment).count(),
        "users": db.query(User).count(),
        "amenities": db.query(Amenity).count(),
        "resources": db.query(Resource).count(),
        "bookings": db.query(Booking).count(),
        "tickets": db.query(Ticket).count(),
    }


def main():
    parser = argparse.ArgumentParser(description="Seed Ocean Park 1 simulation database.")
    parser.add_argument("--reset", action="store_true", help="Drop and recreate all tables before seeding.")
    args = parser.parse_args()

    with SessionLocal() as db:
        counts = seed_database(db, reset=args.reset)
        print("Database seeded successfully:", counts)


if __name__ == "__main__":
    main()

