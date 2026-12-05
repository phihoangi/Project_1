# Test Cases — UC-07: Xem danh sách phiếu

- **Nguồn đặc tả:** [UC-07-xem-phieu/dac-ta.md](../../../01-phantich/use-cases/UC-07-xem-phieu/dac-ta.md)
- **Endpoint liên quan:** `GET /api/tickets/me`, `GET /api/tickets/{ticket_id}`

---

## `US-07.1` — Xem danh sách, lọc và mở chi tiết phiếu cá nhân

| Mã TC | Mã AC | Loại | Dữ liệu đầu vào & Tiền điều kiện | Các bước thực hiện | Kết quả mong đợi (HTTP / DB / UI) | Cách test | Kết quả |
| :--- | :---: | :---: | :--- | :--- | :--- | :---: | :---: |
| **TC-07.1.1-1** | `AC-07.1.1` | Happy Path | `cudan.s203` có 2 phiếu (`#1` trạng thái `new` có 1 ảnh; `#2` trạng thái `in_progress` có `manager_note`); `cudan.s101` có 1 phiếu `#3`. | `cudan.s203` gọi `GET /api/tickets/me`. | HTTP `200`, trả đúng **2 phiếu của `cudan.s203`** (không lộ phiếu `#3` của `cudan.s101`). | `pytest` + UI | Chưa chạy |
| **TC-07.1.1-2** | `AC-07.1.1` | Happy Path | Tiếp nối `TC-07.1.1-1`, mở chi tiết từng phiếu `#1` và `#2`. | Gọi `GET /api/tickets/1` và `GET /api/tickets/2` (và mở Drawer chi tiết trên `/my-tickets`). | HTTP `200`; phiếu `#1` hiển thị ảnh Lightbox và bật nút **"Hủy phiếu"**; phiếu `#2` hiển thị `manager_note`, thanh tiến trình ở bước `Đang xử lý` và ẩn nút **"Hủy phiếu"**. | `pytest` + UI | Chưa chạy |
| **TC-07.1.2-1** | `AC-07.1.2` | Alternative | Tài khoản cư dân chưa từng gửi phiếu phản ánh nào. | Mở `/my-tickets` (`GET /api/tickets/me`). | HTTP `200`, `items = []`; UI hiển thị Empty State kèm nút `+ Gửi phản ánh mới`. | `pytest` + UI | Chưa chạy |
| **TC-07.1.2-2** | `AC-07.1.2` | Alternative | `cudan.s203` có các phiếu ở trạng thái `new`, `in_progress`, `done`. | Gọi `GET /api/tickets/me?status=done`. | HTTP `200`, mọi phần tử trả về đều có `status == "done"`. | `pytest` + UI | Chưa chạy |
| **TC-07.1.3-1** | `AC-07.1.3` | Exception | Không gửi JWT token hợp lệ. | Gọi `GET /api/tickets/me` và `GET /api/tickets/1`. | HTTP `401`, `error.code = "AUTH_REQUIRED"`. | `pytest` | Chưa chạy |
| **TC-07.1.3-2** | `AC-07.1.3` | Exception | `cudan.s203` gọi trực tiếp `GET /api/tickets/3` (phiếu thuộc về `cudan.s101`). | Gửi `GET /api/tickets/3`. | HTTP `403`, `error.code = "TICKET_ACCESS_DENIED"` (không lộ mô tả hay đường dẫn ảnh/video). | `pytest` | Chưa chạy |
| **TC-07.1.4** | `AC-07.1.4` | Timeout | Giả lập mất mạng khi mở `/my-tickets`. | Tải trang `/my-tickets`. | Hiển thị thông báo lỗi tải dữ liệu kèm nút **"Tải lại"**, không treo trắng trang. *(Lưu ý `AC-07.1.5`: thao tác chỉ đọc nên không phát sinh xung đột ghi).* | UI | Chưa chạy |
