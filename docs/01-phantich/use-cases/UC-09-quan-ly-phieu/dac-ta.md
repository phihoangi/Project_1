# Use Case: Quản lý phiếu phản ánh

## 1. Thông tin chung
- **Mã Use Case:** UC-09
- **Mức quan trọng:** Trung bình
- **Tác nhân:** Ban quản lý
- **Sự kiện kích hoạt:** *Ban quản lý chọn mục "Quản lý phiếu phản ánh" trên thanh điều hướng.*

## 2. Mô tả ngắn gọn
Use case mô tả sự tương tác giữa Ban quản lý và hệ thống khi muốn theo dõi toàn bộ danh sách phiếu báo hỏng/phản ánh của cư dân trên toàn khu đô thị, lọc/tìm kiếm theo trạng thái, loại, mức ưu tiên hoặc phân khu, và xem chi tiết nội dung cùng ảnh/video minh chứng để chuẩn bị xử lý.

## 3. Tiền điều kiện
- Ban quản lý đã đăng nhập vào hệ thống (`UC-01`) với vai trò `manager`.

## 4. Luồng sự kiện cơ sở
1. Ban quản lý chọn mục **"Quản lý phiếu phản ánh"** trên thanh điều hướng.
2. Hệ thống xác thực quyền `role = manager` từ `access_token` và truy vấn toàn bộ bản ghi từ bảng `tickets` kèm thông tin cư dân, căn hộ và phân khu (`zone`), sắp xếp theo mức độ ưu tiên (`Khẩn cấp` → `Cao` → `Trung bình` → `Thấp`) và thời gian tạo mới nhất.
3. Hệ thống tính tổng số lượng phiếu theo từng trạng thái (`Mới tạo`, `Đang xử lý`, `Hoàn thành`, `Đã hủy`) và gán cờ `can_update = true` cho các phiếu còn có thể xử lý (`status` là `new` hoặc `in_progress`).
4. Hệ thống hiển thị thanh thống kê nhanh theo trạng thái và bảng danh sách phiếu toàn khu gồm mã `TK-xxxx`, cư dân, căn hộ/phân khu, loại, mức ưu tiên, vị trí, trạng thái và nút **"Cập nhật"** *(với dòng có `can_update = true`)*.

## 5. Các luồng con
- **S-1: Lọc và tìm kiếm phiếu toàn khu**
  1. Ban quản lý nhập từ khóa `keyword` (mã phiếu `TK-xxxx`, mã căn hộ, vị trí) và/hoặc chọn bộ lọc `status`, `category`, `priority`, `zone`.
  2. Hệ thống truy vấn lại danh sách phiếu khớp điều kiện và cập nhật bảng hiển thị.
- **S-2: Xem chi tiết một phiếu phản ánh**
  1. Ban quản lý bấm vào một dòng phiếu trong bảng.
  2. Hệ thống hiển thị đầy đủ thông tin phiếu: mã `TK-xxxx`, họ tên & email cư dân, mã căn hộ & phân khu, loại, mức ưu tiên, vị trí, mô tả đầy đủ, **ảnh xem trước / trình phát video đính kèm (`attachments`)**, trạng thái hiện tại, ghi chú BQL (`manager_note`) hoặc lý do cư dân hủy (`cancel_reason` nếu `status = cancelled`).

## 6. Luồng sự kiện thay thế / ngoại lệ

