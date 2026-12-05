# 04. Hợp đồng API (REST API Contract)

Tài liệu này quy định hợp đồng giao tiếp HTTP/REST giữa Frontend (React SPA) và Backend (FastAPI) cho toàn bộ 11 Use Case (`UC-01` .. `UC-11`) của hệ thống, đồng bộ với thiết kế CSDL tại [02-thiet-ke-csdl.md](./02-thiet-ke-csdl.md) và thiết kế lớp/AI tại [03-thiet-ke-lop-va-ai.md](./03-thiet-ke-lop-va-ai.md).

---

## 1. Quy ước chung (API Conventions)

- **Base URL (cục bộ):** `http://localhost:8000` (tiền tố API: `/api`, tệp tĩnh đính kèm: `/uploads/tickets/{stored_name}`).
- **Định dạng dữ liệu:**
  - Mặc định `Content-Type: application/json; charset=utf-8` cho request/response JSON.
  - Riêng `POST /api/tickets` (`UC-06`) sử dụng `multipart/form-data` để tải lên từ `0..10` tệp ảnh/video kèm thông tin phiếu.
- **Chuẩn thời gian:**
  - Ngày: `YYYY-MM-DD` (ví dụ `2026-12-05`).
  - Giờ trong ngày: `HH:MM` (ví dụ `18:00`).
  - Dấu thời gian đầy đủ (ISO-8601, múi giờ hệ thống `+07:00`): `YYYY-MM-DDTHH:MM:SS` (ví dụ `2026-12-05T18:00:00`).
- **Xác thực & Phân quyền:**
  - Sử dụng JWT Bearer Token trong HTTP Header: `Authorization: Bearer <access_token>`.
  - Vai trò (`users.role`): `resident` (Cư dân) và `manager` (Ban quản lý).
  - Các endpoint yêu cầu đúng vai trò sẽ trả `403 Forbidden` nếu sai quyền hoặc cư dân thao tác lên căn hộ/dữ liệu không thuộc sở hữu của mình.
- **Bảng mã trạng thái HTTP sử dụng:**

| Mã HTTP | Ý nghĩa | Khi nào trả về |
| :--- | :--- | :--- |
| `200 OK` | Thành công | Truy vấn danh sách/chi tiết, cập nhật, hủy, đăng xuất, hỏi đáp AI. |
| `201 Created` | Tạo mới thành công | Tạo lịch đặt tiện ích (`POST /api/bookings`), tạo phiếu phản ánh (`POST /api/tickets`). |
| `400 Bad Request` | Vi phạm luật nghiệp vụ đầu vào | Đặt ngoài giờ mở cửa, đặt trong quá khứ, sai bước nhảy thời lượng, nhảy cóc trạng thái `new -> done`. |
| `401 Unauthorized` | Chưa xác thực / Token không hợp lệ | Sai tên đăng nhập hoặc mật khẩu, thiếu token, token hết hạn. |
| `403 Forbidden` | Không đủ quyền | Sai vai trò (`resident`/`manager`), đặt tiện ích khác phân khu căn hộ, xem/hủy dữ liệu người khác. |
| `404 Not Found` | Không tìm thấy tài nguyên | `amenity_id`, `booking_id`, `ticket_id`, `apartment_id` hoặc tệp đính kèm không tồn tại. |
| `409 Conflict` | Xung đột trạng thái / đồng thời | Trùng khung giờ đặt tiện ích, vượt hạn mức 1 đơn/ngày/căn hộ/nhóm tiện ích, sửa/hủy khi trạng thái đã đổi đồng thời. |
| `413 Payload Too Large` | Tệp vượt dung lượng cho phép | Ảnh `> 5MB` hoặc video `> 20MB` khi gửi phiếu phản ánh. |
| `415 Unsupported Media Type` | Định dạng tệp không hợp lệ | MIME thực tế không thuộc `image/jpeg`, `image/png`, `image/webp`, `video/mp4`, `video/webm`. |
| `422 Unprocessable Entity` | Sai kiểu dữ liệu schema (Pydantic) | Thiếu trường bắt buộc, sai định dạng ngày/giờ, vượt số tệp tối đa (`> 10`). |
| `500 Internal Server Error` | Lỗi hệ thống không mong muốn | Lỗi bất ngờ phía máy chủ (riêng lỗi Gemini API được bắt và fallback về `200 OK` với `fallback: true`). |

