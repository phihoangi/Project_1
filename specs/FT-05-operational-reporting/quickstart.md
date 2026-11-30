# Quickstart & Verification: FT-05 — Operational Reporting

```bash
# Xem cây Spec và danh sách TC của FT-05
python scripts/spec_cli.py tree FT-05

# Chạy kiểm thử thống kê, SQL grounding & duyệt báo cáo
cd backend
python -m pytest -v -k "grounded_reports or ft05"
python -m eval.run_eval --check
```
