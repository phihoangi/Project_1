# Use Case: Cập nhật trạng thái phiếu

## 1. Thông tin chung
- **Mã Use Case:** UC-10
- **Mức quan trọng:** Trung bình
- **Tác nhân:** Ban quản lý
- **Sự kiện kích hoạt:** *Ban quản lý bấm nút **"Cập nhật"** tại một phiếu có `can_update = true` (`Mới tạo` hoặc `Đang xử lý`) trên màn hình `UC-09`.*

## 2. Mô tả ngắn gọn
Use case mô tả sự tương tác giữa Ban quản lý và hệ thống khi muốn tiếp nhận xử lý hoặc xác nhận hoàn thành một phiếu phản ánh/bảo hỏng của cư dân, kèm ghi chú tiến độ và điều chỉnh mức độ ưu tiên nếu cần.

## 3. Tiền điều kiện
- Ban quản lý đã đăng nhập vào hệ thống (`UC-01`) với vai trò `manager`.
- Ban quản lý đang ở màn hình quản lý hoặc chi tiết phiếu (`UC-09`) và phiếu đang ở trạng thái `Mới tạo (new)` hoặc `Đang xử lý (in_progress)`.

## 4. Luồng sự kiện cơ sở 
1. Trên màn hình `UC-09`, Ban quản lý bấm nút **"Cập nhật"** tại một phiếu đang ở trạng thái `Mới tạo` hoặc `Đang xử lý` (`can_update = true`).
2. Hệ thống mở hộp thoại **Cập nhật trạng thái phiếu**, hiển thị trạng thái hiện tại và chỉ cho chọn trạng thái kế tiếp hợp lệ *(từ `Mới tạo` → `Đang xử lý`; từ `Đang xử lý` → `Hoàn thành`)*, cùng ô điều chỉnh `mức ưu tiên` và ô nhập `ghi chú xử lý`.
3. Ban quản lý chọn `trạng thái mới`, chỉnh `mức ưu tiên` *(nếu cần)*, nhập `ghi chú xử lý` rồi bấm nút **"Lưu cập nhật"**.
4. Hệ thống thực hiện luồng con **S-1: Kiểm tra quyền, luật chuyển trạng thái và lưu thay đổi**.
5. Hệ thống hiển thị thông báo *"Đã cập nhật phiếu TK-xxxx sang trạng thái <Trạng thái mới>"*, cập nhật lại dòng phiếu và số đếm `summary_counts` trên màn hình `UC-09`.

## 5. Các luồng con
- **S-1: Kiểm tra quyền, luật chuyển trạng thái và lưu thay đổi**
  1. Hệ thống xác thực tài khoản có `role = manager` từ `access_token`.
  2. Hệ thống tìm bản ghi theo `ticket_id` trong bảng `tickets`.
  3. Hệ thống kiểm tra trạng thái hiện tại trong CSDL chưa bị kết thúc (`!= done` và `!= cancelled`) và chuyển đổi `(current_status -> new_status)` nằm trong bảng luật hợp lệ:
     - `new` → `in_progress`
     - `in_progress` → `done`
  4. Hệ thống cập nhật `status = new_status`, `priority` *(nếu có thay đổi)*, `manager_note` *(nếu có)* và `updated_at = now` trong một giao dịch (`commit`).

## 6. Luồng sự kiện thay thế / ngoại lệ

