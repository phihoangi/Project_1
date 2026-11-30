# BÁO CÁO TIẾN ĐỘ DỰ ÁN (PROJECT 1)

- **Đề tài:** Hệ thống AI Agent hỗ trợ cư dân và quản lý dịch vụ khu đô thị *(Bối cảnh mô phỏng: Vinhomes Ocean Park 1)*
- **Repository GitHub:** https://github.com/phihoangi/Project_1
- **Phiên bản hiện tại:** `v1.1.0` *(Commit `c418c34`, nhánh `main`)*
- **Ngày báo cáo:** 30/11/2026

---

## 1. Tiếp thu góp ý của Giảng viên hướng dẫn

Từ nhận xét của thầy ở lần báo cáo trước (*chạy sản phẩm ở môi trường local, tận dụng thế mạnh RAG và bổ sung các công nghệ DevOps để quản lý phiên bản/dự án chuyên nghiệp hơn*), em đã cập nhật dự án theo 3 trọng tâm chính:

1. **Áp dụng đầy đủ quy trình DevOps Local-First** (không phát sinh chi phí cloud server): đóng gói toàn bộ hệ thống bằng **Docker & Docker Compose**, thiết lập **GitHub Actions CI/CD** (tự động kiểm thử, đánh giá AI/RAG và build Docker trên từng commit/PR), **GitHub Releases (`v1.1.0`)**, **Dependabot** và chuẩn hóa quy trình Git/PR/Issue.
2. **Tổ chức lại quy trình làm việc với AI Agent theo chuẩn Spec-Driven Development** kết hợp **GitHub Spec Kit (`specify-cli`)**: xây dựng cây đặc tả 5 tầng có mã định danh truy vết chặt chẽ (`FT → UC → US → AC → TC`), đảm bảo mọi yêu cầu và ca kiểm thử đều minh bạch, dễ truy xuất.
3. **Nâng tỷ lệ tự động hóa kiểm thử lên 100% (`57/57` Test Cases)**, bao phủ toàn bộ quy tắc nghiệp vụ, RAG, bảo mật phân quyền (RBAC) và xử lý đồng thời (Race Condition).

---

## 2. Tổng hợp Tiến độ Thực hiện theo Chức năng

Toàn bộ 5 phân hệ chức năng cốt lõi (**10 Use Cases**, **18 User Stories**, **27 Acceptance Criteria**, **57 Test Cases**) đã hoàn thành triển khai đầy đủ cả Backend, AI Agent, Frontend và kiểm thử tự động:

| Mã FT | Phân hệ chức năng | Use Cases | Số US / AC / TC | Trạng thái | Tài liệu Spec Kit |
|---|---|---|---:|---|---|
| `FT-01` | Xác thực, Phân quyền & Phiên làm việc (Auth & RBAC) | `UC-01` | 2 / 4 / 6 | **Hoàn thành (100%)** | `specs/FT-01-auth-session/` |
| `FT-02` | Quản lý & Đặt tiện ích (Human-in-the-loop, `R-01..R-09`, Race Condition) | `UC-02, 03, 04, 07` | 8 / 13 / 30 | **Hoàn thành (100%)** | `specs/FT-02-amenity-booking/` |
| `FT-03` | Hỏi đáp Nội quy & Tri thức Khu đô thị (BM25 RAG, `Đ.1..Đ.24`) | `UC-10` | 2 / 2 / 5 | **Hoàn thành (100%)** | `specs/FT-03-knowledge-rag/` |
| `FT-04` | Bảo trì & Phản ánh Sự cố (Gợi ý phân loại, Phân công KTV, Vòng đời phiếu) | `UC-05, 06, 08` | 4 / 6 / 12 | **Hoàn thành (100%)** | `specs/FT-04-maintenance-tickets/` |
| `FT-05` | Thống kê & Báo cáo Vận hành (Grounded SQL + AI Draft + Duyệt báo cáo) | `UC-09` | 2 / 2 / 4 | **Hoàn thành (100%)** | `specs/FT-05-operational-reporting/` |
| **Tổng** | **5 Chức năng** | **10 UC** | **18 / 27 / 57** | **100% Hoàn thiện** | `specs/TRACEABILITY_MATRIX.md` |

