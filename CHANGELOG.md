# Changelog

Tất cả các thay đổi đáng chú ý của dự án được ghi nhận tại đây theo chuẩn [Keep a Changelog](https://keepachangelog.com/vi/1.1.0/) và [Semantic Versioning](https://semver.org/).

## [1.1.0] - 2026-11-30

### Added
- **GitHub Spec Kit (`specify-cli`) & 100% Spec/Test Coverage:**
  - Cài đặt `specify-cli` và khởi tạo GitHub Spec Kit (`--integration copilot --script ps`) với thư mục `.specify/` và 9 skills `.github/skills/speckit-*` (`/speckit-constitution`, `/speckit-specify`, `/speckit-clarify`, `/speckit-plan`, `/speckit-tasks`, `/speckit-implement`, `/speckit-analyze`, `/speckit-checklist`, `/speckit-converge`).
  - Thiết lập Project Constitution tại `.specify/memory/constitution.md` và bổ sung đủ 30 tài liệu chuẩn Spec Kit (`plan.md`, `tasks.md`, `data-model.md`, `quickstart.md`, `contracts/api.md`, `checklists/requirements.md`) cho cả 5 chức năng `FT-01`..`FT-05`.
  - Triển khai toàn bộ 7 Test Case còn thiếu tại `backend/tests/test_spec_coverage.py`, nâng độ phủ kiểm thử tự động lên **57/57 TC (100.0%)** và 12/12 `pytest` pass.
- **DevOps & Containerization:**
  - Bổ sung `backend/Dockerfile` (Python 3.12 slim, non-root user, `/health` healthcheck, persistent SQLite volume).
  - Bổ sung `frontend/Dockerfile` (multi-stage Node 20 → Nginx 1.27 Alpine reverse proxy `/api` & `/health`).
  - Bổ sung `docker-compose.yml` và `.env.example` ở gốc dự án để khởi chạy đồng nhất toàn hệ thống chỉ với `docker compose up --build`.
- **CI/CD Pipeline (GitHub Actions):**
  - Thiết lập `.github/workflows/ci.yml` gồm 5 job tự động: Spec Validation, Backend Pytest & AI/RAG Evaluation Quality Gate (`--check`), Frontend TypeCheck & Build, Docker Build + Compose Smoke Test, và Secret Hygiene Check.
  - Thiết lập `.github/workflows/release.yml` tự động tạo GitHub Release và đính kèm `TRACEABILITY_MATRIX.md`, `TEST_CASES.md`, `test_cases.csv` mỗi khi đẩy tag `v*.*.*`.
  - Cấu hình `.github/dependabot.yml` kiểm tra cập nhật bảo mật hàng tuần cho `pip`, `npm`, `docker`, và `github-actions`.
- **Quy trình quản lý phiên bản & công cụ DevOps:**
  - Bổ sung Pull Request Template, Issue Templates (Feature Request / Bug Report gắn mã `FT/UC/AC/TC`).
  - Bổ sung `.pre-commit-config.yaml`, `.gitattributes`, `Makefile`, `scripts/dev.ps1`, và tài liệu `docs/06-quy-trinh-devops.md`.
  - Bổ sung endpoint `/api/health` (song song `/health`) kèm thông tin `version` và `env`.

## [1.0.0] - 2026-11-30

### Added
- Hệ thống Spec-Driven Development phân cấp 5 tầng (`FT → UC → US → AC → TC`) tại `specs/` cùng CLI `scripts/spec_cli.py`, `AGENTS.md` và skill `.agents/skills/spec-driven-workflow/`.
- Hoàn thiện 5 phân hệ chức năng cốt lõi (`FT-01`..`FT-05`, `UC-01`..`UC-10`): Auth/RBAC, Đặt tiện ích với Human-in-the-loop & chống Race Condition, Hỏi đáp nội quy BM25 RAG (`Đ.1`..`Đ.24`), Bảo trì/Phản ánh, Thống kê & Báo cáo vận hành grounded SQL.
- Nâng cấp giao diện React + TailwindCSS với hình ảnh minh họa cho 9 nhóm tiện ích Ocean Park 1.
- Bộ kiểm thử tự động `pytest` (5 suites) và bộ đánh giá 22 kịch bản hội thoại + 30 mẫu phân loại phiếu (`backend/eval/`).
