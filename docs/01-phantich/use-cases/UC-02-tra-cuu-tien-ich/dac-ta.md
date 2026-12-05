# Use Case: Tra cứu tiện ích & lịch trống

## 1. Thông tin chung
- **Mã Use Case:** UC-02
- **Mức quan trọng:** Cao
- **Tác nhân:** Cư dân / Ban quản lý
- **Sự kiện kích hoạt:** *Tác nhân chọn mục "Tiện ích" trên thanh điều hướng để xem danh sách tiện ích và kiểm tra khung giờ trống theo ngày*

## 2. Mô tả ngắn gọn
Use case mô tả sự tương tác giữa cư dân hoặc ban quản lý với hệ thống khi muốn xem danh mục tiện ích của khu đô thị (tên, loại, giờ mở cửa, phí, quy tắc) và tra cứu các khung giờ đã kín/còn trống của một tiện ích cụ thể theo ngày

## 3. Tiền điều kiện
- Tác nhân đã đăng nhập vào hệ thống (`UC-01`).
- Dữ liệu danh mục tiện ích (`amenities`) đã được khởi tạo trong cơ sở dữ liệu.

## 4. Luồng sự kiện cơ sở 
1. Tác nhân chọn mục **"Tiện ích"** trên thanh điều hướng
2. Hệ thống truy vấn danh sách tiện ích đang hoạt động từ CSDL (nếu là Cư dân thì lọc đúng theo phân khu của current_apartment_id và tiện ích chung toàn khu) rồi hiển thị lên màn hình
3. Tác nhân chọn 1 tiện ích cụ thể từ danh sách
4. Hệ thống gán mặc định date là ngày hôm nay và thực hiện luồng con S-2.
5. Hệ thống hiển thị thông tin chi tiết tiện ích kèm Card dòng thời gian dọc (Timeline) trong khung giờ mở cửa (open_time → close_time), gồm các khối Booked và Available (có đường gạch đỏ chỉ giờ hiện tại nếu đang xem ngày hôm nay)

## 5. Các luồng con
- **S-1: Lọc và tìm kiếm tiện ích**
  1. Tác nhân nhập từ khóa `keyword` (tên tiện ích) và/hoặc chọn loại `category` (`court`, `bbq`, `pool`, `gym`, ...)
  2. Hệ thống lọc danh sách tiện ích khớp điều kiện và cập nhật lại màn hình
  3. Nếu không có tiện ích nào khớp, hệ thống hiển thị thông báo "Không tìm thấy tiện ích phù hợp" kèm nút xóa bộ lọc
- **S-2: Tính toán khung giờ trống theo ngày**
  1. Hệ thống kiểm tra cấu hình tiện ích (`requires_booking`, `open_time`, `close_time`, `allowed_zones`).
  2. Hệ thống lấy tất cả bản ghi `bookings` của tiện ích trong ngày `date` có trạng thái `Đã xác nhận (confirmed)` *(bỏ qua lịch `Đã hủy`)*, sắp xếp tăng dần theo `start_time`
  3. Hệ thống ghép các khoảng thời gian nối tiếp nhau từ `open_time` đến `close_time` thành danh sách `blocks` gồm các khối `booked` và các khoảng trống `available`
  4. Hệ thống kiểm tra quyền phân khu theo `current_apartment_id` (nếu là Cư dân) và thời điểm hiện tại để gán cờ `can_book` (`true`/`false`) cho từng khối.
- **S-3: Chọn ngày xem lịch qua popup lịch tháng**
  1. Tác nhân bấm vào nhãn ngày đang chọn ở đầu Card lịch.
  2. Hệ thống mở popup lịch tháng hiện tại.
  3. Tác nhân chuyển tháng/năm *(nếu cần)* rồi bấm chọn 1 ngày cụ thể *(hoặc bấm nút **`Today`** để quay nhanh về hôm nay)*.
  4. Hệ thống đóng popup, cập nhật nhãn ngày trên đầu Card và gán giá trị `date` mới (`YYYY-MM-DD`).
