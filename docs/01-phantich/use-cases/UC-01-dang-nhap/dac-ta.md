# Use Case: Đăng nhập/Đăng xuất

## 1. Thông tin chung
- **Mã Use Case:** UC-01
- **Mức quan trọng:** Cao
- **Tác nhân:** Cư dân / Ban quản lý
- **Sự kiện kích hoạt:** *Tác nhân mở hệ thống khi chưa đăng nhập (hoặc bấm nút "Đăng xuất" khi đang trong phiên làm việc)*

## 2. Mô tả ngắn gọn
Use case mô tả sự tương tác giữa cư dân hoặc ban quản lý với hệ thống khi muốn xác thực tài khoản để truy cập các chức năng đúng vai trò, hoặc thoát khỏi phiên làm việc hiện tại.

## 3. Tiền điều kiện
- Với đăng nhập: Tài khoản của tác nhân đã tồn tại trong cơ sở dữ liệu.
- Với đăng xuất: Tác nhân đã đăng nhập vào hệ thống.

## 4. Luồng sự kiện cơ sở (Đăng nhập)
1. Tác nhân truy cập vào hệ thống web
2. Hệ thống hiển thị màn hình đăng nhập
3. Tác nhân nhập email và mật khẩu rồi bấm nút "Đăng nhập"
4. Hệ thống thực hiện luồng con **S-1**: Kiểm tra thông tin tài khoản
5. Nếu vai trò là cư dân, hệ thống truy vấn danh sách các căn hộ gắn với tài khoản đó và mặc định chọn căn hộ đầu tiên làm căn hộ đang thao tác
6. Hệ thống cấp mã phiên đăng nhập (access_token) gắn với vai trò (resident hoặc manager) và chuyển hướng tác nhân đến trang chính tương ứng

## 5. Các luồng con
- **S-1: Kiểm tra thông tin tài khoản**
  1. Hệ thống kiểm tra email và mật khẩu không bị bỏ trống và email đúng định dạng.
  2. Hệ thống tìm bản ghi người dùng theo email trong CSDL.
  3. Hệ thống đối chiếu mật khẩu người dùng nhập với mật khẩu đã mã hóa lưu trong CSDL.
  4. Xác nhận hợp lệ và trả về thông tin người dùng (id, full_name, role, apartment_code).
- **S-2: Đăng xuất khỏi hệ thống**
  1. Tác nhân bấm nút "Đăng xuất" trên thanh điều hướng.
  2. Hệ thống xóa access_token và thông tin phiên đang lưu trên trình duyệt.
  3. Hệ thống chuyển tác nhân quay về màn hình Đăng nhập.
- **S-3: Chuyển căn hộ đang thao tác**
  0. Chỉ áp dụng cho Cư dân có từ 2 căn hộ trở lên
  1. Cư dân chọn một căn hộ khác từ danh sách apartments trên thanh điều hướng
  2. Hệ thống cập nhật current_apartment_id trong phiên hiện tại
  3. Hệ thống tải lại ngữ cảnh quyền lợi phân khu và dữ liệu theo căn hộ vừa chọn
## 6. Luồng sự kiện thay thế / ngoại lệ

| STT | Vị trí | Điều kiện | Hành động | Vị trí quay lại |
|---|---|---|---|---|
| 1 | Ở bước 3 | Nếu tác nhân bỏ trống email hoặc mật khẩu, hoặc email sai định dạng | Hệ thống hiển thị thông báo lỗi "Vui lòng nhập đầy đủ email hợp lệ và mật khẩu" | Quay lại bước 3 |
| 2 | Ở bước 4 | Nếu email không tồn tại hoặc mật khẩu không khớp | Hệ thống từ chối đăng nhập (HTTP 401) và báo "Email hoặc mật khẩu không đúng" | Quay lại bước 3 |
| 3 | Ở bước 5 | Nếu tài khoản cư dân chưa được gắn với căn hộ nào trong CSDL |Hệ thống vẫn cho đăng nhập ở chế độ chỉ xem thông tin chung và hiển thị thông báo "Tài khoản chưa liên kết căn hộ, vui lòng liên hệ BQL" | Tiếp tục bước 6 |
| 4 | Sau bước 6 | Nếu Cư dân có ≥ 2 căn hộ và chọn đổi căn hộ trên thanh điều hướng | Hệ thống thực hiện luồng con S-3 (Chuyển căn hộ đang thao tác)| Kết thúc nhánh S-3 |
| 5 | Sau bước 6 | Nếu tác nhân đang đăng nhập và bấm nút "Đăng xuất" | Hệ thống thực hiện luồng con S-2 (Đăng xuất) | Kết thúc UC |

