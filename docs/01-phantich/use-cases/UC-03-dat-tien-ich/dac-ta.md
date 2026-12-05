## 1. Thông tin chung
- **Mã Use Case:** UC-03
- **Mức quan trọng:** Cao
- **Tác nhân:** Cư dân
- **Sự kiện kích hoạt:** Cư dân kéo thả chọn khoảng thời gian trên vùng `Available` của Card Timeline, HOẶC bấm nút **`+ Tạo lịch đặt`** 

## 4. Luồng sự kiện cơ sở (Kéo thả trên Timeline)
1. Trên Card dòng thời gian của **`UC-02`**, Cư dân nhấn giữ chuột tại một mốc giờ trong vùng `Available` (`can_book = true`) và **kéo thả** đến mốc giờ kết thúc mong muốn
2. Hệ thống mở hộp thoại **Đặt tiện ích** với `tiện ích`, `căn hộ đang chọn`, `ngày`, `giờ bắt đầu` và `giờ kết thúc` đã được điền sẵn đúng theo khoảng vừa kéo, kèm ghi chú phí tham khảo
3. Cư dân kiểm tra *(hoặc tinh chỉnh lại giờ bắt đầu/kết thúc)*, nhập `số người tham gia` rồi bấm nút **"Xác nhận đặt"**
4. Hệ thống thực hiện luồng con **S-1: Kiểm tra tính hợp lệ và quy tắc nghiệp vụ**.
5. Hệ thống thực hiện luồng con **S-2: Khóa chống xung đột và lưu lịch đặt**.
6. Hệ thống hiển thị thông báo đặt thành công kèm mã đặt chỗ (`BK-xxxx`) và cập nhật khoảng giờ vừa đặt trên Card Timeline thành khối `Booked`.

## 5. Các luồng con
- **S-0: Tạo lịch đặt qua nút `+ Tạo lịch đặt` (Create)**
  1. Cư dân bấm nút **`+ Tạo lịch đặt`** ở góc màn hình.
  2. Hệ thống mở hộp thoại **Đặt tiện ích** trống (mặc định `căn hộ đang chọn` và `ngày hôm nay`).
  3. Cư dân chọn `tiện ích` (từ danh sách tiện ích được phép của căn hộ), chọn `ngày` (qua popup lịch tháng), chọn `giờ bắt đầu` và `giờ kết thúc` tùy chỉnh (theo bước 15/30 phút), nhập `số người` *(nếu cần)*.
  4. Cư dân bấm **"Xác nhận đặt"** và tiếp tục từ bước 4 của Luồng sự kiện cơ sở.

- **S-1: Kiểm tra tính hợp lệ và quy tắc nghiệp vụ**
  1. Hệ thống kiểm tra quyền: tài khoản là `resident`, `current_apartment_id` thuộc sở hữu của cư dân, tiện ích có `requires_booking = true` và thuộc phân khu hợp lệ.
  2. Hệ thống kiểm tra thời gian không ở quá khứ (`start_at > now`), `start_time < end_time`, và nằm trọn trong khung giờ mở cửa (`open_time <= start_time < end_time <= close_time`).
  3. Hệ thống kiểm tra thời lượng tùy chỉnh theo cấu hình từng tiện ích:
     - Đúng bội số bước thời gian (15 hoặc 30 phút).
     - Nằm trong khoảng `[min_duration, max_duration]` *(Sân thể thao: `30–120` phút; BBQ: `60–240` phút và số người `1–8`)*.
  4. Hệ thống kiểm tra hạn mức: căn hộ (`current_apartment_id`) chưa vượt quá giới hạn lượt đặt trong ngày cho cùng loại tiện ích.

