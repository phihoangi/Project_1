---
description: "Task breakdown for FT-04 — Bảo trì & Phản ánh Sự cố"
---

# Tasks: FT-04 — Bảo trì & Phản ánh Sự cố

**Input:** `specs/FT-04-maintenance-tickets/spec.yaml`, `plan.md`, `data-model.md`, `contracts/api.md`

## Phase 1: Models & Classification Engine
- [x] T001 Tạo các bảng `tickets`, `ticket_status_history`, `technicians`, `ticket_assignments` trong `backend/app/models/__init__.py`
- [x] T002 [US-05.02] Xây dựng bộ phân loại rule-based `classify_ticket` trong `backend/app/services/ticket_service.py`

## Phase 2: UC-05 & UC-06 — Gửi & Theo dõi phiếu của Cư dân (`US-05.01`, `US-06.01`)
- [x] T003 [US-05.01] Cài đặt tool `create_ticket` (kèm `interrupt()` và hỏi bổ sung vị trí) trong `backend/app/agent/tools.py`
- [x] T004 [US-06.01] Cài đặt `get_ticket_status` lọc theo quyền sở hữu của cư dân và màn hình `frontend/src/pages/resident/MyTicketsPage.tsx`
- [x] T005 [US-06.01] Bổ sung kiểm thử tự động `TC-06.01.01.02` (chặn cư dân xem phiếu người khác qua mã phiếu) trong `backend/tests/test_spec_coverage.py`

## Phase 3: UC-08 — Điều phối & Cập nhật phiếu của BQL (`US-08.01`)
- [x] T006 [US-08.01] Cài đặt `assign_ticket`, `update_ticket_status` kèm kiểm tra `ALLOWED_TRANSITIONS` và `FORBIDDEN_ROLE`
- [x] T007 [P] [US-08.01] Xây dựng màn hình quản lý phiếu `frontend/src/pages/manager/TicketsManagePage.tsx`
- [x] T008 [US-08.01] Kiểm chứng toàn bộ 12/12 TC qua `pytest` và `SC-15..SC-17`, `SC-21`, `ticket_classification_benchmark`