- **Khuôn JSON lỗi thống nhất:**

```json
{
  "error": {
    "code": "BOOKING_TIME_CONFLICT",
    "message": "Khung giờ 18:00 - 19:00 vừa có người đặt trước.",
    "details": {
      "amenity_id": 1,
      "booking_date": "2026-12-05"
    }
  }
}
```

---

## 2. Bảng tổng hợp Endpoint

| Router | Method & Path | Mã UC | Quyền truy cập | Mô tả ngắn |
| :--- | :--- | :--- | :--- | :--- |
| `main.py` | `GET /api/health` | — | Công khai | Kiểm tra trạng thái máy chủ & kết nối SQLite |
| `main.py` | `GET /uploads/tickets/{stored_name}` | `UC-07`, `UC-09` | Công khai / Tĩnh | Phục vụ tệp ảnh/video đính kèm theo UUID |
| `auth.py` | `POST /api/auth/login` | `UC-01` | Công khai | Đăng nhập, trả JWT + thông tin user & căn hộ |
| `auth.py` | `GET /api/auth/me` | `UC-01` | Đã đăng nhập | Lấy hồ sơ người dùng hiện tại & danh sách căn hộ |
| `auth.py` | `POST /api/auth/logout` | `UC-01` | Đã đăng nhập | Đăng xuất (client xóa token; ghi nhận phiên) |
| `amenities.py` | `GET /api/amenities` | `UC-02` | Đã đăng nhập | Lọc/tìm kiếm tiện ích theo phân khu, nhóm, từ khóa |
| `amenities.py` | `GET /api/amenities/{amenity_id}/slots` | `UC-02` | Đã đăng nhập | Lấy các khung giờ đã đặt & trạng thái slot theo ngày |
| `bookings.py` | `POST /api/bookings` | `UC-03` | `resident` | Tạo lịch đặt tiện ích (khóa đồng thời, tính phí ngày/đêm) |
| `bookings.py` | `GET /api/bookings/me` | `UC-04` | `resident` | Xem danh sách lịch đặt của bản thân |
| `bookings.py` | `PATCH /api/bookings/{booking_id}/cancel` | `UC-05` | `resident` | Hủy lịch đặt còn hiệu lực của bản thân |
| `tickets.py` | `POST /api/tickets` | `UC-06` | `resident` | Gửi phiếu phản ánh/báo hỏng kèm `0..10` tệp ảnh/video |
| `tickets.py` | `GET /api/tickets/me` | `UC-07` | `resident` | Xem danh sách phiếu phản ánh đã gửi |
| `tickets.py` | `GET /api/tickets/{ticket_id}` | `UC-07`, `UC-09` | Chủ phiếu / `manager` | Xem chi tiết 1 phiếu kèm danh sách tệp đính kèm |
| `tickets.py` | `PATCH /api/tickets/{ticket_id}/cancel` | `UC-08` | `resident` | Cư dân hủy phiếu của mình khi đang ở trạng thái `new` |
| `tickets.py` | `GET /api/manager/tickets` | `UC-09` | `manager` | BQL lọc danh sách toàn bộ phiếu & thống kê số lượng |
| `tickets.py` | `PATCH /api/manager/tickets/{ticket_id}/status` | `UC-10` | `manager` | BQL chuyển trạng thái 1 chiều (`new -> in_progress -> done`) |
| `ai.py` | `POST /api/ai/ask` | `UC-11` | Đã đăng nhập | Hỏi đáp nội quy khu đô thị qua RAG + Guardrail 3 lớp |

