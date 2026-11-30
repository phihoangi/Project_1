# FT-05: Thống kê & Báo cáo Vận hành (Analytics & Reporting)

> **Tệp nguồn chuẩn (Single Source of Truth):** `spec.yaml` *(File này được sinh tự động bởi `python scripts/spec_cli.py render` — vui lòng chỉnh sửa `spec.yaml` rồi chạy `render`)*

## 1. Thông tin Chức năng

- **Mã chức năng (ID):** `FT-05`
- **Trạng thái:** `active`
- **Mô tả:** Truy vấn số liệu vận hành thực tế trực tiếp từ cơ sở dữ liệu (lượt đặt/hủy tiện ích, phiếu theo phân loại và trạng thái) và hỗ trợ BQL tạo bản báo cáo nháp tiếng Việt bằng AI tuyệt đối không bịa số liệu, kèm quy trình chỉnh sửa và duyệt báo cáo.
- **Yêu cầu liên quan:** FR: `FR-12, FR-13` | NFR: `NFR-01, NFR-03`
- **Agent Tools:** `get_operational_statistics`
- **API / Services liên quan:** `backend/app/services/report_service.py, backend/app/agent/tools.py, backend/app/api/routes.py, frontend/src/pages/manager/DashboardPage.tsx, frontend/src/pages/manager/ReportsPage.tsx`
- **Thống kê:** **1** UC · **2** US · **2** AC · **4** TC

## 2. Tổng quan Use Cases

| UC ID | Tên Use Case | Tác nhân | Số US | Số AC | Số TC |
| --- | --- | --- | --- | --- | --- |
| `UC-09` | Xem thống kê & Tạo báo cáo vận hành nháp với AI (BQL) | BQL, AI Agent | 2 | 2 | 4 |

---

## 3. Đặc tả chi tiết (UC → US → AC → TC)

### UC-09: Xem thống kê & Tạo báo cáo vận hành nháp với AI (BQL)

- **Tác nhân:** BQL, AI Agent
- **Mục tiêu:** Cung cấp số liệu thống kê chính xác từ CSDL và sinh bản báo cáo vận hành nháp bằng tiếng Việt để BQL rà soát, chỉnh sửa và phê duyệt.

#### US-09.01: Truy vấn số liệu thống kê vận hành chính xác từ CSDL

> Là Ban quản lý, tôi muốn xem số liệu thống kê lịch đặt tiện ích và phiếu sự cố trong một khoảng thời gian bất kỳ khớp tuyệt đối với dữ liệu trong CSDL.

##### `AC-09.01.01` — Số liệu trả về từ get_operational_statistics khớp 100% truy vấn SQL trực tiếp *(Quy tắc: FR-12, NFR-01)*

- **Given:** CSDL chứa các bản ghi bookings và tickets trong khoảng [start_date, end_date]
- **When:** BQL gọi report_service.get_operational_statistics(db, start_date, end_date)
- **Then:** Tổng lượt đặt chỗ và tổng số phiếu khớp chính xác 100% với câu lệnh COUNT trên SQL.

| TC ID | Tên Test Case | Loại | ƯT | Các bước / Đầu vào | Kết quả mong đợi | Kiểm thử | Trạng thái |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `TC-09.01.01.01` | Đối chiếu thống kê bookings và tickets khớp 100% câu lệnh SQL | `positive` | `P0` | Gọi report_service.get_operational_statistics(db, today-30d, today+5d); Chạy truy vấn SQL trực tiếp đếm Booking và Ticket trong cùng khoảng ngày | stats['bookings']['total'] == sql_booking_count và stats['tickets']['total'] == sql_ticket_count. | `unit` (`backend/tests/test_system.py::test_knowledge_rag_and_grounded_reports`) | `implemented` |

#### US-09.02: Sinh báo cáo vận hành nháp bằng AI, chỉnh sửa và duyệt

> Là Ban quản lý, tôi muốn yêu cầu AI tạo bản báo cáo vận hành nháp từ số liệu đã tính, chỉnh sửa nội dung Markdown nếu cần và bấm duyệt lưu chính thức.

##### `AC-09.02.01` — Báo cáo nháp chứa đúng số liệu thật từ CSDL (0 số liệu bịa) và hỗ trợ chỉnh sửa/duyệt *(Quy tắc: FR-13, NFR-01, NFR-03)*

- **Given:** BQL yêu cầu tạo báo cáo nháp qua giao diện hoặc hội thoại
- **When:** Hệ thống gọi create_report_draft / get_operational_statistics, sau đó BQL cập nhật và duyệt
- **Then:** Bản báo cáo nháp chứa đúng tổng lượt đặt và tổng số phiếu từ DB; BQL chỉnh sửa (PUT /api/reports/{id}) và duyệt (POST /api/reports/{id}/approve) chuyển trạng thái 'approved'.

| TC ID | Tên Test Case | Loại | ƯT | Các bước / Đầu vào | Kết quả mong đợi | Kiểm thử | Trạng thái |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `TC-09.02.01.01` | Báo cáo nháp create_report_draft chứa chính xác tổng số booking và ticket SQL | `positive` | `P0` | Gọi report_service.create_report_draft(db, manager, start_d, end_d); Kiểm tra sự xuất hiện của sql_booking_count và sql_ticket_count trong draft_markdown | Cả hai giá trị số liệu thực đều có mặt chính xác trong draft_markdown. | `unit` (`backend/tests/test_system.py::test_knowledge_rag_and_grounded_reports`) | `implemented` |
| `TC-09.02.01.02` | Hội thoại BQL yêu cầu tổng hợp báo cáo vận hành trong tuần | `positive` | `P0` | Gửi 'Tổng hợp báo cáo tình hình sử dụng tiện ích và xử lý phản ánh trong tuần này' | Phản hồi chứa tiêu đề 'BÁO CÁO VẬN HÀNH' và chỉ số 'Tổng số lượt đặt chỗ'. | `eval` (`SC-22`) | `implemented` |
| `TC-09.02.01.03` | BQL chỉnh sửa nội dung báo cáo nháp và duyệt sang trạng thái approved | `positive` | `P1` | Gửi PUT /api/reports/{id} với nội dung final_markdown đã chỉnh sửa; Gửi POST /api/reports/{id}/approve bằng token BQL | Báo cáo lưu đúng final_markdown và status chuyển sang 'approved'. | `api` (`backend/tests/test_spec_coverage.py::test_ft05_manager_edit_and_approve_report`) | `implemented` |
