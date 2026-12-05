# Thiết kế Lưu trữ Cố định (Cơ sở dữ liệu)

## 1. Lựa chọn hệ quản trị CSDL & Quy tắc ánh xạ

### 1.1. Lựa chọn hệ quản trị CSDL
Hệ thống sử dụng **CSDL quan hệ ** triển khai trên **SQLite** (tệp `backend/app.db`)
- Bật sẵn các cấu hình an toàn khi mở kết nối:
  - `PRAGMA foreign_keys = ON;` (ép kiểm tra khóa ngoại).
  - `PRAGMA journal_mode = WAL;` (tăng hiệu năng đọc song song với ghi).

### 1.2. Ánh xạ từ mô hình lĩnh vực sang bảng CSDL
- **R1 & R2:** Ánh xạ từng đối tượng lĩnh vực sang một bảng quan hệ và từng thuộc tính đơn trị sang một cột của bảng (`users`, `apartments`, `amenities`, `bookings`, `tickets`).
- **R5 (Thuộc tính đa trị):** Một phiếu phản ánh (`tickets`) có thể đính kèm từ `0..10` tệp ảnh/video → tách thành bảng con `ticket_attachments` với khóa ngoại `ticket_id`.
- **R6 (Quan hệ nhiều–nhiều `N–N`):** Một người dùng có thể sở hữu/cư trú tại nhiều căn hộ và một căn hộ có thể gắn với nhiều tài khoản → tách thành bảng liên kết `user_apartments` chứa cặp khóa ngoại `(user_id, apartment_id)` và ràng buộc `UNIQUE(user_id, apartment_id)`.
- **R7 (Quan hệ một–nhiều `1–N`):** Bổ sung khóa ngoại ở bảng phía nhiều (ví dụ `bookings.user_id`, `bookings.apartment_id`, `bookings.amenity_id`, `tickets.user_id`, `tickets.apartment_id`, `tickets.updated_by`).

---

## 2. Sơ đồ bảng CSDL quan hệ

![Sơ đồ CSDL 7 bảng](./diagrams/04-csdl-tables.drawio.png)

**Tóm tắt các mối quan hệ giữa 7 bảng:**
- `users` (`1..1`) - (`0..*`) `user_apartments` (`0..*`) - (`1..1`) `apartments`: liên kết `N–N` giữa tài khoản cư dân và căn hộ.
- `users` (`1..1`) - (`0..*`) `bookings`: mỗi lịch đặt do một cư dân thực hiện.
- `apartments` (`1..1`) - (`0..*`) `bookings`: mỗi lịch đặt gắn với căn hộ đang thao tác để kiểm tra quyền phân khu và hạn mức theo ngày.
- `amenities` (`1..1`) - (`0..*`) `bookings`: mỗi lịch đặt gắn với một tiện ích cụ thể.
- `users` (`1..1`) - (`0..*`) `tickets` (người gửi) và `users` (`0..1`) - (`0..*`) `tickets` (`updated_by`, cán bộ BQL cập nhật trạng thái).
- `apartments` (`1..1`) - (`0..*`) `tickets`: phản ánh sự cố gắn với căn hộ của cư dân.
- `tickets` (`1..1`) - (`0..*`) `ticket_attachments`: mỗi phiếu có từ `0` đến `10` tệp ảnh/video đính kèm (`ON DELETE CASCADE`).

---

## 3. Đặc tả chi tiết 7 bảng CSDL

### 3.1. Bảng `users` (Tài khoản người dùng)

| STT | Tên cột | Kiểu dữ liệu | Ràng buộc | Ghi chú |
|---|---|---|---|---|
| 1 | `id` | `INTEGER` | `PRIMARY KEY AUTOINCREMENT` | Mã định danh người dùng |
| 2 | `username` | `TEXT` | `NOT NULL, UNIQUE` | Tên đăng nhập duy nhất |
| 3 | `password_hash` | `TEXT` | `NOT NULL` | Mật khẩu đã băm bằng `bcrypt` |
| 4 | `full_name` | `TEXT` | `NOT NULL` | Họ và tên hiển thị |
| 5 | `phone` | `TEXT` | `NULL` | Số điện thoại liên hệ |
| 6 | `email` | `TEXT` | `NULL, UNIQUE` | Email liên hệ của cư dân / BQL |
| 7 | `role` | `TEXT` | `NOT NULL, CHECK(role IN ('resident','manager'))` | Vai trò (`resident` hoặc `manager`) |
| 8 | `is_active` | `INTEGER` | `NOT NULL DEFAULT 1` | Trạng thái hoạt động (`1`: mở, `0`: khóa) |
| 9 | `created_at` | `TEXT` | `NOT NULL` | Thời điểm tạo (ISO-8601) |
| **Khóa chính** | `id` | | | |
| **Khóa ngoại** | *Không có* | | | |

