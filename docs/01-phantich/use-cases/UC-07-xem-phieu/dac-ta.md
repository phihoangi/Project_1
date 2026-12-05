# Use Case: Xem danh sách phiếu

## 1. Thông tin chung
- **Mã Use Case:** UC-07
- **Mức quan trọng:** Trung bình
- **Tác nhân:** Cư dân 
- **Sự kiện kích hoạt:** *Cư dân chọn mục "Phiếu của tôi" trên thanh điều hướng.*

## 2. Mô tả ngắn gọn
Use case mô tả sự tương tác giữa Cư dân và hệ thống khi muốn xem danh sách các phiếu phản ánh/bảo hỏng do chính mình đã gửi, lọc theo trạng thái hoặc căn hộ, và xem chi tiết nội dung, ảnh/video minh chứng cũng như ghi chú xử lý từ Ban quản lý.

## 3. Tiền điều kiện
- Cư dân đã đăng nhập vào hệ thống (`UC-01`) với vai trò `resident`.

## 4. Luồng sự kiện cơ sở 
1. Cư dân chọn mục **"Phiếu của tôi"** trên thanh điều hướng.
2. Hệ thống lấy `user_id` từ phiên đăng nhập (`access_token`) và truy vấn toàn bộ bản ghi trong bảng `tickets` thuộc về Cư dân đó, sắp xếp theo thời gian tạo mới nhất lên trên.
3. Hệ thống gán cờ `can_cancel = true` cho các phiếu đang ở trạng thái **`Mới tạo (new)`** *(và `false` với các trạng thái `Đang xử lý`, `Hoàn thành`, `Đã hủy`)*.
4. Hệ thống hiển thị danh sách phiếu gồm mã phiếu (`TK-xxxx`), loại phản ánh, vị trí, căn hộ, mức ưu tiên, trạng thái hiện tại, thời điểm tạo và nút **"Hủy phiếu"** *(chỉ hiện khi `can_cancel = true`)*.

## 5. Các luồng con
- **S-1: Lọc danh sách phiếu**
  1. Cư dân chọn bộ lọc theo `status_filter` (`Tất cả`, `Mới tạo`, `Đang xử lý`, `Hoàn thành`, `Đã hủy`), `category` và/hoặc `apartment_id` *(nếu Cư dân sở hữu nhiều căn hộ)*.
  2. Hệ thống lọc lại danh sách phiếu khớp điều kiện và cập nhật màn hình.
- **S-2: Xem chi tiết một phiếu**
  1. Cư dân bấm vào một phiếu trong danh sách.
  2. Hệ thống kiểm tra quyền sở hữu (`ticket.user_id == current_user.id`) rồi hiển thị đầy đủ chi tiết: mã `TK-xxxx`, loại, mức ưu tiên, vị trí, mô tả đầy đủ, **ảnh xem trước / trình phát video đính kèm (`attachments`)**, trạng thái, ghi chú xử lý mới nhất của BQL (`manager_note`) và thời điểm cập nhật.

## 6. Luồng sự kiện thay thế / ngoại lệ

