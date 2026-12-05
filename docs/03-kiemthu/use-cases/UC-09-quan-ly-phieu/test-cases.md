# Test Cases — UC-09: Quản lý phiếu phản ánh (Ban quản lý)

- **Nguồn đặc tả:** [UC-09-quan-ly-phieu/dac-ta.md](../../../01-phantich/use-cases/UC-09-quan-ly-phieu/dac-ta.md)
- **Endpoint liên quan:** `GET /api/manager/tickets`, `GET /api/tickets/{ticket_id}`

---

## `US-09.1` — BQL xem tập trung, lọc và xem chi tiết toàn bộ phiếu

| Mã TC | Mã AC | Loại | Dữ liệu đầu vào & Tiền điều kiện | Các bước thực hiện | Kết quả mong đợi (HTTP / DB / UI) | Cách test | Kết quả |
| :--- | :---: | :---: | :--- | :--- | :--- | :---: | :---: |
| **TC-09.1.1** | `AC-09.1.1` | Happy Path | `bql.admin` đăng nhập; CSDL có 4 phiếu thuộc nhiều cư dân & phân khu ở đủ 4 trạng thái (`new`, `in_progress`, `done`, `cancelled`), có phiếu kèm ảnh & video. | Gọi `GET /api/manager/tickets` và `GET /api/tickets/{id}` (và mở `/manager/tickets`). | HTTP `200`, đối tượng `summary` trả đúng số đếm từng trạng thái; ưu tiên phiếu `urgent`/`high` chưa xong lên trên; khung chi tiết xem được ảnh/video đính kèm; chỉ bật nút cập nhật cho `new` và `in_progress`. | `pytest` + UI | Chưa chạy |
| **TC-09.1.2-1** | `AC-09.1.2` | Alternative | Lọc kết hợp nhiều điều kiện trên API BQL. | Gọi `GET /api/manager/tickets?status=new&category=electric&zone=Sapphire%202`. | HTTP `200`, mọi bản ghi trong `items[]` đều thỏa mãn đồng thời cả 3 điều kiện lọc; `summary` toàn khu vẫn giữ số thống kê chuẩn. | `pytest` + UI | Chưa chạy |
| **TC-09.1.2-2** | `AC-09.1.2` | Alternative | Tìm kiếm theo từ khóa `keyword` (tiêu đề, vị trí hoặc mã căn hộ `"S2.03-1208"`), hoặc bấm thẻ KPI trên UI. | Gọi `GET /api/manager/tickets?keyword=S2.03-1208` và bấm thẻ KPI `Mới tạo` trên `/manager/tickets`. | Danh sách lọc chính xác các phiếu liên quan mà không phải tải lại toàn trang. | `pytest` + UI | Chưa chạy |
| **TC-09.1.2-3** | `AC-09.1.2` | Alternative | Nhập `keyword = "khong_ton_tai_xyz"`. | Gọi `GET /api/manager/tickets?keyword=khong_ton_tai_xyz`. | HTTP `200`, `items = []`, `total = 0`; UI hiện *"Không tìm thấy phiếu phù hợp"* kèm nút xóa bộ lọc. | `pytest` + UI | Chưa chạy |
| **TC-09.1.3-1** | `AC-09.1.3` | Exception | Tài khoản cư dân `cudan.s203` (`role = resident`) gọi API quản lý của BQL. | Gửi `GET /api/manager/tickets` bằng JWT của `cudan.s203`. | HTTP `403 Forbidden`. | `pytest` | Chưa chạy |
| **TC-09.1.3-2** | `AC-09.1.3` | Exception | `bql.admin` gọi xem chi tiết `ticket_id = 9999` không tồn tại. | Gửi `GET /api/tickets/9999`. | HTTP `404`, `error.code = "TICKET_NOT_FOUND"`. | `pytest` | Chưa chạy |
| **TC-09.1.4** | `AC-09.1.4` | Timeout | Ngắt mạng khi BQL mở trang hoặc đổi bộ lọc. | Mở `/manager/tickets` khi Offline. | Hiển thị thông báo lỗi tải dữ liệu kèm nút **"Tải lại"**, không treo trang. | UI | Chưa chạy |
| **TC-09.1.5** | `AC-09.1.5` | Conflict | Cư dân vừa hủy 1 phiếu `new` ở `UC-08`. | `bql.admin` tải lại `GET /api/manager/tickets`. | Phiếu chuyển sang `cancelled`, `summary.cancelled` tăng 1, `summary.new` giảm 1 và nút cập nhật trên phiếu đó bị khóa. | `pytest` + UI | Chưa chạy |
