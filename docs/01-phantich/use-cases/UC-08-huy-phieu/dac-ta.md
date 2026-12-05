# Use Case: Hủy phiếu

## 1. Thông tin chung
- **Mã Use Case:** UC-08
- **Mức quan trọng:** Thấp
- **Tác nhân:** Cư dân
- **Sự kiện kích hoạt:** *Cư dân bấm nút **"Hủy phiếu"** tại một phiếu đang ở trạng thái `Mới tạo` (`can_cancel = true`) trên màn hình `UC-07`.*

## 2. Mô tả ngắn gọn
Use case mô tả sự tương tác giữa Cư dân và hệ thống khi muốn hủy một phiếu phản ánh/bảo hỏng do chính mình gửi (VD: gửi nhầm hoặc sự cố đã tự khắc phục) khi Ban quản lý chưa bắt đầu xử lý.

## 3. Tiền điều kiện
- Cư dân đã đăng nhập vào hệ thống (`UC-01`) với vai trò `resident`.
- Cư dân đang xem danh sách hoặc chi tiết phiếu cá nhân (`UC-07`) và phiếu đang ở trạng thái **`Mới tạo (new)`**.

## 4. Luồng sự kiện cơ sở
1. Trên màn hình danh sách hoặc chi tiết phiếu (`UC-07`), Cư dân bấm nút **"Hủy phiếu"** tại một phiếu có `can_cancel = true`.
2. Hệ thống mở hộp thoại **Xác nhận hủy phiếu**, hiển thị tóm tắt `mã phiếu (TK-xxxx)`, `loại phản ánh`, `vị trí` và ô nhập tùy chọn `lý do hủy`.
3. Cư dân nhập `lý do hủy` *(nếu muốn)* rồi bấm nút **"Xác nhận hủy"**.
4. Hệ thống thực hiện luồng con **S-1: Kiểm tra điều kiện hủy và cập nhật trạng thái phiếu**.
5. Hệ thống hiển thị thông báo *"Đã hủy phiếu TK-xxxx thành công"* và cập nhật trạng thái phiếu trong danh sách thành **`Đã hủy`** (`can_cancel = false`).

## 5. Các luồng con
- **S-1: Kiểm tra điều kiện hủy và cập nhật trạng thái phiếu**
  1. Hệ thống tìm bản ghi theo `ticket_id` trong bảng `tickets`.
  2. Hệ thống kiểm tra **quyền sở hữu**: `ticket.user_id` phải khớp với `user_id` lấy từ `access_token` của phiên hiện tại.
  3. Hệ thống kiểm tra trạng thái hiện tại trong CSDL bắt buộc phải là **`new` (*Mới tạo*)**.
  4. Hệ thống cập nhật `status = cancelled`, lưu `cancel_reason` *(nếu có)* và `updated_at = now` trong một giao dịch (`commit`) — **không xóa cứng bản ghi** để giữ lịch sử truy vết.

## 6. Luồng sự kiện thay thế / ngoại lệ (Alternative Flows)

| STT | Vị trí | Điều kiện | Hành động | Vị trí quay lại |
|---|---|---|---|---|
| 1 | Ở bước 3 | Nếu Cư dân bấm **"Đóng"** / **"Giữ lại phiếu"** trên hộp thoại xác nhận | Hệ thống đóng hộp thoại, không thay đổi dữ liệu, phiếu vẫn ở trạng thái `Mới tạo`. | Kết thúc UC *(quay về UC-07)* |
| 2 | Ở bước 4 (`S-1`) | Nếu gọi trực tiếp API với `ticket_id` không tồn tại | Hệ thống trả HTTP `404 Not Found` và báo *"Không tìm thấy phiếu phản ánh"*. | Kết thúc UC |
| 3 | Ở bước 4 (`S-1`) | Nếu Cư dân cố hủy phiếu thuộc về cư dân khác (`ticket.user_id != current_user.id`) | Hệ thống từ chối (HTTP `403 Forbidden`) và báo *"Bạn không có quyền hủy phiếu của người khác"*. | Kết thúc UC |
| 4 | Ở bước 4 (`S-1`) | Nếu tại thời điểm xác nhận, BQL vừa chuyển phiếu sang `in_progress` (*Đang xử lý*) hoặc `done` (*Hoàn thành*), HOẶC phiếu đã ở `cancelled` | Hệ thống từ chối (HTTP `409 Conflict`), báo *"Phiếu đã được Ban quản lý tiếp nhận xử lý (hoặc đã hủy trước đó) nên không thể hủy"* và tải lại trạng thái mới nhất của phiếu. | Kết thúc UC |
| 5 | Ở bước 4 | Nếu mất kết nối hoặc máy chủ xử lý quá thời gian chờ (Timeout) | Hệ thống báo lỗi kết nối và nhắc Cư dân tải lại danh sách `UC-07` để kiểm tra trạng thái thực tế của phiếu. | Kết thúc UC |

## 7. Dữ liệu đầu vào (Input)

| STT | Trường dữ liệu | Mô tả | Bắt buộc | Điều kiện hợp lệ | Ví dụ |
|---|---|---|---|---|---|
| 1 | `ticket_id` | ID (hoặc mã `code`) của phiếu cần hủy | Có | Tồn tại trong bảng `tickets`, thuộc sở hữu của Cư dân hiện tại | `15` *(hoặc `TK-0015`)* |
| 2 | `cancel_reason` | Lý do hủy phiếu *(giúp BQL biết thông tin)* | Không | Chuỗi tối đa `250` ký tự | `Đèn đã sáng lại bình thường` |