| STT | Vị trí | Điều kiện | Hành động | Vị trí quay lại |
|---|---|---|---|---|
| 1 | Ở bước 4 | Nếu hệ thống chưa có phiếu phản ánh nào trong CSDL | Hệ thống hiển thị số lượng bằng `0` và thông báo *"Hiện chưa có phiếu phản ánh/bảo hỏng nào từ cư dân"*. | Kết thúc UC |
| 2 | Sau bước 4 | Nếu BQL nhập từ khóa tìm kiếm hoặc chọn bộ lọc | Hệ thống thực hiện luồng con **S-1 (Lọc và tìm kiếm phiếu toàn khu)** *(nếu không có kết quả thì báo "Không tìm thấy phiếu phù hợp" kèm nút xóa bộ lọc)*. | Quay lại bước 4 |
| 3 | Sau bước 4 | Nếu BQL bấm vào một dòng phiếu để xem đầy đủ mô tả và ảnh/video | Hệ thống thực hiện luồng con **S-2 (Xem chi tiết một phiếu phản ánh)**. | Quay lại bước 4 |
| 4 | Sau bước 4 *(hoặc trong S-2)* | Nếu BQL bấm nút **"Cập nhật"** trên phiếu có `can_update = true` (`new` hoặc `in_progress`) | Hệ thống mở rộng sang **`UC-10: Cập nhật trạng thái phiếu`** (`<<extend>>`). | Chuyển sang UC-10 |
| 5 | Ở bước 2 *(hoặc S-2)* | Nếu phiên hết hạn (`401`), hoặc tài khoản vai trò `resident` cố gọi trực tiếp API quản lý phiếu của BQL (`403`), hoặc `ticket_id` không tồn tại (`404`) | Trả HTTP `401` (về `UC-01`), HTTP `403 Forbidden` (*"Chỉ Ban quản lý mới có quyền truy cập"*), hoặc HTTP `404`. | Kết thúc UC |
| 6 | Ở bước 2 | Nếu mất kết nối hoặc máy chủ không phản hồi quá thời gian chờ (Timeout) | Hệ thống báo *"Không thể tải danh sách phiếu, vui lòng thử lại"* kèm nút **"Tải lại"**. | Kết thúc UC |

## 7. Dữ liệu đầu vào (Input)

| STT | Trường dữ liệu | Mô tả | Bắt buộc | Điều kiện hợp lệ | Ví dụ |
|---|---|---|---|---|---|
| 1 | `keyword` | Tìm theo mã phiếu, mã căn hộ hoặc vị trí | Không | Chuỗi ≤ 100 ký tự | `TK-0015` hoặc `S2.03` |
| 2 | `status` | Lọc theo trạng thái phiếu | Không | Thuộc `{all, new, in_progress, done, cancelled}` | `new` |
| 3 | `category` | Lọc theo nhóm phản ánh | Không | Thuộc `{maintenance, cleaning, security, feedback}` | `maintenance` |
| 4 | `priority` | Lọc theo mức độ ưu tiên | Không | Thuộc `{low, medium, high, urgent}` | `urgent` |
| 5 | `zone` | Lọc theo phân khu căn hộ gửi phiếu | Không | Thuộc `{sapphire, ruby, metropolitan, ngoc_trai}` | `sapphire` |
| 6 | `ticket_id` | ID phiếu cần xem chi tiết *(khi chạy `S-2`)* | Có *(ở S-2)* | Số nguyên dương, tồn tại trong bảng `tickets` | `15` |

## 8. Dữ liệu đầu ra (Output)

| STT | Trường dữ liệu | Mô tả | Định dạng hiển thị | Ví dụ |
|---|---|---|---|---|
| 1 | `summary_counts` | Tổng số phiếu theo từng trạng thái | 4 thẻ đếm nhanh trên đầu trang `{ new, in_progress, done, cancelled }` | `Mới tạo: 5 · Đang xử lý: 3` |
| 2 | `code`, `resident_name`, `apartment_code`, `zone` | Thông tin định danh phiếu & cư dân gửi | Dòng trong bảng quản lý | `TK-0015` · `Nguyễn Văn An` · `S2.03-1208 (Sapphire)` |
| 3 | `category`, `priority`, `location` | Loại sự cố, mức ưu tiên & vị trí | Nhãn màu + văn bản | `Bảo trì` · `Cao` · `Sân bóng rổ 1` |
| 4 | `description`, `attachments` | Mô tả chi tiết & ảnh/video minh chứng *(ở S-2)* | Văn bản + ảnh xem trước / trình phát video | `Đèn pha góc phải...` + 2 tệp |
| 5 | `status`, `manager_note`, `cancel_reason` | Trạng thái hiện tại, ghi chú BQL hoặc lý do hủy | Nhãn trạng thái + đoạn ghi chú | `Mới tạo` |
| 6 | `can_update` | Cho phép BQL cập nhật trạng thái hay không | `true` / `false` (`true` khi `new` hoặc `in_progress`) | `true` |

