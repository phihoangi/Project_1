# Test Cases — UC-05: Hủy đặt lịch

- **Nguồn đặc tả:** [UC-05-huy-lich-dat/dac-ta.md](../../../01-phantich/use-cases/UC-05-huy-lich-dat/dac-ta.md)
- **Endpoint liên quan:** `PATCH /api/bookings/{booking_id}/cancel`
- **Quy tắc kiểm chứng:** Chỉ cho phép chủ sở hữu hủy khi `status == 'confirmed'` **và trước thời điểm bắt đầu (`now < start_at`)**; sau khi hủy phải giải phóng cả khung giờ lẫn hạn mức ngày của nhóm tiện ích đó.

---

## `US-05.1` — Hủy lịch đặt sắp tới của bản thân

| Mã TC | Mã AC | Loại | Dữ liệu đầu vào & Tiền điều kiện | Các bước thực hiện | Kết quả mong đợi (HTTP / DB / UI) | Cách test | Kết quả |
| :--- | :---: | :---: | :--- | :--- | :--- | :---: | :---: |
| **TC-05.1.1** | `AC-05.1.1` | Happy Path | `cudan.s203` có lịch `confirmed` sân cầu lông lúc `19:00–20:00` ngày mai (`now < start_at`). | 1. Gọi `PATCH /api/bookings/{id}/cancel`.<br>2. Gọi `GET /api/amenities/1/slots?date=<ngày mai>`.<br>3. Đặt lại 1 ca cầu lông khác cùng ngày mai cho cùng căn hộ. | Bước 1 trả HTTP `200`, `status = "cancelled"`; Bước 2 ô `19:00–20:00` trở về `"available"`; Bước 3 trả HTTP `201` (xác nhận hạn mức ngày của nhóm `sports` đã được giải phóng). | `pytest` + UI | Chưa chạy |
| **TC-05.1.2** | `AC-05.1.2` | Alternative | Hộp xác nhận hủy đang mở trên `/my-bookings`. | Bấm **"Giữ lại lịch"** (hoặc phím `Esc`). | Đóng hộp thoại, không gọi API, lịch vẫn giữ `status = "confirmed"`. | UI | Chưa chạy |
| **TC-05.1.3-1** | `AC-05.1.3` | Exception | `cudan.s203` cố hủy `booking_id` thuộc về `cudan.s101`. | Gửi `PATCH /api/bookings/{id_cua_s101}/cancel`. | HTTP `403`, `error.code = "BOOKING_ACCESS_DENIED"`, bản ghi trong DB giữ nguyên `confirmed`. | `pytest` | Chưa chạy |
| **TC-05.1.3-2** | `AC-05.1.3` | Exception | `cudan.s203` cố hủy lịch của mình nhưng đã tới hoặc quá giờ bắt đầu (`now >= start_at`, đang `in_use` hoặc `completed`). | Gửi `PATCH /api/bookings/{id}/cancel`. | HTTP `400` (`BOOKING_INVALID_TIME` / `BOOKING_ALREADY_COMPLETED`), không cho hủy khi đã bắt đầu sử dụng. | `pytest` | Chưa chạy |
| **TC-05.1.3-3** | `AC-05.1.3` | Exception | `booking_id = 9999` không tồn tại trong CSDL. | Gửi `PATCH /api/bookings/9999/cancel`. | HTTP `404`, `error.code = "BOOKING_NOT_FOUND"`. | `pytest` | Chưa chạy |
| **TC-05.1.4** | `AC-05.1.4` | Timeout | Ngắt mạng khi bấm **"Xác nhận hủy"** trên giao diện. | Bấm **"Xác nhận hủy"**. | Hiện thông báo lỗi kết nối và nhắc tải lại `/my-bookings` để kiểm tra trạng thái thực tế. | UI | Chưa chạy |
| **TC-05.1.5** | `AC-05.1.5` | Conflict | Lịch đặt đang `confirmed`; gửi đồng thời 2 yêu cầu hủy (2 tab / bấm đúp). | Dùng `ThreadPoolExecutor(max_workers=2)` gửi song song 2 request `PATCH /api/bookings/{id}/cancel`. | Đúng **1 luồng trả HTTP `200`** và **1 luồng trả HTTP `409 BOOKING_ALREADY_CANCELLED`**; `updated_at` của lần hủy đầu tiên không bị ghi đè. | `pytest` (Concurrency) | Chưa chạy |
