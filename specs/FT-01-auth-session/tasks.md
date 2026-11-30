---
description: "Task breakdown for FT-01 — Xác thực, Phân quyền & Phiên làm việc"
---

# Tasks: FT-01 — Xác thực, Phân quyền & Phiên làm việc

**Input:** `specs/FT-01-auth-session/spec.yaml`, `plan.md`, `data-model.md`, `contracts/api.md`

## Phase 1: Foundational Infrastructure
- [x] T001 Tạo mô hình `Apartment`, `User`, `ConversationLog` trong `backend/app/models/__init__.py`
- [x] T002 [P] Xây dựng JWT & mật khẩu bcrypt (`create_access_token`, `verify_password`, `get_current_user`, `require_role`) trong `backend/app/security.py`

## Phase 2: US-01.01 — Đăng nhập và chuyển đổi nhanh tài khoản mô phỏng
- [x] T003 [US-01.01] Cài đặt `/api/auth/demo-accounts`, `/api/auth/login`, `/api/auth/switch`, `/api/auth/me` trong `backend/app/api/routes.py`
- [x] T004 [P] [US-01.01] Xây dựng màn hình đăng nhập & chọn nhanh tài khoản trong `frontend/src/pages/Login.tsx`
- [x] T005 [US-01.01] Kiểm thử tự động `TC-01.01.01.01` trong `backend/tests/test_system.py`
- [x] T006 [US-01.01] Bổ sung kiểm thử tự động `TC-01.01.01.02` (HTTP 401 sai mật khẩu) và `TC-01.01.02.01` (switch tài khoản sang BQL) trong `backend/tests/test_spec_coverage.py`

## Phase 3: US-01.02 — Kiểm soát phân quyền RBAC & bảo vệ phiên hội thoại
- [x] T007 [US-01.02] Áp dụng `require_role("manager")` cho các endpoint BQL và kiểm tra quyền sở hữu trong `GET /api/chat/threads/{thread_id}`
- [x] T008 [US-01.02] Kiểm thử tự động `TC-01.02.01.01`, `TC-01.02.01.02` trong `backend/tests/test_system.py`
- [x] T009 [US-01.02] Bổ sung kiểm thử tự động `TC-01.02.02.01` (chặn cư dân B xem thread của cư dân A → HTTP 403) trong `backend/tests/test_spec_coverage.py`
