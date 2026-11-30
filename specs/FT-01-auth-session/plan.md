# Implementation Plan: FT-01 — Xác thực, Phân quyền & Phiên làm việc

**Feature ID:** `FT-01` | **Date:** 2026-11-30 | **Spec:** [SPEC.md](./SPEC.md) · [spec.yaml](./spec.yaml)

## Summary

Cung cấp cơ chế đăng nhập/chuyển nhanh tài khoản mô phỏng theo 2 vai trò (`resident`, `manager`), cấp phát JWT (`HS256`), tiêm ngữ cảnh định danh (`user_id`, `role`, `apartment_id`, `zone`) từ phía Server vào FastAPI Dependencies và LangGraph `RunnableConfig`, đồng thời bảo vệ lịch sử phiên hội thoại theo quyền sở hữu.

## Technical Context

- **Language / Version:** Python 3.12+ (Backend), TypeScript 5.6 / React 18 (Frontend)
- **Primary Dependencies:** FastAPI, PyJWT, bcrypt, SQLAlchemy 2, Pydantic v2
- **Storage:** SQLite (`users`, `apartments`, `conversation_logs`) — tương thích PostgreSQL
- **Testing:** `pytest` (`backend/tests/test_system.py`, `backend/tests/test_spec_coverage.py`)
- **Target Platform:** Local Web Application & Docker Compose (`backend:8000`, `frontend:5173`)
- **Constraints:** Agent tuyệt đối không được nhận `user_id` hoặc `role` từ prompt/LLM; mọi endpoint BQL phải qua `require_role("manager")`.

## Constitution Check

| Nguyên tắc | Đánh giá | Cơ chế bảo đảm |
|---|---|---|
| I. Spec-First (`FT→UC→US→AC→TC`) | PASS | Toàn bộ 2 US, 4 AC, 6 TC được định nghĩa trong `spec.yaml` |
| II. Groundedness (`NFR-01`) | PASS | Trả đúng thông tin căn hộ & phân khu từ bảng `apartments` |
| III. Human-in-the-loop (`NFR-02`) | N/A | Không có thao tác ghi nghiệp vụ cư dân trong phân hệ Auth |
| IV. Server-Side RBAC (`NFR-03`) | PASS | `get_current_user`, `require_role("manager")`, kiểm tra sở hữu thread |
| V. Automated Quality Gates | PASS | 6/6 TC tự động hóa bằng `pytest` |
| VI. Local-First DevOps | PASS | `JWT_SECRET_KEY` đọc từ `.env`, không hardcode secret production |

## Project Structure

### Documentation (FT-01)
```text
specs/FT-01-auth-session/
├── spec.yaml                  # Nguồn chuẩn FT -> UC -> US -> AC -> TC
├── SPEC.md                    # Bản đọc Markdown đồng bộ tự động
├── plan.md                    # Kế hoạch triển khai (file này)
├── data-model.md              # Thực thể Apartment, User, ConversationLog
├── contracts/api.md           # Hợp đồng API /api/auth/* & /api/chat/threads/*
├── checklists/requirements.md # Checklist chất lượng yêu cầu
├── quickstart.md              # Hướng dẫn kiểm chứng nhanh
└── tasks.md                   # Danh sách task theo từng User Story
```

### Source Code
```text
backend/app/
├── security.py                # JWT encode/decode, verify_password, get_current_user, require_role
├── models/__init__.py         # Apartment, User, ConversationLog
├── schemas/__init__.py        # LoginRequest, QuickSwitchRequest, TokenResponse, UserInfoResponse
└── api/routes.py              # /api/auth/demo-accounts, /login, /switch, /me, /chat/threads/{id}

frontend/src/
├── api/client.ts              # Bearer token injection & localStorage auth helpers
└── pages/Login.tsx            # Giao diện đăng nhập & chuyển nhanh tài khoản mô phỏng
```

## Complexity Tracking

Không có vi phạm Constitution nào cần ngoại lệ.
