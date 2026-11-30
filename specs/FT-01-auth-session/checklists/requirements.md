# Requirements Quality Checklist: FT-01 — Auth & Session

**Purpose:** Kiểm định tính đầy đủ, rõ ràng và khả năng kiểm thử của đặc tả `FT-01` (`UC-01`).
**Created:** 2026-11-30
**Feature:** [SPEC.md](../SPEC.md) · [spec.yaml](../spec.yaml)

## Completeness & Traceability

- [x] CHK001 Toàn bộ FR-01 và FR-02 đã được phân rã đầy đủ sang `US-01.01`, `US-01.02` và `AC-01.01.01..AC-01.02.02`.
- [x] CHK002 Mỗi Acceptance Criteria đều viết chuẩn `Given / When / Then` và gắn tối thiểu 1 Test Case (`TC`).
- [x] CHK003 Đã bao phủ cả luồng thành công (`positive`), luồng lỗi xác thực (`negative` - HTTP 401) và kiểm soát truy cập (`security` - HTTP 403).

## Security & Server-Side Context

- [x] CHK004 Spec quy định rõ `user_id` và `role` chỉ được đọc từ JWT phía Server, không nhận từ hội thoại LLM.
- [x] CHK005 Quyền truy cập lịch sử hội thoại (`/api/chat/threads/{thread_id}`) đã có tiêu chí nghiệm thu chặn cư dân khác (`AC-01.02.02`).
