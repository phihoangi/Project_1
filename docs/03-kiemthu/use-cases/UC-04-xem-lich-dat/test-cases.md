# Test Cases — UC-04: Xem danh sách lịch đặt

- **Nguồn đặc tả:** [UC-04-xem-lich-dat/dac-ta.md](../../../01-phantich/use-cases/UC-04-xem-lich-dat/dac-ta.md)
- **Endpoint liên quan:** `GET /api/bookings/me`

---

## `US-04.1` — Xem và lọc lịch đặt cá nhân

| Mã TC | Mã AC | Loại | Dữ liệu đầu vào & Tiền điều kiện | Các bước thực hiện | Kết quả mong đợi (HTTP / DB / UI) | Cách test | Kết quả |
| :--- | :---: | :---: | :--- | :--- | :--- | :---: | :---: |
| **TC-04.1.1-1** | `AC-04.1.1` | Happy Path | `cudan.s203` có 4 lịch trong DB: (1) `confirmed` tương lai (`now < start_at`), (2) `confirmed` đang diễn ra (`start_at <= now < end_at`), (3) `confirmed` đã qua `end_at`, (4) `cancelled`; `cudan.s101` có 1 lịch riêng. | `cudan.s203` gọi `GET /api/bookings/me` (và mở `/my-bookings`). | HTTP `200`, trả đúng **4 lịch của `cudan.s203`** (tuyệt đối không lộ lịch của `cudan.s101`); `display_status` lần lượt là `"confirmed"`, `"in_use"`, `"completed"`, `"cancelled"`; chỉ lịch (1) mới hiển thị nút **"Hủy đặt lịch"**. | `pytest` + UI | Chưa chạy |
| **TC-04.1.2-1** | `AC-04.1.2` | Alternative | Tài khoản cư dân chưa có lịch đặt nào trong CSDL. | Mở `/my-bookings` (`GET /api/bookings/me`). | HTTP `200`, `items = []`, `total = 0`; UI hiển thị Empty State kèm nút `[Đặt tiện ích ngay]` dẫn tới `/amenities`. | `pytest` + UI | Chưa chạy |
| **TC-04.1.2-2** | `AC-04.1.2` | Alternative | `cudan.s203` có lịch ở cả 2 căn `S2.03-1208` và `NT05-12`, gồm cả `confirmed` và `cancelled`. | Gọi `GET /api/bookings/me?status=cancelled` và `GET /api/bookings/me?apartment_id=<id_NT05>`. | Chỉ trả về đúng các bản ghi khớp trạng thái hoặc căn hộ được lọc. | `pytest` + UI | Chưa chạy |
| **TC-04.1.3-1** | `AC-04.1.3` | Exception | Không đính kèm JWT token hợp lệ. | Gọi `GET /api/bookings/me`. | HTTP `401`, `error.code = "AUTH_REQUIRED"`. | `pytest` | Chưa chạy |
| **TC-04.1.3-2** | `AC-04.1.3` | Exception | `cudan.s203` truyền `apartment_id = 3` (căn hộ thuộc về `cudan.s101`). | Gọi `GET /api/bookings/me?apartment_id=3`. | HTTP `403`, `error.code = "APARTMENT_ACCESS_DENIED"`. | `pytest` | Chưa chạy |
| **TC-04.1.3-3** | `AC-04.1.3` | Exception | Tài khoản `bql.admin` (`role = manager`) gọi endpoint lịch cá nhân cư dân. | Gọi `GET /api/bookings/me`. | HTTP `403 Forbidden`. | `pytest` | Chưa chạy |
| **TC-04.1.4** | `AC-04.1.4` | Timeout | Giả lập mất mạng trên trình duyệt khi mở `/my-bookings`. | Mở `/my-bookings`. | Hiển thị thông báo lỗi tải dữ liệu kèm nút **"Tải lại"**, không treo trắng trang. | UI | Chưa chạy |
| **TC-04.1.5** | `AC-04.1.5` | Conflict | *(Thao tác chỉ đọc dữ liệu — không phát sinh xung đột ghi.)* | – | – | N/A | N/A |