- **S-2: Khóa chống xung đột và lưu lịch đặt**
  1. Hệ thống lấy **khóa xếp hàng (`Lock` / Database Transaction)** cho thao tác ghi lịch đặt.
  2. Bên trong khóa, kiểm tra bảng `bookings` (cùng tiện ích, `status = confirmed`) theo công thức giao nhau: `new_start < old_end AND new_end > old_start`.
  3. Nếu không trùng, lưu bản ghi mới với `status = confirmed`, sinh mã `BK-xxxx`, lưu giao dịch (`commit`) và mở khóa.

## 6. Luồng sự kiện thay thế / ngoại lệ

| STT | Vị trí | Điều kiện | Hành động | Vị trí quay lại |
|---|---|---|---|---|
| 1 | Trước bước 1 | Nếu Cư dân bấm nút **`+ Tạo lịch đặt`** thay vì kéo thả trên Timeline | Hệ thống thực hiện luồng con **S-0 (Tạo lịch đặt qua nút Create)**. | Tiếp tục bước 4 |
| 2 | Ở bước 1 | Nếu Cư dân kéo chuột đè sang vùng `Booked` hoặc vùng giờ đã qua | Giao diện tự chặn không cho kéo vượt qua ranh giới vùng trống (hoặc báo *"Khoảng thời gian chọn bị trùng lịch đã đặt"*). | Quay lại bước 1 |
| 3 | Ở bước 3 | Nếu Cư dân bấm **"Hủy"** hoặc đóng hộp thoại đặt lịch | Hệ thống đóng hộp thoại, hủy vùng vừa kéo, không lưu dữ liệu. | Kết thúc UC |
| 4 | Ở bước 4 (`S-1`) | Nếu tài khoản không phải `resident`, chưa liên kết căn hộ, hoặc tiện ích thuộc phân khu khác | Từ chối (HTTP `403 Forbidden`) và báo lỗi không đủ quyền đặt tiện ích. | Kết thúc UC |
| 5 | Ở bước 4 (`S-1`) | Nếu giờ đặt ở quá khứ, `start_time >= end_time`, ngoài giờ mở cửa, thời lượng `< min_duration` hoặc `> max_duration`, hoặc vượt hạn mức ngày/người | Từ chối (HTTP `400 Bad Request`) và báo rõ lý do vi phạm. | Quay lại bước 3 |
| 6 | Ở bước 5 (`S-2`) | Nếu khoảng giờ tùy chỉnh bị trùng với lịch `confirmed` đã có (hoặc có người khác vừa đặt trước 1 tích tắc) | Mở khóa, trả HTTP `409 Conflict`, báo *"Khung giờ này vừa có người đặt, vui lòng chọn khung giờ khác"* và tải lại Card Timeline. | Quay lại bước 3 |
| 7 | Ở bước 5 | Nếu mất kết nối hoặc quá thời gian xử lý (Timeout) | Báo lỗi kết nối và nhắc kiểm tra lại `UC-04 (Xem danh sách lịch đặt)` trước khi thử lại. | Kết thúc UC |

## 7. Dữ liệu đầu vào (Input)

| STT | Trường dữ liệu | Mô tả | Bắt buộc | Điều kiện hợp lệ | Ví dụ |
|---|---|---|---|---|---|
| 1 | `amenity_id` | Mã tiện ích muốn đặt | Có | Số nguyên dương, tồn tại và có `requires_booking = true` | `1` |
| 2 | `apartment_id` | Mã căn hộ đang thao tác (lấy từ phiên & kiểm tra sở hữu) | Có | Số nguyên dương, tồn tại trong `user_apartments` của cư dân | `1` |
| 3 | `date` | Ngày đặt tiện ích | Có | Định dạng `YYYY-MM-DD`, từ hôm nay trở đi | `2026-11-04` |
| 4 | `start_time` | Giờ bắt đầu | Có | Định dạng `HH:MM`, bội số 15/30 phút, trong `[open_time, close_time)` | `15:00` |
| 5 | `end_time` | Giờ kết thúc | Có | Định dạng `HH:MM`, `end_time > start_time`, `<= close_time`, thời lượng trong `[min_duration, max_duration]` | `15:30` |
| 6 | `participants` | Số người tham gia | Có | Số nguyên dương| `4` |