---

## 3. Các hạng mục nổi bật vừa hoàn thiện

### 3.1. Ứng dụng DevOps vào Quản lý Phiên bản & Dự án (Local-First)
Chi tiết kiến trúc và sơ đồ pipeline được trình bày tại [`docs/06-quy-trinh-devops.md`](./06-quy-trinh-devops.md):
- **Containerization (`Docker` & `Docker Compose`):**
  - `backend/Dockerfile` (`python:3.12-slim`, chạy user non-root `appuser`, có `/health` healthcheck, lưu SQLite/checkpoints trong volume bền vững).
  - `frontend/Dockerfile` (multi-stage `node:20-alpine` → `nginx:1.27-alpine` phục vụ React SPA và reverse proxy `/api/` sang backend).
  - `docker-compose.yml`: chỉ cần chạy `docker compose up --build` là khởi chạy đồng bộ toàn bộ hệ thống trên mọi máy local mà không phụ thuộc môi trường Python/Node cài sẵn.
- **Continuous Integration (`.github/workflows/ci.yml` — 5 jobs tự động):**
  1. *Spec Validation & Traceability:* kiểm tra tính hợp lệ của cây Spec `FT → UC → US → AC → TC` và độ đầy đủ tài liệu Spec Kit.
  2. *Backend Pytest & AI/RAG Evaluation Quality Gate:* chạy toàn bộ `pytest` và `eval.run_eval --check` (chỉ pass khi kịch bản hội thoại ≥ 85%, phân loại ≥ 80%, SQL grounding = 100%), xuất báo cáo JSON làm CI artifact.
  3. *Frontend TypeCheck & Production Build:* chạy `tsc --noEmit` và `vite build`.
  4. *Docker & Compose Smoke Test:* build cả 2 image bằng Docker Buildx và khởi chạy kiểm tra endpoint `/health`, `/nginx-health`.
  5. *Secret & Repo Hygiene Check:* tự động quét tránh lộ tệp `.env` hoặc API key lên Git.
- **Quản lý phiên bản & Bảo trì:**
  - Tự động tạo **GitHub Release** khi gắn tag `v*.*.*` (`.github/workflows/release.yml`, đã phát hành mốc **`v1.1.0`** đính kèm sẵn Ma trận truy vết và danh sách Test Cases dạng CSV).
  - Cấu hình **Dependabot** (`.github/dependabot.yml`), **Pre-commit hooks** (`.pre-commit-config.yaml`), **Pull Request / Issue Templates** gắn mã `FT/UC/AC/TC`, `CHANGELOG.md`, `Makefile` và `scripts/dev.ps1`.

### 3.2. Chuẩn hóa Quy trình Spec-Driven với GitHub Spec Kit
- Cài đặt **GitHub Spec Kit (`specify-cli 1.4.5`)**, thiết lập Hiến chương dự án tại `.specify/memory/constitution.md` và 9 skills `/speckit-*` trong `.github/skills/`.
- Hoàn thiện đủ 30 tài liệu đặc tả chuẩn Spec Kit (`plan.md`, `tasks.md`, `data-model.md`, `quickstart.md`, `contracts/api.md`, `checklists/requirements.md`) cho cả 5 chức năng.
- Xây dựng công cụ CLI `scripts/spec_cli.py` cho phép tra cứu, lọc, kiểm tra độ phủ và xuất danh sách `FT / UC / US / AC / TC` ra Markdown, JSON và CSV (`specs/test_cases.csv`).

### 3.3. Hoàn thiện Giao diện & Trải nghiệm Người dùng (UI/UX)
- Hoàn thiện giao diện React + TypeScript + TailwindCSS cho đủ 2 vai trò **Cư dân** (Chat AI kèm `ConfirmCard`, Tiện ích có ảnh minh họa cho 9 nhóm dịch vụ, Lịch của tôi, Phiếu của tôi) và **Ban quản lý** (Dashboard thống kê, Quản lý lịch toàn khu, Điều phối phiếu, Tạo & duyệt báo cáo).

