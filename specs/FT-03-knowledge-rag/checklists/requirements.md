# Requirements Quality Checklist: FT-03 — Knowledge Base / RAG

**Purpose:** Kiểm định chất lượng đặc tả `FT-03` (`UC-10`).
**Created:** 2026-11-30
**Feature:** [SPEC.md](../SPEC.md) · [spec.yaml](../spec.yaml)

## Retrieval & Groundedness

- [x] CHK001 Quy định rõ trích dẫn mã Điều khoản (`Đ.x`) khi trả lời câu hỏi thuộc Sổ tay nội quy (`US-10.01`).
- [x] CHK002 Có tiêu chí chống ảo giác bắt buộc trả danh sách rỗng và từ chối lịch sự cho câu hỏi ngoài phạm vi (`US-10.02`).
- [x] CHK003 Đã bao phủ kiểm thử cả tầng unit (`knowledge_service`) và tầng hội thoại (`SC-18`, `SC-19`, `SC-20`).
