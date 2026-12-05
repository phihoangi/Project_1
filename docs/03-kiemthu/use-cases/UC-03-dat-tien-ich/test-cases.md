# Test Cases — UC-03: Đặt tiện ích

- **Nguồn đặc tả:** [UC-03-dat-tien-ich/dac-ta.md](../../../01-phantich/use-cases/UC-03-dat-tien-ich/dac-ta.md)
- **Endpoint liên quan:** `POST /api/bookings`
- **Quy tắc thiết kế kiểm chứng:** Biểu phí tách mốc **`17:30`** hoặc `flat_fee`; hạn mức **`1` đơn `confirmed` / ngày / căn hộ / nhóm tiện ích (`category`)**; khóa đồng thời `threading.Lock` + SQLite `BEGIN IMMEDIATE`.

---

## 1. `US-03.1` — Đặt tiện ích từ `DayTimeline` & tự tính phí dự kiến

| Mã TC | Mã AC | Loại | Dữ liệu đầu vào & Tiền điều kiện | Các bước thực hiện | Kết quả mong đợi (HTTP / DB / UI) | Cách test | Kết quả |
| :--- | :---: | :---: | :--- | :--- | :--- | :---: | :---: |
| **TC-03.1.1-1** | `AC-03.1.1` | Happy Path | `cudan.s203` chọn `S2.03-1208`; Sân cầu lông 1 (`day=0`, `evening=40000`) trống ngày D1. | Đặt khung ban ngày `15:00–16:00` (`guest_count=4`). | HTTP `201`, `status = "confirmed"`, `fee_amount = 0` (60p `< 17:30`); khung `15:00–16:00` chuyển sang `booked`. | `pytest` + UI | Chưa chạy |
| **TC-03.1.1-2** | `AC-03.1.1` | Happy Path | Sân cầu lông 1 trống ngày D2; đặt khung giao giữa ngày và tối **`17:00–18:30`**. | Gửi `POST /api/bookings` với `start_time="17:00"`, `end_time="18:30"`. | HTTP `201`, **`fee_amount = 40000`** (30p trước `17:30` = `0đ` + 60p từ `17:30` = `40.000đ`), khớp đúng bảng tạm tính trên `BookingModal`. | `pytest` + UI | Chưa chạy |
| **TC-03.1.2-1** | `AC-03.1.2` | Alternative | Đã mở `BookingModal` từ ô trống trên `DayTimeline`. | Bấm nút **"Hủy"** (hoặc phím `Esc`). | Modal đóng lại, không phát sinh request `POST /api/bookings`, DB không đổi. | UI | Chưa chạy |
| **TC-03.1.2-2** | `AC-03.1.2` | Alternative | Ô `17:30–18:00` đã `booked`, cư dân bấm chọn ô trống `17:00–17:30`. | Kiểm tra các chip chọn thời lượng trên `BookingModal`. | Chỉ cho chọn `30p` (`17:00–17:30`); các chip `60p`, `90p`, `120p` bị khóa vì chạm vào ô `17:30` đã `booked`. | UI | Chưa chạy |
| **TC-03.1.3-1** | `AC-03.1.3` | Exception | Đặt ngoài giờ mở cửa (`05:30–06:30` hoặc `21:30–22:30` khi sân đóng `22:00`) hoặc giờ đã qua trong ngày. | Gửi `POST /api/bookings`. | HTTP `400`, `error.code = "BOOKING_INVALID_TIME"`, không ghi DB. | `pytest` | Chưa chạy |
| **TC-03.1.3-2** | `AC-03.1.3` | Exception | Kiểm tra biên thời lượng (`min=30`, `max=120`): gửi `15 phút` (`10:00–10:15`) và `150 phút` (`10:00–12:30`). | Gửi 2 request `POST /api/bookings`. | Cả 2 trả HTTP `400`, `error.code = "BOOKING_DURATION_OUT_OF_RANGE"`. | `pytest` | Chưa chạy |
| **TC-03.1.3-3** | `AC-03.1.3` | Exception | Kiểm tra biên số người (`max_guests=6`): gửi `guest_count = 7` (và `guest_count = 0`). | Gửi `POST /api/bookings`. | `guest_count = 7` trả HTTP `400 BOOKING_GUEST_LIMIT_EXCEEDED`; `guest_count = 0` trả `422`. | `pytest` | Chưa chạy |
| **TC-03.1.3-4** | `AC-03.1.3` | Exception | Gửi đặt chỗ cho tiện ích mở tự do `Khu Gym ngoài trời S2` (`requires_booking = 0`). | Gửi `POST /api/bookings`. | HTTP `400`, `error.code = "AMENITY_NO_BOOKING_REQUIRED"`. | `pytest` | Chưa chạy |
| **TC-03.1.3-5** | `AC-03.1.3` | Exception | Căn `S2.03-1208` đã có 1 đơn `confirmed` nhóm `sports` ngày D1; đặt tiếp 1 sân `sports` khác cùng ngày D1. | Gửi `POST /api/bookings` cho sân `sports` thứ 2. | HTTP `409`, `error.code = "BOOKING_DAILY_QUOTA_EXCEEDED"`. | `pytest` | Chưa chạy |
| **TC-03.1.3-6** | `AC-03.1.3` | Happy Path (Biên hạn mức) | Căn `S2.03-1208` đã có 1 đơn `confirmed` nhóm `sports` ngày D1; đặt thêm 1 đơn nhóm `bbq` cùng ngày D1. | Gửi `POST /api/bookings` cho `Vườn nướng BBQ` (`category="bbq"`). | HTTP `201 Created` (hợp lệ vì khác `category`); hoặc dùng căn thứ 2 `NT05-12` đặt `sports` cũng hợp lệ. | `pytest` | Chưa chạy |
| **TC-03.1.3-7** | `AC-03.1.3` | Exception | Dùng căn `S2.03-1208` (`Sapphire 2`) đặt `Bể bơi nội khu Ngọc Trai` (`zone="Ngọc Trai"`), hoặc tài khoản `bql.admin` (`manager`) gọi đặt sân. | Gửi `POST /api/bookings`. | Sai phân khu trả HTTP `403 AMENITY_ZONE_MISMATCH`; tài khoản `manager` trả HTTP `403`. | `pytest` | Chưa chạy |
| **TC-03.1.4** | `AC-03.1.4` | Timeout | Giả lập mạng đứt khi bấm **"Xác nhận đặt"** trên `BookingModal`. | Bấm **"Xác nhận đặt"**. | Mở khóa lại nút sau timeout, giữ nguyên `guest_count` & `note`, báo lỗi kết nối và nhắc kiểm tra `/my-bookings`. | UI | Chưa chạy |
| **TC-03.1.5** | `AC-03.1.5` | Conflict | Sân cầu lông 1 trống `19:00–20:30` ngày D3; `cudan.s203` đặt `19:00–20:00` và `cudan.s101` (sân `ALL` như BBQ) đặt `19:30–20:30` **cùng một thời điểm**. | Dùng `ThreadPoolExecutor(max_workers=2)` bắn đồng thời 2 request `POST /api/bookings` vào cùng tiện ích `ALL`. | Đúng **1 luồng nhận `201 Created`** và **1 luồng nhận `409 BOOKING_TIME_CONFLICT`**; truy vấn bảng `bookings` chỉ có đúng **1** bản ghi `confirmed`. | `pytest` (Concurrency) | Chưa chạy |

