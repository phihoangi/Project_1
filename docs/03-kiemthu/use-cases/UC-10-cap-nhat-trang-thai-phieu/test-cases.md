# Test Cases — UC-10: Cập nhật trạng thái phiếu (Ban quản lý)

- **Nguồn đặc tả:** [UC-10-cap-nhat-trang-thai-phieu/dac-ta.md](../../../01-phantich/use-cases/UC-10-cap-nhat-trang-thai-phieu/dac-ta.md)
- **Endpoint liên quan:** `PATCH /api/manager/tickets/{ticket_id}/status`
- **Quy tắc kiểm chứng:** Luồng trạng thái **1 chiều nghiêm ngặt `new → in_progress → done`**; cấm nhảy cóc `new → done`; cấm sửa phiếu đã `done`/`cancelled`; thực thi câu lệnh SQL nguyên tử `WHERE id = ? AND status = ?`.

---

## `US-10.1` — Cập nhật trạng thái, mức ưu tiên & ghi chú xử lý

| Mã TC | Mã AC | Loại | Dữ liệu đầu vào & Tiền điều kiện | Các bước thực hiện | Kết quả mong đợi (HTTP / DB / UI) | Cách test | Kết quả |
| :--- | :---: | :---: | :--- | :--- | :--- | :---: | :---: |
| **TC-10.1.1-1** | `AC-10.1.1` | Happy Path | `bql.admin` đăng nhập; phiếu `#1` đang ở trạng thái `new`. | Gửi `PATCH /api/manager/tickets/1/status` với `{"status": "in_progress", "manager_note": "Đang cử thợ điện kiểm tra"}`. | HTTP `200`, `status = "in_progress"`, lưu `manager_note`, `updated_by = bql.admin.id`; từ thời điểm này Cư dân không còn hủy được phiếu `#1`. | `pytest` + UI | Chưa chạy |
| **TC-10.1.1-2** | `AC-10.1.1` | Happy Path | Tiếp nối `TC-10.1.1-1`, phiếu `#1` đang ở `in_progress`. | Gửi `PATCH /api/manager/tickets/1/status` với `{"status": "done", "manager_note": "Đã thay đèn xong"}`. | HTTP `200`, `status = "done"`, cập nhật `manager_note` và `updated_at`; trên UI BQL khóa nút cập nhật tiếp theo. | `pytest` + UI | Chưa chạy |
| **TC-10.1.2-1** | `AC-10.1.2` | Alternative | Phiếu `#2` đang ở `new` với `priority = "normal"`. | Gửi `PATCH /api/manager/tickets/2/status` với `{"status": "in_progress", "priority": "urgent", "manager_note": "Sự cố khẩn"}`. | HTTP `200`, cập nhật đồng thời cả `status = "in_progress"` và `priority = "urgent"`. | `pytest` + UI | Chưa chạy |
| **TC-10.1.2-2** | `AC-10.1.2` | Alternative | BQL đang gõ ghi chú trong khung xử lý trên `/manager/tickets`. | Bấm **"Hủy"** (hoặc đổi sang xem phiếu khác không bấm lưu). | Không gửi request cập nhật, dữ liệu trong CSDL giữ nguyên. | UI | Chưa chạy |
| **TC-10.1.3-1** | `AC-10.1.3` | Exception | Phiếu `#3` đang ở trạng thái `new`; BQL cố chuyển **nhảy cóc** thẳng sang `"done"`. | Gửi `PATCH /api/manager/tickets/3/status` với `{"status": "done"}`. | HTTP `400`, `error.code = "TICKET_INVALID_STATUS_TRANSITION"`, DB giữ nguyên `new`. | `pytest` | Chưa chạy |
| **TC-10.1.3-2** | `AC-10.1.3` | Exception | Phiếu đã ở trạng thái kết thúc (`done` hoặc `cancelled`); BQL cố chuyển lại sang `in_progress` hoặc `done`. | Gửi `PATCH /api/manager/tickets/{id}/status`. | HTTP `409`, `error.code = "TICKET_STATUS_CONFLICT"`, DB không thay đổi. | `pytest` | Chưa chạy |
| **TC-10.1.3-3** | `AC-10.1.3` | Exception | Tài khoản cư dân `cudan.s203` (`role = resident`) cố gọi API cập nhật trạng thái phiếu. | Gửi `PATCH /api/manager/tickets/3/status` bằng JWT của `cudan.s203`. | HTTP `403 Forbidden`. | `pytest` | Chưa chạy |
| **TC-10.1.3-4** | `AC-10.1.3` | Exception | `bql.admin` cập nhật `ticket_id = 9999` không tồn tại. | Gửi `PATCH /api/manager/tickets/9999/status`. | HTTP `404`, `error.code = "TICKET_NOT_FOUND"`. | `pytest` | Chưa chạy |
| **TC-10.1.4** | `AC-10.1.4` | Timeout | Ngắt mạng trước khi BQL bấm nút lưu cập nhật. | Nhập `manager_note` rồi bấm cập nhật. | Giao diện báo lỗi kết nối, **giữ lại nguyên vẹn `manager_note` đã gõ** và nhắc tải lại danh sách. | UI | Chưa chạy |
| **TC-10.1.5** | `AC-10.1.5` | Conflict | Phiếu `#6` đang ở `new`; 2 cán bộ BQL cùng bấm tiếp nhận (hoặc Cư dân vừa bấm hủy đúng lúc BQL bấm tiếp nhận). | Chạy song song 2 request cập nhật trên cùng phiếu `#6` bằng `ThreadPoolExecutor(max_workers=2)`. | Đúng **1 luồng trả `200`** và **1 luồng trả `409 TICKET_STATUS_CONFLICT`**; UI cảnh báo trạng thái vừa thay đổi và tự làm mới danh sách + 4 thẻ `summary`. | `pytest` (Concurrency) | Chưa chạy |
