## Mô tả thay đổi
<!-- Tóm tắt ngắn gọn thay đổi này giải quyết vấn đề gì -->

## Truy vết Spec (Bắt buộc)
- **Feature (`FT`):** `FT-XX`
- **Use Case (`UC`):** `UC-XX`
- **User Story (`US`):** `US-XX.YY`
- **Acceptance Criteria (`AC`):** `AC-XX.YY.ZZ`
- **Test Cases (`TC`):** `TC-XX.YY.ZZ.NN`
- **Issue liên quan:** Closes #

## Loại thay đổi
- [ ] `feat`: Tính năng mới
- [ ] `fix`: Sửa lỗi
- [ ] `docs`: Tài liệu / Spec
- [ ] `test`: Bổ sung hoặc cập nhật kiểm thử
- [ ] `chore` / `ci`: DevOps, CI/CD, Docker, cấu hình

## Checklist Kiểm chứng trước khi Merge
- [ ] Đã cập nhật `specs/FT-XX-.../spec.yaml` và chạy `python scripts/spec_cli.py validate && python scripts/spec_cli.py render`
- [ ] Đã chạy `cd backend && python -m pytest -v` (100% pass)
- [ ] Đã chạy `cd backend && python -m eval.run_eval --check` (đạt Quality Gate)
- [ ] Đã chạy `cd frontend && npm run typecheck && npm run build` (không lỗi)
- [ ] Không commit tệp `.env`, API key hoặc dữ liệu nhạy cảm
