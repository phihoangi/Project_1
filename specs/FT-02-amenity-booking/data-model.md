# Data Model: FT-02 — Quản lý & Đặt tiện ích

## Entities

### 1. `amenities` (`Amenity`)
| Cột | Kiểu | Mô tả |
|---|---|---|
| `id`, `code`, `name` | `Int`, `String(50/150)` | Định danh tiện ích (`BADMINTON`, `TENNIS`, `BBQ`, `POOL`, `GYM`...) |
| `category` | `String(50)` | `court` \| `bbq` \| `pool` \| `gym` |
| `open_time`, `close_time` | `String(10)` | Giờ mở/đóng cửa (`HH:MM`) — phục vụ `R-02` |
| `requires_booking` | `Boolean` | `false` với bể bơi/gym (`R-09`) |
| `min_duration_min`, `max_duration_min` | `Integer` | 60–120 phút cho sân thể thao (`R-03`) |
| `advance_days_min`, `advance_days_max` | `Integer` | Cửa sổ đặt trước (`R-05`: sân 0–3 ngày, BBQ 1–7 ngày) |
| `max_per_day_per_apartment` | `Integer` | Hạn mức lượt/ngày/căn hộ (`R-06`: mặc định 1) |
| `slot_mode`, `shifts` | `String`, `JSON` | `free` hoặc `shift` (`R-04`: ca BBQ 10:00–14:00 / 17:00–21:00) |
| `allowed_zones` | `JSON` | Giới hạn phân khu mặc định (`R-07`) |
| `fee_note`, `rules` | `Text` | Ghi chú biểu phí & quy tắc mô phỏng |

### 2. `resources` (`Resource`)
| Cột | Kiểu | Mô tả |
|---|---|---|
| `id`, `amenity_id` | `Integer` | PK và FK → `amenities.id` |
| `code`, `name` | `String` | Mã/tên sân hoặc bếp cụ thể (vd: `BAD-02`, `BBQ-05`) |
| `capacity` | `Integer` | Sức chứa tối đa (vd: 8 người cho BBQ) |
| `location_detail` | `String(255)` | Vị trí chi tiết trong khu đô thị |
| `allowed_zones` | `JSON` | Ghi đè phân khu riêng (vd: `["ngoc_trai"]` cho `BBQ-05`) |
| `status` | `String(30)` | `active` \| `maintenance` |

### 3. `bookings` (`Booking`)
| Cột | Kiểu | Mô tả |
|---|---|---|
| `id`, `code` | `Int`, `String(40)` | PK và mã đặt chỗ duy nhất (`BK-xxxx`) |
| `resident_id`, `apartment_id`, `resource_id` | `Integer` | FK tới `users`, `apartments`, `resources` |
| `start_at`, `end_at` | `DateTime` | Thời điểm bắt đầu & kết thúc (`start < other.end AND end > other.start`) |
| `participants` | `Integer` | Số người tham gia |
| `status` | `String(30)` | `confirmed` → `cancelled` |
| `created_at`, `cancelled_at` | `DateTime` | Dấu thời gian tạo và hủy |
