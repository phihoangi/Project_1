# Requirements Quality Checklist: FT-04 — Maintenance & Tickets

**Purpose:** Kiểm định chất lượng đặc tả `FT-04` (`UC-05`, `UC-06`, `UC-08`).
**Created:** 2026-11-30
**Feature:** [SPEC.md](../SPEC.md) · [spec.yaml](../spec.yaml)

## Ticket Creation & Classification

- [x] CHK001 Bao phủ luồng thiếu vị trí → Agent hỏi bổ sung → tạo `ConfirmCard` (`AC-05.01.01`).
- [x] CHK002 Định nghĩa ngưỡng định lượng ≥ 80% trên tập 30 mẫu phân loại phiếu (`AC-05.02.01`).

## Ownership & Lifecycle Transitions

- [x] CHK003 Bảo vệ quyền riêng tư phiếu của cư dân (`AC-06.01.01`, `TC-06.01.01.02`).
- [x] CHK004 Định nghĩa rõ chuyển trạng thái hợp lệ và chặn chuyển nhảy cóc `new → done` (`AC-08.01.01`, `AC-08.01.02`).