---

### 3.2. Bảng `apartments` (Căn hộ)

| STT | Tên cột | Kiểu dữ liệu | Ràng buộc | Ghi chú |
|---|---|---|---|---|
| 1 | `id` | `INTEGER` | `PRIMARY KEY AUTOINCREMENT` | Mã định danh căn hộ |
| 2 | `apartment_code` | `TEXT` | `NOT NULL, UNIQUE` | Mã căn hộ (ví dụ: `S2.03-1208`, `NT05-12`) |
| 3 | `zone` | `TEXT` | `NOT NULL` | Phân khu (`Sapphire 1`, `Sapphire 2`, `Ruby`, `Ngọc Trai`) |
| 4 | `building` | `TEXT` | `NOT NULL` | Tòa nhà hoặc dãy thấp tầng (ví dụ: `S2.03`, `R1.02`, `NT05`) |
| 5 | `floor` | `INTEGER` | `NULL` | Tầng căn hộ (`NULL` nếu là biệt thự/nhà phố) |
| **Khóa chính** | `id` | | | |
| **Khóa ngoại** | *Không có* | | | |

---

### 3.3. Bảng `user_apartments` (Liên kết Người dùng - Căn hộ `N–N`)

| STT | Tên cột | Kiểu dữ liệu | Ràng buộc | Ghi chú |
|---|---|---|---|---|
| 1 | `id` | `INTEGER` | `PRIMARY KEY AUTOINCREMENT` | Mã bản ghi liên kết |
| 2 | `user_id` | `INTEGER` | `NOT NULL` | Mã tài khoản cư dân |
| 3 | `apartment_id` | `INTEGER` | `NOT NULL` | Mã căn hộ được gắn |
| 4 | `relation_type` | `TEXT` | `NOT NULL DEFAULT 'owner', CHECK(relation_type IN ('owner','resident'))` | Vai trò với căn hộ (`owner`: chủ hộ, `resident`: thành viên/khách thuê) |
| 5 | `is_default` | `INTEGER` | `NOT NULL DEFAULT 0` | Căn hộ mặc định khi đăng nhập (`1`: mặc định) |
| **Khóa chính** | `id` | | | |
| **Khóa ngoại** | `user_id = users.id`, `apartment_id = apartments.id` *(kèm `UNIQUE(user_id, apartment_id)`)* | | | |

---

### 3.4. Bảng `amenities` (Tiện ích khu đô thị)

| STT | Tên cột | Kiểu dữ liệu | Ràng buộc | Ghi chú |
|---|---|---|---|---|
| 1 | `id` | `INTEGER` | `PRIMARY KEY AUTOINCREMENT` | Mã định danh tiện ích |
| 2 | `name` | `TEXT` | `NOT NULL` | Tên tiện ích (ví dụ: `Sân Cầu lông S2.03 - Sân 1`) |
| 3 | `category` | `TEXT` | `NOT NULL, CHECK(category IN ('sports','bbq','pool','gym'))` | Nhóm tiện ích (`sports`, `bbq`, `pool`, `gym`) |
| 4 | `zone` | `TEXT` | `NOT NULL` | Phân khu áp dụng (ví dụ: `Sapphire 1`, `Sapphire 2`, `Ruby`, `Ngọc Trai` hoặc `ALL`) |
| 5 | `open_time` | `TEXT` | `NOT NULL` | Giờ mở cửa định dạng `HH:MM` (ví dụ: `06:00`) |
| 6 | `close_time` | `TEXT` | `NOT NULL` | Giờ đóng cửa định dạng `HH:MM` (ví dụ: `22:00`) |
| 7 | `min_duration_min` | `INTEGER` | `NOT NULL DEFAULT 30` | Thời lượng đặt tối thiểu (phút) |
| 8 | `max_duration_min` | `INTEGER` | `NOT NULL DEFAULT 120` | Thời lượng đặt tối đa (phút) |
| 9 | `slot_step_min` | `INTEGER` | `NOT NULL DEFAULT 30` | Bước nhảy chọn giờ trên Timeline (phút) |
| 10 | `max_guests` | `INTEGER` | `NOT NULL DEFAULT 8` | Số người tối đa cho một lượt đặt |
| 11 | `requires_booking` | `INTEGER` | `NOT NULL DEFAULT 1` | `1`: cần đặt chỗ trước; `0`: mở tự do (ví dụ Gym ngoài trời) |
| 12 | `day_fee_per_hour` | `INTEGER` | `NOT NULL DEFAULT 0` | Đơn giá ban ngày (VNĐ/giờ) |
| 13 | `evening_fee_per_hour` | `INTEGER` | `NOT NULL DEFAULT 0` | Đơn giá buổi tối từ `17:30` (VNĐ/giờ, ví dụ phí chiếu sáng `40000`) |
| 14 | `flat_fee` | `INTEGER` | `NOT NULL DEFAULT 0` | Phí trọn gói theo lượt (ví dụ BBQ `200000`) |
| 15 | `description` | `TEXT` | `NULL` | Mô tả ngắn & lưu ý sử dụng |
| 16 | `is_active` | `INTEGER` | `NOT NULL DEFAULT 1` | `1`: đang phục vụ; `0`: tạm bảo trì |
| **Khóa chính** | `id` | | | |
| **Khóa ngoại** | *Không có* | | | |