## 9. Hậu điều kiện
- Không có thay đổi dữ liệu nào trong cơ sở dữ liệu (ca sử dụng chỉ đọc — Read-only).

## 10. User Story và Acceptance Criteria

### 10.1. User Story Backlog
| ID | Actor | User Story | Business Value | Assumption/Open Question |
|---|---|---|---|---|
| **US-09.1** | Ban quản lý | Là Ban quản lý, tôi muốn xem tập trung, lọc và mở chi tiết toàn bộ phiếu phản ánh của cư dân kèm ảnh/video minh chứng, để dễ dàng nắm bắt sự cố tồn đọng và ưu tiên xử lý kịp thời. | **Trung bình** — Tập trung hóa công tác vận hành của BQL, tránh bỏ sót sự cố khẩn cấp và làm nền cho `UC-10`. | Giả định mọi tài khoản có vai trò `manager` đều được xem phiếu toàn bộ các phân khu trong Ocean Park 1. |

---

### 10.2. Acceptance Criteria

#### User Story ID: `US-09.1`
| AC ID | Loại tình huống | Given | When | Then |
|---|---|---|---|---|
| **AC-09.1.1** | Happy Path | BQL đã đăng nhập; CSDL có phiếu từ nhiều cư dân và nhiều phân khu với các trạng thái khác nhau (trong đó có phiếu `TK-0015` có ảnh đính kèm). | BQL mở mục **"Quản lý phiếu phản ánh"** và bấm xem chi tiết `TK-0015`. | Hệ thống trả HTTP `200`, hiển thị đúng số đếm `summary_counts`, liệt kê đầy đủ phiếu toàn khu theo thứ tự ưu tiên; phiếu `new`/`in_progress` có `can_update = true`, phiếu `done`/`cancelled` có `can_update = false`; màn hình chi tiết hiển thị đầy đủ mô tả và xem được ảnh/video đính kèm. |
| **AC-09.1.2** | Alternative | BQL đang ở màn hình Quản lý phiếu. | BQL lọc kết hợp `status = new` + `priority = urgent` + `zone = sapphire`, hoặc tìm kiếm `keyword = "TK-0015"`, hoặc hệ thống chưa có phiếu nào khớp. | Chỉ hiển thị đúng các phiếu khớp tất cả điều kiện lọc; nếu rỗng thì báo *"Không tìm thấy phiếu phù hợp"* kèm nút xóa bộ lọc. |
| **AC-09.1.3** | Exception | Tài khoản Cư dân (`role = resident`) cố gọi trực tiếp API `GET /api/tickets` của BQL, HOẶC BQL gọi `ticket_id` không tồn tại. | Gửi yêu cầu tới Backend. | Cư dân bị từ chối với HTTP `403 Forbidden`; `ticket_id` không tồn tại trả HTTP `404 Not Found`. |
| **AC-09.1.4** | Timeout | Máy chủ hoặc CSDL không phản hồi quá thời gian chờ. | BQL mở trang hoặc đổi bộ lọc. | Giao diện hiển thị thông báo lỗi tải dữ liệu kèm nút **"Tải lại"**, không treo trang. |
| **AC-09.1.5** | Conflict | *(Không áp dụng — thao tác chỉ đọc dữ liệu; nếu cư dân vừa hủy 1 phiếu ở `UC-08`, khi BQL tải lại danh sách sẽ thấy đúng trạng thái `Đã hủy` và `can_update = false`.)* | – | – |

## 11. Các sơ đồ phân tích của Use Case
- Sơ đồ tuần tự mức hệ thống (SSD): `01-ssd.drawio.png`
- Sơ đồ lớp: `02-class.drawio.png`
- Sơ đồ đối tượng: `03-object.drawio.png`
- Sơ đồ tuần tự mức nghiệp vụ: `04-seq-business.drawio.png`
- Sơ đồ giao tiếp mức nghiệp vụ: `05-comm-business.drawio.png`