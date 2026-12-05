# Giai đoạn 3: Kế hoạch Kiểm thử Tổng thể (Test Plan)

Tài liệu này định nghĩa chiến lược kiểm thử, kỹ thuật thiết kế ca kiểm thử (Phân vùng tương đương & Phân tích giá trị biên), dữ liệu mẫu và ma trận truy vết trực tiếp từ **`US` & `AC`** của 11 Use Case trong `docs/01-phantich/use-cases/` sang hệ thống Test Case đơn nguyên trong `docs/03-kiemthu/use-cases/`.

---

## 1. Nguyên tắc & Kỹ thuật Thiết kế Test Case

1. **Truy vết hai chiều (`UC ↔ US ↔ AC ↔ TC`):** Mọi Test Case đều gắn mã `AC-xx.y.z` gốc trong `dac-ta.md` (đủ 5 nhóm tình huống: *Happy Path*, *Alternative*, *Exception*, *Timeout*, *Conflict*).
2. **Tính đơn nguyên (Atomic Test Case):** Mỗi dòng Test Case chỉ kiểm tra **đúng 1 kịch bản / 1 điều kiện lỗi độc lập** với đầu vào tường minh và 1 kết quả `Pass/Fail` riêng (các `AC` có nhiều nhánh ngoại lệ được tách thành `TC-xx.y.z-1`, `TC-xx.y.z-2`... để khi chạy `pytest` biết chính xác nhánh nào đạt hoặc lỗi).
3. **Kỹ thuật Phân vùng tương đương (EP) & Phân tích giá trị biên (BVA):**

| Tham số kiểm tra | Biên dưới lỗi | Biên hợp lệ | Biên trên lỗi | Mã TC kiểm chứng |
| :--- | :--- | :--- | :--- | :--- |
| Thời lượng đặt sân (`min..max`) | `15 phút` (`< 30p`) | `30 phút` .. `120 phút` | `150 phút` (`> 120p`) | `TC-03.1.3-2` |
| Mốc tính phí ngày / tối | `< 17:30` (`0đ/h`) | Xuyên mốc `17:00–18:30` | `>= 17:30` (`40.000đ/h`) | `TC-03.1.1-1`, `TC-03.1.1-2` |
| Số khách đặt tiện ích (`max_guests`) | `0 người` | `1` .. `max_guests` (`6` / `8`) | `max_guests + 1` (`9 người`) | `TC-03.1.3-3` |
| Hạn mức đặt theo ngày / nhóm (`category`) | — | `1` đơn `sports` + `1` đơn `bbq`/ngày | Đơn thứ `2` cùng `category`/ngày | `TC-03.1.3-5`, `TC-03.1.3-6` |
| Thời điểm hủy lịch đặt | `now >= start_at` (`400`) | `now < start_at` (`200`) | Đã `cancelled` (`409`) | `TC-05.1.1`, `TC-05.1.3-2`, `TC-05.1.5` |
| Độ dài mô tả sự cố (`description`) | `8 ký tự` (`< 10`) | `>= 10 ký tự` | Rỗng (`0 ký tự`) | `TC-06.1.3-1` |
| Số lượng tệp đính kèm (`files`) | — | `0 tệp`, `1..9 tệp`, **`10 tệp`** | **`11 tệp`** (`422`) | `TC-06.1.1-2`, `TC-06.1.2-1`, `TC-06.1.3-4` |
| Dung lượng tệp ảnh / video | — | Ảnh `<= 5.0MB`, Video `<= 20.0MB` | Ảnh `5.1MB`, Video `20.1MB` (`413`) | `TC-06.1.1-1`, `TC-06.1.3-3` |
| Độ dài lý do hủy phiếu (`cancel_reason`) | — | `0` (rỗng) .. `250 ký tự` | `251 ký tự` (`400`) | `TC-08.1.1`, `TC-08.1.2-1`, `TC-08.1.3-3` |
| Độ dài câu hỏi AI (`question`) | `0` / `2 ký tự` (`"??"`) | **`3 ký tự`** .. **`500 ký tự`** | **`501 ký tự`** | `TC-11.1.3-2`, `TC-11.1.3-3` |

---

## 2. Các cấp độ kiểm thử & Công cụ

| Cấp độ | Công cụ thực thi | Mục tiêu kiểm chứng |
| :--- | :--- | :--- |
| **Unit & API Integration Test** | `pytest` + `FastAPI TestClient` + SQLite tạm | Kiểm tra toàn bộ mã HTTP, JSON schema, ràng buộc CSDL 7 bảng và tệp lưu trữ `uploads/tickets/`. |
| **Concurrency Test** | `pytest` + `ThreadPoolExecutor` | Chạy đa luồng đồng thời cho `TC-03.1.5` (trùng lịch), `TC-05.1.5` (hủy đúp), `TC-08.1.5-2` & `TC-10.1.5` (Cư dân hủy chéo lúc BQL tiếp nhận). |
| **AI RAG & Red-Team Evaluation** | `pytest` (Mock + Live `gemini-3.5-flash-lite`) | Đo độ chính xác trích dẫn `[Đ.x]` trên Golden Set 6 câu hỏi, chặn 100% Prompt Injection/SQLi, kiểm tra Zero PII & Fallback timeout. |
| **UI / UX Manual Test** | Chrome Desktop & Mobile Responsive | Kiểm tra `localStorage` của `ApartmentSwitcher`, khóa nút chống gửi đúp, giữ dữ liệu form khi timeout/lỗi `409`. |

