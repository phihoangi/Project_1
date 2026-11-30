# Data Model: FT-03 — Knowledge Base / RAG

## Entities (In-Memory Indexed Documents)

### `RegulationChunk` (parsed từ `backend/knowledge/regulations.md`)
| Trường | Kiểu | Mô tả |
|---|---|---|
| `section_id` | `str` | Mã điều khoản duy nhất (`Đ.1` .. `Đ.24`) |
| `chapter` | `str` | Tên chương nội quy (Thi công, Tiếng ồn, Thú cưng, Gửi xe, Khách, Tiện ích) |
| `title` | `str` | Tiêu đề ngắn của Điều khoản |
| `content` | `str` | Toàn văn nội dung điều khoản mô phỏng |
| `tokens` | `list[str]` | Danh sách token chuẩn hóa chữ thường & bỏ dấu phục vụ BM25 |

### Retrieval Output (`search_regulations`)
| Trường | Kiểu | Mô tả |
|---|---|---|
| `section_id`, `title`, `content` | `str` | Thông tin trích dẫn |
| `score` | `float` | Điểm tương đồng BM25 (chỉ giữ chunk vượt ngưỡng) |