## 7. Dữ liệu đầu vào (Input)

| STT | Trường dữ liệu | Mô tả | Bắt buộc | Điều kiện hợp lệ | Ví dụ |
|---|---|---|---|---|---|
| 1 | email | Email tài khoản đăng nhập | Có | Chuỗi đúng định dạng email, độ dài ≤ 120 ký tự | an.s203@oceanpark.demo |
| 2 | password | Mật khẩu tài khoản | Có | Chuỗi không rỗng, tối thiểu 8 ký tự | demo1234 |

## 8. Dữ liệu đầu ra (Output)

| STT | Trường dữ liệu | Mô tả | Định dạng hiển thị | Ví dụ |
|---|---|---|---|---|
| 1 | access_token | Mã phiên đăng nhập (JWT) lưu phía trình duyệt | Chuỗi ký tự (không hiển thị lên UI) | eyJhbGciOi... |
| 2 | full_name | Họ tên người dùng hiển thị trên thanh tiêu đề | Chuỗi văn bản | Nguyễn Văn An |
| 3 | role | Vai trò để phân quyền màn hình | resident hoặc manager | resident |
| 4 | apartments | Danh sách căn hộ gắn với tài khoản (rỗng với manager) | Danh sách { id, code, zone } (hiển thị dạng dropdown nếu ≥ 2 căn) | [{"id": 1, "code": "S2.03-1208", "zone": "sapphire"}, {"id": 5, "code": "NT-05", "zone": "ngoc_trai"}] |
| 5 | current_apartment_id | ID căn hộ đang chọn để thao tác | Số nguyên (hoặc null nếu là manager/chưa có căn hộ) | 1 |
## 9. Hậu điều kiện
- Đăng nhập thành công: Phiên làm việc được thiết lập đúng vai trò; nếu là Cư dân có căn hộ thì current_apartment_id được gán sẵn
- Chuyển căn hộ: Các thao tác đặt tiện ích / gửi phiếu tiếp theo sẽ gắn với căn hộ mới vừa chọn
- Đăng xuất: Phiên làm việc bị hủy, trình duyệt quay về màn hình Đăng nhập

