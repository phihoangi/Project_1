# Use Case: Hủy đặt lịch

## 1. Thông tin chung
- **Mã Use Case:** UC-05
- **Mức quan trọng:** Trung bình
- **Tác nhân:** Cư dân
- **Sự kiện kích hoạt:** *Cư dân bấm nút **"Hủy lịch"** tại một dòng lịch đặt có `can_cancel = true` trên màn hình `UC-04`.*

## 2. Mô tả ngắn gọn
Use case mô tả sự tương tác giữa Cư dân và hệ thống khi muốn hủy một lịch đặt tiện ích sắp tới của chính mình, có bước xác nhận trước khi cập nhật trạng thái sang `Đã hủy` để giải phóng khung giờ trống cho người khác.

## 3. Tiền điều kiện
- Cư dân đã đăng nhập vào hệ thống (`UC-01`) với vai trò `resident`.
- Cư dân đang xem danh sách lịch đặt cá nhân (`UC-04`) và có ít nhất 1 lịch đặt ở trạng thái `Đã xác nhận (confirmed)` chưa đến giờ bắt đầu.

## 4. Luồng sự kiện cơ sở
1. Trên màn hình danh sách lịch đặt (`UC-04`), Cư dân bấm nút **"Hủy lịch"** tại một lịch đặt sắp tới (`can_cancel = true`).
2. Hệ thống mở hộp thoại **Xác nhận hủy đặt lịch**, hiển thị tóm tắt `mã đặt chỗ (BK-xxxx)`, `tên tiện ích`, `căn hộ`, `khung giờ` và thông báo phí dự kiến sẽ không bị tính sau khi hủy.
3. Cư dân kiểm tra và bấm nút **"Xác nhận hủy"**.
4. Hệ thống thực hiện luồng con **S-1: Kiểm tra điều kiện hủy và cập nhật trạng thái**.
5. Hệ thống hiển thị thông báo *"Đã hủy lịch đặt BK-xxxx thành công"* và cập nhật dòng lịch đó trong danh sách sang trạng thái **`Đã hủy`** (`can_cancel = false`).

## 5. Các luồng con
- **S-1: Kiểm tra điều kiện hủy và cập nhật trạng thái**
  1. Hệ thống tìm bản ghi theo `booking_id` trong bảng `bookings`.
  2. Hệ thống kiểm tra **quyền sở hữu**: `booking.user_id` phải khớp với `user_id` lấy từ `access_token` của phiên hiện tại.
  3. Hệ thống kiểm tra trạng thái hiện tại phải là `confirmed` (chưa bị hủy trước đó).
  4. Hệ thống kiểm tra thời gian hiện tại phải **nhỏ hơn giờ bắt đầu** (`now < booking.start_at`).
  5. Hệ thống cập nhật `status = cancelled`, lưu `cancelled_at = now` trong một giao dịch (`commit`).

## 6. Luồng sự kiện thay thế / ngoại lệ

| STT | Vị trí | Điều kiện | Hành động | Vị trí quay lại |
|---|---|---|---|---|
| 1 | Ở bước 3 | Nếu Cư dân bấm **"Đóng"** / **"Giữ lại lịch"** trên hộp thoại xác nhận | Hệ thống đóng hộp thoại, giữ nguyên trạng thái `Đã xác nhận` của lịch đặt. | Kết thúc UC *(quay về UC-04)* |
| 2 | Ở bước 4 (`S-1`) | Nếu gọi trực tiếp API với `booking_id` không tồn tại | Hệ thống trả HTTP `404 Not Found` và báo *"Không tìm thấy lịch đặt"*. | Kết thúc UC |
| 3 | Ở bước 4 (`S-1`) | Nếu Cư dân cố hủy lịch đặt thuộc về cư dân khác (`booking.user_id != current_user.id`) | Hệ thống từ chối (HTTP `403 Forbidden`) và báo *"Bạn không có quyền hủy lịch đặt của người khác"*. | Kết thúc UC |
| 4 | Ở bước 4 (`S-1`) | Nếu lịch đặt đã ở trạng thái `cancelled` (bị hủy trước đó trên tab/thiết bị khác) | Hệ thống trả HTTP `409 Conflict` *(hoặc `400`)* và báo *"Lịch đặt này đã được hủy trước đó"*, đồng thời tải lại danh sách. | Kết thúc UC |
| 5 | Ở bước 4 (`S-1`) | Nếu tại thời điểm bấm xác nhận đã đến hoặc quá giờ bắt đầu (`now >= booking.start_at`) | Hệ thống từ chối (HTTP `400 Bad Request`) và báo *"Không thể hủy lịch khi đã đến hoặc qua giờ sử dụng"*, đồng thời tải lại danh sách. | Kết thúc UC |
| 6 | Ở bước 4 | Nếu mất kết nối hoặc máy chủ xử lý quá thời gian chờ (Timeout) | Hệ thống báo lỗi kết nối và nhắc Cư dân tải lại màn hình `UC-04` để kiểm tra trạng thái thực tế của lịch đặt. | Kết thúc UC |

## 7. Dữ liệu đầu vào (Input)

| STT | Trường dữ liệu | Mô tả | Bắt buộc | Điều kiện hợp lệ | Ví dụ |
|---|---|---|---|---|---|
| 1 | `booking_id` | ID (hoặc mã `code`) của lịch đặt cần hủy | Có | Tồn tại trong bảng `bookings` và thuộc sở hữu của Cư dân hiện tại | `12` *(hoặc `BK-0012`)* |

