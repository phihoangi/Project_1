# 06. Quy trình & Kiến trúc DevOps (Local-First CI/CD & Versioning)

> **Mục tiêu:** Ứng dụng các thực hành DevOps tiêu chuẩn công nghiệp cho dự án chạy local (không tốn chi phí cloud server) nhằm đảm bảo **tính tái lập môi trường**, **kiểm soát chất lượng tự động (CI)**, **quản lý phiên bản chặt chẽ** và **truy vết đầy đủ từ Spec đến Code & Test**.

---

## 1. Tổng quan Kiến trúc DevOps của Dự án

```mermaid
flowchart LR
    DEV["Lập trình viên / AI Agent"] -->|"1. Spec-First + Feature Branch"| GIT["Git & Pre-commit Hooks"]
    GIT -->|"2. Push / Pull Request"| GHA["GitHub Actions CI"]

    subgraph CI["Automated CI Pipeline (.github/workflows/ci.yml)"]
        J1["Job 1: Spec Validation<br/>FT -> UC -> US -> AC -> TC"]
        J2["Job 2: Backend Pytest<br/>& AI/RAG Eval Quality Gate"]
        J3["Job 3: Frontend TypeCheck<br/>& Vite Production Build"]
        J4["Job 4: Docker Buildx<br/>& Compose Smoke Test"]
        J5["Job 5: Secret & Repo<br/>Hygiene Check"]
        J2 --> J4
        J3 --> J4
    end

    GHA --> CI
    CI -->|"3. Merge vào main + Tag v*.*.*"| REL["GitHub Release<br/>(Đính kèm Traceability & CSV)"]
    REL -->|"4. Chạy local đồng nhất mọi máy"| DOCKER["Docker Compose<br/>Frontend Nginx + Backend FastAPI"]
```

---

## 2. Năm trụ cột DevOps đã triển khai

### 2.1. Containerization với Docker & Docker Compose (Tái lập môi trường local)
Giải quyết triệt để vấn đề *"máy em chạy được, máy thầy không chạy được"* do khác phiên bản Python/Node:
- **`backend/Dockerfile`:** Base `python:3.12-slim`, chạy dưới quyền **non-root (`appuser`)**, tích hợp `HEALTHCHECK` gọi `/health`, lưu SQLite & LangGraph checkpoints trong volume `/app/data`.
- **`frontend/Dockerfile` + `frontend/nginx.conf`:** Multi-stage build (`node:20-alpine` build bundle → `nginx:1.27-alpine` phục vụ React SPA + reverse proxy `/api/` và `/health` tới container `backend:8000`).
- **`docker-compose.yml`:** Điều phối cả 2 dịch vụ với `depends_on: condition: service_healthy` và volume dữ liệu bền vững `ocean_park_data`.

Khởi chạy toàn bộ hệ thống trên mọi máy có Docker chỉ với 1 lệnh:
```bash
cp .env.example .env
docker compose up --build
```
- Giao diện Web: `http://localhost:5173`
- Swagger API Docs: `http://localhost:8000/docs`
- Healthcheck: `http://localhost:8000/health` (hoặc `/api/health`)

---

### 2.2. Continuous Integration (CI) với GitHub Actions
Tệp `.github/workflows/ci.yml` tự động kích hoạt mỗi khi `push` hoặc tạo `Pull Request` vào `main`/`develop`:

| Job | Nhiệm vụ | Tiêu chí đạt (Quality Gate) |
|---|---|---|
| **1. Spec Validation** | Chạy `spec_cli.py validate` & kiểm tra đồng bộ `specs/` | 0 lỗi ID, 100% AC có TC, không lệch tài liệu |
| **2. Backend Pytest & AI Eval Gate** | Chạy `pytest -v` và `python -m eval.run_eval --check` | 100% unit/API/RBAC/concurrency pass; Eval pass rate $\ge 85\%$, phân loại $\ge 80\%$, SQL grounding $= 100\%$; xuất artifact `ai-eval-report` |
| **3. Frontend Build** | Chạy `npm ci`, `tsc --noEmit`, `vite build` | 0 lỗi TypeScript, build production thành công |
| **4. Docker & Compose Smoke Test** | Build 2 Docker image + chạy `docker compose up -d` và gọi `/health`, `/nginx-health` | Cả 2 container build sạch và ở trạng thái `healthy` |
| **5. Secret & Hygiene Check** | Quét tránh commit nhầm `.env` thật hoặc `GEMINI_API_KEY` | 0 secret bị lộ trong Git history |

---

### 2.3. Quản lý Phiên bản & Phát hành (Git Flow + SemVer + Auto Release)
- **Branching & Pull Request:** Phát triển tính năng mới trên nhánh `feat/FT-XX-...` hoặc `fix/...`, gộp vào `main` thông qua Pull Request kèm mẫu chuẩn `.github/PULL_REQUEST_TEMPLATE.md` (bắt buộc khai báo mã `FT / UC / US / AC / TC`).
- **Conventional Commits:** Tiền tố rõ ràng `feat(...)`, `fix(...)`, `docs(...)`, `test(...)`, `chore(...)`, `ci(...)`.
- **Semantic Versioning & Automated Release (`.github/workflows/release.yml`):**
  Khi hoàn thành một mốc (milestone), chỉ cần gắn tag:
  ```bash
  git tag -a v1.1.0 -m "Release v1.1.0: DevOps CI/CD & Docker Compose"
  git push origin v1.1.0
  ```
  GitHub Actions sẽ tự động kiểm tra Spec, tạo **GitHub Release** có Release Notes và đính kèm sẵn `TRACEABILITY_MATRIX.md`, `TEST_CASES.md`, `test_cases.csv`.
- **Lịch sử thay đổi:** Ghi chép tập trung trong `CHANGELOG.md`.

---

### 2.4. Bảo mật & Bảo trì Tự động (Shift-Left Security)
- **`.pre-commit-config.yaml`:** Kiểm tra cú pháp YAML/JSON, phát hiện private key, kiểm tra xung đột merge và chạy `spec_cli.py validate` ngay trước khi tạo commit ở máy local.
- **`.github/dependabot.yml`:** Tự động kiểm tra hàng tuần và mở PR cập nhật bảo mật cho `pip` (`backend/`), `npm` (`frontend/`), `docker`, và `github-actions`.
- **`.gitattributes`:** Chuẩn hóa ký tự xuống dòng `LF` giúp Windows và Linux CI runners luôn đồng nhất tuyệt đối.

---

### 2.5. Quản lý Dự án & Chuẩn hóa Thao tác Local
- **Issue Templates (`.github/ISSUE_TEMPLATE/`):** Mẫu `feature_request.md` và `bug_report.md` liên kết thẳng với cây `FT → UC → US → AC → TC` trong `specs/`.
- **Task Runner đa nền tảng:**
  - Windows PowerShell: `.\scripts\dev.ps1 check` (chạy trọn bộ CI local trước khi push).
  - Linux / macOS / Git Bash: `make check`.

---

## 3. Khuyến nghị Thiết lập trên GitHub UI (2 phút)

Để khóa quy trình trên giao diện GitHub (`Settings → Branches → Branch protection rules` cho nhánh `main`):
1. Bật **Require a pull request before merging**.
2. Bật **Require status checks to pass before merging** và chọn 5 job của `CI Pipeline`.
3. Tạo **GitHub Project (Kanban)** với các cột `Backlog → In Progress → In Review → Done` và liên kết các Issue theo mã `FT-01`..`FT-05`.