| STT | Vị trí | Điều kiện | Hành động | Vị trí quay lại |
|---|---|---|---|---|
| 1 | Ở bước 4 | Nếu Cư dân chưa từng gửi phiếu nào trong CSDL | Hệ thống hiển thị trạng thái trống *"Bạn chưa có phiếu phản ánh/bảo hỏng nào"* kèm nút chuyển sang **`UC-06 (Gửi phiếu mới)`**. | Kết thúc UC |
| 2 | Sau bước 4 | Nếu Cư dân chọn lọc theo trạng thái, loại hoặc căn hộ | Hệ thống thực hiện luồng con **S-1 (Lọc danh sách phiếu)** *(nếu không có kết quả thì báo "Không có phiếu phù hợp" và nút xóa bộ lọc)*. | Quay lại bước 4 |
| 3 | Sau bước 4 | Nếu Cư dân bấm vào một phiếu để xem chi tiết nội dung và ảnh/video | Hệ thống thực hiện luồng con **S-2 (Xem chi tiết một phiếu)**. | Quay lại bước 4 |
| 4 | Sau bước 4 *(hoặc trong S-2)* | Nếu Cư dân bấm nút **"Hủy phiếu"** trên một phiếu có `can_cancel = true` (`status = new`) | Hệ thống mở rộng sang **`UC-08: Hủy phiếu`** (`<<extend>>`). | Chuyển sang UC-08 |
| 5 | Ở bước 2 *(hoặc S-2)* | Nếu phiên hết hạn (`401`), hoặc Cư dân cố gọi trực tiếp API xem `ticket_id` / `apartment_id` thuộc cư dân khác (`403`) | Trả HTTP `401` (chuyển về `UC-01`) hoặc HTTP `403 Forbidden` kèm thông báo *"Bạn chỉ được phép xem phiếu của chính mình"*. | Kết thúc UC |
| 6 | Ở bước 2 | Nếu mất kết nối hoặc máy chủ không phản hồi quá thời gian chờ (Timeout) | Hệ thống hiển thị thông báo *"Không thể tải danh sách phiếu, vui lòng thử lại"* kèm nút **"Tải lại"**. | Kết thúc UC |

## 7. Dữ liệu đầu vào (Input)

| STT | Trường dữ liệu | Mô tả | Bắt buộc | Điều kiện hợp lệ | Ví dụ |
|---|---|---|---|---|---|
| 1 | `status_filter` | Lọc theo trạng thái phiếu | Không | Thuộc `{all, new, in_progress, done, cancelled}` (mặc định `all`) | `in_progress` |
| 2 | `category` | Lọc theo nhóm phản ánh | Không | Thuộc `{maintenance, cleaning, security, feedback}` | `maintenance` |
| 3 | `apartment_id` | Lọc theo 1 căn hộ cụ thể của Cư dân | Không | Số nguyên dương, phải thuộc sở hữu của Cư dân trong `user_apartments` | `1` |
| 4 | `ticket_id` | ID phiếu cần xem chi tiết *(khi chạy `S-2`)* | Có *(ở S-2)* | Số nguyên dương, tồn tại và thuộc sở hữu của Cư dân hiện tại | `15` |

## 8. Dữ liệu đầu ra (Output)

| STT | Trường dữ liệu | Mô tả | Định dạng hiển thị | Ví dụ |
|---|---|---|---|---|
| 1 | `code` | Mã phiếu | Chuỗi `TK-XXXX` | `TK-0015` |
| 2 | `category`, `priority` | Loại phản ánh & mức ưu tiên | Nhãn màu (`Bảo trì`, `Cao`...) | `Bảo trì` / `Cao` |
| 3 | `apartment_code`, `location` | Căn hộ gửi & vị trí sự cố | Chuỗi văn bản | `S2.03-1208` · `Sân bóng rổ 1` |
| 4 | `description` | Mô tả chi tiết sự cố *(hiển thị đầy đủ ở S-2)* | Đoạn văn bản | `Đèn pha góc phải bị cháy...` |
| 5 | `attachments` | Ảnh/video minh chứng *(hiển thị ở S-2)* | Lưới ảnh thu nhỏ (bấm phóng to) & trình phát video | `[{"file_url": "/uploads/tickets/abc.jpg", "file_type": "image"}]` |
| 6 | `status`, `manager_note` | Trạng thái hiện tại & ghi chú mới nhất từ BQL | `Mới tạo` / `Đang xử lý` / `Hoàn thành` / `Đã hủy` + văn bản ghi chú | `Đang xử lý` · `"Kỹ thuật điện đang thay bóng"` |
| 7 | `can_cancel` | Cho phép hiện nút "Hủy phiếu" hay không | `true` / `false` (`true` khi `status == new`) | `true` |
| 8 | `created_at`, `updated_at` | Thời điểm tạo và cập nhật gần nhất | `DD/MM/YYYY HH:MM` | `04/12/2026 16:55` |

