# Use Case: Xem danh sách lịch đặt

## 1. Thông tin chung
- **Mã Use Case:** UC-04
- **Mức quan trọng:** Trung bình
- **Tác nhân:** Cư dân
- **Sự kiện kích hoạt:** *Cư dân chọn mục "Lịch đặt của tôi" trên thanh điều hướng.*

## 2. Mô tả ngắn gọn
Use case mô tả sự tương tác giữa Cư dân và hệ thống khi muốn xem danh sách các lịch đặt tiện ích của bản thân (sắp tới, đã hoàn thành, đã hủy), lọc theo trạng thái hoặc căn hộ, và xem chi tiết một lịch đặt cụ thể.

## 3. Tiền điều kiện
- Cư dân đã đăng nhập vào hệ thống (`UC-01`) với vai trò `resident`.

## 4. Luồng sự kiện cơ sở
1. Cư dân chọn mục **"Lịch đặt của tôi"** trên thanh điều hướng.
2. Hệ thống lấy `user_id` từ phiên đăng nhập (`access_token`) và truy vấn toàn bộ bản ghi trong bảng `bookings` thuộc về Cư dân đó, sắp xếp theo thời gian bắt đầu mới nhất lên trên.
3. Hệ thống xác định trạng thái hiển thị của từng lịch *(nếu `status = confirmed` nhưng đã qua `end_at` thì hiển thị là **`Đã hoàn thành`**)* và tính cờ `can_cancel = true` cho các lịch còn ở trạng thái `Đã xác nhận` và chưa đến giờ bắt đầu (`start_at > now`).
4. Hệ thống hiển thị danh sách lịch đặt dưới dạng bảng/thẻ gồm mã đặt chỗ, tiện ích, căn hộ, khung giờ, phí dự kiến, trạng thái và nút **"Hủy lịch"** *(với các dòng có `can_cancel = true` — xem Bảng Dữ liệu đầu ra)*.

## 5. Các luồng con
- **S-1: Lọc danh sách lịch đặt**
  1. Cư dân chọn bộ lọc theo `status_filter` (`Tất cả`, `Sắp tới`, `Đã hoàn thành`, `Đã hủy`) và/hoặc lọc theo `apartment_id` *(nếu Cư dân sở hữu nhiều căn hộ)*.
  2. Hệ thống lọc lại danh sách lịch đặt khớp điều kiện và cập nhật màn hình.
- **S-2: Xem chi tiết một lịch đặt**
  1. Cư dân bấm vào một lịch đặt trong danh sách.
  2. Hệ thống hiển thị thông tin đầy đủ của lịch đặt đó: mã `BK-xxxx`, tên tiện ích, vị trí, căn hộ đứng tên, ngày giờ bắt đầu–kết thúc, số người, `fee_amount`, trạng thái, thời điểm tạo *(và thời điểm hủy nếu `status = cancelled`)*.

## 6. Luồng sự kiện thay thế / ngoại lệ (Alternative Flows)

| STT | Vị trí | Điều kiện | Hành động | Vị trí quay lại |
|---|---|---|---|---|
| 1 | Ở bước 4 | Nếu Cư dân chưa có lịch đặt nào trong CSDL | Hệ thống hiển thị trạng thái trống *"Bạn chưa có lịch đặt tiện ích nào"* kèm nút gợi ý chuyển sang **`UC-02 (Tra cứu tiện ích)`**. | Kết thúc UC |
| 2 | Sau bước 4 | Nếu Cư dân chọn lọc theo trạng thái hoặc căn hộ | Hệ thống thực hiện luồng con **S-1 (Lọc danh sách lịch đặt)** *(nếu không có lịch khớp bộ lọc thì báo "Không có lịch đặt phù hợp" và nút xóa bộ lọc)*. | Quay lại bước 4 |
| 3 | Sau bước 4 | Nếu Cư dân bấm vào 1 dòng lịch đặt để xem đầy đủ thông tin | Hệ thống thực hiện luồng con **S-2 (Xem chi tiết một lịch đặt)**. | Quay lại bước 4 |
| 4 | Sau bước 4 | Nếu Cư dân bấm nút **"Hủy lịch"** trên một lịch có `can_cancel = true` | Hệ thống mở rộng sang **`UC-05: Hủy đặt lịch`** (`<<extend>>`). | Chuyển sang UC-05 |
| 5 | Ở bước 2 | Nếu phiên đăng nhập hết hạn hoặc không có `access_token` hợp lệ | Hệ thống trả HTTP `401 Unauthorized` và chuyển về màn hình Đăng nhập (`UC-01`). | Kết thúc UC |
| 6 | Ở bước 2 | Nếu mất kết nối hoặc máy chủ phản hồi quá thời gian chờ (Timeout) | Hệ thống hiển thị thông báo *"Không thể tải danh sách lịch đặt, vui lòng thử lại"* kèm nút **"Tải lại"**. | Kết thúc UC |

## 7. Dữ liệu đầu vào (Input)

| STT | Trường dữ liệu | Mô tả | Bắt buộc | Điều kiện hợp lệ | Ví dụ |
|---|---|---|---|---|---|
| 1 | `status_filter` | Lọc theo trạng thái lịch đặt | Không | Thuộc `{all, upcoming, completed, cancelled}` (mặc định `all`) | `upcoming` |
| 2 | `apartment_id` | Lọc theo 1 căn hộ cụ thể của Cư dân | Không | Số nguyên dương, phải thuộc sở hữu của Cư dân trong `user_apartments` | `1` |

