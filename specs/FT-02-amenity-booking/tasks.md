---
description: "Task breakdown for FT-02 — Quản lý & Đặt tiện ích"
---

# Tasks: FT-02 — Quản lý & Đặt tiện ích

**Input:** `specs/FT-02-amenity-booking/spec.yaml`, `plan.md`, `data-model.md`, `contracts/api.md`

## Phase 1: Foundational Models & Services
- [x] T001 Tạo các thực thể `Amenity`, `Resource`, `Booking` trong `backend/app/models/__init__.py` và dữ liệu mẫu trong `backend/app/seed/seed.py`
- [x] T002 [P] Xây dựng `backend/app/services/amenity_service.py` và `backend/app/services/booking_service.py`

## Phase 2: UC-02 — Tra cứu tiện ích & Kiểm tra lịch trống (`US-02.01`, `US-02.02`)
- [x] T003 [US-02.01] Cài đặt `search_amenities` + chặn đặt trực tiếp tiện ích tự do (`R-09`)
- [x] T004 [US-02.02] Cài đặt `check_availability` + sinh `alternatives` khi khung giờ đã kín (`R-01`)
- [x] T005 [US-02.01] Kiểm chứng `TC-02.01.01.01..03` và `TC-02.02.01.01..TC-02.02.02.02` qua `pytest` và `SC-07`, `SC-08`, `SC-10`, `SC-11`

## Phase 3: UC-03 — Đặt tiện ích qua hội thoại AI Agent (`US-03.01`, `US-03.02`, `US-03.03`)
- [x] T006 [US-03.01] Cài đặt tool `create_booking` với LangGraph `interrupt()` và `ConfirmCard` (`frontend/src/components/ConfirmCard.tsx`)
- [x] T007 [US-03.02] Hoàn thiện luồng hỏi bổ sung tham số (slot-filling) trong `backend/app/agent/`
- [x] T008 [US-03.03] Thực thi toàn bộ quy tắc `R-01..R-07` và khóa chống Race Condition trong `booking_service.py`
- [x] T009 [US-03.01] Bổ sung kiểm thử tự động `TC-03.01.01.05` (từ chối `ConfirmCard` `approved=False` không ghi DB) trong `backend/tests/test_spec_coverage.py`

## Phase 4: UC-04 & UC-07 — Xem/Hủy lịch cá nhân & Giám sát BQL (`US-04.01`, `US-04.02`, `US-07.01`)
- [x] T010 [US-04.01] Cài đặt `get_my_bookings` và màn hình `frontend/src/pages/resident/MyBookingsPage.tsx`
- [x] T011 [US-04.02] Cài đặt `cancel_booking` kèm `interrupt()` và kiểm soát quyền sở hữu `R-08`
- [x] T012 [US-07.01] Cài đặt `GET /api/bookings` cho BQL và màn hình `frontend/src/pages/manager/BookingsManagePage.tsx`
- [x] T013 [US-07.01] Bổ sung kiểm thử tự động `TC-07.01.01.01` (BQL lọc booking theo ngày và trạng thái) trong `backend/tests/test_spec_coverage.py`