| STT | Vị trí | Điều kiện | Hành động | Vị trí quay lại |
|---|---|---|---|---|
| 1 | Ở bước 3 | Nếu BQL bấm **"Hủy"** hoặc đóng hộp thoại trước khi lưu | Hệ thống đóng hộp thoại, không thay đổi dữ liệu trong CSDL. | Kết thúc UC *(quay về UC-09)* |
| 2 | Ở bước 4 (`S-1`) | Nếu tài khoản vai trò `resident` cố gọi trực tiếp API cập nhật phiếu (`403`), hoặc `ticket_id` không tồn tại (`404`) | Trả HTTP `403 Forbidden` (*"Chỉ Ban quản lý mới có quyền cập nhật phiếu"*) hoặc HTTP `404 Not Found`. | Kết thúc UC |
| 3 | Ở bước 4 (`S-1`) | Nếu chuyển trạng thái sai luật (VD: gọi thẳng API nhảy cóc `new → done`, chuyển ngược `done → in_progress`), hoặc `priority` không hợp lệ / `manager_note` quá dài | Hệ thống từ chối (HTTP `400 Bad Request`) và báo *"Chuyển trạng thái không hợp lệ"* (hoặc lỗi dữ liệu cụ thể). | Quay lại bước 3 |
| 4 | Ở bước 4 (`S-1`) | Nếu trong lúc BQL đang mở hộp thoại, Cư dân (`UC-08`) vừa hủy phiếu sang `cancelled`, HOẶC nhân viên BQL khác vừa cập nhật trạng thái phiếu trước đó | Hệ thống phát hiện trạng thái trong CSDL đã thay đổi, từ chối bằng HTTP `409 Conflict`, báo *"Trạng thái phiếu đã thay đổi (bị cư dân hủy hoặc đã được cập nhật), vui lòng tải lại"* và làm mới màn hình `UC-09`. | Kết thúc UC |
| 5 | Ở bước 4 | Nếu mất kết nối hoặc máy chủ xử lý quá thời gian chờ (Timeout) | Hệ thống báo lỗi kết nối và nhắc BQL tải lại màn hình `UC-09` để kiểm tra trạng thái thực tế của phiếu. | Kết thúc UC |

## 7. Dữ liệu đầu vào (Input)

| STT | Trường dữ liệu | Mô tả | Bắt buộc | Điều kiện hợp lệ | Ví dụ |
|---|---|---|---|---|---|
| 1 | `ticket_id` | ID (hoặc mã `code`) của phiếu cần cập nhật | Có | Tồn tại trong bảng `tickets` | `15` *(hoặc `TK-0015`)* |
| 2 | `status` | Trạng thái mới muốn chuyển sang | Có | Đúng luật chuyển: `new → in_progress` hoặc `in_progress → done` | `in_progress` |
| 3 | `priority` | Mức ưu tiên BQL điều chỉnh lại *(nếu cần)* | Không | Thuộc `{low, medium, high, urgent}` | `urgent` |
| 4 | `manager_note` | Ghi chú tiến độ hoặc kết quả xử lý gửi cho Cư dân xem | Không | Chuỗi tối đa `500` ký tự | `Kỹ thuật điện đang kiểm tra và thay bóng đèn mới` |

## 8. Dữ liệu đầu ra (Output)

| STT | Trường dữ liệu | Mô tả | Định dạng hiển thị | Ví dụ |
|---|---|---|---|---|
| 1 | `code` | Mã phiếu vừa cập nhật | Chuỗi `TK-XXXX` | `TK-0015` |
| 2 | `status` | Trạng thái mới sau cập nhật | `Đang xử lý` hoặc `Hoàn thành` | `Đang xử lý` |
| 3 | `priority` | Mức ưu tiên sau cập nhật | `Thấp` / `Trung bình` / `Cao` / `Khẩn cấp` | `Khẩn cấp` |
| 4 | `manager_note` | Ghi chú xử lý mới nhất của BQL | Đoạn văn bản | `Kỹ thuật điện đang kiểm tra...` |
| 5 | `updated_at` | Thời điểm cập nhật | `DD/MM/YYYY HH:MM` | `04/12/2026 17:22` |

## 9. Hậu điều kiện
- Bản ghi trong bảng `tickets` được cập nhật `status`, `priority` *(nếu sửa)*, `manager_note` và `updated_at`.
- Khi phiếu chuyển sang **`Đang xử lý`**, Cư dân thấy trạng thái mới và ghi chú ở `UC-07`, đồng thời **không còn được hủy phiếu** (`can_cancel = false`).
- Khi phiếu chuyển sang **`Hoàn thành`**, vòng đời xử lý khép lại (`can_update = false` trên `UC-09`).

## 10. User Story và Acceptance Criteria