## 9. Hậu điều kiện
- Không có thay đổi dữ liệu nào trong cơ sở dữ liệu (ca sử dụng chỉ đọc — Read-only).

## 10. User Story và Acceptance Criteria

### 10.1. User Story Backlog
| ID | Actor | User Story | Business Value | Assumption/Open Question |
|---|---|---|---|---|
| **US-07.1** | Cư dân | Là Cư dân, tôi muốn xem danh sách, lọc và mở chi tiết các phiếu phản ánh của chính mình kèm ảnh/video đã gửi và trạng thái cập nhật từ BQL, để theo dõi tiến độ xử lý sự cố minh bạch. | **Trung bình** — Giúp cư dân biết tiến độ sửa chữa mà không cần gọi điện hỏi lại BQL và làm nền cho `UC-08 (Hủy phiếu)`. | Trạng thái cập nhật khi Cư dân tải/làm mới trang; chưa làm thông báo đẩy (push notification) thời gian thực ở Project 1. |

---

### 10.2. Acceptance Criteria

#### User Story ID: `US-07.1`
| AC ID | Loại tình huống | Given | When | Then |
|---|---|---|---|---|
| **AC-07.1.1** | Happy Path | Cư dân A có 2 phiếu (`TK-0015` trạng thái `new` có 1 ảnh đính kèm; `TK-0010` trạng thái `in_progress` có ghi chú BQL); Cư dân B cũng có phiếu trong CSDL. | Cư dân A mở mục **"Phiếu của tôi"** và bấm xem chi tiết `TK-0015`. | Hệ thống trả HTTP `200`, chỉ hiển thị đúng **2 phiếu của Cư dân A** (không lộ phiếu Cư dân B); `TK-0015` có `can_cancel = true` và hiển thị xem trước ảnh đính kèm; `TK-0010` có `can_cancel = false` và hiển thị ghi chú BQL. |
| **AC-07.1.2** | Alternative | Cư dân A chưa có phiếu nào, HOẶC lọc theo `status_filter = done` / theo 1 căn hộ cụ thể trong nhiều căn hộ sở hữu. | Mở màn hình hoặc chọn bộ lọc. | Chưa có phiếu: hiện thông báo trống + nút sang `UC-06`. Khi lọc: chỉ hiển thị các phiếu thỏa mãn điều kiện lọc. |
| **AC-07.1.3** | Exception | Cư dân A cố gọi trực tiếp API xem chi tiết `ticket_id` của Cư dân B, truyền `apartment_id` không thuộc sở hữu, hoặc token hết hạn. | Gửi yêu cầu tới Backend. | Token không hợp lệ trả HTTP `401`; truy cập phiếu/căn hộ người khác trả HTTP `403 Forbidden` (không lộ nội dung hay link ảnh/video). |
| **AC-07.1.4** | Timeout | Máy chủ hoặc kết nối mạng không phản hồi quá thời gian chờ. | Cư dân A mở mục **"Phiếu của tôi"**. | Giao diện báo lỗi tải dữ liệu kèm nút **"Tải lại"**, không treo trang. |
| **AC-07.1.5** | Conflict | *(Không áp dụng — thao tác chỉ đọc dữ liệu cá nhân.)* | – | – |

## 11. Các sơ đồ phân tích của Use Case
- Sơ đồ tuần tự mức hệ thống (SSD): `01-ssd.drawio.png`
- Sơ đồ lớp: `02-class.drawio.png`
- Sơ đồ đối tượng: `03-object.drawio.png`
- Sơ đồ tuần tự mức nghiệp vụ: `04-seq-business.drawio.png`
- Sơ đồ giao tiếp mức nghiệp vụ: `05-comm-business.drawio.png`