## 8. Dữ liệu đầu ra (Output)

| STT | Trường dữ liệu | Mô tả | Định dạng hiển thị | Ví dụ |
|---|---|---|---|---|
| 1 | `booking_id` | ID bản ghi lịch đặt trong CSDL | Số nguyên *(dùng nội bộ)* | `12` |
| 2 | `code` | Mã đặt chỗ hiển thị cho cư dân | Chuỗi định dạng `BK-XXXX` | `BK-0012` |
| 3 | `amenity_name` | Tên tiện ích đã đặt | Chuỗi văn bản | `Sân cầu lông 1` |
| 4 | `apartment_code` | Mã căn hộ đứng tên đặt | Chuỗi văn bản | `S2.03-1208` |
| 5 | `start_at`, `end_at` | Thời gian bắt đầu và kết thúc | `DD/MM/YYYY HH:MM – HH:MM` | `04/12/2026 15:00 – 15:30` |
| 6 | `fee_amount` | Phí sử dụng dự kiến tự tính theo khung giờ *(0đ nếu miễn phí)* | Số nguyên (VNĐ) | `0đ` hoặc `20.000đ` |
| 7 | `status` | Trạng thái lịch đặt | `confirmed` *(hiển thị: "Đã xác nhận")* | `Đã xác nhận` |

## 9. Hậu điều kiện
- Một bản ghi mới được lưu vào bảng `bookings` với `status = confirmed`, `fee_amount` đã được tính và lưu cố định, gắn với `user_id` và `apartment_id` của Cư dân.
- Khoảng thời gian `[start_at, end_at]` của tiện ích chuyển từ `Available` sang khối `Booked` trên Card Timeline của `UC-02`.

## 10. User Story và Acceptance Criteria

### 10.1. User Story Backlog
| ID | Actor | User Story | Business Value | Assumption/Open Question |
|---|---|---|---|---|
| **US-03.1** | Cư dân | Là Cư dân, tôi muốn kéo thả chọn khoảng thời gian tùy chỉnh trực tiếp trên lịch trống để đặt tiện ích nhanh và biết trước mức phí dự kiến | **Cao** | Phí sử dụng được hệ thống tự tính và ghi nhận vào hóa đơn căn hộ cuối tháng, chưa tích hợp cổng thanh toán online |
| **US-03.2** | Cư dân | Là Cư dân, tôi muốn bấm nút `+ Tạo lịch đặt` để chủ động chọn tiện ích, ngày và khung giờ tùy chỉnh mà không cần kéo thả trên lịch. | **Cao** - Đảm bảo thao tác thuận tiện cả trên điện thoại hoặc khi cần đặt nhanh cho ngày xa | Thời lượng tùy chỉnh tối thiểu 30 phút (sân thể thao) hoặc 60 phút (BBQ), theo bước nhảy 15 hoặc 30 phút. |

---

### 10.2. Acceptance Criteria

