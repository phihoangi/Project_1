# Test Cases — UC-01: Đăng nhập / Đăng xuất

- **Nguồn đặc tả:** [UC-01-dang-nhap/dac-ta.md](../../../01-phantich/use-cases/UC-01-dang-nhap/dac-ta.md)
- **Endpoint liên quan:** `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/logout`
- **Lưu ý đồng bộ:** Hệ thống hỗ trợ đăng nhập bằng **`username` hoặc `email`** (đều `UNIQUE` trong bảng `users`) để tương thích cả `dac-ta.md` lẫn Hợp đồng API.

---

## 1. `US-01.1` — Đăng nhập theo vai trò

| Mã TC | Mã AC | Loại | Dữ liệu đầu vào & Tiền điều kiện | Các bước thực hiện | Kết quả mong đợi (HTTP / DB / UI) | Cách test | Kết quả |
| :--- | :---: | :---: | :--- | :--- | :--- | :---: | :---: |
| **TC-01.1.1-1** | `AC-01.1.1` | Happy Path | Tài khoản Cư dân `cudan.s203` (`minhanh.s203@demo.vn` / `Password123!`) gắn 2 căn `S2.03-1208` (`is_default=1`) và `NT05-12`. | Gửi `POST /api/auth/login` (lần 1 bằng `username`, lần 2 bằng `email`) và đăng nhập trên `/login`. | HTTP `200`, trả `access_token`, `user` (`role="resident"`, `email`, **không** có `password_hash`), `apartments` gồm 2 phần tử; UI chọn sẵn `S2.03-1208` và chuyển tới `/amenities`. | `pytest` + UI | Chưa chạy |
| **TC-01.1.1-2** | `AC-01.1.1` | Happy Path | Tài khoản BQL `bql.admin` (`bql@demo.vn` / `Admin123!`, `role="manager"`). | Đăng nhập bằng `bql.admin` / `Admin123!`. | HTTP `200`, `user.role = "manager"`, `apartments = []`; UI chuyển hướng tới `/manager/tickets`. | `pytest` + UI | Chưa chạy |
| **TC-01.1.2** | `AC-01.1.2` | Alternative | Tài khoản `cudan.noapt` (`noapt@demo.vn` / `Password123!`, `role="resident"`, chưa có bản ghi trong `user_apartments`). | Đăng nhập bằng `cudan.noapt`. | HTTP `200`, `apartments = []`, `current_apartment_id = null`; UI vẫn cho vào chế độ xem thông tin chung và hiện banner nhắc liên hệ BQL để liên kết căn hộ. | `pytest` + UI | Chưa chạy |
| **TC-01.1.3-1** | `AC-01.1.3` | Exception | Ở màn hình `/login`; đầu vào rỗng `username = ""` hoặc `password = ""`. | Bấm **"Đăng nhập"** (và gọi thẳng API với chuỗi rỗng). | Trên UI chặn gửi và báo lỗi đỏ dưới ô trống; gọi thẳng API trả HTTP `422` (`VALIDATION_ERROR`). | `pytest` + UI | Chưa chạy |
| **TC-01.1.3-2** | `AC-01.1.3` | Exception | Tài khoản `cudan.s203` hợp lệ, nhập sai mật khẩu `"WrongPass999"`. | Gửi `POST /api/auth/login`. | HTTP `401`, `error.code = "AUTH_INVALID_CREDENTIALS"`, UI báo lỗi và giữ nguyên tên tài khoản đã gõ. | `pytest` + UI | Chưa chạy |
| **TC-01.1.3-3** | `AC-01.1.3` | Exception | Tài khoản `cudan.locked` có `is_active = 0` trong bảng `users`, nhập đúng mật khẩu. | Gửi `POST /api/auth/login`. | HTTP `401`, `error.code = "AUTH_INVALID_CREDENTIALS"` (từ chối cấp token cho tài khoản bị khóa). | `pytest` | Chưa chạy |
| **TC-01.1.4-1** | `AC-01.1.4` | Timeout | Sinh một JWT có `exp` đã quá hạn (`now - 60s`). | Gửi `GET /api/auth/me` với header `Authorization: Bearer <expired_jwt>`. | HTTP `401`, `error.code = "AUTH_REQUIRED"`; trên UI tự xóa phiên cũ và chuyển về `/login` kèm thông báo *"Phiên đăng nhập đã hết hạn"*. | `pytest` + UI | Chưa chạy |
| **TC-01.1.4-2** | `AC-01.1.4` | Timeout | Tắt Backend hoặc bật chế độ Offline trong trình duyệt. | Bấm **"Đăng nhập"** trên `/login`. | Nút bấm mở khóa lại, hiển thị *"Không thể kết nối máy chủ, vui lòng thử lại"*, không treo trắng trang. | UI | Chưa chạy |
| **TC-01.1.5** | `AC-01.1.5` | Conflict | `cudan.s203` đã đăng nhập ở phiên thứ nhất. | Gọi tiếp `POST /api/auth/login` tạo phiên thứ hai cho `cudan.s203`. | Cả 2 token đều gọi `GET /api/auth/me` trả `200 OK`, không phát sinh xung đột ghi CSDL. | `pytest` | Chưa chạy |

