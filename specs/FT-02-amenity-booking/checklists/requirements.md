# Requirements Quality Checklist: FT-02 — Amenity & Booking

**Purpose:** Kiểm định chất lượng đặc tả `FT-02` (`UC-02`, `UC-03`, `UC-04`, `UC-07`).
**Created:** 2026-11-30
**Feature:** [SPEC.md](../SPEC.md) · [spec.yaml](../spec.yaml)

## Business Rules Coverage (`R-01..R-09`)

- [x] CHK001 Toàn bộ 9 quy tắc `R-01`..`R-09` đều có Acceptance Criteria và Test Case đối ứng rõ ràng.
- [x] CHK002 Đã bao phủ đầy đủ ca hỏi bổ sung thiếu thông tin (slot-filling) cho sân thể thao và BBQ (`US-03.02`).
- [x] CHK003 Đã bao phủ cả nhánh đồng ý (`approved=True`) và từ chối (`approved=False`) của `ConfirmCard` (`AC-03.01.01`).

## Concurrency & Security

- [x] CHK004 Có tiêu chí nghiệm thu và test đa luồng cho Race Condition (`AC-03.03.04`, `TC-03.03.04.01`).
- [x] CHK005 Phân quyền phân khu Ngọc Trai (`R-07`), quyền sở hữu hủy lịch (`R-08`), và quyền xem toàn khu của BQL (`UC-07`) đều có test bảo mật.