#### User Story ID: `US-03.1`
| AC ID | Loại tình huống | Given | When | Then |
|---|---|---|---|---|
| **AC-03.1.1** | Happy Path | Cư dân đã đăng nhập với căn hộ `S2.03-1208`, Sân cầu lông 1 trống `15:00–15:30` (ban ngày) và `18:00–18:30` (buổi tối có đèn `40.000đ/giờ`) ngày mai. | Cư dân kéo thả từ `15:00` đến `15:30` (hoặc `18:00` đến `18:30`) rồi bấm **"Xác nhận đặt"**. | Hệ thống trả HTTP `201`, tính đúng `fee_amount` (`0đ` với `15:00–15:30`; `20.000đ` với `18:00–18:30`), lưu bản ghi `confirmed` có mã `BK-xxxx` và hiện khối `Booked` trên Timeline. |
| **AC-03.1.2** | Alternative | Cư dân đã kéo thả mở hộp thoại đặt lịch (hoặc đang kéo chuột trên Timeline). | Cư dân bấm **"Hủy"** hộp thoại, hoặc kéo chuột đè sang vùng `Booked`/giờ đã qua. | Nếu bấm Hủy: đóng hộp thoại, không lưu DB. Nếu kéo đè vùng `Booked`: giao diện chặn không cho kéo vượt ranh giới vùng trống. |
| **AC-03.1.3** | Exception | Cư dân gửi yêu cầu đặt vi phạm quy tắc: giờ ở quá khứ, vượt giờ mở cửa, thời lượng `< 30` phút hoặc `> 120` phút (sân), BBQ quá `8` người, vượt hạn mức lượt/ngày, hoặc sai phân khu / sai vai trò. | Cư dân bấm **"Xác nhận đặt"** (hoặc gọi thẳng API). | Hệ thống từ chối ghi DB, trả HTTP `400` (vi phạm quy tắc) hoặc HTTP `403` (sai phân khu / không phải `resident`) kèm thông báo cụ thể. |
| **AC-03.1.4** | Timeout | Máy chủ không phản hồi quá thời gian chờ khi gửi yêu cầu đặt. | Cư dân bấm **"Xác nhận đặt"**. | Giao diện mở lại nút bấm, báo lỗi kết nối và nhắc kiểm tra mục `UC-04 (Xem danh sách lịch đặt)` trước khi đặt lại. |
| **AC-03.1.5** | Conflict | Sân cầu lông 1 đang trống `19:00–20:00` ngày mai; Cư dân A đặt `19:00–20:00` và Cư dân B đặt `19:30–20:30` tại **cùng một thời điểm**. | Cả hai yêu cầu đồng thời đi vào `S-2`. | Khóa xếp hàng (`Lock`/Transaction) đảm bảo **đúng 1 người** nhận HTTP `201`, người còn lại nhận HTTP `409 Conflict` kèm thông báo khung giờ vừa có người đặt; tuyệt đối không có 2 lịch trùng trong CSDL. |

#### User Story ID: `US-03.2`
| AC ID | Loại tình huống | Given | When | Then |
|---|---|---|---|---|
| **AC-03.2.1** | Happy Path | Cư dân đã đăng nhập và có `current_apartment_id` hợp lệ. | Cư dân bấm nút **`+ Tạo lịch đặt`**, chọn Sân cầu lông 1, ngày mai, `15:00–15:30` và bấm **"Xác nhận đặt"**. | Hệ thống trả HTTP `201`, lưu lịch đặt thành công với mã `BK-xxxx` và cập nhật danh sách lịch đặt. |
| **AC-03.2.2** | Exception | Cư dân mở hộp thoại từ nút **`+ Tạo lịch đặt`**. | Cư dân chọn `start_time >= end_time` (VD `16:00` đến `15:30`) hoặc chọn ngày/giờ trong quá khứ. | Hệ thống báo lỗi ngay trên form / trả HTTP `400` và không lưu vào CSDL. |
| **AC-03.2.3** | Conflict | Sân cầu lông 1 đã có lịch `confirmed` từ `15:00–16:00` ngày mai. | Cư dân dùng nút **`+ Tạo lịch đặt`** nhập `15:30–16:30` và bấm **"Xác nhận đặt"**. | Backend phát hiện trùng lịch (`15:30 < 16:00 AND 16:30 > 15:00`), trả HTTP `409 Conflict` và báo khung giờ đã có người đặt. |

## 11. Các sơ đồ phân tích của Use Case
- Sơ đồ tuần tự mức hệ thống (SSD): `01-ssd.drawio.png`
- Sơ đồ lớp: `02-class.drawio.png`
- Sơ đồ đối tượng: `03-object.drawio.png`
- Sơ đồ tuần tự mức nghiệp vụ: `04-seq-business.drawio.png`
- Sơ đồ giao tiếp mức nghiệp vụ: `05-comm-business.drawio.png`