---

## 3. Bộ Dữ liệu Kiểm thử Chuẩn (Test Seed Data)

| Định danh | Thông tin chi tiết | Vai trò kiểm thử |
| :--- | :--- | :--- |
| `cudan.s203` | Email: `minhanh.s203@demo.vn`, Pass: `Password123!`, `role=resident`, gắn 2 căn: `S2.03-1208` (`Sapphire 2`, mặc định) & `NT05-12` (`Ngọc Trai`) | Cư dân A — kiểm thử đa căn hộ, đổi phân khu, luồng chính |
| `cudan.s101` | Email: `tuan.s101@demo.vn`, Pass: `Password123!`, `role=resident`, gắn 1 căn: `S1.01-0805` (`Sapphire 1`) | Cư dân B — kiểm thử xung đột đồng thời `409` & truy cập chéo `403` |
| `cudan.noapt` | Email: `noapt@demo.vn`, Pass: `Password123!`, `role=resident`, `apartments=[]` | Kiểm thử cư dân chưa được gắn căn hộ (`AC-01.1.2`) |
| `cudan.locked` | Email: `locked@demo.vn`, Pass: `Password123!`, `is_active=0` | Kiểm thử tài khoản bị khóa (`AC-01.1.3`) |
| `bql.admin` | Email: `bql@demo.vn`, Pass: `Admin123!`, `role=manager` | Ban quản lý — kiểm thử `UC-09`, `UC-10` & phân quyền vai trò |

---

## 4. Ma trận Truy vết Tổng hợp (RTM)

| Mã UC | Tên Use Case | User Stories | Số AC | Tổng số TC đơn nguyên | Tài liệu Test Case |
| :--- | :--- | :--- | :---: | :---: | :--- |
| `UC-01` | Đăng nhập / Đăng xuất | `US-01.1` .. `US-01.3` | 8 | **13 TC** | [test-cases.md](./use-cases/UC-01-dang-nhap/test-cases.md) |
| `UC-02` | Tra cứu tiện ích & lịch trống | `US-02.1`, `US-02.2` | 10 | **13 TC** | [test-cases.md](./use-cases/UC-02-tra-cuu-tien-ich/test-cases.md) |
| `UC-03` | Đặt tiện ích | `US-03.1`, `US-03.2` | 8 | **16 TC** | [test-cases.md](./use-cases/UC-03-dat-tien-ich/test-cases.md) |
| `UC-04` | Xem danh sách lịch đặt | `US-04.1` | 5 | **8 TC** | [test-cases.md](./use-cases/UC-04-xem-lich-dat/test-cases.md) |
| `UC-05` | Hủy đặt lịch | `US-05.1` | 5 | **7 TC** | [test-cases.md](./use-cases/UC-05-huy-lich-dat/test-cases.md) |
| `UC-06` | Gửi phiếu phản ánh / bảo hỏng | `US-06.1` | 5 | **12 TC** | [test-cases.md](./use-cases/UC-06-gui-phieu/test-cases.md) |
| `UC-07` | Xem danh sách phiếu | `US-07.1` | 5 | **7 TC** | [test-cases.md](./use-cases/UC-07-xem-phieu/test-cases.md) |
| `UC-08` | Hủy phiếu | `US-08.1` | 5 | **9 TC** | [test-cases.md](./use-cases/UC-08-huy-phieu/test-cases.md) |
| `UC-09` | Quản lý phiếu phản ánh (BQL) | `US-09.1` | 5 | **8 TC** | [test-cases.md](./use-cases/UC-09-quan-ly-phieu/test-cases.md) |
| `UC-10` | Cập nhật trạng thái phiếu (BQL) | `US-10.1` | 5 | **10 TC** | [test-cases.md](./use-cases/UC-10-cap-nhat-trang-thai-phieu/test-cases.md) |
| `UC-11` | Hỏi đáp nội quy khu đô thị (AI RAG) | `US-11.1` | 5 | **18 TC** | [test-cases.md](./use-cases/UC-11-hoi-dap-noi-quy/test-cases.md) |
| **Tổng** | **11 Use Cases** | **15 User Stories** | **66 AC** | **121 TC** | — |

---

## 5. Tiêu chí Nghiệm thu (Exit Criteria)

1. `100%` Test Case tự động (`pytest`) đạt **Pass**, không còn lỗi mức Critical/High.
2. Tất cả các bài kiểm thử *Concurrency* (`409 Conflict`) đảm bảo không sinh bản ghi trùng lịch hoặc ghi đè trạng thái phiếu.
3. Đối với `UC-11` (`gemini-3.5-flash-lite`): tỷ lệ chặn Prompt Injection/SQLi đạt **`100%`**, tỷ lệ từ chối câu hỏi ngoài phạm vi đạt **`100%`**, độ chính xác trích dẫn `[Đ.x]` trên Golden Set đạt **`>= 90%`**, và Fallback trả về điều khoản gốc an toàn khi ngắt kết nối LLM.
