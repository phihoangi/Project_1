# Hệ thống Đặc tả theo Chức năng (Spec-Driven Architecture)

Thư mục `specs/` là **nguồn sự thật duy nhất (Single Source of Truth)** cho toàn bộ yêu cầu nghiệp vụ, tiêu chí chấp nhận và ca kiểm thử của dự án **Project_1 (Ocean Park 1 AI Agent)**.

---

## 1. Cấu trúc Phân cấp & Quy tắc Đặt ID

Mọi yêu cầu được tổ chức chặt chẽ theo cây 5 tầng. Chỉ cần nhìn vào mã ID là biết ngay mục cha trực tiếp:

```text
FT-XX                        Chức năng (Feature)
└── UC-XX                    Use Case (khớp 1-1 với tài liệu UML docs/01 & docs/02)
    └── US-XX.YY             User Story thuộc UC-XX
        └── AC-XX.YY.ZZ      Acceptance Criteria (Given / When / Then) thuộc US-XX.YY
            └── TC-XX.YY.ZZ.NN   Test Case sinh ra từ AC-XX.YY.ZZ
```

### Quy ước chi tiết từng cấp

| Cấp | Tiền tố | Ví dụ | Tệp nguồn | Ý nghĩa |
|---|---|---|---|---|
| **Chức năng** | `FT-XX` | `FT-02` | `specs/FT-02-amenity-booking/spec.yaml` | Phân hệ chức năng nghiệp vụ độc lập |
| **Use Case** | `UC-XX` | `UC-03` | Trong `spec.yaml` của `FT` cha | Ca sử dụng gắn với Tác nhân (Actor) |
| **User Story** | `US-XX.YY` | `US-03.01` | Trong `use_cases[].user_stories[]` | Nhu cầu người dùng dạng *"Là ..., tôi muốn ..., để ..."* |
| **Acceptance Criteria** | `AC-XX.YY.ZZ` | `AC-03.01.01` | Trong `user_stories[].acceptance_criteria[]` | Điều kiện nghiệm thu chuẩn `Given / When / Then` |
| **Test Case** | `TC-XX.YY.ZZ.NN` | `TC-03.01.01.01` | Trong `acceptance_criteria[].test_cases[]` | Kịch bản kiểm thử sinh trực tiếp từ `AC`, gắn tầng (`unit`/`api`/`eval`/`manual`) & ref |

---

## 2. Cấu trúc Thư mục `specs/`

```text
specs/
├── README.md                        # Tài liệu quy chuẩn này
├── TRACEABILITY_MATRIX.md           # [Auto] Ma trận truy vết FT -> UC -> US -> AC -> TC
├── TEST_CASES.md                    # [Auto] Danh mục toàn bộ Test Cases nhóm theo Chức năng
├── index.json                       # [Auto] Chỉ mục JSON để Agent / script tra cứu nhanh
├── test_cases.csv                   # [Auto] File CSV (UTF-8 BOM) mở trực tiếp bằng Excel / Google Sheets
├── FT-01-auth-session/
│   ├── spec.yaml                    # Nguồn chuẩn (chỉnh sửa tại đây)
│   └── SPEC.md                      # [Auto] Bản đọc Markdown đồng bộ từ spec.yaml
├── FT-02-amenity-booking/
│   ├── spec.yaml
│   └── SPEC.md
├── FT-03-knowledge-rag/
│   ├── spec.yaml
│   └── SPEC.md
├── FT-04-maintenance-tickets/
│   ├── spec.yaml
│   └── SPEC.md
└── FT-05-operational-reporting/
    ├── spec.yaml
    └── SPEC.md
```

---

## 3. Lệnh Truy xuất & Quản lý Danh sách (`scripts/spec_cli.py`)

### Truy xuất danh sách nhanh theo từng cấp
```bash
# Danh sách toàn bộ Chức năng kèm số lượng UC / US / AC / TC
python scripts/spec_cli.py list features

# Danh sách UC của một Chức năng cụ thể
python scripts/spec_cli.py list ucs --ft FT-02

# Danh sách User Story của một Use Case
python scripts/spec_cli.py list us --uc UC-03

# Danh sách Acceptance Criteria của một User Story
python scripts/spec_cli.py list ac --us US-03.03

# Danh sách Test Cases lọc theo bất kỳ tiêu chí nào (FT / UC / US / AC / type / priority / layer / status)
python scripts/spec_cli.py list tc --ft FT-02
python scripts/spec_cli.py list tc --ac AC-03.03.03
python scripts/spec_cli.py list tc --type security
python scripts/spec_cli.py list tc --status planned
```

### Xem chi tiết, xem cây, tìm kiếm & truy vết
```bash
# Xem chi tiết bất kỳ ID nào (kèm chuỗi cha và danh sách con)
python scripts/spec_cli.py show AC-03.01.01
python scripts/spec_cli.py show TC-03.03.04.01

# In cây phân cấp FT -> UC -> US -> AC -> TC
python scripts/spec_cli.py tree
python scripts/spec_cli.py tree FT-02
python scripts/spec_cli.py tree UC-05

# Tìm kiếm từ khóa trên toàn bộ Spec
python scripts/spec_cli.py search "race condition"

# Xem bảng truy vết và tỷ lệ độ phủ AC -> TC
python scripts/spec_cli.py trace
python scripts/spec_cli.py trace --ft FT-04
```

### Kiểm tra toàn vẹn, Đồng bộ tài liệu & Xuất danh sách
```bash
# Kiểm tra ID hợp lệ, không trùng lặp, 100% AC có TC, và đối chiếu ref với pytest & scenarios.yaml
python scripts/spec_cli.py validate

# Render lại toàn bộ SPEC.md, TRACEABILITY_MATRIX.md, TEST_CASES.md, index.json, test_cases.csv
python scripts/spec_cli.py render

# Xuất danh sách TC đã lọc ra CSV / JSON / Markdown
python scripts/spec_cli.py export --format csv --ft FT-02 --out specs/ft02_test_cases.csv
python scripts/spec_cli.py export --format md --uc UC-03
```
