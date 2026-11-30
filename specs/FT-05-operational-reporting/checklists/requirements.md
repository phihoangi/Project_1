# Requirements Quality Checklist: FT-05 — Operational Reporting

**Purpose:** Kiểm định chất lượng đặc tả `FT-05` (`UC-09`).
**Created:** 2026-11-30
**Feature:** [SPEC.md](../SPEC.md) · [spec.yaml](../spec.yaml)

## Groundedness & Workflow

- [x] CHK001 Quy định rõ mọi con số trong báo cáo phải khớp 100% truy vấn SQL (`AC-09.01.01`, `AC-09.02.01`).
- [x] CHK002 Bao phủ đủ vòng đời báo cáo của BQL: thống kê → sinh nháp → chỉnh sửa → phê duyệt `approved`.
- [x] CHK003 Chỉ vai trò `manager` có quyền truy cập; cư dân bị chặn qua `require_role("manager")`.
