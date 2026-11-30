# Data Model: FT-05 — Thống kê & Báo cáo Vận hành

## Entities

### `reports` (`Report`)
| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| `id` | `Integer` | PK, auto-increment | Khóa chính |
| `period_start`, `period_end` | `Date` | NOT NULL | Khoảng thời gian thống kê |
| `stats_json` | `JSON` | NOT NULL | Ảnh chụp số liệu truy vấn thực tế từ SQL |
| `draft_markdown` | `Text` | NOT NULL | Bản báo cáo nháp ban đầu do hệ thống/AI sinh |
| `final_markdown` | `Text` | NOT NULL | Nội dung cuối cùng sau khi BQL chỉnh sửa |
| `status` | `String(30)` | NOT NULL | `draft` → `approved` |
| `created_by` | `Integer` | FK → `users.id` | BQL tạo báo cáo |
| `created_at`, `updated_at` | `DateTime` | NOT NULL | Thời điểm tạo và cập nhật |
