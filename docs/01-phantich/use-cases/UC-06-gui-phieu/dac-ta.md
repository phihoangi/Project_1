# Use Case: Gửi phiếu phản ánh / bảo hỏng

## 1. Thông tin chung
- **Mã Use Case:** UC-06
- **Mức quan trọng:** Cao
- **Tác nhân:** Cư dân
- **Sự kiện kích hoạt:** *Cư dân chọn mục "Gửi phản ánh / Bảo hỏng" (hoặc bấm nút "+ Tạo phiếu mới") trên giao diện.*

## 2. Mô tả ngắn gọn
Use case mô tả sự tương tác giữa Cư dân và hệ thống khi muốn gửi một yêu cầu sửa chữa bảo trì, phản ánh vệ sinh/an ninh hoặc góp ý tới Ban quản lý kèm vị trí và mô tả cụ thể.

## 3. Tiền điều kiện
- Cư dân đã đăng nhập vào hệ thống (`UC-01`) với vai trò `resident` và có căn hộ đang chọn hợp lệ (`current_apartment_id != null`).

## 4. Luồng sự kiện cơ sở 
1. Cư dân chọn chức năng **"Gửi phản ánh / Bảo hỏng"**.
2. Hệ thống hiển thị biểu mẫu tạo phiếu mới với `căn hộ đang chọn` đã điền sẵn và mức ưu tiên mặc định là `Trung bình`.
3. Cư dân chọn `loại phản ánh`, nhập `vị trí sự cố`, `mô tả chi tiết`, chọn `mức độ ưu tiên` *(nếu cần)* và **(tùy chọn) tải lên tối đa 10 hình ảnh/video minh chứng** *(hệ thống hiện ảnh/video xem trước và cho phép bấm `×` để gỡ)* rồi bấm nút **"Gửi phiếu"**.
4. Hệ thống tạm khóa nút **"Gửi phiếu"** để tránh gửi trùng, và thực hiện luồng con **S-1: Kiểm tra dữ liệu, lưu tệp đính kèm và tạo phiếu mới**.
5. Hệ thống hiển thị thông báo gửi thành công kèm mã phiếu (`TK-xxxx`) và danh sách minh chứng đã đính kèm *(xem Bảng Dữ liệu đầu ra)*, gợi ý xem trong mục **"Phiếu của tôi"** (`UC-07`).

## 5. Các luồng con
- **S-1: Kiểm tra dữ liệu, lưu tệp đính kèm và tạo phiếu mới**
  1. Hệ thống kiểm tra quyền: tài khoản có `role = resident` và `apartment_id` thuộc sở hữu của cư dân trong bảng `user_apartments`.
  2. Hệ thống kiểm tra `category` (`maintenance`, `cleaning`, `security`, `feedback`), `location` (`3–200` ký tự), `description` (`10–1000` ký tự), `priority` (`low`, `medium`, `high`, `urgent`).
  3. Nếu có tệp đính kèm (`attachments`), hệ thống kiểm tra số lượng (`≤ 10` tệp), định dạng hợp lệ (`JPG/PNG/WEBP` cho ảnh; `MP4/WEBM` cho video) và dung lượng (`≤ 5 MB` mỗi ảnh; `≤ 20 MB` mỗi video).
  4. Hệ thống tạo bản ghi mới trong bảng `tickets` (`status = new`, mã `TK-xxxx`), lưu các tệp hợp lệ vào thư mục lưu trữ cục bộ với tên tệp duy nhất (UUID) và lưu danh sách đường dẫn liên kết gắn với `ticket_id` trong CSDL *(nếu lưu tệp thất bại thì hoàn tác giao dịch để không tạo phiếu lỗi)*.

## 6. Luồng sự kiện thay thế / ngoại lệ *(thêm dòng mới cho tệp đính kèm)*

