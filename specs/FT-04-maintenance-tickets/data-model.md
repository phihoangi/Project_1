# Data Model: FT-04 — Bảo trì & Phản ánh Sự cố

## Entities

### 1. `tickets` (`Ticket`)
| Cột | Kiểu | Mô tả |
|---|---|---|
| `id`, `code` | `Int`, `String(40)` | PK và mã phiếu duy nhất (`TK-xxxx`) |
| `resident_id` | `Integer` | FK → `users.id` (người gửi) |
| `category`, `suggested_category` | `String(40)` | `maintenance` \| `cleaning` \| `security` \| `feedback` (chốt vs AI gợi ý) |
| `priority`, `suggested_priority` | `String(30)` | `low` \| `medium` \| `high` \| `urgent` (chốt vs AI gợi ý) |
| `description`, `location` | `Text`, `String(255)` | Mô tả sự cố và vị trí cụ thể |
| `status` | `String(30)` | `new` → `acknowledged` → `in_progress` → `done` → `closed` |
| `created_at`, `updated_at` | `DateTime` | Dấu thời gian |

### 2. `ticket_status_history` (`TicketStatusHistory`)
Lưu dấu vết từng lần chuyển trạng thái (`from_status`, `to_status`, `changed_by`, `note`, `changed_at`).

### 3. `technicians` (`Technician`) & `ticket_assignments` (`TicketAssignment`)
- `technicians`: `id`, `full_name`, `specialty` (`electric`, `plumbing`, `cleaning`, `security`, `landscape`), `is_available`.
- `ticket_assignments`: `ticket_id`, `technician_id`, `assigned_by`, `assigned_at`, `note`.

## State Machine (`ALLOWED_TRANSITIONS`)
```text
new          -> { acknowledged, in_progress, closed }
acknowledged -> { in_progress, done, closed }
in_progress  -> { done, closed }
done         -> { closed, in_progress }
closed       -> { in_progress }
```
