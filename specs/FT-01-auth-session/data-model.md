# Data Model: FT-01 — Xác thực, Phân quyền & Phiên làm việc

## Entities

### 1. `apartments` (`Apartment`)
| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| `id` | `Integer` | PK, auto-increment | Khóa chính |
| `code` | `String(50)` | UNIQUE, NOT NULL, indexed | Mã căn hộ (vd: `S2.03-1208`) |
| `building` | `String(50)` | NOT NULL | Tên tòa nhà (vd: `S2.03`, `R1.02`) |
| `zone` | `String(50)` | NOT NULL, indexed | Phân khu (`sapphire`, `ruby`, `metropolitan`, `ngoc_trai`) |

### 2. `users` (`User`)
| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| `id` | `Integer` | PK, auto-increment | Khóa chính |
| `full_name` | `String(120)` | NOT NULL | Họ và tên |
| `email` | `String(120)` | UNIQUE, NOT NULL, indexed | Email đăng nhập mô phỏng |
| `password_hash` | `String(255)` | NOT NULL | Mật khẩu băm `bcrypt` |
| `role` | `String(30)` | NOT NULL, indexed | Vai trò: `resident` \| `manager` |
| `apartment_id` | `Integer` | FK → `apartments.id`, nullable | Căn hộ gắn với cư dân (`NULL` với BQL) |

### 3. `conversation_logs` (`ConversationLog`)
| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| `id` | `Integer` | PK, auto-increment | Khóa chính |
| `user_id` | `Integer` | FK → `users.id`, NOT NULL, indexed | Chủ sở hữu phiên hội thoại |
| `thread_id` | `String(100)` | NOT NULL, indexed | Mã phiên LangGraph |
| `role` | `String(30)` | NOT NULL | `user` \| `assistant` \| `tool` |
| `content` | `Text` | NOT NULL | Nội dung tin nhắn / kết quả công cụ |
| `tool_name` | `String(80)` | nullable | Tên công cụ Agent nếu là log tool |
| `created_at` | `DateTime` | NOT NULL | Thời điểm ghi nhận |

## Relationships
- `Apartment` 1 — N `User`
- `User` 1 — N `ConversationLog`