---

## 4. Kết quả Kiểm thử & Đánh giá Định lượng Hiện tại

Kết quả đo trực tiếp qua lệnh kiểm định tổng hợp `.\scripts\dev.ps1 check`:

| Hạng mục kiểm định | Kết quả đạt được | Đánh giá |
|---|---|---|
| **Spec & Spec Kit Validation (`spec_cli.py validate`)** | `5 FT · 10 UC · 18 US · 27/27 AC · 57/57 TC` (0 lỗi, 0 cảnh báo) | **Đạt 100%** |
| **Tỷ lệ tự động hóa Test Cases** | **57 / 57 TC (`100.0%`)** — không còn TC `planned` | **Đạt 100%** |
| **Backend Automated Tests (`pytest -v`)** | **12 / 12 test suites PASSED** (`test_system.py` + `test_spec_coverage.py`) | **Đạt 100%** |
| **Đánh giá hội thoại AI Agent (`SC-01`..`SC-22`)** | **22 / 22 kịch bản PASS (`100.0%`)** | **Đạt vượt mục tiêu (≥ 85%)** |
| **Gợi ý phân loại phiếu (30 mẫu benchmark)** | Category: **96.7%** · Priority: **100.0%** · Joint: **96.7%** | **Đạt vượt mục tiêu (≥ 80%)** |
| **Độ khớp số liệu báo cáo với SQL (Groundedness)** | **6 / 6 chỉ số khớp `100.0%`** (0 số liệu bịa) | **Đạt tuyệt đối** |
| **Frontend TypeCheck & Production Build** | `0` lỗi TypeScript, `vite build` thành công (`2.39s`) | **Đạt 100%** |

---

## 5. Lịch sử Các Mốc Phát triển Chính trên Git

| Commit / Tag | Nội dung chính |
|---|---|
| `4cf033b` | Phân tích hệ thống (`FR-01..14`, `UC-01..10`), thiết kế 6 sơ đồ UML Draw.io & kế hoạch triển khai |
| `7fd1b70` → `7fbd683` | Khởi tạo CSDL SQLite, JWT Auth, 9 quy tắc đặt lịch `R-01..R-09`, Ticket service, SQL Report, BM25 RAG |
| `ec65ad3` → `63461b1` | Tích hợp LangGraph Agent (12 tools + `interrupt()`), REST API & Frontend React/TypeScript |
| `1346666` → `120f05d` | Bộ kiểm thử `pytest`, 22 kịch bản đánh giá AI/RAG, nâng cấp toàn diện UI/UX |
| `3c954bb` | Tổ chức hệ thống Spec 5 tầng (`FT → UC → US → AC → TC`) & CLI truy xuất `spec_cli.py` |
| `c418c34` (`v1.1.0`) | Hoàn thiện DevOps CI/CD, Docker Compose, GitHub Spec Kit & 100% phủ Test Cases (`57/57`) |

---

## 6. Kế hoạch Hoàn thiện Giai đoạn Tiếp theo

1. **Rà soát kết quả chạy thực tế trên GitHub Actions** cho bản `v1.1.0` (đặc biệt kiểm tra job build Docker & Smoke Test trên runner Linux và bật Branch Protection Rule cho nhánh `main`).
2. **Kiểm thử End-to-End bằng Gemini API thật** trên các kịch bản demo chính và quay video dự phòng phục vụ buổi bảo vệ.
3. **Hoàn thiện báo cáo tổng kết cuối kỳ & slide thuyết trình** (bổ sung phần kiến trúc DevOps CI/CD và quy trình Spec-Driven Development vào slide).
4. *(Xin ý kiến thầy)* Xác nhận định hướng nghiên cứu mở rộng cho ĐATN (nâng cấp Hybrid Vector + BM25 RAG trên văn bản PDF nhiều trang có trích dẫn điều khoản, hoặc bài toán tối ưu điều phối kỹ thuật viên).
