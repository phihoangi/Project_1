# Test Cases — UC-06: Gửi phiếu phản ánh / bảo hỏng

- **Nguồn đặc tả:** [UC-06-gui-phieu/dac-ta.md](../../../01-phantich/use-cases/UC-06-gui-phieu/dac-ta.md)
- **Endpoint liên quan:** `POST /api/tickets` (`multipart/form-data`), `GET /uploads/tickets/{stored_name}`
- **Quy tắc kiểm chứng:** Đính kèm tùy chọn **`0..10` tệp**; ảnh (`image/jpeg`, `image/png`, `image/webp`) **`<= 5MB`**; video (`video/mp4`, `video/webm`) **`<= 20MB`**; đổi tên lưu trữ thành `UUID` và xóa sạch tệp nếu giao dịch DB thất bại.

---

## `US-06.1` — Gửi phiếu báo hỏng / phản ánh kèm ảnh, video minh chứng

| Mã TC | Mã AC | Loại | Dữ liệu đầu vào & Tiền điều kiện | Các bước thực hiện | Kết quả mong đợi (HTTP / DB / UI) | Cách test | Kết quả |
| :--- | :---: | :---: | :--- | :--- | :--- | :---: | :---: |
| **TC-06.1.1-1** | `AC-06.1.1` | Happy Path | `cudan.s203` chọn `S2.03-1208`; đính kèm 1 ảnh `.jpg` (`2MB`) + 1 video `.mp4` (`8MB`), `category="electric"`, `priority="high"`, `description` >= 10 ký tự. | Gửi `POST /api/tickets` và truy cập `url` của 2 tệp trả về. | HTTP `201`, `status = "new"`, 2 tệp lưu trong `uploads/tickets/` dưới tên `UUID`, bảng `ticket_attachments` có 2 dòng, `GET /uploads/tickets/{stored_name}` trả `200`. | `pytest` + UI | Chưa chạy |
| **TC-06.1.1-2** | `AC-06.1.1` | Happy Path (Biên trên) | Tải lên đúng **`10` tệp** ảnh `.png` hợp lệ (`100KB`/tệp). | Gửi `POST /api/tickets`. | HTTP `201`, lưu đủ `10` bản ghi trong `ticket_attachments` và `10` tệp UUID trên đĩa. | `pytest` | Chưa chạy |
| **TC-06.1.2-1** | `AC-06.1.2` | Alternative (Biên dưới) | Không đính kèm tệp nào (`0` tệp) và không truyền `priority` (dùng mặc định). | Gửi `POST /api/tickets`. | HTTP `201`, `priority = "normal"`, `attachments = []`. | `pytest` + UI | Chưa chạy |
| **TC-06.1.2-2** | `AC-06.1.2` | Alternative | Trên `/my-tickets`, chọn 2 ảnh (1 ảnh hợp lệ, 1 ảnh chọn nhầm). | Bấm nút `×` gỡ 1 ảnh trên lưới xem trước rồi bấm **"Gửi phiếu"**. | API chỉ nhận đúng 1 ảnh còn lại (`attachment_count = 1`). | UI | Chưa chạy |
| **TC-06.1.2-3** | `AC-06.1.2` | Alternative | Đã nhập dở dữ liệu vào form tạo phiếu. | Bấm nút **"Hủy"** (hoặc phím `Esc`). | Form đóng lại, không gửi request và không lưu bản ghi vào CSDL. | UI | Chưa chạy |
| **TC-06.1.3-1** | `AC-06.1.3` | Exception | Bỏ trống `title` / `location`, hoặc `description = "Hỏng đèn"` (`8 ký tự < 10 ký tự`). | Gửi `POST /api/tickets`. | HTTP `400` / `422` báo lỗi độ dài/trường bắt buộc; không lưu phiếu vào DB. | `pytest` + UI | Chưa chạy |
| **TC-06.1.3-2** | `AC-06.1.3` | Exception | Tải lên tệp sai định dạng MIME: `malware.exe` hoặc `tailieu.pdf`. | Gửi `POST /api/tickets`. | HTTP `415`, `error.code = "ATTACHMENT_UNSUPPORTED_TYPE"`, không lưu tệp lên đĩa. | `pytest` + UI | Chưa chạy |
| **TC-06.1.3-3** | `AC-06.1.3` | Exception (Biên dung lượng) | Tải lên 1 ảnh `.jpg` nặng `5.1MB` (`> 5MB`) HOẶC 1 video `.mp4` nặng `20.1MB` (`> 20MB`). | Gửi `POST /api/tickets`. | HTTP `413`, `error.code = "ATTACHMENT_TOO_LARGE"`; nếu đi kèm tệp hợp lệ khác thì các tệp tạm cũng được dọn sạch, không tạo phiếu dở dang. | `pytest` + UI | Chưa chạy |
| **TC-06.1.3-4** | `AC-06.1.3` | Exception (Biên số lượng) | Tải lên **`11` tệp** ảnh nhỏ hợp lệ (`> 10` tệp tối đa). | Gửi `POST /api/tickets`. | HTTP `422`, `error.code = "ATTACHMENT_COUNT_EXCEEDED"`, không ghi DB và không để lại tệp rác. | `pytest` + UI | Chưa chạy |
| **TC-06.1.3-5** | `AC-06.1.3` | Exception | `cudan.s101` gửi `apartment_id = 1` (thuộc `cudan.s203`), hoặc `bql.admin` (`role = manager`) gọi `POST /api/tickets`. | Gửi `POST /api/tickets`. | HTTP `403` (`APARTMENT_ACCESS_DENIED` / `FORBIDDEN`). | `pytest` | Chưa chạy |
| **TC-06.1.4** | `AC-06.1.4` | Timeout | Ngắt mạng giữa chừng khi đang tải lên video dung lượng lớn. | Bấm **"Gửi phiếu"**. | Nút **"Gửi phiếu"** mở khóa lại, **giữ nguyên toàn bộ chữ đã nhập trên form**, báo lỗi kết nối và nhắc kiểm tra `/my-tickets` trước khi gửi lại. | UI | Chưa chạy |
| **TC-06.1.5** | `AC-06.1.5` | Conflict | Nhấp đúp liên tiếp nhiều lần vào nút **"Gửi phiếu"** khi tệp đang được tải lên. | Nhấp liên tiếp vào nút gửi trên UI. | Nút bị vô hiệu hóa ngay sau cú nhấp đầu tiên (hiển thị tiến trình `%`), chỉ tạo **đúng 1 bản ghi `tickets`** trong CSDL. | UI | Chưa chạy |
