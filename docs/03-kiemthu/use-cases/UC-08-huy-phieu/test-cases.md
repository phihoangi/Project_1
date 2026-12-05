# Test Cases — UC-08: Hủy phiếu

- **Nguồn đặc tả:** [UC-08-huy-phieu/dac-ta.md](../../../01-phantich/use-cases/UC-08-huy-phieu/dac-ta.md)
- **Endpoint liên quan:** `PATCH /api/tickets/{ticket_id}/cancel`
- **Quy tắc kiểm chứng:** Chỉ chủ phiếu được hủy mềm (`status = 'cancelled'`) khi phiếu đang ở `status == 'new'`; hỗ trợ trường tùy chọn `cancel_reason` (`0..250` ký tự) theo đúng `AC-08.1.1`..`AC-08.1.3`; cập nhật nguyên tử `WHERE id = ? AND status = 'new'`.

---

## `US-08.1` — Cư dân hủy phiếu phản ánh khi BQL chưa tiếp nhận

| Mã TC | Mã AC | Loại | Dữ liệu đầu vào & Tiền điều kiện | Các bước thực hiện | Kết quả mong đợi (HTTP / DB / UI) | Cách test | Kết quả |
| :--- | :---: | :---: | :--- | :--- | :--- | :---: | :---: |
| **TC-08.1.1** | `AC-08.1.1` | Happy Path | `cudan.s203` có phiếu `#1` đang ở trạng thái `new`. | Gửi `PATCH /api/tickets/1/cancel` với body `{"cancel_reason": "Gửi nhầm vị trí"}` (và thao tác trên `/my-tickets`). | HTTP `200`, `status = "cancelled"` (hủy mềm, bản ghi vẫn còn trong DB để truy vết), lưu lý do hủy & `updated_at`; UI đổi badge sang **`Đã hủy`** và ẩn nút Hủy. | `pytest` + UI | Chưa chạy |
| **TC-08.1.2-1** | `AC-08.1.2` | Alternative | `cudan.s203` có phiếu `#2` ở trạng thái `new`; không nhập `cancel_reason` (body rỗng `{}`). | Gửi `PATCH /api/tickets/2/cancel` với `{}`. | HTTP `200`, hủy thành công bình thường với `status = "cancelled"`. | `pytest` + UI | Chưa chạy |
| **TC-08.1.2-2** | `AC-08.1.2` | Alternative | Đã mở hộp thoại xác nhận hủy phiếu trên `/my-tickets`. | Bấm **"Giữ lại phiếu"** (hoặc phím `Esc`). | Đóng hộp thoại, không gọi API, phiếu giữ nguyên `status = "new"`. | UI | Chưa chạy |
| **TC-08.1.3-1** | `AC-08.1.3` | Exception | `cudan.s203` cố hủy phiếu `#3` thuộc về `cudan.s101`. | Gửi `PATCH /api/tickets/3/cancel`. | HTTP `403`, `error.code = "TICKET_ACCESS_DENIED"`, DB giữ nguyên `new`. | `pytest` | Chưa chạy |
| **TC-08.1.3-2** | `AC-08.1.3` | Exception | Truyền `ticket_id = 9999` không tồn tại. | Gửi `PATCH /api/tickets/9999/cancel`. | HTTP `404`, `error.code = "TICKET_NOT_FOUND"`. | `pytest` | Chưa chạy |
| **TC-08.1.3-3** | `AC-08.1.3` | Exception (Biên độ dài) | Truyền `cancel_reason` dài **`251` ký tự** (`> 250` ký tự tối đa). | Gửi `PATCH /api/tickets/1/cancel` với chuỗi 251 ký tự. | HTTP `400` / `422` từ chối yêu cầu, phiếu giữ nguyên `new`. | `pytest` | Chưa chạy |
| **TC-08.1.4** | `AC-08.1.4` | Timeout | Ngắt mạng khi bấm **"Xác nhận hủy"** trên hộp thoại. | Bấm **"Xác nhận hủy"**. | Hiện thông báo lỗi kết nối và hướng dẫn tải lại `/my-tickets` để kiểm tra trạng thái thực tế. | UI | Chưa chạy |
| **TC-08.1.5-1** | `AC-08.1.5` | Conflict | Phiếu đã được BQL chuyển sang `in_progress` (hoặc `done` / đã `cancelled` trước đó). | `cudan.s203` gọi `PATCH /api/tickets/{id}/cancel`. | HTTP `409`, `error.code = "TICKET_CANCEL_CONFLICT"`, không cho phép hủy khi BQL đã tiếp nhận. | `pytest` + UI | Chưa chạy |
| **TC-08.1.5-2** | `AC-08.1.5` | Conflict (Đa luồng) | Phiếu `#5` đang ở `new`; Cư dân bấm hủy **cùng thời điểm** BQL bấm chuyển sang `in_progress`. | Dùng `ThreadPoolExecutor(max_workers=2)` chạy song song `PATCH /tickets/5/cancel` và `PATCH /manager/tickets/5/status`. | Đúng **1 luồng trả `200`** và **1 luồng trả `409`**; trạng thái cuối cùng trong DB nhất quán tuyệt đối, không bị ghi đè chéo. | `pytest` (Concurrency) | Chưa chạy |
