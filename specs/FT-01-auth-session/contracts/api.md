# API & Security Contracts: FT-01 — Auth & Session

## REST Endpoints

| Method | Path | Auth / Role | Request | Response / Error |
|---|---|---|---|---|
| `GET` | `/api/auth/demo-accounts` | Public | – | `200 list[UserInfoResponse]` |
| `POST` | `/api/auth/login` | Public | `LoginRequest { email, password }` | `200 TokenResponse` / `401 Unauthorized` |
| `POST` | `/api/auth/switch` | Public (Demo) | `QuickSwitchRequest { user_id }` | `200 TokenResponse` / `404 Not Found` |
| `GET` | `/api/auth/me` | Bearer JWT | – | `200 UserInfoResponse` / `401 Unauthorized` |
| `GET` | `/api/chat/threads/{thread_id}` | Bearer JWT (Owner or Manager) | Path `thread_id` | `200 { thread_id, messages[] }` / `403 Forbidden` |

## JWT Payload Contract
- Algorithm: `HS256`, TTL: `JWT_EXPIRE_MINUTES` (mặc định 1440 phút).
- Claims: `sub` (`user.id`), `role`, `email`, `exp`.
- Server-side Injection: `build_user_context(user)` đưa `user_id`, `role`, `apartment_id`, `zone` vào `RunnableConfig["configurable"]`.
