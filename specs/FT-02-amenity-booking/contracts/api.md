# API & Tool Contracts: FT-02 — Amenity & Booking

## REST Endpoints

| Method | Path | Role | Request / Query | Response / Errors |
|---|---|---|---|---|
| `GET` | `/api/amenities` | Any auth | `query?`, `category?` | `200 list[Amenity]` |
| `GET` | `/api/amenities/{id}/availability` | Any auth | `date`, `start_time?`, `duration_min?` | `200 AvailabilityResponse` / `400` |
| `GET` | `/api/bookings/me` | Any auth | `upcoming_only=false` | `200 list[Booking]` |
| `POST` | `/api/bookings` | `resident` | `CreateBookingRequest` | `200 { ok, booking }` / `400 { error_code, alternatives? }` |
| `POST` | `/api/bookings/{id}/cancel` | Owner / Manager | Path `booking_id` | `200 { ok, booking }` / `403` / `400` |
| `GET` | `/api/bookings` | `manager` | `date?`, `amenity_id?`, `status?` | `200 list[Booking]` / `403` |
| `POST` | `/api/chat` & `/api/chat/confirm` | Any auth | `ChatRequest` / `ConfirmRequest` | `{ thread_id, reply, pending_action?, tool_trace[] }` |

## Agent Tools
- `search_amenities(query?, category?)` — Read-only
- `check_availability(amenity, date, start_time?, duration_min?, resource?)` — Read-only
- `create_booking(resource_id, date, start_time, duration_min, participants)` — **Bắt buộc `interrupt()`**
- `get_my_bookings(upcoming_only=True)` — Read-only
- `cancel_booking(booking_code)` — **Bắt buộc `interrupt()`**

## Standard Error Codes (`R-01..R-09`)
`CONFLICT`, `OUTSIDE_OPENING_HOURS`, `INVALID_DURATION`, `INVALID_SHIFT`, `INVALID_PARTICIPANTS`, `ADVANCE_WINDOW_VIOLATION`, `PAST_TIME`, `APARTMENT_DAILY_LIMIT_EXCEEDED`, `ZONE_RESTRICTED`, `FORBIDDEN_NOT_OWNER`, `ALREADY_CANCELLED`, `BOOKING_NOT_REQUIRED`.
