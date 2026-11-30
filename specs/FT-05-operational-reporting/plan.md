# Implementation Plan: FT-05 — Thống kê & Báo cáo Vận hành

**Feature ID:** `FT-05` | **Date:** 2026-11-30 | **Spec:** [SPEC.md](./SPEC.md) · [spec.yaml](./spec.yaml)

## Summary

Cung cấp số liệu thống kê vận hành trực tiếp từ truy vấn SQL trên `bookings` và `tickets`, sinh bản báo cáo nháp bằng tiếng Việt (Markdown) tuyệt đối bám sát JSON số liệu thực tế (0 số liệu bịa), và quy trình chỉnh sửa/phê duyệt báo cáo dành riêng cho Ban quản lý (`UC-09`).

## Technical Context

- **Language / Version:** Python 3.12+ (FastAPI + SQLAlchemy 2), TypeScript / React 18
- **Primary Dependencies:** SQLAlchemy aggregate queries, Gemini API (hoặc template deterministic khi offline), Pydantic v2
- **Storage:** SQLite (`reports`, `bookings`, `tickets`)
- **Testing:** `pytest` (`test_knowledge_rag_and_grounded_reports`, `test_spec_coverage.py`) + `eval/run_eval.py` (`SC-22` + SQL Grounding Check 6/6)
- **Constraints:** Chỉ vai trò `manager` được truy cập mọi API/tool báo cáo; 100% số liệu trong báo cáo phải khớp truy vấn SQL.

## Constitution Check

| Nguyên tắc | Đánh giá | Cơ chế bảo đảm |
|---|---|---|
| I. Spec-First (`FT→UC→US→AC→TC`) | PASS | 1 UC, 2 US, 2 AC, 4 TC trong `spec.yaml` |
| II. Groundedness (`NFR-01`) | PASS | Đối chiếu 100% số liệu báo cáo nháp với truy vấn SQL trực tiếp |
| III. Human-in-the-loop (`NFR-02`) | PASS | BQL rà soát, chỉnh sửa (`PUT`) và chủ động bấm duyệt (`POST /approve`) |
| IV. Server-Side RBAC (`NFR-03`) | PASS | Mọi endpoint `/api/reports/*` bảo vệ bằng `require_role("manager")` |
| V. Automated Quality Gates | PASS | 4/4 TC tự động hóa + Quality Gate `grounding_accuracy_percent == 100%` |
| VI. Local-First DevOps | PASS | Chạy hoàn toàn local & xác minh trong CI Pipeline |

## Project Structure

### Source Code
```text
backend/app/
├── services/report_service.py        # get_operational_statistics, create_report_draft, serialize_report
├── agent/tools.py                    # get_operational_statistics
└── api/routes.py                     # /api/reports/stats, /draft, /reports, /{id}, /{id}/approve

frontend/src/pages/manager/
├── DashboardPage.tsx                 # KPI vận hành tổng hợp
└── ReportsPage.tsx                   # Tạo nháp AI, chỉnh sửa Markdown và duyệt báo cáo
```

## Complexity Tracking

Không có ngoại lệ vi phạm Constitution.
