# API & Tool Contracts: FT-04 — Maintenance & Tickets

## REST Endpoints

| Method | Path | Role | Request / Query | Response / Error |
|---|---|---|---|---|
| `GET` | `/api/tickets/me` | Any auth | – | `200 list[Ticket]` (chỉ phiếu của user hiện tại) |
| `POST` | `/api/tickets/classify` | Any auth | `description`, `location` | `200 { category, priority, specialty, explanation }` |
| `POST` | `/api/tickets` | Any auth | `CreateTicketRequest` | `200 { ok, ticket }` / `400` |
| `GET` | `/api/tickets` | `manager` | `status?`, `category?` | `200 list[Ticket]` / `403` |
| `POST` | `/api/tickets/{id}/assign` | `manager` | `AssignTicketRequest { technician_id, note }` | `200 { ok, ticket }` / `400` / `403` |
| `PATCH` | `/api/tickets/{id}` | `manager` | `UpdateTicketRequest { status?, priority?, category?, note? }` | `200 { ok, ticket }` / `400` / `403` |
| `GET` | `/api/technicians` | `manager` | – | `200 list[Technician]` / `403` |

## Agent Tools
- `suggest_ticket_classification(description)` — Read-only
- `create_ticket(category, description, location, priority)` — **Bắt buộc `interrupt()`**
- `get_ticket_status(ticket_code?)` — Cư dân chỉ thấy phiếu của mình; BQL thấy toàn khu
- `assign_ticket(ticket_code, technician_id, note?)` — Chỉ `manager`
- `update_ticket_status(ticket_code, status, priority?, note?)` — Chỉ `manager`
