# Test Cases — UC-02: Tra cứu tiện ích & lịch trống

- **Nguồn đặc tả:** [UC-02-tra-cuu-tien-ich/dac-ta.md](../../../01-phantich/use-cases/UC-02-tra-cuu-tien-ich/dac-ta.md)
- **Endpoint liên quan:** `GET /api/amenities`, `GET /api/amenities/{amenity_id}/slots`

---

## 1. `US-02.1` — Xem và lọc danh sách tiện ích

| Mã TC | Mã AC | Loại | Dữ liệu đầu vào & Tiền điều kiện | Các bước thực hiện | Kết quả mong đợi (HTTP / DB / UI) | Cách test | Kết quả |
| :--- | :---: | :---: | :--- | :--- | :--- | :---: | :---: |
| **TC-02.1.1** | `AC-02.1.1` | Happy Path | Đã đăng nhập; CSDL có tiện ích ở `Sapphire 2`, `Ngọc Trai`, `ALL` và 1 tiện ích bảo trì (`is_active = 0`). | Gọi `GET /api/amenities?zone=Sapphire%202&category=sports`. | HTTP `200`, chỉ trả các tiện ích `is_active = 1` thuộc nhóm `sports` có `zone IN ('Sapphire 2', 'ALL')`, đầy đủ giờ mở cửa, biểu phí ngày/tối và `requires_booking`; không trả tiện ích `is_active = 0` hoặc của `Ngọc Trai`. | `pytest` + UI | Chưa chạy |
| **TC-02.1.2** | `AC-02.1.2` | Alternative | Đã đăng nhập; truyền `keyword = "bóng chuyền bãi biển"` không khớp bản ghi nào. | Gọi `GET /api/amenities?keyword=bóng%20chuyền%20bãi%20biển`. | HTTP `200`, `items = []`, `total = 0`; giao diện hiển thị *"Không tìm thấy tiện ích phù hợp"* kèm nút `[Xóa bộ lọc]`. | `pytest` + UI | Chưa chạy |
| **TC-02.1.3-1** | `AC-02.1.3` | Exception | Không gửi header `Authorization`. | Gọi `GET /api/amenities`. | HTTP `401`, `error.code = "AUTH_REQUIRED"`. | `pytest` | Chưa chạy |
| **TC-02.1.3-2** | `AC-02.1.3` | Exception | Đã đăng nhập, truyền tham số sai miền giá trị `category = "bowling"`. | Gọi `GET /api/amenities?category=bowling`. | HTTP `400` / `422` báo danh mục lọc không hợp lệ. | `pytest` | Chưa chạy |
| **TC-02.1.4** | `AC-02.1.4` | Timeout | Bật Offline trong DevTools khi mở `/amenities`. | Tải trang `/amenities`. | Hiển thị khung báo lỗi tải dữ liệu kèm nút **"Thử lại"**, không treo trắng màn hình. | UI | Chưa chạy |
| **TC-02.1.5** | `AC-02.1.5` | Conflict | *(Thao tác chỉ đọc dữ liệu — không phát sinh xung đột ghi.)* | – | – | N/A | N/A |

---

## 2. `US-02.2` — Kiểm tra khung giờ trống theo ngày (`DayTimeline`)

| Mã TC | Mã AC | Loại | Dữ liệu đầu vào & Tiền điều kiện | Các bước thực hiện | Kết quả mong đợi (HTTP / DB / UI) | Cách test | Kết quả |
| :--- | :---: | :---: | :--- | :--- | :--- | :---: | :---: |
| **TC-02.2.1** | `AC-02.2.1` | Happy Path | Sân cầu lông 1 (`open=06:00`, `close=22:00`, `slot_step_min=30`); ngày mai có 1 lịch `confirmed` `19:00–20:00` và 1 lịch `cancelled` `18:00–19:00`. | Gọi `GET /api/amenities/1/slots?date=<ngày mai>`. | HTTP `200`, `slots[]` có 32 ô 30 phút: `19:00–19:30` & `19:30–20:00` mang `status = "booked"`, còn `18:00–18:30`, `18:30–19:00` (đơn đã hủy) và các ô khác mang `status = "available"`. | `pytest` | Chưa chạy |
| **TC-02.2.2-1** | `AC-02.2.2` | Alternative | Tiện ích `Khu Gym ngoài trời S2` có `requires_booking = false`. | Chọn tiện ích này trên `/amenities`. | Hiện badge *"Mở tự do — Không cần đặt chỗ"*, ẩn nút mở `BookingModal`. | `pytest` + UI | Chưa chạy |
| **TC-02.2.2-2** | `AC-02.2.2` | Alternative | `cudan.s203` đang chọn căn `S2.03-1208` (`Sapphire 2`) và xem thông tin `Bể bơi nội khu Ngọc Trai` (`zone = "Ngọc Trai"`). | Xem chi tiết tiện ích trên UI. | Hiển thị cảnh báo khác phân khu và khóa nút đặt chỗ (chỉ khi đổi `ApartmentSwitcher` sang `NT05-12` mới mở khóa). | UI | Chưa chạy |
| **TC-02.2.3-1** | `AC-02.2.3` | Exception | Truyền `date = "2020-01-01"` (ngày trong quá khứ) hoặc sai định dạng `"05-12-2026"`. | Gọi `GET /api/amenities/1/slots?date=...`. | Ngày quá khứ trả HTTP `400`; sai định dạng trả HTTP `422`. | `pytest` | Chưa chạy |
| **TC-02.2.3-2** | `AC-02.2.3` | Exception | Truyền `amenity_id = 9999` không tồn tại. | Gọi `GET /api/amenities/9999/slots?date=<ngày mai>`. | HTTP `404`, `error.code = "AMENITY_NOT_FOUND"`. | `pytest` | Chưa chạy |
| **TC-02.2.4** | `AC-02.2.4` | Timeout | Ngắt mạng sau khi đã tải danh sách tiện ích, rồi bấm đổi sang ngày khác trên thanh 7 ngày. | Bấm chọn ngày mới trên `DayTimeline`. | Hiện thông báo mất kết nối và nút tải lại lưới khung giờ, giữ nguyên danh sách tiện ích bên trái. | UI | Chưa chạy |
| **TC-02.2.5** | `AC-02.2.5` | Conflict | Tab 1 đang hiển thị ô `19:00–20:00` là `available`; Tab 2 vừa đặt thành công `19:00–20:00`. | Ở Tab 1 tải lại `slots` (hoặc bấm đặt `19:00–20:00`). | Khi tải lại hiển thị đúng `booked` (icon `🔒`); nếu lỡ bấm đặt thì nhận `409` và `DayTimeline` tự cập nhật sang `booked`. | `pytest` + UI | Chưa chạy |