## 6. Luồng sự kiện thay thế / ngoại lệ
| STT | Vị trí | Điều kiện | Hành động | Vị trí quay lại |
|---|---|---|---|---|
| 1 | Ở bước 2 | Nếu tác nhân nhập từ khóa hoặc chọn bộ lọc loại tiện ích | Hệ thống thực hiện luồng con **S-1 (Lọc và tìm kiếm tiện ích)**. | Quay lại bước 3 |
| 2 | Ở bước 4 (`S-2`) | Nếu tiện ích có `requires_booking = false`| Hệ thống hiển thị giờ mở cửa, phí và thông báo *"Tiện ích phục vụ tự do, không cần đặt lịch trước"*, không hiện Card Timeline. | Kết thúc UC |
| 3 | Ở bước 4 (`S-2`) | Nếu gọi trực tiếp API với `date` sai định dạng `YYYY-MM-DD` | Hệ thống từ chối (HTTP `400`) và báo *"Định dạng ngày không hợp lệ (cần YYYY-MM-DD)"*. | Kết thúc UC |
| 4 | Ở bước 4 (`S-2`) | Nếu `date` là ngày trong quá khứ (hoặc khối giờ đã qua trong ngày hôm nay) | Hệ thống vẫn hiển thị các khối `Booked`/`Available` ở chế độ **chỉ xem** (`can_book = false`) để phục vụ tra cứu/truy vết và khóa thao tác đặt. | Tiếp tục bước 5 |
| 5 | Ở bước 4 (`S-2`) | Nếu Cư dân cố truy cập trực tiếp qua URL/API vào amenity_id thuộc phân khu khác | Hệ thống từ chối (HTTP 403 Forbidden) và báo "Bạn không có quyền xem hoặc đặt tiện ích thuộc phân khu này" | Kết thúc UC |
| 6 | Ở bước 5 | Nếu toàn bộ khung giờ trong ngày đều là `Booked` (không còn khối `Available`) | Hệ thống hiển thị thông báo *"Ngày đã chọn hiện không còn khung giờ trống"* và gợi ý chọn ngày khác hoặc tiện ích cùng loại. | Ở lại bước 5 |
| 7 | Sau bước 5 | Nếu tác nhân bấm vào nhãn ngày để xem ngày khác | Hệ thống thực hiện luồng con **S-3 ** *(nếu bấm ra ngoài không chọn thì đóng popup và giữ nguyên ngày cũ)*. | Quay lại bước 4 (`S-2`) |

## 7. Dữ liệu đầu vào (Input)

| STT | Trường dữ liệu | Mô tả | Bắt buộc | Điều kiện hợp lệ | Ví dụ |
|---|---|---|---|---|---|
| 1 | `keyword` | Từ khóa tìm tên tiện ích | Không | Chuỗi ≤ 100 ký tự | `cầu lông` |
| 2 | `category` | Nhóm tiện ích để lọc | Không | Thuộc `{court, bbq, pool, gym}` | `court` |
| 3 | `amenity_id` | Mã tiện ích cần xem lịch trống | Có *(ở bước 4)* | Số nguyên dương, tồn tại trong bảng `amenities` | `1` |
| 4 | `date` | Ngày cần kiểm tra lịch trống | Có *(ở bước 4)* | Định dạng `YYYY-MM-DD`, lớn hơn hoặc bằng ngày hiện tại | `2026-12-04` |

## 8. Dữ liệu đầu ra (Output)

| STT | Trường dữ liệu | Mô tả | Định dạng hiển thị | Ví dụ |
|---|---|---|---|---|
| 1 | `amenities` | Danh sách tiện ích tổng quan | Dạng thẻ (Card): `id`, `name`, `category`, `open_time`, `close_time`, `requires_booking`, `fee_note` | `Sân cầu lông 1 (06:00–22:00)` |
| 2 | `rules` | Quy định sử dụng riêng của tiện ích | Đoạn văn bản trong trang chi tiết | `Mặc đồ thể thao, đi giày đế mềm...` |
| 3 | `zone_allowed` | Căn hộ đang chọn có được phép đặt tiện ích này không | `true` / `false` (ẩn hoặc khóa nút đặt nếu `false`) | `true` |
| 4 | `slots` | Danh sách khung giờ trong ngày kèm trạng thái | Lưới khung giờ: `{ start_time, end_time, status }` (`available` / `booked`) | `[{"start_time": "19:00", "end_time": "20:00", "status": "available"}]` |

## 9. Hậu điều kiện
- Không có thay đổi dữ liệu nào trong cơ sở dữ liệu (Read-only).

## 10. User Story và Acceptance Criteria

### 10.1. User Story Backlog
| ID | Actor | User Story | Business Value | Assumption/Open Question |
|---|---|---|---|---|
| **US-02.1** | Cư dân, Ban quản lý | Là Cư dân hoặc Ban quản lý, tôi muốn xem và lọc danh sách các tiện ích kèm giờ mở cửa, phí và quy định, để nắm rõ thông tin trước khi sử dụng | **Cao** - Giúp cư dân tìm nhanh tiện ích phù hợp mà không cần hỏi trực tiếp BQL | Giả định danh mục tiện ích và giờ mở cửa được cấu hình sẵn trong CSDL mẫu |
| **US-02.2** | Cư dân, Ban quản lý | Là Cư dân hoặc Ban quản lý, tôi muốn kiểm tra các khung giờ còn trống và đã kín của một tiện ích theo ngày, để chọn thời điểm phù hợp trước khi đặt. | **Cao** - Là nền tảng bắt buộc để giảm đặt nhầm khung giờ đã kín ở `UC-03`. | Giả định khung giờ sân thể thao chia theo mốc 60 phút, BBQ chia theo 2 ca cố định (`10:00–14:00` và `17:00–21:00`). |