## 8. Dữ liệu đầu ra (Output)

| STT | Trường dữ liệu | Mô tả | Định dạng hiển thị | Ví dụ |
|---|---|---|---|---|
| 1 | `bookings` | Danh sách lịch đặt của Cư dân hiện tại | Mảng đối tượng gồm các trường bên dưới | `[...]` |
| 2 | `code` | Mã đặt chỗ | Chuỗi `BK-XXXX` | `BK-0012` |
| 3 | `amenity_name` | Tên tiện ích | Chuỗi văn bản | `Sân cầu lông 1` |
| 4 | `apartment_code` | Mã căn hộ đứng tên đặt | Chuỗi văn bản | `S2.03-1208` |
| 5 | `start_at`, `end_at` | Thời gian sử dụng | `DD/MM/YYYY HH:MM – HH:MM` | `04/12/2026 15:00 – 15:30` |
| 6 | `fee_amount` | Phí dự kiến của lượt đặt | Số nguyên (VNĐ), hiển thị dạng `20.000đ` | `20.000đ` |
| 7 | `status` | Trạng thái hiển thị | `Đã xác nhận` / `Đã hoàn thành` / `Đã hủy` | `Đã xác nhận` |
| 8 | `can_cancel` | Cho phép hiện nút "Hủy lịch" hay không | `true` / `false` (`true` khi `confirmed` và `start_at > now`) | `true` |

## 9. Hậu điều kiện
- Không có thay đổi dữ liệu nào trong cơ sở dữ liệu (ca sử dụng chỉ đọc — Read-only).

## 10. User Story và Acceptance Criteria

### 10.1. User Story Backlog
| ID | Actor | User Story | Business Value | Assumption/Open Question |
|---|---|---|---|---|
| **US-04.1** | Cư dân | Là Cư dân, tôi muốn xem và lọc danh sách các lịch đặt tiện ích của chính mình kèm trạng thái và phí dự kiến, để dễ dàng theo dõi kế hoạch sử dụng và hủy khi cần. | **Trung bình** - Giúp cư dân chủ động kiểm soát lịch đã đặt và làm nền cho `UC-05 (Hủy đặt lịch)`. | Lịch đặt có `status = confirmed` nhưng đã qua `end_at` tự động hiển thị là `Đã hoàn thành` dựa theo thời gian máy chủ. |

---

### 10.2. Acceptance Criteria

#### User Story ID: `US-04.1`
| AC ID | Loại tình huống | Given | When | Then |
|---|---|---|---|---|
| **AC-04.1.1** | Happy Path | Cư dân A đã đăng nhập và có 3 lịch đặt (1 sắp tới `confirmed`, 1 đã qua giờ kết thúc, 1 `cancelled`); Cư dân B cũng có lịch đặt trong CSDL. | Cư dân A mở mục **"Lịch đặt của tôi"**. | Hệ thống trả HTTP `200`, hiển thị đúng **3 lịch của Cư dân A** (không lộ lịch của Cư dân B); lịch sắp tới có `can_cancel = true`, lịch đã qua giờ hiển thị `Đã hoàn thành` (`can_cancel = false`), lịch hủy hiển thị `Đã hủy` (`can_cancel = false`). |
| **AC-04.1.2** | Alternative | Cư dân A chưa có lịch đặt nào, hoặc lọc theo `status_filter = cancelled` / chọn 1 căn hộ cụ thể trong 2 căn hộ sở hữu. | Cư dân A mở màn hình hoặc chọn bộ lọc. | Nếu chưa có lịch: hiện thông báo trống + nút sang `UC-02`. Nếu lọc: chỉ hiển thị đúng các lịch thỏa mãn bộ lọc. |
| **AC-04.1.3** | Exception | Cư dân A truyền `apartment_id` của căn hộ thuộc về Cư dân B, hoặc gọi API khi chưa có token hợp lệ. | Gửi yêu cầu tới API lấy danh sách lịch đặt cá nhân. | Sai token trả HTTP `401`; truyền `apartment_id` không thuộc sở hữu trả HTTP `403 Forbidden`. |
| **AC-04.1.4** | Timeout | Máy chủ hoặc CSDL không phản hồi quá thời gian chờ. | Cư dân A mở mục **"Lịch đặt của tôi"**. | Giao diện hiển thị thông báo lỗi tải dữ liệu kèm nút **"Tải lại"**, không treo trang. |
| **AC-04.1.5** | Conflict | *(Không áp dụng - thao tác chỉ đọc dữ liệu cá nhân.)* | – | – |

## 11. Các sơ đồ phân tích của Use Case
- Sơ đồ tuần tự mức hệ thống (SSD): `01-ssd.drawio.png`
- Sơ đồ lớp: `02-class.drawio.png`
- Sơ đồ đối tượng: `03-object.drawio.png`
- Sơ đồ tuần tự mức nghiệp vụ: `04-seq-business.drawio.png`
- Sơ đồ giao tiếp mức nghiệp vụ: `05-comm-business.drawio.png`