# Quy tắc Làm việc với AI Agent theo Spec (Spec-Driven Development)

Mọi hoạt động phân tích, lập trình, kiểm thử và cập nhật tài liệu trong repository này **bắt buộc** tuân thủ quy trình làm việc theo Spec được tổ chức tại `specs/`.

## 1. Nguồn sự thật duy nhất (Single Source of Truth)

- **Hiến chương dự án (GitHub Spec Kit Constitution):** `.specify/memory/constitution.md` — quy định 6 nguyên tắc cốt lõi của hệ thống.
- **Đặc tả chức năng & Kiểm thử:** Toàn bộ đặc tả chức năng nằm tại `specs/FT-XX-<slug>/spec.yaml`.
- **GitHub Spec Kit Skills:** Đã cài đặt đầy đủ tại `.github/skills/speckit-*` (`/speckit-constitution`, `/speckit-specify`, `/speckit-clarify`, `/speckit-plan`, `/speckit-tasks`, `/speckit-implement`, `/speckit-analyze`, `/speckit-checklist`, `/speckit-converge`) cùng hạ tầng `.specify/`.
- **Không sửa tay** các tệp sinh tự động: `specs/FT-*/SPEC.md`, `specs/TRACEABILITY_MATRIX.md`, `specs/TEST_CASES.md`, `specs/index.json`, `specs/test_cases.csv`. Luôn sửa `spec.yaml` rồi chạy `python scripts/spec_cli.py render`.

## 2. Cây Phân cấp & Quy ước ID Bắt buộc

Mọi yêu cầu phải được phân rã đầy đủ 5 tầng trước khi viết mã nguồn:

```text
FT-XX                        Chức năng (Feature)
└── UC-XX                    Use Case (khớp sơ đồ UML)
    └── US-XX.YY             User Story (Là ..., tôi muốn ..., để ...)
        └── AC-XX.YY.ZZ      Acceptance Criteria (Given / When / Then)
            └── TC-XX.YY.ZZ.NN   Test Case sinh trực tiếp từ AC
```

- Mỗi `FT` phải có ít nhất 1 `UC`; mỗi `UC` có ít nhất 1 `US`; mỗi `US` có ít nhất 1 `AC`; **mỗi `AC` phải có ít nhất 1 `TC` tương ứng** (bao phủ luồng chính `positive` và các ca biên/lỗi/bảo mật `negative`/`boundary`/`security` khi cần).
- ID con **bắt buộc** kế thừa chính xác mã số của ID cha (ví dụ `TC-03.01.01.02` thuộc `AC-03.01.01` thuộc `US-03.01` thuộc `UC-03`).

## 3. Quy trình Làm việc Bắt buộc với Agent

1. **Tra cứu Spec trước khi hành động:** Khi người dùng nhắc tới một chức năng, UC, US, AC, TC hoặc yêu cầu sửa tính năng, hãy dùng `python scripts/spec_cli.py show <ID>` hoặc `list`/`search` để đọc chính xác phạm vi và tiêu chí nghiệm thu.
2. **Spec-First (Cập nhật Spec trước khi code):**
   - Nếu là chức năng mới hoặc thay đổi nghiệp vụ: cập nhật/tạo mới `FT -> UC -> US -> AC -> TC` trong `specs/FT-XX-.../spec.yaml` trước.
   - Chạy `python scripts/spec_cli.py validate` để xác nhận không trùng ID, không thiếu TC.
3. **Code & Test bám sát ID:**
   - Triển khai mã nguồn đáp ứng từng `AC`.
   - Khi viết test tự động (`backend/tests/` hoặc `backend/eval/scenarios.yaml`), ghi chú rõ mã `TC-XX.YY.ZZ.NN` tương ứng trong docstring/comment hoặc scenario và cập nhật `automation.ref` + `status: implemented` trong `spec.yaml`.
4. **Kiểm chứng & Đồng bộ trước khi kết thúc tác vụ:**
   - Chạy `python scripts/spec_cli.py validate` (bắt buộc 0 lỗi).
   - Chạy `python scripts/spec_cli.py render` để cập nhật `SPEC.md`, `TRACEABILITY_MATRIX.md`, `TEST_CASES.md`, `index.json`, `test_cases.csv`.
   - Khi có thay đổi mã nguồn backend, chạy `python -m pytest -v` (trong thư mục `backend/`).

## 4. Truy xuất Danh sách Nhanh

Khi người dùng yêu cầu liệt kê hoặc trích xuất danh sách Chức năng, UC, US, AC, TC, luôn sử dụng `scripts/spec_cli.py` (không đếm thủ công):

- `python scripts/spec_cli.py list features | ucs | us | ac | tc [--ft ...] [--uc ...] [--us ...] [--ac ...] [--type ...] [--status ...]`
- `python scripts/spec_cli.py show <ID>`
- `python scripts/spec_cli.py tree [ID]`
- `python scripts/spec_cli.py trace [--ft ...]`
- `python scripts/spec_cli.py export --format csv|json|md [--ft ...] [--out ...]`

Để xem quy trình chi tiết từng bước và mẫu YAML, kích hoạt skill **`spec-driven-workflow`** tại `.agents/skills/spec-driven-workflow/SKILL.md`.