---

### 10.2. Acceptance Criteria

#### User Story ID: `US-02.1`
| AC ID | Loại tình huống | Given | When | Then |
|---|---|---|---|---|
| **AC-02.1.1** | Happy Path | Người dùng đã đăng nhập và CSDL có danh sách tiện ích. | Người dùng mở mục "Tiện ích" (hoặc lọc theo `category = court`). | Hệ thống hiển thị đầy đủ danh sách tiện ích khớp bộ lọc kèm giờ mở cửa, phí và trạng thái cần đặt lịch hay không. |
| **AC-02.1.2** | Alternative | Người dùng nhập từ khóa `keyword = "bóng chuyền bãi biển"` không tồn tại trong hệ thống. | Người dùng bấm tìm kiếm. | Hệ thống trả về danh sách rỗng và hiển thị thông báo *"Không tìm thấy tiện ích phù hợp"*. |
| **AC-02.1.3** | Exception | Người dùng chưa đăng nhập hoặc truyền `category` không hợp lệ. | Gửi yêu cầu tới API lấy danh sách tiện ích. | Chưa đăng nhập trả HTTP `401`; tham số không hợp lệ trả HTTP `400`. |
| **AC-02.1.4** | Timeout | Máy chủ hoặc CSDL phản hồi quá thời gian chờ. | Người dùng tải trang Tiện ích. | Giao diện hiển thị trạng thái lỗi tải dữ liệu kèm nút *"Thử lại"*, không bị treo trắng trang. |
| **AC-02.1.5** | Conflict | *(Không áp dụng — thao tác chỉ đọc dữ liệu.)* | – | – |

#### User Story ID: `US-02.2`
| AC ID | Loại tình huống | Given | When | Then |
|---|---|---|---|---|
| **AC-02.2.1** | Happy Path | Sân cầu lông 1 mở cửa `06:00–22:00`, ngày `2026-12-04` đã có 1 lịch `confirmed` lúc `19:00–20:00` và 1 lịch `cancelled` lúc `18:00–19:00`. | Người dùng chọn Sân cầu lông 1 và ngày `2026-12-04`. | Hệ thống hiển thị `19:00–20:00` là `booked`, còn `18:00–19:00` và các khung giờ khác là `available`. |
| **AC-02.2.2** | Alternative | Tiện ích được chọn là Bể bơi bốn mùa (`requires_booking = false`), hoặc là BBQ Ngọc Trai khi Cư dân đang chọn căn hộ Sapphire. | Người dùng xem chi tiết tiện ích. | Với bể bơi: báo phục vụ tự do, không hiện nút đặt. Với BBQ Ngọc Trai: đánh dấu `zone_allowed = false` và khóa nút đặt kèm lý do phân khu. |
| **AC-02.2.3** | Exception | Người dùng chọn `date` trong quá khứ hoặc `amenity_id` không tồn tại. | Gửi yêu cầu kiểm tra lịch trống. | Hệ thống trả HTTP `400` (ngày quá khứ) hoặc `404` (không tìm thấy tiện ích) kèm thông báo lỗi rõ ràng. |
| **AC-02.2.4** | Timeout | Kết nối tới Backend bị gián đoạn khi đang tải lưới khung giờ. | Người dùng chọn ngày mới để xem lịch trống. | Hiển thị thông báo mất kết nối và cho phép tải lại. |
| **AC-02.2.5** | Conflict | Khung giờ vừa hiển thị `available` nhưng ngay lúc đó có cư dân khác đặt thành công. | Người dùng tải lại hoặc bấm sang `UC-03` để đặt khung giờ đó. | Khi tải lại hiển thị đúng `booked`; nếu đã lỡ bấm đặt thì `UC-03` sẽ chặn ở lớp kiểm tra xung đột (`409 Conflict`). |

## 11. Các sơ đồ phân tích của Use Case
- Sơ đồ tuần tự mức hệ thống (SSD): `01-ssd.drawio.png`
- Sơ đồ lớp: `02-class.drawio.png`
- Sơ đồ đối tượng: `03-object.drawio.png`
- Sơ đồ tuần tự mức nghiệp vụ: `04-seq-business.drawio.png`
- Sơ đồ giao tiếp mức nghiệp vụ: `05-comm-business.drawio.png`