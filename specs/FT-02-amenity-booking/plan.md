# Implementation Plan: FT-02 — Quản lý & Đặt tiện ích

**Feature ID:** `FT-02` | **Date:** 2026-11-30 | **Spec:** [SPEC.md](./SPEC.md) · [spec.yaml](./spec.yaml)

## Summary

Triển khai trọn bộ nghiệp vụ tra cứu tiện ích, kiểm tra lịch trống có gợi ý thay thế, đặt/hủy tiện ích qua hội thoại AI Agent (bắt buộc xác nhận bằng LangGraph `interrupt()` + `ConfirmCard`) và biểu mẫu web, thực thi nghiêm ngặt 9 quy tắc `R-01..R-09` kèm khóa chống Race Condition, và màn hình giám sát toàn khu cho BQL (`UC-02`, `UC-03`, `UC-04`, `UC-07`).

## Technical Context

- **Language / Version:** Python 3.12+ (FastAPI + LangGraph), TypeScript / React 18
- **Primary Dependencies:** SQLAlchemy 2, LangGraph (`interrupt`, `SqliteSaver`), Gemini API (`gemini-2.5-flash` / fallback deterministic)
- **Storage:** SQLite (`amenities`, `resources`, `bookings`) + LangGraph checkpoint SQLite
- **Testing:** `pytest` (unit rules `R-01..R-09`, concurrency 2-thread test, API tests) + `eval/run_eval.py` (`SC-01..SC-14`)
- **Constraints:** Chống double-booking trong transaction + khóa tiến trình `_BOOKING_WRITE_LOCK`; không cho cư dân hủy lịch người khác (`R-08`); phân khu Ngọc Trai (`R-07`).

## Constitution Check

| Nguyên tắc | Đánh giá | Cơ chế bảo đảm |
|---|---|---|
| I. Spec-First (`FT→UC→US→AC→TC`) | PASS | 4 UC, 8 US, 13 AC, 30 TC định nghĩa đầy đủ trong `spec.yaml` |
| II. Groundedness (`NFR-01`) | PASS | Trạng thái trống/kín và phương án thay thế luôn truy vấn trực tiếp từ SQL |
| III. Human-in-the-loop (`NFR-02`) | PASS | `create_booking` và `cancel_booking` tạm dừng qua `interrupt()` sinh `ConfirmCard` |
| IV. Single Service & Transaction (`NFR-03`) | PASS | Cả REST API và Agent tools gọi chung `booking_service` + khóa chống Race Condition |
| V. Automated Quality Gates | PASS | 30/30 TC được kiểm chứng tự động qua `pytest` & `eval/run_eval.py` |
| VI. Local-First DevOps | PASS | Chạy đồng nhất trên local & Docker Compose với volume dữ liệu bền vững |

## Project Structure

### Documentation (FT-02)
```text
specs/FT-02-amenity-booking/
├── spec.yaml
├── SPEC.md
├── plan.md
├── data-model.md
├── contracts/api.md
├── checklists/requirements.md
├── quickstart.md
└── tasks.md
```

### Source Code
```text
backend/app/
├── services/amenity_service.py     # Tra cứu danh mục tiện ích & quy tắc
├── services/booking_service.py     # check_availability, create_booking (R-01..R-09 + lock), cancel_booking, list_all_bookings
├── agent/tools.py                  # search_amenities, check_availability, create_booking, get_my_bookings, cancel_booking
└── api/routes.py                   # /api/amenities/*, /api/bookings/*, /api/chat, /api/chat/confirm

frontend/src/
├── components/ConfirmCard.tsx      # Thẻ xác nhận Human-in-the-loop
├── pages/resident/AmenitiesPage.tsx
├── pages/resident/MyBookingsPage.tsx
└── pages/manager/BookingsManagePage.tsx
```

## Complexity Tracking

Không có ngoại lệ nào vi phạm Constitution.