## 10. User Story và Acceptance Criteria
### 10.1. User Story Backlog
| ID | Actor | User Story | Business Value | Assumption/Open Question |
|---|---|---|---|---|
| **US-01.1** | Cư dân, Ban quản lý | Là cư dân hoặc ban quản lý, tôi muốn đăng nhập bằng email và mật khẩu, để truy cập đúng các chức năng theo vai trò của mình. | **Cao** - Nền tảng bảo mật & phân quyền cho toàn bộ hệ thống. | Giả định tài khoản được BQL tạo sẵn trong CSDL; chưa làm chức năng tự đăng ký/quên mật khẩu|
| **US-01.2** | Cư dân | Là cư dân sở hữu nhiều căn hộ, tôi muốn chọn và chuyển đổi căn hộ đang thao tác, để đặt tiện ích và gửi phiếu đúng theo căn hộ và phân khu cần dùng | **Trung bình** - Phản ánh đúng thực tế cư dân sở hữu nhiều căn hộ | Giả định mặc định chọn căn hộ đầu tiên ngay khi đăng nhập; việc thay đổi danh sách sở hữu do BQL quản lý ngoài hệ thống|
| **US-01.3** | Cư dân, Ban quản lý | Là cư dân hoặc ban quản lý, tôi muốn đăng xuất khỏi hệ thống khi dùng xong, để đảm bảo an toàn tài khoản trên thiết bị | **Trung bình** - Bảo vệ phiên đăng nhập trên thiết bị dùng chung | Phiên đăng nhập dùng JWT lưu trên trình duyệt, tự hết hạn sau 24 giờ |
---
### 10.2. Acceptance Criteria
#### User Story ID: `US-01.1`
| AC ID | Loại tình huống | Given | When | Then |
|---|---|---|---|---|
| **AC-01.1.1** | Happy Path | Tài khoản Cư dân (có ≥ 1 căn hộ) hoặc BQL hợp lệ đã tồn tại trong CSDL | Người dùng nhập đúng `email`, `password` và bấm "Đăng nhập" | Hệ thống trả về `access_token`, thông tin vai trò (`role`), danh sách `apartments` (mặc định chọn căn đầu tiên nếu là cư dân) và chuyển tới trang chính đúng vai trò. |
| **AC-01.1.2** | Alternative | Tài khoản có `role = resident` hợp lệ nhưng chưa được gắn căn hộ nào trong CSDL. | Cư dân nhập đúng `email`, `password` và bấm "Đăng nhập" | Hệ thống vẫn cho đăng nhập ở chế độ xem thông tin chung (`apartments = []`, `current_apartment_id = null`) và hiện thông báo liên hệ BQL để liên kết căn hộ |
| **AC-01.1.3** | Exception | Người dùng ở màn hình Đăng nhập. | Bỏ trống `email`/`password`, nhập sai định dạng email, hoặc nhập sai email/mật khẩu rồi bấm "Đăng nhập" | Nếu thiếu/sai định dạng: báo lỗi ngay trên form. Nếu sai tài khoản: trả HTTP `401` và báo *"Email hoặc mật khẩu không đúng"*. |
| **AC-01.1.4** | Timeout | Người dùng đã đăng nhập nhưng `access_token` đã quá thời hạn (24 giờ) hoặc máy chủ không phản hồi quá thời gian chờ | Người dùng gửi yêu cầu truy cập trang cần xác thực | Nếu token hết hạn: hệ thống trả HTTP `401`, xóa phiên cũ và chuyển về màn hình Đăng nhập kèm thông báo *"Phiên đăng nhập đã hết hạn"*. Nếu quá giờ kết nối: báo *"Không thể kết nối máy chủ, vui lòng thử lại"*. |
| **AC-01.1.5** | Conflict | *(Không phát sinh xung đột ghi dữ liệu ở bước đăng nhập; cho phép cùng 1 tài khoản đăng nhập bình thường trên phiên mới.)* | – | – |
#### User Story ID: `US-01.2`
| AC ID | Loại tình huống | Given | When | Then |
|---|---|---|---|---|
| **AC-01.2.1** | Happy Path | Cư dân đã đăng nhập và sở hữu 2 căn hộ (ví dụ: `S2.03-1208` và `NT-05`), đang chọn `S2.03-1208` | Cư dân chọn chuyển sang căn hộ `NT-05` trên thanh điều hướng | Hệ thống cập nhật `current_apartment_id` sang `NT-05` và tải lại ngữ cảnh phân khu cho các thao tác tiếp theo |
| **AC-01.2.2** | Exception | Cư dân đang đăng nhập chỉ sở hữu căn hộ `S2.03-1208`. | Cư dân cố gửi mã `apartment_id` của căn hộ không thuộc sở hữu của mình | Backend kiểm tra bảng liên kết `user_apartments` và từ chối bằng HTTP `403 Forbidden` |
#### User Story ID: `US-01.3`
| AC ID | Loại tình huống | Given | When | Then |
|---|---|---|---|---|
| **AC-01.3.1** | Happy Path | Người dùng đang ở trạng thái đã đăng nhập | Người dùng bấm nút "Đăng xuất" | Hệ thống xóa `access_token` và `current_apartment_id` trên trình duyệt, chuyển về màn hình Đăng nhập và chặn truy cập lại các trang yêu cầu xác thực |


## 11. Các sơ đồ phân tích của Use Case
- Sơ đồ tuần tự mức hệ thống (SSD): `01-ssd.drawio.png`
- Sơ đồ lớp: `02-class.drawio.png`
- Sơ đồ đối tượng: `03-object.drawio.png`
- Sơ đồ tuần tự mức nghiệp vụ: `04-seq-business.drawio.png`
- Sơ đồ giao tiếp mức nghiệp vụ: `05-comm-business.drawio.png`