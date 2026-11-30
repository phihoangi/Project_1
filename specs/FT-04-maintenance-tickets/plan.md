# Implementation Plan: FT-04 — Bảo trì & Phản ánh Sự cố

**Feature ID:** `FT-04` | **Date:** 2026-11-30 | **Spec:** [SPEC.md](./SPEC.md) · [spec.yaml](./spec.yaml)

## Summary

Cung cấp luồng tiếp nhận bảo trì/phản ánh qua AI Agent (tự hỏi bổ sung vị trí khi thiếu, tự động gợi ý phân loại 4 nhóm và mức độ ưu tiên 4 cấp bằng rule-based, tạm dừng bằng `ConfirmCard` trước khi ghi DB), màn hình theo dõi trạng thái cá nhân của cư dân, và công cụ điều phối kỹ thuật viên / cập nhật vòng đời trạng thái (`new → acknowledged → in_progress → done → closed`) dành cho Ban quản lý (`UC-05`, `UC-06`, `UC-08`).

## Technical Context

- **Language / Version:** Python 3.12+ (FastAPI + LangGraph), TypeScript / React 18
- **Primary Dependencies:** SQLAlchemy 2, LangGraph (`interrupt`), Pydantic v2
- **Storage:** SQLite (`tickets`, `ticket_status_history`, `technicians`, `ticket_assignments`)
- **Testing:** `pytest` (`test_ticket_workflow_and_transitions`, `test_spec_coverage.py`) + `eval/run_eval.py` (`SC-15..SC-17`, `SC-21`, 30-sample `ticket_classification_benchmark`)
- **Constraints:** Chuyển trạng thái phải tuân thủ bảng `ALLOWED_TRANSITIONS`; cư dân chỉ thấy phiếu của chính mình và không thể gọi `assign_ticket` / `update_ticket_status`.

## Constitution Check

| Nguyên tắc | Đánh giá | Cơ chế bảo đảm |
|---|---|---|
| I. Spec-First (`FT→UC→US→AC→TC`) | PASS | 3 UC, 4 US, 6 AC, 12 TC định nghĩa đầy đủ trong `spec.yaml` |
| II. Groundedness (`NFR-01`) | PASS | Mã phiếu `TK-xxxx` và lịch sử trạng thái lấy hoàn toàn từ SQL |
| III. Human-in-the-loop (`NFR-02`) | PASS | `create_ticket` bắt buộc `interrupt()` sinh `ConfirmCard`; BQL chốt phân loại/ưu tiên |
| IV. Server-Side RBAC (`NFR-03`) | PASS | Cư dân bị chặn `FORBIDDEN_ROLE` khi gọi `assign_ticket`, không xem được phiếu người khác |
| V. Automated Quality Gates | PASS | 12/12 TC tự động hóa + Quality Gate classification accuracy ≥ 80% (đạt 96.7%) |
| VI. Local-First DevOps | PASS | Kiểm chứng đầy đủ trong CI local và GitHub Actions |

## Project Structure

### Source Code
```text
backend/app/
├── services/ticket_service.py        # classify_ticket, create_ticket, get_ticket_status, assign_ticket, update_ticket_status
├── agent/tools.py                    # suggest_ticket_classification, create_ticket, get_ticket_status, assign_ticket, update_ticket_status
└── api/routes.py                     # /api/tickets/*, /api/technicians

frontend/src/pages/
├── resident/MyTicketsPage.tsx
└── manager/TicketsManagePage.tsx
```

## Complexity Tracking

Không có ngoại lệ vi phạm Constitution.
