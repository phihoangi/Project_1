# API & Tool Contracts: FT-03 — Knowledge Base / RAG

## REST Endpoint
| Method | Path | Auth | Query | Response |
|---|---|---|---|---|
| `GET` | `/api/regulations` | Bearer JWT | `q?` (từ khóa tìm kiếm; bỏ trống trả toàn bộ danh sách điều khoản) | `200 { count: int, items: RegulationChunk[] }` |

## Agent Tool
- `search_regulations(query: str, top_k: int = 4)` → `{ ok: True, query, found: bool, regulations: [...], note: str }`
  - Khi `found == False`: `regulations == []`, `note` hướng dẫn Agent thông báo rõ chưa tìm thấy trong Sổ tay nội quy mô phỏng.