---

## 2. `US-03.2` — Đặt tiện ích qua form chủ động (`+ Tạo lịch đặt`)

| Mã TC | Mã AC | Loại | Dữ liệu đầu vào & Tiền điều kiện | Các bước thực hiện | Kết quả mong đợi (HTTP / DB / UI) | Cách test | Kết quả |
| :--- | :---: | :---: | :--- | :--- | :--- | :---: | :---: |
| **TC-03.2.1** | `AC-03.2.1` | Happy Path | `cudan.s203` chọn `Vườn nướng BBQ` (`flat_fee = 200000`), ngày D4, `17:00–19:00`, `guest_count = 6`. | Gửi `POST /api/bookings` từ form đặt lịch. | HTTP `201`, `fee_amount = 200000` (áp dụng `flat_fee`), `status = "confirmed"`. | `pytest` + UI | Chưa chạy |
| **TC-03.2.2** | `AC-03.2.2` | Exception | Chọn `start_time = "16:00"`, `end_time = "15:30"` (`start >= end`) hoặc `start_time == end_time`. | Gửi `POST /api/bookings`. | HTTP `400`, `error.code = "BOOKING_INVALID_TIME"`; trên UI khóa nút xác nhận kèm báo lỗi. | `pytest` + UI | Chưa chạy |
| **TC-03.2.3** | `AC-03.2.3` | Conflict | Tiện ích đã có lịch `confirmed` `15:00–16:00` ngày D4. | Gửi `POST /api/bookings` khung giao nhau `15:30–16:30`. | HTTP `409`, `error.code = "BOOKING_TIME_CONFLICT"`; UI giữ nguyên ghi chú, tô đỏ `15:00–16:00` trên Timeline và đề xuất khung giờ trống kế tiếp (`16:00–17:00`). | `pytest` + UI | Chưa chạy |
