# Quickstart & Verification: FT-01 — Auth & Session

## 1. Tra cứu Spec & Danh sách TC
```bash
python scripts/spec_cli.py tree FT-01
python scripts/spec_cli.py list tc --ft FT-01
```

## 2. Chạy kiểm thử tự động cho FT-01
```bash
cd backend
python -m pytest -v -k "rbac or auth or ft01"
```

## 3. Kiểm thử thủ công qua Swagger / UI
1. Mở `http://localhost:8000/docs` hoặc `http://localhost:5173`.
2. Đăng nhập bằng `an.s203@oceanpark.demo` / `demo123` → kiểm tra JWT trả về `role: "resident"`.
3. Chuyển nhanh sang tài khoản BQL (`bql@oceanpark.demo`) → kiểm tra `/api/auth/me` trả về `role: "manager"`.
