# Quickstart & Verification: FT-03 — Knowledge Base / RAG

```bash
# Xem cây Spec và danh sách TC của FT-03
python scripts/spec_cli.py tree FT-03

# Chạy kiểm thử đơn vị RAG & đánh giá hội thoại
cd backend
python -m pytest -v -k "knowledge_rag"
python -m eval.run_eval --check
```