---

## 2. `US-01.2` — Chọn và chuyển đổi căn hộ thao tác

| Mã TC | Mã AC | Loại | Dữ liệu đầu vào & Tiền điều kiện | Các bước thực hiện | Kết quả mong đợi (HTTP / DB / UI) | Cách test | Kết quả |
| :--- | :---: | :---: | :--- | :--- | :--- | :---: | :---: |
| **TC-01.2.1** | `AC-01.2.1` | Happy Path | `cudan.s203` đang đăng nhập, mặc định chọn `S2.03-1208` (`Sapphire 2`). | 1. Trên `ApartmentSwitcher`, chọn `NT05-12` (`Ngọc Trai`).<br>2. Nhấn F5 tải lại trang. | Context Pill đổi sang `NT05-12 • Ngọc Trai`, danh sách tiện ích tự tải lại theo phân khu `Ngọc Trai`; sau khi F5 vẫn giữ nguyên `NT05-12` nhờ `localStorage`. | UI | Chưa chạy |
| **TC-01.2.2** | `AC-01.2.2` | Exception | `cudan.s101` đăng nhập (chỉ sở hữu `S1.01-0805`, `id=3`), cố truyền `apartment_id = 1` (`S2.03-1208`). | Gửi `POST /api/bookings` (hoặc `POST /api/tickets`) với `apartment_id = 1`. | Backend đối chiếu `user_apartments` và từ chối bằng HTTP `403`, `error.code = "APARTMENT_ACCESS_DENIED"`. | `pytest` | Chưa chạy |

---

## 3. `US-01.3` — Đăng xuất

| Mã TC | Mã AC | Loại | Dữ liệu đầu vào & Tiền điều kiện | Các bước thực hiện | Kết quả mong đợi (HTTP / DB / UI) | Cách test | Kết quả |
| :--- | :---: | :---: | :--- | :--- | :--- | :---: | :---: |
| **TC-01.3.1-1** | `AC-01.3.1` | Happy Path | `cudan.s203` đang đăng nhập hợp lệ. | Bấm nút **"Đăng xuất"** (`POST /api/auth/logout`), sau đó gõ URL `/my-bookings` trên trình duyệt. | API trả HTTP `200`; trình duyệt xóa sạch JWT & `current_apartment_id`, điều hướng về `/login` và chặn vào lại `/my-bookings`. | `pytest` + UI | Chưa chạy |
| **TC-01.3.1-2** | `AC-01.3.1` | Exception | Người dùng chưa đăng nhập (không gửi Bearer token). | Gọi `POST /api/auth/logout` hoặc `GET /api/auth/me`. | HTTP `401`, `error.code = "AUTH_REQUIRED"`. | `pytest` | Chưa chạy |