| STT | Vị trí | Điều kiện | Hành động | Vị trí quay lại |
|---|---|---|---|---|
| 1 | Ở bước 3 | Nếu Cư dân bấm **"Hủy"** hoặc rời khỏi biểu mẫu trước khi gửi | Hệ thống đóng biểu mẫu *(hỏi xác nhận nếu đã nhập nội dung)*, không lưu bản ghi nào. | Kết thúc UC |
| 2a | Ở bước 3-4 (`S-1`) | Nếu bỏ trống `vị trí`, `mô tả`, nhập mô tả quá ngắn (`< 10` ký tự) hoặc chọn `category`/`priority` không hợp lệ | Hệ thống mở lại nút gửi, trả HTTP `400 Bad Request` và hiển thị lỗi ngay dưới trường bị thiếu/sai. | Quay lại bước 3 |
| 2b | Ở bước 3-4 (`S-1`) | Nếu tệp đính kèm sai định dạng (VD: `.exe`, `.pdf`), vượt dung lượng (`> 5MB` ảnh / `> 20MB` video), hoặc chọn quá `10` tệp | Hệ thống không nhận tệp, báo lỗi cụ thể (HTTP `400` hoặc `413 Payload Too Large`) và giữ nguyên nội dung chữ đã nhập. | Quay lại bước 3 |
| 3 | Ở bước 4 (`S-1`) | Nếu tài khoản chưa liên kết căn hộ (`current_apartment_id = null`), dùng `apartment_id` không thuộc sở hữu, hoặc vai trò không phải `resident` | Hệ thống từ chối (HTTP `403 Forbidden`) và thông báo không đủ quyền gửi phiếu. | Kết thúc UC |
| 4 | Ở bước 4 | Nếu Cư dân bấm đúp nút **"Gửi phiếu"** liên tiếp khi yêu cầu đầu đang xử lý | Giao diện đã khóa nút gửi ở bước 4 nên không phát sinh yêu cầu thứ hai gây trùng phiếu. | Tiếp tục bước 5 |
| 5 | Ở bước 4 | Nếu mất kết nối hoặc máy chủ xử lý quá thời gian chờ (Timeout) | Hệ thống mở lại nút gửi, giữ nguyên nội dung Cư dân đã nhập (không làm mất chữ) và báo *"Không thể gửi phiếu, vui lòng kiểm tra mục Phiếu của tôi trước khi thử lại"*. | Quay lại bước 3 |

## 7. Dữ liệu đầu vào 

| STT | Trường dữ liệu | Mô tả | Bắt buộc | Điều kiện hợp lệ | Ví dụ |
|---|---|---|---|---|---|
| 1 | `apartment_id` | Mã căn hộ đang chọn của Cư dân | Có | Số nguyên dương, tồn tại trong `user_apartments` của cư dân | `1` |
| 2 | `category` | Nhóm vấn đề phản ánh | Có | Thuộc `{maintenance, cleaning, security, feedback}` | `maintenance` |
| 3 | `location` | Vị trí xảy ra sự cố | Có | Chuỗi từ `3` đến `200` ký tự | `Sân bóng rổ 1 gần tòa S2.03` |
| 4 | `description` | Mô tả chi tiết sự cố / phản ánh | Có | Chuỗi từ `10` đến `1000` ký tự | `Đèn pha góc phải sân bóng rổ bị cháy không sáng từ tối qua` |
| 5 | `priority` | Mức độ ưu tiên Cư dân đề xuất | Không | Thuộc `{low, medium, high, urgent}` (mặc định `medium`) | `high` |
| 6 | `attachments` | Danh sách ảnh/video minh chứng sự cố | Không | Tối đa `10` tệp; Ảnh `JPG/PNG/WEBP ≤ 5MB`; Video `MP4/WEBM ≤ 20MB` | `["den_hong.jpg", "ro_nuoc.mp4"]` |

## 8. Dữ liệu đầu ra 

| STT | Trường dữ liệu | Mô tả | Định dạng hiển thị | Ví dụ |
|---|---|---|---|---|
| 1 | `ticket_id` | ID bản ghi phiếu trong CSDL | Số nguyên *(dùng nội bộ)* | `15` |
| 2 | `code` | Mã phiếu để cư dân theo dõi | Chuỗi định dạng `TK-XXXX` | `TK-0015` |
| 3 | `category` | Nhóm phản ánh | `Bảo trì` / `Vệ sinh` / `An ninh` / `Góp ý` | `Bảo trì` |
| 4 | `priority` | Mức độ ưu tiên | `Thấp` / `Trung bình` / `Cao` / `Khẩn cấp` | `Cao` |
| 5 | `status` | Trạng thái khởi tạo | `new` *(hiển thị: "Mới tạo")* | `Mới tạo` |
| 6 | `created_at` | Thời điểm tạo phiếu | `DD/MM/YYYY HH:MM` | `04/12/2026 16:55` |
| 7 | `attachments` | Danh sách tệp minh chứng đã lưu | Danh sách `{ file_url, file_type, original_name }` (ảnh thu nhỏ / video player) | `[{"file_url": "/uploads/tickets/abc.jpg", "file_type": "image", "original_name": "den_hong.jpg"}]` |

## 9. Hậu điều kiện
- Một bản ghi phiếu mới được lưu vào bảng `tickets` với trạng thái `new` (*Mới tạo*), gắn với `user_id` và `apartment_id` của Cư dân.
- Các tệp ảnh/video đính kèm *(nếu có)* được lưu trên thư mục lưu trữ và gắn liên kết tới `ticket_id` trong CSDL để hiển thị ở `UC-07` và `UC-09`.
- Phiếu xuất hiện ngay trong danh sách phiếu cá nhân của Cư dân (`UC-07`) và danh sách quản lý phiếu của Ban quản lý (`UC-09`).

## 10. User Story và Acceptance Criteria