## 8. Dữ liệu đầu ra (Output)

| STT | Trường dữ liệu | Mô tả | Định dạng hiển thị | Ví dụ |
|---|---|---|---|---|
| 1 | `code` | Mã đặt chỗ vừa hủy | Chuỗi `BK-XXXX` | `BK-0012` |
| 2 | `status` | Trạng thái mới sau khi hủy | `cancelled` *(hiển thị: "Đã hủy")* | `Đã hủy` |
| 3 | `cancelled_at` | Thời điểm hủy lịch | `DD/MM/YYYY HH:MM` | `03/12/2026 11:15` |
| 4 | `message` | Thông báo kết quả cho người dùng | Chuỗi văn bản (Toast / Alert) | `Đã hủy lịch đặt BK-0012 thành công` |

## 9. Hậu điều kiện
- Bản ghi trong bảng `bookings` chuyển sang `status = cancelled` và lưu dấu thời gian `cancelled_at`.
- Khung giờ `[start_at, end_at]` của tiện ích đó được giải phóng trở lại thành `Available` trên Card Timeline của `UC-02`.
- Hạn mức đặt trong ngày của căn hộ tương ứng được giải phóng (căn hộ có thể đặt lại khung giờ khác trong ngày đó) và không phát sinh phí dự kiến `fee_amount`.

## 10. User Story và Acceptance Criteria

### 10.1. User Story Backlog
| ID | Actor | User Story | Business Value | Assumption/Open Question |
|---|---|---|---|---|
| **US-05.1** | Cư dân | Là Cư dân, tôi muốn hủy lịch đặt tiện ích sắp tới của chính mình khi thay đổi kế hoạch, để không bị tính phí dự kiến và nhường khung giờ trống cho cư dân khác. | **Trung bình** — Tăng tính linh hoạt cho cư dân và tối ưu tỷ lệ sử dụng sân/BBQ của khu đô thị. | Giả định cho phép hủy miễn phí miễn là thực hiện **trước thời điểm bắt đầu** (`now < start_at`); chưa áp dụng phí phạt hủy sát giờ trong phạm vi Project 1. |

---

### 10.2. Acceptance Criteria

#### User Story ID: `US-05.1`
| AC ID | Loại tình huống | Given | When | Then |
|---|---|---|---|---|
| **AC-05.1.1** | Happy Path | Cư dân A có lịch `BK-0012` ở trạng thái `confirmed` bắt đầu lúc `19:00` ngày mai (`now < start_at`). | Cư dân A bấm **"Hủy lịch"** trên `UC-04` rồi bấm **"Xác nhận hủy"**. | Hệ thống trả HTTP `200`, cập nhật `status = cancelled`, lưu `cancelled_at`, đổi hiển thị thành `Đã hủy` và khung `19:00` ngày mai trên `UC-02` trở lại `Available`. |
| **AC-05.1.2** | Alternative | Cư dân A đã bấm **"Hủy lịch"** và hộp thoại xác nhận đang mở. | Cư dân A bấm **"Giữ lại lịch"** (hoặc đóng hộp thoại). | Hộp thoại đóng lại, không gọi API hủy, lịch `BK-0012` vẫn giữ nguyên trạng thái `confirmed`. |
| **AC-05.1.3** | Exception | (a) Cư dân A cố hủy lịch `BK-0099` thuộc về Cư dân B; HOẶC (b) Cư dân A cố hủy lịch của mình nhưng đã đến/quá giờ bắt đầu (`now >= start_at`); HOẶC (c) `booking_id` không tồn tại. | Gửi yêu cầu hủy lịch tới Backend. | Lần lượt trả HTTP `403` (sai chủ sở hữu), HTTP `400` (đã quá giờ bắt đầu), HTTP `404` (không tìm thấy); dữ liệu trong CSDL không bị thay đổi. |
| **AC-05.1.4** | Timeout | Mất kết nối hoặc máy chủ không phản hồi quá thời gian chờ khi bấm **"Xác nhận hủy"**. | Cư dân A bấm **"Xác nhận hủy"**. | Giao diện báo lỗi kết nối và nhắc tải lại danh sách `UC-04` để kiểm tra trạng thái thực tế của lịch đặt. |
| **AC-05.1.5** | Conflict | Cư dân A mở 2 tab cùng lúc hiển thị lịch `BK-0012` và bấm **"Xác nhận hủy"** ở cả 2 tab (hoặc bấm đúp khi lịch đã bị hủy trước đó). | Hai yêu cầu hủy cùng gửi lên cho `BK-0012`. | Yêu cầu đầu tiên thành công (HTTP `200`, `status = cancelled`); yêu cầu thứ hai bị từ chối bằng HTTP `409 Conflict` *(hoặc `400`)* báo *"Lịch đặt này đã được hủy trước đó"*, không làm ghi đè `cancelled_at`. |

## 11. Các sơ đồ phân tích của Use Case
- Sơ đồ tuần tự mức hệ thống (SSD): `01-ssd.drawio.png`
- Sơ đồ lớp: `02-class.drawio.png`
- Sơ đồ đối tượng: `03-object.drawio.png`
- Sơ đồ tuần tự mức nghiệp vụ: `04-seq-business.drawio.png`
- Sơ đồ giao tiếp mức nghiệp vụ: `05-comm-business.drawio.png`