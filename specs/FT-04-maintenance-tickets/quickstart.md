# Quickstart & Verification: FT-04 — Maintenance & Tickets

```bash
# Xem cây Spec và danh sách TC của FT-04
python scripts/spec_cli.py tree FT-04

# Chạy kiểm thử phân loại, chuyển trạng thái, RBAC & eval benchmark 30 mẫu
cd backend
python -m pytest -v -k "ticket or ft04"
python -m eval.run_eval --check
```