---

### 3.5. Bảng `bookings` (Lịch đặt tiện ích)

*(Trạng thái lưu DB gồm `confirmed` và `cancelled`; trạng thái `Đang sử dụng` (`start_at <= now < end_at`) và `Đã hoàn thành` (`now >= end_at`) trong sơ đồ máy trạng thái được suy diễn tự động từ `status = 'confirmed'` và mốc thời gian thực để không cần tác vụ nền đồng bộ.)*

| STT | Tên cột | Kiểu dữ liệu | Ràng buộc | Ghi chú |
|---|---|---|---|---|
| 1 | `id` | `INTEGER` | `PRIMARY KEY AUTOINCREMENT` | Mã lịch đặt |
| 2 | `user_id` | `INTEGER` | `NOT NULL` | Cư dân tạo lịch đặt |
| 3 | `apartment_id` | `INTEGER` | `NOT NULL` | Căn hộ sử dụng khi đặt |
| 4 | `amenity_id` | `INTEGER` | `NOT NULL` | Tiện ích được đặt |
| 5 | `booking_date` | `TEXT` | `NOT NULL` | Ngày sử dụng (`YYYY-MM-DD`) phục vụ gom nhóm theo ngày |
| 6 | `start_at` | `TEXT` | `NOT NULL` | Thời điểm bắt đầu (ISO-8601, ví dụ `2026-12-05T18:00:00`) |
| 7 | `end_at` | `TEXT` | `NOT NULL, CHECK(end_at > start_at)` | Thời điểm kết thúc (ISO-8601) |
| 8 | `guest_count` | `INTEGER` | `NOT NULL DEFAULT 1, CHECK(guest_count >= 1)` | Số người tham gia dự kiến |
| 9 | `fee_amount` | `INTEGER` | `NOT NULL DEFAULT 0` | Phí dự kiến được chốt (snapshot) tại thời điểm đặt (VNĐ) |
| 10 | `status` | `TEXT` | `NOT NULL DEFAULT 'confirmed', CHECK(status IN ('confirmed','cancelled'))` | Trạng thái lưu trữ (`confirmed`, `cancelled`) |
| 11 | `note` | `TEXT` | `NULL` | Ghi chú thêm của cư dân (tối đa 255 ký tự) |
| 12 | `created_at` | `TEXT` | `NOT NULL` | Thời điểm tạo lịch |
| 13 | `updated_at` | `TEXT` | `NOT NULL` | Thời điểm cập nhật cuối |
| **Khóa chính** | `id` | | | |
| **Khóa ngoại** | `user_id = users.id`, `apartment_id = apartments.id`, `amenity_id = amenities.id` | | | |

---

### 3.6. Bảng `tickets` (Phiếu phản ánh / báo hỏng)

