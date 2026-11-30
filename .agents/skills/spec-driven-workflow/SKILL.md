---
name: spec-driven-workflow
description: >-
  Quy trình làm việc chuẩn theo Spec cho Project_1 theo cấu trúc FT -> UC -> US -> AC -> TC.
  Sử dụng skill này khi cần thêm/sửa chức năng (FT), Use Case (UC), User Story (US),
  Acceptance Criteria (AC), sinh Test Cases (TC) từ AC, truy xuất danh sách spec/TC,
  hoặc kiểm tra độ phủ và cập nhật Ma trận Truy vết.
---

# Spec-Driven Workflow Runbook

Skill này hướng dẫn Agent thực hiện đầy đủ vòng đời phát triển theo Spec trong `Project_1` theo phân cấp:
`FT-XX` (Chức năng) → `UC-XX` (Use Case) → `US-XX.YY` (User Story) → `AC-XX.YY.ZZ` (Acceptance Criteria) → `TC-XX.YY.ZZ.NN` (Test Case).

---

## Quy trình 1: Thêm mới Chức năng (`FT`) hoặc Use Case (`UC`)

1. Kiểm tra các ID hiện có để tránh trùng lặp:
   ```bash
   python scripts/spec_cli.py list features
   python scripts/spec_cli.py list ucs
   ```
2. Nếu tạo Chức năng mới (`FT-XX`):
   - Tạo thư mục `specs/FT-XX-<ten-khong-dau>/`.
   - Sao chép cấu trúc mẫu từ [spec-template.yaml](./resources/spec-template.yaml) vào `specs/FT-XX-<ten-khong-dau>/spec.yaml`.
3. Điền đầy đủ `feature`, `use_cases`, `user_stories`, `acceptance_criteria` (dạng `Given / When / Then`) và `test_cases`.
4. Chạy kiểm tra và đồng bộ:
   ```bash
   python scripts/spec_cli.py validate
   python scripts/spec_cli.py render
   ```

---

## Quy trình 2: Sinh Test Cases (`TC`) từ Acceptance Criteria (`AC`)

Khi người dùng cung cấp hoặc cập nhật một `AC-XX.YY.ZZ` và yêu cầu sinh `TC`:

1. Xem chi tiết `AC` hiện tại và các `TC` đã có:
   ```bash
   python scripts/spec_cli.py show AC-XX.YY.ZZ
   ```
2. Với mỗi `AC`, phân tích và sinh đầy đủ nhóm Test Cases tương ứng:
   - **`positive` (Luồng chính):** Kiểm chứng điều kiện `Then` khi mọi đầu vào ở `Given`/`When` đều hợp lệ.
   - **`negative` (Luồng lỗi):** Đầu vào thiếu, sai định dạng, vi phạm quy tắc nghiệp vụ (`R-01`..`R-09`).
   - **`boundary` (Giá trị biên):** Giới hạn min/max thời lượng, sức chứa, ngày đặt trước, hạn mức/ngày.
   - **`security` (Phân quyền/RBAC):** Cư dân gọi API BQL, hủy lịch hoặc xem phiếu của người khác, sai phân khu.
   - **`concurrency` (Đồng thời):** Nếu `AC` có thao tác ghi dùng chung tài nguyên.
3. Gán ID kế tiếp theo đúng chuẩn `TC-XX.YY.ZZ.NN` (`01`, `02`, ...), đặt `priority` (`P0`/`P1`/`P2`), `automation.layer` (`unit`/`api`/`eval`/`manual`) và `status` (`planned` hoặc `implemented`).
4. Chạy `validate` và `render` để cập nhật `specs/TEST_CASES.md`, `specs/TRACEABILITY_MATRIX.md`, `specs/test_cases.csv`.

---

## Quy trình 3: Triển khai Code & Test theo Spec

1. Đọc rõ phạm vi công việc bằng:
   ```bash
   python scripts/spec_cli.py tree <ID>
   python scripts/spec_cli.py show <ID>
   ```
2. Viết mã nguồn đáp ứng từng `AC` (giữ nguyên nguyên tắc kiến trúc: Service là nguồn sự thật duy nhất, JWT context từ Server, `interrupt()` cho thao tác ghi của cư dân).
3. Viết test tự động ứng với từng `TC` ở trạng thái `planned`:
   - Unit/API test trong `backend/tests/` (ghi mã `TC-XX.YY.ZZ.NN` trong docstring hoặc comment của hàm test).
   - Hoặc kịch bản hội thoại trong `backend/eval/scenarios.yaml`.
4. Cập nhật lại `automation.ref` và `status: implemented` trong `specs/FT-XX-.../spec.yaml`.
5. Xác minh toàn bộ:
   ```bash
   python scripts/spec_cli.py validate
   python scripts/spec_cli.py render
   cd backend && python -m pytest -v
   ```

---

## Quy trình 4: Truy xuất & Xuất Danh sách (`FT / UC / US / AC / TC`)

Sử dụng `scripts/spec_cli.py` thay vì tìm thủ công:

- Liệt kê tất cả Chức năng: `python scripts/spec_cli.py list features`
- Liệt kê UC theo Chức năng: `python scripts/spec_cli.py list ucs --ft FT-02`
- Liệt kê US theo UC: `python scripts/spec_cli.py list us --uc UC-03`
- Liệt kê AC theo US: `python scripts/spec_cli.py list ac --us US-03.03`
- Liệt kê TC theo bất kỳ cấp cha hoặc bộ lọc nào:
  ```bash
  python scripts/spec_cli.py list tc --ft FT-02
  python scripts/spec_cli.py list tc --uc UC-03 --type negative
  python scripts/spec_cli.py list tc --ac AC-03.01.01
  python scripts/spec_cli.py list tc --status planned
  ```
- Xuất danh sách TC sang CSV / JSON / Markdown:
  ```bash
  python scripts/spec_cli.py export --format csv --ft FT-02 --out specs/ft02_tcs.csv
  python scripts/spec_cli.py export --format md --uc UC-03
  ```
- Kiểm tra nhanh các TC chưa tự động hóa:
  ```bash
  python scripts/spec_cli.py list tc --status planned
  ```