### 10.1. User Story Backlog
| ID | Actor | User Story | Business Value | Assumption/Open Question |
|---|---|---|---|---|
| **US-10.1** | Ban quản lý | Là Ban quản lý, tôi muốn cập nhật trạng thái phiếu phản ánh theo đúng quy trình (`Mới tạo → Đang xử lý → Hoàn thành`) kèm ghi chú xử lý và điều chỉnh mức ưu tiên, để cư dân nắm rõ tiến độ và kiểm soát chặt vòng đời sự cố. | **Trung bình** — Khép kín quy trình tiếp nhận và giải quyết sự cố giữa BQL và Cư dân. | Trong phạm vi Project 1, BQL cập nhật trạng thái & ghi chú trực tiếp; tính năng quản lý danh sách kỹ thuật viên và phân công tự động sẽ mở rộng ở Project 2. |

---

### 10.2. Acceptance Criteria

#### User Story ID: `US-10.1`
| AC ID | Loại tình huống | Given | When | Then |
|---|---|---|---|---|
| **AC-10.1.1** | Happy Path | BQL đã đăng nhập; phiếu `TK-0015` đang ở trạng thái `new` (*Mới tạo*). | BQL chuyển `TK-0015` sang `in_progress` kèm `manager_note = "Đang cử thợ điện kiểm tra"`, rồi sau đó chuyển tiếp từ `in_progress` sang `done` kèm `manager_note = "Đã thay đèn xong"`. | Cả hai bước đều trả HTTP `200`, cập nhật đúng `status`, `manager_note`, `updated_at`; ở bước 1 Cư dân bị khóa nút Hủy (`can_cancel = false`); ở bước 2 phiếu khép lại (`can_update = false`). |
| **AC-10.1.2** | Alternative | BQL mở hộp thoại cập nhật phiếu `TK-0015`. | (a) BQL vừa chuyển sang `in_progress` vừa nâng `priority` từ `medium` lên `urgent` rồi lưu; HOẶC (b) BQL bấm **"Hủy"** đóng hộp thoại. | (a) Lưu đồng thời cả `status = in_progress` và `priority = urgent`. (b) Đóng hộp thoại, dữ liệu trong CSDL giữ nguyên. |
| **AC-10.1.3** | Exception | (a) BQL gửi yêu cầu chuyển nhảy cóc `new → done`, hoặc sửa phiếu đã ở `done`; HOẶC (b) Cư dân (`role = resident`) cố gọi trực tiếp API cập nhật phiếu; HOẶC (c) `ticket_id` không tồn tại. | Gửi yêu cầu cập nhật phiếu tới Backend. | (a) Trả HTTP `400 Bad Request` báo chuyển trạng thái không hợp lệ. (b) Trả HTTP `403 Forbidden`. (c) Trả HTTP `404 Not Found`. |
| **AC-10.1.4** | Timeout | Mất kết nối hoặc máy chủ xử lý quá thời gian chờ khi bấm **"Lưu cập nhật"**. | BQL bấm **"Lưu cập nhật"**. | Giao diện báo lỗi kết nối, giữ lại nội dung ghi chú đang nhập và nhắc BQL tải lại `UC-09` để kiểm tra trạng thái thực tế. |
| **AC-10.1.5** | Conflict | BQL đang mở hộp thoại cập nhật phiếu `TK-0015` (thấy đang ở `new`), nhưng đúng lúc đó Cư dân (`UC-08`) vừa hủy phiếu sang `cancelled` (hoặc BQL khác vừa chuyển sang `in_progress`). | BQL bấm **"Lưu cập nhật"** sang `in_progress`. | Backend phát hiện trạng thái trong CSDL không còn là `new`, từ chối bằng HTTP `409 Conflict` kèm thông báo trạng thái phiếu đã thay đổi và yêu cầu tải lại danh sách. |

## 11. Các sơ đồ phân tích của Use Case
- Sơ đồ tuần tự mức hệ thống (SSD): `01-ssd.drawio.png`
- Sơ đồ lớp: `02-class.drawio.png`
- Sơ đồ đối tượng: `03-object.drawio.png`
- Sơ đồ tuần tự mức nghiệp vụ: `04-seq-business.drawio.png`
- Sơ đồ giao tiếp mức nghiệp vụ: `05-comm-business.drawio.png`