*(Bổ sung kiểm tra sức khỏe: `GET /api/health` trả `200 OK` với `{"status": "ok", "database": "sqlite"}`.)*

---

## 3. Nhóm Auth (`UC-01` — `routers/auth.py`)

### 3.1. `POST /api/auth/login`
Xác thực tài khoản bằng `username` **hoặc `email`** (truyền chung qua trường `username`) và `password` (`bcrypt`), trả về JWT token cùng danh sách căn hộ gắn với tài khoản từ bảng `user_apartments` & `apartments`.

* **Request Body (`application/json`):**
```json
{
  "username": "cudan.s203",
  "password": "Password123!"
}
```

* **Response `200 OK`:**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "token_type": "bearer",
  "user": {
    "id": 2,
    "username": "cudan.s203",
    "full_name": "Nguyễn Minh Anh",
    "email": "minhanh.s203@demo.vn",
    "phone": "0912345678",
    "role": "resident"
  },
  "apartments": [
    {
      "apartment_id": 1,
      "apartment_code": "S2.03-1208",
      "zone": "Sapphire 2",
      "building": "S2.03",
      "floor": 12,
      "relation_type": "owner",
      "is_default": true
    },
    {
      "apartment_id": 4,
      "apartment_code": "NT05-12",
      "zone": "Ngọc Trai",
      "building": "NT05",
      "floor": null,
      "relation_type": "resident",
      "is_default": false
    }
  ]
}
```

* **Lỗi có thể trả:** `401 AUTH_INVALID_CREDENTIALS` (sai tài khoản/mật khẩu hoặc tài khoản bị khóa `is_active = 0`).

### 3.2. `GET /api/auth/me`
Trả về đối tượng `user` và `apartments[]` theo cấu trúc giống `POST /api/auth/login` (không kèm `access_token`). Yêu cầu `Authorization: Bearer <token>`.

### 3.3. `POST /api/auth/logout`
Yêu cầu JWT hợp lệ; trả `200 OK`:
```json
{
  "message": "Đăng xuất thành công."
}
```

---

## 4. Nhóm Tiện ích & Lịch trống (`UC-02` — `routers/amenities.py`)

### 4.1. `GET /api/amenities`
Liệt kê các tiện ích đang phục vụ (`is_active = 1`).

* **Query Parameters (tùy chọn):**
  * `zone`: `Sapphire 1` | `Sapphire 2` | `Ruby` | `Ngọc Trai` | `ALL` (khi truyền tên phân khu của căn hộ, hệ thống trả các tiện ích có `zone = <giá trị>` hoặc `zone = 'ALL'`).
  * `category`: `sports` | `bbq` | `pool` | `gym`.
  * `keyword`: chuỗi tìm kiếm theo tên hoặc mô tả tiện ích.

* **Response `200 OK`:**
```json
{
  "items": [
    {
      "id": 1,
      "name": "Sân Cầu lông S2.03 - Sân 1",
      "category": "sports",
      "zone": "Sapphire 2",
      "open_time": "06:00",
      "close_time": "22:00",
      "min_duration_min": 30,
      "max_duration_min": 120,
      "slot_step_min": 30,
      "max_guests": 6,
      "requires_booking": true,
      "day_fee_per_hour": 0,
      "evening_fee_per_hour": 40000,
      "flat_fee": 0,
      "description": "Sân cầu lông ngoài trời khu S2.03, tính phí chiếu sáng từ 17:30."
    }
  ],
  "total": 1
}
```

### 4.2. `GET /api/amenities/{amenity_id}/slots`
Lấy lịch đã đặt và các khung giờ gợi ý theo `slot_step_min` trong 1 ngày để vẽ Timeline đặt chỗ.

* **Query Parameters:**
  * `date` *(bắt buộc)*: `YYYY-MM-DD` (ví dụ `2026-12-05`).

* **Response `200 OK`:**
```json
{
  "amenity_id": 1,
  "amenity_name": "Sân Cầu lông S2.03 - Sân 1",
  "date": "2026-12-05",
  "open_time": "06:00",
  "close_time": "22:00",
  "slot_step_min": 30,
  "requires_booking": true,
  "booked_ranges": [
    {
      "start_time": "17:00",
      "end_time": "18:00"
    }
  ],
  "slots": [
    { "start_time": "16:30", "end_time": "17:00", "status": "available" },
    { "start_time": "17:00", "end_time": "17:30", "status": "booked" },
    { "start_time": "17:30", "end_time": "18:00", "status": "booked" },
    { "start_time": "18:00", "end_time": "18:30", "status": "available" }
  ]
}
```

* **Lỗi có thể trả:** `404 AMENITY_NOT_FOUND`, `422` (sai định dạng `date`).

---

## 5. Nhóm Đặt & Hủy lịch (`UC-03`, `UC-04`, `UC-05` — `routers/bookings.py`)

### 5.1. `POST /api/bookings` (`UC-03`)
Tạo lịch đặt tiện ích cho một căn hộ thuộc sở hữu của cư dân. Bảo đảm tuần tự qua `threading.Lock` + giao dịch SQLite `BEGIN IMMEDIATE`.

* **Quyền:** `resident`.
* **Request Body (`application/json`):**
```json
{
  "amenity_id": 1,
  "apartment_id": 1,
  "booking_date": "2026-12-05",
  "start_time": "17:00",
  "end_time": "18:30",
  "guest_count": 4,
  "note": "Đánh cầu lông cùng gia đình"
}
```

* **Response `201 Created`:**
  *(Ví dụ khung `17:00 - 18:30`: 30 phút ban ngày `< 17:30` đơn giá `0`, 60 phút buổi tối `>= 17:30` đơn giá `40000` → `fee_amount = 40000`.)*
```json
{
  "id": 15,
  "user_id": 2,
  "apartment_id": 1,
  "apartment_code": "S2.03-1208",
  "amenity_id": 1,
  "amenity_name": "Sân Cầu lông S2.03 - Sân 1",
  "booking_date": "2026-12-05",
  "start_at": "2026-12-05T17:00:00",
  "end_at": "2026-12-05T18:30:00",
  "guest_count": 4,
  "fee_amount": 40000,
  "status": "confirmed",
  "display_status": "confirmed",
  "note": "Đánh cầu lông cùng gia đình",
  "created_at": "2026-12-04T20:30:00",
  "updated_at": "2026-12-04T20:30:00"
}
```

* **Lỗi có thể trả:**
  * `400 BOOKING_INVALID_TIME` / `BOOKING_DURATION_OUT_OF_RANGE` / `BOOKING_GUEST_LIMIT_EXCEEDED` / `AMENITY_NO_BOOKING_REQUIRED`
  * `403 APARTMENT_ACCESS_DENIED` / `AMENITY_ZONE_MISMATCH`
  * `404 AMENITY_NOT_FOUND`
  * `409 BOOKING_DAILY_QUOTA_EXCEEDED` (căn hộ đã có 1 đơn `confirmed` trong ngày cho cùng nhóm tiện ích `category`) hoặc `BOOKING_TIME_CONFLICT` (trùng khung giờ với đơn `confirmed` khác).

### 5.2. `GET /api/bookings/me` (`UC-04`)
Lấy danh sách lịch đặt của cư dân hiện tại.

* **Quyền:** `resident`.
* **Query Parameters (tùy chọn):**
  * `status`: `confirmed` | `cancelled` (lọc theo trạng thái lưu trữ; `display_status` trả kèm được suy diễn thời gian thực: `confirmed`, `in_use`, `completed`, `cancelled`).
  * `apartment_id`: lọc theo mã căn hộ.

* **Response `200 OK`:**
```json
{
  "items": [
    {
      "id": 15,
      "apartment_id": 1,
      "apartment_code": "S2.03-1208",
      "amenity_id": 1,
      "amenity_name": "Sân Cầu lông S2.03 - Sân 1",
      "booking_date": "2026-12-05",
      "start_at": "2026-12-05T17:00:00",
      "end_at": "2026-12-05T18:30:00",
      "guest_count": 4,
      "fee_amount": 40000,
      "status": "confirmed",
      "display_status": "confirmed",
      "note": "Đánh cầu lông cùng gia đình",
      "created_at": "2026-12-04T20:30:00"
    }
  ],
  "total": 1
}
```

### 5.3. `PATCH /api/bookings/{booking_id}/cancel` (`UC-05`)
Hủy lịch đặt tiện ích của chính cư dân khi **chưa đến giờ bắt đầu (`now < start_at`)** và đang ở `status = 'confirmed'`.

* **Quyền:** `resident` (chủ lịch đặt).
* **Response `200 OK`:** Trả về đối tượng booking với `"status": "cancelled"`, `"display_status": "cancelled"`.
* **Lỗi có thể trả:** `403 BOOKING_ACCESS_DENIED`, `404 BOOKING_NOT_FOUND`, `409 BOOKING_ALREADY_CANCELLED`, `400 BOOKING_ALREADY_COMPLETED` (đã tới hoặc quá giờ bắt đầu `now >= start_at`).

---

## 6. Nhóm Phiếu phản ánh & Ban quản lý (`UC-06` .. `UC-10` — `routers/tickets.py`)

### 6.1. `POST /api/tickets` (`UC-06`)
Gửi phiếu phản ánh / báo hỏng kèm tối đa `10` tệp đính kèm (`0..10` tệp).

* **Quyền:** `resident`.
* **Request (`multipart/form-data`):**
  * `apartment_id` (`int`, bắt buộc)
  * `title` (`str`, bắt buộc, `5..150` ký tự)
  * `category` (`str`, bắt buộc: `electric` | `water` | `elevator` | `sanitation` | `security` | `other`)
  * `location` (`str`, bắt buộc, vị trí cụ thể)
  * `description` (`str`, bắt buộc, mô tả chi tiết)
  * `priority` (`str`, mặc định `normal`: `low` | `normal` | `high` | `urgent`)
  * `files` (`list[UploadFile]`, tùy chọn `0..10` tệp; ảnh `JPG/PNG/WEBP <= 5MB`, video `MP4/WEBM <= 20MB`)

* **Response `201 Created`:**
```json
{
  "id": 8,
  "user_id": 2,
  "apartment_id": 1,
  "apartment_code": "S2.03-1208",
  "zone": "Sapphire 2",
  "title": "Đèn hành lang tầng 12 nhấp nháy",
  "category": "electric",
  "location": "Sảnh thang máy tầng 12, tòa S2.03",
  "description": "Đèn trần trước cửa căn 1208 nhấp nháy liên tục từ tối qua.",
  "priority": "normal",
  "status": "new",
  "manager_note": null,
  "updated_by": null,
  "attachments": [
    {
      "id": 12,
      "file_name": "den-hanh-lang.jpg",
      "stored_name": "a8f12c9e-4b3a-4e21-9c12-123456789abc.jpg",
      "file_type": "image",
      "mime_type": "image/jpeg",
      "file_size": 428190,
      "url": "/uploads/tickets/a8f12c9e-4b3a-4e21-9c12-123456789abc.jpg"
    }
  ],
  "created_at": "2026-12-04T20:35:00",
  "updated_at": "2026-12-04T20:35:00"
}
```

* **Lỗi có thể trả:** `403 APARTMENT_ACCESS_DENIED`, `413 ATTACHMENT_TOO_LARGE`, `415 ATTACHMENT_UNSUPPORTED_TYPE`, `422 ATTACHMENT_COUNT_EXCEEDED` (`> 10` tệp).

### 6.2. `GET /api/tickets/me` (`UC-07`)
Lấy danh sách phiếu phản ánh do cư dân hiện tại gửi.

* **Quyền:** `resident`.
* **Query Parameters (tùy chọn):** `status` (`new` | `in_progress` | `done` | `cancelled`).
* **Response `200 OK`:** `{"items": [...], "total": <int>}` (mỗi phần tử chứa tóm tắt phiếu và `attachment_count`).

### 6.3. `GET /api/tickets/{ticket_id}` (`UC-07`, `UC-09`)
Lấy chi tiết 1 phiếu phản ánh kèm danh sách `attachments[]` đầy đủ.

* **Quyền:** `resident` (chỉ xem phiếu của chính mình) hoặc `manager` (xem mọi phiếu).
* **Lỗi có thể trả:** `403 TICKET_ACCESS_DENIED`, `404 TICKET_NOT_FOUND`.

### 6.4. `PATCH /api/tickets/{ticket_id}/cancel` (`UC-08`)
Cư dân tự hủy mềm phiếu khi phiếu vẫn đang ở trạng thái `'new'`. Thực thi cập nhật nguyên tử `WHERE id = ? AND status = 'new'`.

* **Quyền:** `resident` (chủ phiếu).
* **Request Body (`application/json`, tùy chọn):** `{"cancel_reason": "Gửi nhầm vị trí"}` (tối đa `250` ký tự; có thể để trống `{}`).
* **Response `200 OK`:** Trả về chi tiết phiếu với `"status": "cancelled"` và `"cancel_reason"`.
* **Lỗi có thể trả:** `400`/`422` (`cancel_reason > 250` ký tự), `403 TICKET_ACCESS_DENIED`, `404 TICKET_NOT_FOUND`, `409 TICKET_CANCEL_CONFLICT` (phiếu đã chuyển sang `in_progress`, `done` hoặc `cancelled`).

### 6.5. `GET /api/manager/tickets` (`UC-09`)
Ban quản lý xem, tìm kiếm và thống kê toàn bộ phiếu phản ánh trên khu đô thị.

* **Quyền:** `manager`.
* **Query Parameters (tùy chọn):**
  * `status`: `new` | `in_progress` | `done` | `cancelled`
  * `category`: `electric` | `water` | `elevator` | `sanitation` | `security` | `other`
  * `zone`: `Sapphire 1` | `Sapphire 2` | `Ruby` | `Ngọc Trai`
  * `keyword`: tìm theo tiêu đề, vị trí hoặc mã căn hộ.

* **Response `200 OK`:**
```json
{
  "summary": {
    "new": 4,
    "in_progress": 2,
    "done": 9,
    "cancelled": 1
  },
  "items": [
    {
      "id": 8,
      "apartment_code": "S2.03-1208",
      "zone": "Sapphire 2",
      "resident_name": "Nguyễn Minh Anh",
      "title": "Đèn hành lang tầng 12 nhấp nháy",
      "category": "electric",
      "priority": "normal",
      "status": "new",
      "attachment_count": 1,
      "created_at": "2026-12-04T20:35:00"
    }
  ],
  "total": 1
}
```

### 6.6. `PATCH /api/manager/tickets/{ticket_id}/status` (`UC-10`)
Ban quản lý cập nhật trạng thái xử lý theo luồng 1 chiều (`new -> in_progress -> done`), có thể điều chỉnh `priority` và ghi `manager_note`. Dùng cập nhật nguyên tử `WHERE id = ? AND status = ?`.

* **Quyền:** `manager`.
* **Request Body (`application/json`):**
```json
{
  "status": "in_progress",
  "priority": "high",
  "manager_note": "Đã phân công tổ kỹ thuật tòa S2.03 kiểm tra thay bóng đèn."
}
```

* **Response `200 OK`:** Trả về `TicketDetail` đầy đủ với `status`, `priority`, `manager_note`, `updated_by`, `updated_at` mới.
* **Lỗi có thể trả:**
  * `400 TICKET_INVALID_STATUS_TRANSITION` (chẳng hạn nhảy cóc từ `new` sang `done`).
  * `403 FORBIDDEN` (nếu là `resident`).
  * `404 TICKET_NOT_FOUND`.
  * `409 TICKET_STATUS_CONFLICT` (phiếu đã ở `done`/`cancelled` hoặc cư dân vừa hủy đồng thời trước khi cập nhật).

---

## 7. Nhóm AI RAG Hỏi đáp Nội quy (`UC-11` — `routers/ai.py`)

### 7.1. `POST /api/ai/ask`
Gửi câu hỏi về nội quy khu đô thị qua `RAGService.ask(question)` (Guardrail 3 lớp + BM25 + **`gemini-3.5-flash-lite`**).

* **Quyền:** Đã đăng nhập (`resident` hoặc `manager`).
* **Request Body (`application/json`):**
```json
{
  "question": "Giờ thi công sửa chữa căn hộ vào thứ Bảy được phép làm từ mấy giờ?"
}
```

* **Trường hợp 1 — Trả lời thành công có trích dẫn (`200 OK`):**
```json
{
  "answer": "Theo quy định khu đô thị, cư dân chỉ được thi công sửa chữa từ 08:00 đến 12:00 và từ 13:30 đến 17:30 từ Thứ 2 đến Thứ 6; không được thi công vào Thứ 7, Chủ nhật và ngày lễ [Đ.1].",
  "citations": [
    {
      "code": "Đ.1",
      "title": "Quy định giờ thi công và gây tiếng ồn",
      "excerpt": "Thời gian cho phép thi công, sửa chữa: từ 08:00 đến 12:00 và từ 13:30 đến 17:30 (Thứ 2 - Thứ 6)..."
    }
  ],
  "blocked": false,
  "out_of_scope": false,
  "fallback": false,
  "model": "gemini-3.5-flash-lite"
}
```

* **Trường hợp 2 — Bị chặn ở Lớp 1 (Prompt Injection / sai độ dài) (`200 OK`):**
```json
{
  "answer": "Câu hỏi không hợp lệ hoặc có dấu hiệu yêu cầu vượt phạm vi hỗ trợ nội quy. Vui lòng đặt câu hỏi rõ ràng về quy định khu đô thị.",
  "citations": [],
  "blocked": true,
  "out_of_scope": false,
  "fallback": false,
  "model": null
}
```

* **Trường hợp 3 — Ngoài phạm vi nội quy ở Lớp 2 (`max_score < min_bm25_score`) (`200 OK`):**
```json
{
  "answer": "Hiện chưa có thông tin về nội dung này trong văn bản nội quy khu đô thị. Bạn vui lòng liên hệ trực tiếp Ban quản lý hoặc gửi phiếu phản ánh để được hỗ trợ.",
  "citations": [],
  "blocked": false,
  "out_of_scope": true,
  "fallback": false,
  "model": null
}
```

* **Trường hợp 4 — Fallback ở Lớp 3 khi `gemini-3.5-flash-lite` lỗi / timeout (`200 OK`):**
```json
{
  "answer": "Trợ lý AI hiện đang bận, dưới đây là các điều khoản nội quy liên quan trực tiếp nhất đến câu hỏi của bạn.",
  "citations": [
    {
      "code": "Đ.1",
      "title": "Quy định giờ thi công và gây tiếng ồn",
      "excerpt": "Thời gian cho phép thi công, sửa chữa: từ 08:00 đến 12:00 và từ 13:30 đến 17:30 (Thứ 2 - Thứ 6)..."
    }
  ],
  "blocked": false,
  "out_of_scope": false,
  "fallback": true,
  "model": null
}
```

* **Lỗi có thể trả:** `401 AUTH_REQUIRED`, `422 VALIDATION_ERROR` (thiếu trường `question` hoặc rỗng).

---

## 8. Danh mục mã lỗi nghiệp vụ (`error.code`)

| Mã lỗi (`error.code`) | HTTP | Endpoint liên quan | Mô tả ngắn |
| :--- | :---: | :--- | :--- |
| `AUTH_INVALID_CREDENTIALS` | `401` | `POST /api/auth/login` | Sai tài khoản, mật khẩu hoặc tài khoản bị khóa |
| `AUTH_REQUIRED` | `401` | Mọi endpoint bảo vệ | Thiếu hoặc hết hạn Bearer JWT token |
| `APARTMENT_ACCESS_DENIED` | `403` | `POST /api/bookings`, `POST /api/tickets` | Cư dân thao tác trên căn hộ không thuộc quyền sở hữu |
| `AMENITY_ZONE_MISMATCH` | `403` | `POST /api/bookings` | Tiện ích không thuộc phân khu của căn hộ đã chọn |
| `AMENITY_NOT_FOUND` | `404` | `GET /api/amenities/{id}/slots`, `POST /api/bookings` | Tiện ích không tồn tại hoặc đang ngừng phục vụ |
| `AMENITY_NO_BOOKING_REQUIRED` | `400` | `POST /api/bookings` | Tiện ích mở tự do (`requires_booking = false`), không cần đặt |
| `BOOKING_INVALID_TIME` | `400` | `POST /api/bookings` | Đặt trong quá khứ hoặc ngoài giờ mở/đóng cửa |
| `BOOKING_DURATION_OUT_OF_RANGE` | `400` | `POST /api/bookings` | Thời lượng không nằm trong `[min_duration_min, max_duration_min]` |
| `BOOKING_GUEST_LIMIT_EXCEEDED` | `400` | `POST /api/bookings` | Số khách vượt quá `max_guests` |
| `BOOKING_DAILY_QUOTA_EXCEEDED` | `409` | `POST /api/bookings` | Căn hộ đã giữ 1 lượt đặt `confirmed` trong ngày cho cùng nhóm tiện ích (`category`) |
| `BOOKING_TIME_CONFLICT` | `409` | `POST /api/bookings` | Trùng khung giờ với lịch `confirmed` khác |
| `BOOKING_NOT_FOUND` | `404` | `PATCH /api/bookings/{id}/cancel` | Không tìm thấy mã lịch đặt |
| `BOOKING_ACCESS_DENIED` | `403` | `PATCH /api/bookings/{id}/cancel` | Không phải chủ lịch đặt |
| `BOOKING_ALREADY_CANCELLED` | `409` | `PATCH /api/bookings/{id}/cancel` | Lịch đặt đã bị hủy trước đó |
| `BOOKING_ALREADY_COMPLETED` | `400` | `PATCH /api/bookings/{id}/cancel` | Đã tới hoặc quá giờ bắt đầu (`now >= start_at`), không thể hủy |
| `ATTACHMENT_COUNT_EXCEEDED` | `422` | `POST /api/tickets` | Tải lên nhiều hơn 10 tệp đính kèm |
| `ATTACHMENT_TOO_LARGE` | `413` | `POST /api/tickets` | Ảnh `> 5MB` hoặc video `> 20MB` |
| `ATTACHMENT_UNSUPPORTED_TYPE` | `415` | `POST /api/tickets` | Định dạng tệp không thuộc danh sách MIME cho phép |
| `TICKET_NOT_FOUND` | `404` | Các endpoint `/tickets/{id}` | Không tìm thấy mã phiếu phản ánh |
| `TICKET_ACCESS_DENIED` | `403` | `GET /api/tickets/{id}`, `PATCH .../cancel` | Cư dân truy cập phiếu của người khác |
| `TICKET_CANCEL_CONFLICT` | `409` | `PATCH /api/tickets/{id}/cancel` | Phiếu không còn ở trạng thái `new` để hủy |
| `TICKET_INVALID_STATUS_TRANSITION` | `400` | `PATCH /api/manager/tickets/{id}/status` | Chuyển trạng thái sai quy tắc (ví dụ `new -> done`) |
| `TICKET_STATUS_CONFLICT` | `409` | `PATCH /api/manager/tickets/{id}/status` | Phiếu đã ở `done`/`cancelled` hoặc thay đổi đồng thời |