| STT | Tên cột | Kiểu dữ liệu | Ràng buộc | Ghi chú |
|---|---|---|---|---|
| 1 | `id` | `INTEGER` | `PRIMARY KEY AUTOINCREMENT` | Mã phiếu phản ánh |
| 2 | `user_id` | `INTEGER` | `NOT NULL` | Cư dân gửi phiếu |
| 3 | `apartment_id` | `INTEGER` | `NOT NULL` | Căn hộ phát sinh phản ánh |
| 4 | `title` | `TEXT` | `NOT NULL` | Tiêu đề tóm tắt sự cố |
| 5 | `category` | `TEXT` | `NOT NULL, CHECK(category IN ('electric','water','elevator','sanitation','security','other'))` | Danh mục sự cố |
| 6 | `location` | `TEXT` | `NOT NULL` | Vị trí cụ thể xảy ra sự cố |
| 7 | `description` | `TEXT` | `NOT NULL` | Mô tả chi tiết sự cố |
| 8 | `priority` | `TEXT` | `NOT NULL DEFAULT 'normal', CHECK(priority IN ('low','normal','high','urgent'))` | Mức độ ưu tiên (cư dân chọn ban đầu, BQL có thể điều chỉnh) |
| 9 | `status` | `TEXT` | `NOT NULL DEFAULT 'new', CHECK(status IN ('new','in_progress','done','cancelled'))` | Trạng thái xử lý phiếu |
| 10 | `manager_note` | `TEXT` | `NULL` | Ghi chú phản hồi / kết quả xử lý của BQL |
| 11 | `cancel_reason` | `TEXT` | `NULL` | Lý do cư dân tự hủy phiếu ở `UC-08` (tối đa 250 ký tự) |
| 12 | `updated_by` | `INTEGER` | `NULL` | Mã cán bộ BQL cập nhật trạng thái gần nhất |
| 13 | `created_at` | `TEXT` | `NOT NULL` | Thời điểm tạo phiếu |
| 14 | `updated_at` | `TEXT` | `NOT NULL` | Thời điểm cập nhật gần nhất |
| **Khóa chính** | `id` | | | |
| **Khóa ngoại** | `user_id = users.id`, `apartment_id = apartments.id`, `updated_by = users.id` | | | |

---

### 3.7. Bảng `ticket_attachments` (Tệp đính kèm phiếu phản ánh)

| STT | Tên cột | Kiểu dữ liệu | Ràng buộc | Ghi chú |
|---|---|---|---|---|
| 1 | `id` | `INTEGER` | `PRIMARY KEY AUTOINCREMENT` | Mã tệp đính kèm |
| 2 | `ticket_id` | `INTEGER` | `NOT NULL` | Mã phiếu sở hữu tệp |
| 3 | `file_name` | `TEXT` | `NOT NULL` | Tên tệp gốc của người dùng để hiển thị |
| 4 | `stored_name` | `TEXT` | `NOT NULL, UNIQUE` | Tên tệp UUID lưu cục bộ trong `uploads/tickets/` |
| 5 | `file_type` | `TEXT` | `NOT NULL, CHECK(file_type IN ('image','video'))` | Nhóm tệp (`image` hoặc `video`) |
| 6 | `mime_type` | `TEXT` | `NOT NULL` | Định dạng MIME (`image/jpeg`, `image/png`, `image/webp`, `video/mp4`, `video/webm`) |
| 7 | `file_size` | `INTEGER` | `NOT NULL` | Dung lượng tệp (byte; ảnh ≤ 5MB, video ≤ 20MB) |
| 8 | `created_at` | `TEXT` | `NOT NULL` | Thời điểm lưu tệp |
| **Khóa chính** | `id` | | | |
| **Khóa ngoại** | `ticket_id = tickets.id` (`ON DELETE CASCADE`) | | | |

---

## 4. Kiểm chứng chuẩn hóa 3NF & Tối ưu chỉ mục

### 4.1. Kiểm chứng các dạng chuẩn (1NF, 2NF, 3NF)
- **Đạt chuẩn 1NF:** Mọi cột đều mang giá trị nguyên tố, không có cột đa trị hay nhóm thuộc tính lặp (các căn hộ của một cư dân tách sang `user_apartments`; danh sách ảnh/video của một phiếu tách sang `ticket_attachments`).
- **Đạt chuẩn 2NF:** Cả 7 bảng đều dùng khóa chính đơn (`id`), không có thuộc tính không khóa phụ thuộc một phần vào khóa chính.
- **Đạt chuẩn 3NF:** Không có thuộc tính không khóa phụ thuộc bắc cầu vào thuộc tính không khóa khác.
  - *Lưu ý:* Cột `bookings.fee_amount` lưu **giá trị phí chốt tại thời điểm đặt**, không dùng để tính bắc cầu từ `amenities` nhằm giữ nguyên số tiền lịch sử ngay cả khi đơn giá tiện ích thay đổi trong tương lai. Cột `bookings.booking_date` được tách sẵn để hỗ trợ đánh chỉ mục tìm nhanh theo ngày.

### 4.2. Chỉ mục tối ưu truy vấn (`CREATE INDEX`)

