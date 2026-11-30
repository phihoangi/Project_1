# Project_1 — Ocean Park 1 AI Agent Constitution

> **Dự án:** Hệ thống AI Agent hỗ trợ cư dân và quản lý dịch vụ khu đô thị (Bối cảnh mô phỏng: Vinhomes Ocean Park 1)
> **Công cụ Spec-Driven:** GitHub Spec Kit (`.specify/`, `.github/skills/speckit-*`) kết hợp sổ đăng ký Spec phân cấp 5 tầng (`specs/FT-*/spec.yaml` + `scripts/spec_cli.py`).

---

## Core Principles

### I. Spec-First & 5-Tier Traceability (NON-NEGOTIABLE)
Mọi yêu cầu chức năng mới hoặc thay đổi nghiệp vụ phải bắt đầu từ đặc tả trước khi viết mã nguồn.
- Phân cấp ID bắt buộc: `FT-XX` (Chức năng) → `UC-XX` (Use Case) → `US-XX.YY` (User Story) → `AC-XX.YY.ZZ` (Acceptance Criteria dạng Given/When/Then) → `TC-XX.YY.ZZ.NN` (Test Case).
- Nguồn sự thật duy nhất của danh mục yêu cầu và kiểm thử là `specs/FT-XX-<slug>/spec.yaml`; mọi tài liệu tổng hợp (`SPEC.md`, `TRACEABILITY_MATRIX.md`, `TEST_CASES.md`, `test_cases.csv`, `index.json`) được sinh tự động bởi `python scripts/spec_cli.py render`.
- Mọi tính năng mới khởi tạo qua GitHub Spec Kit (`/speckit-specify` → `/speckit-plan` → `/speckit-tasks` → `/speckit-implement`) phải đồng bộ lại mã `FT / UC / US / AC / TC` vào `specs/FT-*/spec.yaml` và vượt qua `python scripts/spec_cli.py validate` với 0 lỗi.

### II. Groundedness & Zero Hallucination (`NFR-01`)
AI Agent (Gemini + LangGraph) chỉ đóng vai trò hiểu ngôn ngữ tự nhiên và điều phối công cụ nghiệp vụ (`Function Calling`), tuyệt đối không tự bịa dữ liệu:
- Trạng thái sân trống, lịch đặt, mã phiếu và thống kê vận hành phải truy vấn trực tiếp từ CSDL thông qua tầng `backend/app/services/`.
- Hỏi đáp nội quy (`search_regulations`) phải bám sát kho tri thức `backend/knowledge/regulations.md`, trích dẫn rõ mã Điều khoản (`Đ.x`), và từ chối lịch sự nếu câu hỏi ngoài phạm vi.
- Báo cáo vận hành nháp phải đạt 100% độ khớp số liệu với truy vấn SQL trực tiếp.

### III. Human-in-the-Loop Safety (`NFR-02`)
Mọi thao tác làm thay đổi dữ liệu quan trọng do cư dân khởi xướng (`create_booking`, `cancel_booking`, `create_ticket`) bắt buộc tạm dừng bằng LangGraph `interrupt()` và hiển thị `ConfirmCard`; chỉ ghi CSDL sau khi người dùng xác nhận rõ ràng.

### IV. Single Service Truth, Server-Side RBAC & Transaction Integrity (`NFR-03`)
- Cả REST API và AI Agent tools phải dùng chung một tầng Service (`backend/app/services/`) để không bao giờ nhân đôi quy tắc nghiệp vụ (`R-01`..`R-09`).
- `user_id`, `role`, `apartment_id` luôn được Server lấy từ JWT (`RunnableConfig["configurable"]`); tuyệt đối không nhận định danh người dùng từ tham số do LLM tự điền.
- Các thao tác tranh chấp tài nguyên (`create_booking`) phải chạy trong Transaction có khóa chống Race Condition.

### V. Automated Verification & AI/RAG Quality Gates
Không có thay đổi nào được gộp vào `main` nếu chưa vượt qua đầy đủ các cổng kiểm định tự động:
- `python scripts/spec_cli.py validate` (0 lỗi, 100% AC có TC).
- `cd backend && python -m pytest -v` (100% unit/API/RBAC/concurrency test pass).
- `cd backend && python -m eval.run_eval --check` (Pass rate ≥ 85%, Classification ≥ 80%, SQL Grounding = 100%).
- `cd frontend && npm run typecheck && npm run build` (0 lỗi TypeScript/Vite).

### VI. Local-First DevOps & Reproducible Environment
- Toàn bộ ứng dụng phải đóng gói tái lập được bằng `docker-compose.yml` (`backend/Dockerfile` non-root + `frontend/Dockerfile` multi-stage Nginx) để chạy đồng nhất trên mọi máy local chỉ với một lệnh.
- Không bao giờ commit tệp `.env` thật, `GEMINI_API_KEY` hay dữ liệu cá nhân thật vào Git.
- Phát triển theo nhánh (`feat/FT-XX-...`, `fix/...`), Pull Request gắn mã Spec và phát hành theo Semantic Versioning (`vX.Y.Z`) + `CHANGELOG.md`.

---

## Technology Stack & Constraints

- **Backend:** Python 3.12+, FastAPI, SQLAlchemy 2, Pydantic v2, LangGraph + Gemini API (`gemini-2.5-flash` / fallback deterministic offline), BM25 Lightweight RAG, SQLite (tương thích PostgreSQL).
- **Frontend:** React 18, TypeScript, Vite, TailwindCSS, React Router.
- **Spec & DevOps:** GitHub Spec Kit (`specify-cli`), `scripts/spec_cli.py`, Docker & Docker Compose, GitHub Actions CI/CD, Dependabot, Pre-commit hooks.

---

## Development Workflow

1. **Specify:** Dùng `/speckit-specify` (hoặc cập nhật `specs/FT-XX-.../spec.yaml`) để chốt `FT → UC → US → AC → TC`.
2. **Clarify & Plan:** Dùng `/speckit-clarify` và `/speckit-plan` để làm rõ ca biên và thiết kế kiến trúc.
3. **Tasks & Implement:** Dùng `/speckit-tasks` và `/speckit-implement` triển khai mã nguồn + test gắn mã `TC`.
4. **Verify & Sync:** Chạy `.\scripts\dev.ps1 check` (Windows) hoặc `make check` (Linux/macOS), rồi mở Pull Request lên `main`.

---

## Governance

- Constitution này là nguyên tắc tối cao chi phối mọi quyết định thiết kế, đặc tả và review Pull Request trong `Project_1`.
- Mọi sửa đổi Constitution cần cập nhật số phiên bản (`MAJOR.MINOR.PATCH`) và ghi nhận trong `CHANGELOG.md`.
- Hướng dẫn tác nghiệp chi tiết cho AI Agent được duy trì tại `AGENTS.md` và `.agents/skills/spec-driven-workflow/SKILL.md`.

**Version**: 1.0.0 | **Ratified**: 2026-11-30 | **Last Amended**: 2026-11-30