## 8. Dữ liệu đầu ra (Output)

| STT | Trường dữ liệu | Mô tả | Định dạng hiển thị | Ví dụ |
|---|---|---|---|---|
| 1 | `code` | Mã phiếu vừa hủy | Chuỗi `TK-XXXX` | `TK-0015` |
| 2 | `status` | Trạng thái mới sau khi hủy | `cancelled` *(hiển thị: "Đã hủy")* | `Đã hủy` |
| 3 | `updated_at` | Thời điểm hủy phiếu | `DD/MM/YYYY HH:MM` | `04/12/2026 17:12` |
| 4 | `message` | Thông báo kết quả | Chuỗi văn bản (Toast / Alert) | `Đã hủy phiếu TK-0015 thành công` |

## 9. Hậu điều kiện
- Bản ghi trong bảng `tickets` chuyển sang `status = cancelled` (giữ nguyên dữ liệu và ảnh/video để lưu vết, không xóa cứng).
- Trên màn hình Ban quản lý (`UC-09`), phiếu hiển thị trạng thái **`Đã hủy`** và không thể tiếp nhận/chuyển sang `Đang xử lý` nữa.

## 10. User Story và Acceptance Criteria

### 10.1. User Story Backlog
| ID | Actor | User Story | Business Value | Assumption/Open Question |
|---|---|---|---|---|
| **US-08.1** | Cư dân | Là Cư dân, tôi muốn hủy phiếu báo hỏng/phản ánh mà tôi vừa gửi nhầm khi Ban quản lý chưa tiếp nhận xử lý, để tránh gây mất thời gian cho kỹ thuật viên. | **Thấp** — Giảm các phiếu rác/gửi nhầm trước khi BQL điều phối xử lý. | Chỉ cho phép hủy khi `status == new`; bản ghi được hủy mềm (`status = cancelled`) thay vì xóa khỏi CSDL để đảm bảo lịch sử truy vết. |

---

### 10.2. Acceptance Criteria

#### User Story ID: `US-08.1`
| AC ID | Loại tình huống | Given | When | Then |
|---|---|---|---|---|
| **AC-08.1.1** | Happy Path | Cư dân A có phiếu `TK-0015` đang ở trạng thái `new` (*Mới tạo*). | Cư dân A bấm **"Hủy phiếu"** trên `UC-07`, nhập lý do `"Gửi nhầm vị trí"` và bấm **"Xác nhận hủy"**. | Hệ thống trả HTTP `200`, cập nhật `status = cancelled`, lưu `cancel_reason` & `updated_at`, hiển thị trạng thái **`Đã hủy`** và ẩn nút **"Hủy phiếu"**. |
| **AC-08.1.2** | Alternative | Cư dân A đã mở hộp thoại xác nhận hủy cho `TK-0015`. | (a) Không nhập `cancel_reason` và bấm **"Xác nhận hủy"**; HOẶC (b) Bấm **"Giữ lại phiếu"** để đóng hộp thoại. | (a) Hủy thành công bình thường với `cancel_reason` rỗng. (b) Đóng hộp thoại, phiếu vẫn giữ nguyên trạng thái `new`. |
| **AC-08.1.3** | Exception | (a) Cư dân A cố hủy phiếu `TK-0099` thuộc về Cư dân B; HOẶC (b) `ticket_id` không tồn tại; HOẶC (c) `cancel_reason` dài quá 250 ký tự. | Gửi yêu cầu hủy phiếu tới Backend. | Lần lượt trả HTTP `403 Forbidden` (sai chủ sở hữu), HTTP `404` (không tìm thấy), HTTP `400` (lý do quá dài); dữ liệu trong CSDL không thay đổi. |
| **AC-08.1.4** | Timeout | Mất kết nối hoặc máy chủ không phản hồi quá thời gian chờ khi bấm **"Xác nhận hủy"**. | Cư dân A bấm **"Xác nhận hủy"**. | Giao diện báo lỗi kết nối và hướng dẫn tải lại `UC-07` để kiểm tra trạng thái thực tế của phiếu. |
| **AC-08.1.5** | Conflict | Cư dân A mở màn hình thấy `TK-0015` đang ở `new`, nhưng đúng lúc đó Ban quản lý (`UC-10`) vừa chuyển `TK-0015` sang `in_progress` (*Đang xử lý*) — HOẶC Cư dân bấm hủy 2 lần trên 2 tab. | Cư dân A bấm **"Xác nhận hủy"**. | Backend kiểm tra trạng thái mới nhất trong CSDL khác `new`, từ chối bằng HTTP `409 Conflict`, báo *"Phiếu đã được Ban quản lý tiếp nhận xử lý (hoặc đã hủy trước đó) nên không thể hủy"* và cập nhật lại giao diện theo trạng thái mới. |

## 11. Các sơ đồ phân tích của Use Case
- Sơ đồ tuần tự mức hệ thống (SSD): `01-ssd.drawio.png`
- Sơ đồ lớp: `02-class.drawio.png`
- Sơ đồ đối tượng: `03-object.drawio.png`
- Sơ đồ tuần tự mức nghiệp vụ: `04-seq-business.drawio.png`
- Sơ đồ giao tiếp mức nghiệp vụ: `05-comm-business.drawio.png`