| Tên chỉ mục | Bảng & Cột đánh chỉ mục | Mục đích tối ưu |
|---|---|---|
| `idx_bookings_amenity_date` | `bookings(amenity_id, booking_date, status)` | Tải nhanh Timeline trong ngày (`UC-02`) và kiểm tra trùng khung giờ (`UC-03`). |
| `idx_bookings_apt_date` | `bookings(apartment_id, booking_date, status)` | Kiểm tra hạn mức `1 lượt/ngày/căn hộ/nhóm tiện ích (category)` (`UC-03`). |
| `idx_bookings_user` | `bookings(user_id, created_at)` | Lọc danh sách lịch đặt cá nhân (`UC-04`). |
| `idx_tickets_user` | `tickets(user_id, created_at)` | Lọc danh sách phiếu của cư dân (`UC-07`). |
| `idx_tickets_status_created` | `tickets(status, created_at)` | BQL lọc và sắp xếp toàn bộ phiếu theo trạng thái (`UC-09`). |

---

## 5. Thiết kế tầng truy cập dữ liệu (Mẫu DAO)

Theo nguyên tắc thiết kế tầng quản lý dữ liệu (**DAO** - *Data Access Object*), toàn bộ câu lệnh SQL được đóng gói trong thư mục `backend/app/dao/`, tách hoàn toàn khỏi tầng nghiệp vụ `services/`:

| Lớp DAO | Bảng phụ trách | Các phương thức chính |
|---|---|---|
| `UserDAO` | `users`, `apartments`, `user_apartments` | `get_by_username(identifier)` *(tra theo `username` hoặc `email`)*, `get_by_id(user_id)`, `get_user_apartments(user_id)`, `user_owns_apartment(user_id, apartment_id)` |
| `AmenityDAO` | `amenities` | `list_by_zone(zone, category, keyword)`, `get_by_id(amenity_id)` |
| `BookingDAO` | `bookings` | `list_confirmed_by_amenity_and_date(amenity_id, booking_date)`, `count_confirmed_by_apartment_category_and_date(apartment_id, category, booking_date)`, `find_overlapping(conn, amenity_id, start_at, end_at)`, `create(conn, data)`, `list_by_user(user_id, status)`, `get_by_id(booking_id)`, `cancel(booking_id, updated_at)` |
| `TicketDAO` | `tickets`, `ticket_attachments` | `create_with_attachments(ticket_data, attachments)`, `list_by_user(user_id, status)`, `list_all(status, category, zone, keyword)`, `count_by_status()`, `get_detail_by_id(ticket_id)`, `update_status_if_matches(ticket_id, expected_statuses, new_status, priority, manager_note, updated_by, updated_at)` |

---

## 6. Bảo vệ CSDL: Giao dịch & Kiểm soát xung đột đồng thời

### 6.1. Cơ chế chống đặt trùng khung giờ 2 lớp (`UC-03`)
Để ngăn hai cư dân cùng bấm **Đặt tiện ích** vào một khung giờ giao nhau tại cùng thời điểm:
1. **Khóa xếp hàng trong tiến trình (`threading.Lock`):** Tuần tự hóa các thao tác ghi đặt lịch trên cùng ứng dụng Python.
2. **Giao dịch khóa loại trừ của SQLite (`BEGIN IMMEDIATE`):**
   - Trước khi kiểm tra và ghi dữ liệu, `BookingService` mở giao dịch bằng lệnh `BEGIN IMMEDIATE` để chiếm khóa ghi độc quyền ngay từ đầu.
   - Thực hiện truy vấn kiểm tra trùng lịch với điều kiện giao nhau hai đoạn thời gian trên các lịch `confirmed`:
     ```sql
     SELECT id FROM bookings
     WHERE amenity_id = ?
       AND status = 'confirmed'
       AND start_at < ?   -- new_end
       AND end_at   > ?   -- new_start
     LIMIT 1;
     ```
   - Nếu tồn tại bản ghi trùng → thực hiện **`ROLLBACK`** và trả về **`409 Conflict`**.
   - Nếu hợp lệ và không trùng → thực hiện **`INSERT INTO bookings ...`** và **`COMMIT`**.

### 6.2. Kiểm soát xung đột cập nhật phiếu phản ánh (`UC-08` vs `UC-10`)
Khi cư dân hủy phiếu (`UC-08`: chỉ hợp lệ khi `status = 'new'`) cùng lúc BQL tiếp nhận xử lý (`UC-10`: từ `new → in_progress`), DAO sử dụng câu lệnh cập nhật nguyên tử có kiểm tra trạng thái hiện tại:
```sql
UPDATE tickets
SET status = ?, manager_note = ?, updated_by = ?, updated_at = ?
WHERE id = ? AND status = ?;
```
Nếu `cursor.rowcount == 0` (trạng thái phiếu vừa bị thao tác khác thay đổi trước đó), hệ thống từ chối cập nhật và trả về **`409 Conflict`** để người dùng tải lại trạng thái mới nhất.
