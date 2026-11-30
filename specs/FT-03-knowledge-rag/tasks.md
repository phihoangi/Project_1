---
description: "Task breakdown for FT-03 — Hỏi đáp Nội quy & Tri thức Khu đô thị (RAG)"
---

# Tasks: FT-03 — Hỏi đáp Nội quy & Tri thức Khu đô thị (RAG)

**Input:** `specs/FT-03-knowledge-rag/spec.yaml`, `plan.md`, `data-model.md`, `contracts/api.md`

## Phase 1: Knowledge Corpus & BM25 Engine
- [x] T001 Biên soạn Sổ tay nội quy mô phỏng 24 điều khoản (`Đ.1..Đ.24`) trong `backend/knowledge/regulations.md`
- [x] T002 Xây dựng `KnowledgeService` (chunking theo Điều, bỏ dấu tiếng Việt, `BM25Okapi`, lọc ngưỡng) trong `backend/app/services/knowledge_service.py`

## Phase 2: US-10.01 & US-10.02 — Tra cứu trích dẫn & Chống ảo giác
- [x] T003 [US-10.01] Tích hợp tool `search_regulations` trong `backend/app/agent/tools.py` và endpoint `GET /api/regulations` trong `backend/app/api/routes.py`
- [x] T004 [US-10.02] Bổ sung guardrail trả danh sách rỗng & thông báo "chưa tìm thấy" khi câu hỏi ngoài phạm vi
- [x] T005 [US-10.01] Kiểm chứng toàn bộ 5/5 TC (`TC-10.01.01.01..TC-10.02.01.02`) bằng `pytest` và `SC-18..SC-20`
