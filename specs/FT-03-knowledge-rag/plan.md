# Implementation Plan: FT-03 — Hỏi đáp Nội quy & Tri thức Khu đô thị (RAG)

**Feature ID:** `FT-03` | **Date:** 2026-11-30 | **Spec:** [SPEC.md](./SPEC.md) · [spec.yaml](./spec.yaml)

## Summary

Cung cấp kho tri thức Sổ tay nội quy mô phỏng (`backend/knowledge/regulations.md`, 24 điều khoản `Đ.1..Đ.24`) đánh chỉ mục BM25 chuẩn hóa bỏ dấu tiếng Việt, cho phép AI Agent truy xuất điều khoản qua `search_regulations`, trích dẫn rõ mã Điều và từ chối lịch sự (không ảo giác) khi câu hỏi nằm ngoài tài liệu (`UC-10`).

## Technical Context

- **Language / Version:** Python 3.12+
- **Primary Dependencies:** `rank-bm25`, FastAPI, LangGraph tool `search_regulations`
- **Storage:** File Markdown cấu trúc theo Điều (`backend/knowledge/regulations.md`), index nạp vào RAM khi khởi động `lifespan`
- **Testing:** `pytest` (`test_knowledge_rag_and_grounded_reports`) + `eval/run_eval.py` (`SC-18`, `SC-19`, `SC-20`)
- **Constraints:** Ngưỡng điểm lọc BM25 chống nhiễu để truy vấn ngoài phạm vi trả về `[]`.

## Constitution Check

| Nguyên tắc | Đánh giá | Cơ chế bảo đảm |
|---|---|---|
| I. Spec-First (`FT→UC→US→AC→TC`) | PASS | 1 UC, 2 US, 2 AC, 5 TC trong `spec.yaml` |
| II. Groundedness (`NFR-01`) | PASS | Bắt buộc trích dẫn `Đ.x`; trả `[]` và "chưa tìm thấy" khi ngoài phạm vi |
| III. Human-in-the-loop (`NFR-02`) | N/A | Read-only RAG retrieval |
| IV. Server-Side RBAC (`NFR-03`) | PASS | Cả Cư dân và BQL được đọc sau khi xác thực JWT |
| V. Automated Quality Gates | PASS | 5/5 TC tự động hóa 100% |
| VI. Local-First DevOps | PASS | Chạy hoàn toàn offline, không phụ thuộc vector DB ngoài |

## Project Structure

### Source Code
```text
backend/
├── knowledge/regulations.md            # Sổ tay nội quy mô phỏng Đ.1..Đ.24
└── app/
    ├── services/knowledge_service.py   # Chunking theo Điều, strip_accents, BM25 index & threshold filter
    ├── agent/tools.py                  # Tool search_regulations
    └── api/routes.py                   # GET /api/regulations
```

## Complexity Tracking

Không có ngoại lệ vi phạm Constitution.
