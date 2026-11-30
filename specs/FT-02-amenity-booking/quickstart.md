# Quickstart & Verification: FT-02 — Amenity & Booking

## 1. Tra cứu Spec & Danh sách TC
```bash
python scripts/spec_cli.py tree FT-02
python scripts/spec_cli.py list tc --ft FT-02
```

## 2. Chạy kiểm thử tự động cho FT-02
```bash
cd backend
python -m pytest -v -k "booking or race_condition or ft02"
python -m eval.run_eval --check
```

## 3. Kiểm thử thủ công trên UI
1. Đăng nhập tài khoản cư dân `an.s203@oceanpark.demo` tại `http://localhost:5173`.
2. Nhập chat: `"Đặt sân cầu lông số 2 lúc 19h tối mai trong 1 tiếng"` → kiểm tra `ConfirmCard` → bấm **Xác nhận** → nhận mã `BK-`.
3. Mở trang **Lịch của tôi** để kiểm tra và thử hủy lịch.
