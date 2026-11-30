---
description: "Task breakdown for FT-05 — Thống kê & Báo cáo Vận hành"
---

# Tasks: FT-05 — Thống kê & Báo cáo Vận hành

**Input:** `specs/FT-05-operational-reporting/spec.yaml`, `plan.md`, `data-model.md`, `contracts/api.md`

## Phase 1: US-09.01 — Truy vấn thống kê vận hành từ SQL
- [x] T001 Tạo bảng `reports` trong `backend/app/models/__init__.py`
- [x] T002 [US-09.01] Xây dựng `get_operational_statistics` trong `backend/app/services/report_service.py` và tool cho Agent
- [x] T003 [US-09.01] Kiểm chứng đối chiếu 100% SQL (`TC-09.01.01.01`) trong `backend/tests/test_system.py`

## Phase 2: US-09.02 — Sinh báo cáo nháp, chỉnh sửa và duyệt
- [x] T004 [US-09.02] Cài đặt `/api/reports/draft`, `/api/reports`, `PUT /api/reports/{id}`, `POST /api/reports/{id}/approve` trong `backend/app/api/routes.py`
- [x] T005 [P] [US-09.02] Xây dựng giao diện Dashboard & Reports (`DashboardPage.tsx`, `ReportsPage.tsx`)
- [x] T006 [US-09.02] Kiểm chứng `TC-09.02.01.01`, `TC-09.02.01.02` (`SC-22`) và bổ sung kiểm thử tự động `TC-09.02.01.03` (sửa & duyệt báo cáo) trong `backend/tests/test_spec_coverage.py`