### 10.1. User Story Backlog
| ID | Actor | User Story | Business Value | Assumption/Open Question |
|---|---|---|---|---|
| **US-06.1** | Cư dân | Là Cư dân, tôi muốn gửi phiếu báo hỏng hoặc phản ánh kèm vị trí, mô tả và hình ảnh/video minh chứng (nếu có), để Ban quản lý nắm rõ hiện trạng sự cố và sớm cho xử lý. | **Cao** — Nghiệp vụ lõi thứ 2 của hệ thống; ảnh/video minh chứng giúp BQL xác minh nhanh hiện trường mà không cần gọi hỏi lại nhiều lần. | Ảnh/video được lưu cục bộ trên máy chủ local (`uploads/tickets/`) trong phạm vi Project 1 (tối đa 10 tệp; ảnh ≤ 5MB, video ≤ 20MB); lưu trữ đám mây và AI tự gợi ý phân loại sẽ mở rộng ở Project 2. |

---

### 10.2. Acceptance Criteria

#### User Story ID: `US-06.1`
| AC ID | Loại tình huống | Given | When | Then |
|---|---|---|---|---|
| **AC-06.1.1** | Happy Path | Cư dân đã đăng nhập với căn hộ `S2.03-1208` đang chọn. | Cư dân chọn `category = maintenance`, nhập vị trí `"Sân bóng rổ 1 gần S2.03"`, mô tả `"Đèn pha góc phải bị cháy không sáng từ tối qua"`, `priority = high`, tải lên 1 ảnh `.jpg` (`2MB`) + 1 video `.mp4` (`8MB`) rồi bấm **"Gửi phiếu"**. | Hệ thống trả HTTP `201`, lưu bản ghi `tickets` với mã `TK-xxxx`, `status = new` (*Mới tạo*), lưu 2 tệp vào thư mục lưu trữ với tên UUID, gắn liên kết vào `attachments[]` và hiển thị thông báo thành công. |
| **AC-06.1.2** | Alternative | Cư dân đang điền biểu mẫu gửi phiếu mới. | (a) Không đính kèm ảnh/video và giữ nguyên `priority` mặc định rồi bấm **"Gửi phiếu"**; HOẶC (b) Chọn nhầm ảnh rồi bấm nút `×` để gỡ trước khi gửi; HOẶC (c) Bấm **"Hủy"** để thoát form. | (a) Tạo phiếu thành công với `priority = medium`, `attachments = []`. (b) Tệp bị gỡ khỏi danh sách xem trước và không được gửi lên server. (c) Đóng form, không lưu bản ghi nào vào CSDL. |
| **AC-06.1.3** | Exception | Cư dân gửi biểu mẫu có dữ liệu không hợp lệ hoặc không đủ quyền. | (a) Bỏ trống `location` hoặc `description < 10` ký tự; HOẶC (b) Tải file `.exe`/`.pdf`, ảnh `> 5MB`, video `> 20MB`, hoặc chọn `> 10` tệp; HOẶC (c) Chưa liên kết căn hộ / gửi `apartment_id` không thuộc sở hữu / vai trò không phải `resident`. | (a) Trả HTTP `400` báo lỗi ngay dưới trường nhập. (b) Trả HTTP `400` hoặc `413` báo rõ giới hạn định dạng/dung lượng, giữ nguyên chữ đã nhập. (c) Trả HTTP `403 Forbidden`. Không tạo phiếu lỗi trong CSDL. |
| **AC-06.1.4** | Timeout | Mất kết nối mạng hoặc máy chủ xử lý tải tệp quá thời gian chờ (Timeout). | Cư dân bấm **"Gửi phiếu"** kèm video dung lượng lớn. | Nút **"Gửi phiếu"** mở lại, giữ nguyên nội dung chữ đã nhập trên form, báo lỗi kết nối và nhắc kiểm tra mục `UC-07 (Xem danh sách phiếu)` trước khi gửi lại. |
| **AC-06.1.5** | Conflict | Cư dân bấm đúp liên tiếp nhiều lần vào nút **"Gửi phiếu"** trong lúc hệ thống đang tải ảnh/video lên máy chủ. | Yêu cầu đầu tiên vẫn đang được xử lý. | Nút **"Gửi phiếu"** bị khóa tạm thời ngay sau lần bấm đầu tiên nên chỉ tạo **đúng 1 phiếu** cùng đúng bộ tệp đính kèm trong CSDL, không phát sinh phiếu trùng lặp. |

## 11. Các sơ đồ phân tích của Use Case
- Sơ đồ tuần tự mức hệ thống (SSD): `01-ssd.drawio.png`
- Sơ đồ lớp: `02-class.drawio.png`
- Sơ đồ đối tượng: `03-object.drawio.png`
- Sơ đồ tuần tự mức nghiệp vụ: `04-seq-business.drawio.png`
- Sơ đồ giao tiếp mức nghiệp vụ: `05-comm-business.drawio.png`