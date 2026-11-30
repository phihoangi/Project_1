# FT-01: Xác thực, Phân quyền & Phiên làm việc (Auth & Session)

> **Tệp nguồn chuẩn (Single Source of Truth):** `spec.yaml` *(File này được sinh tự động bởi `python scripts/spec_cli.py render` — vui lòng chỉnh sửa `spec.yaml` rồi chạy `render`)*

## 1. Thông tin Chức năng

- **Mã chức năng (ID):** `FT-01`
- **Trạng thái:** `active`
- **Mô tả:** Quản lý đăng nhập/chuyển đổi tài khoản mô phỏng theo 2 vai trò (Cư dân gắn căn hộ và Ban quản lý), cấp phát JWT, tiêm ngữ cảnh người dùng từ Server vào LangGraph Agent và kiểm soát phân quyền RBAC.
- **Yêu cầu liên quan:** FR: `FR-01, FR-02` | NFR: `NFR-03, NFR-05`
- **Agent Tools:** `Không có`
- **API / Services liên quan:** `backend/app/security.py, backend/app/api/routes.py, frontend/src/pages/Login.tsx`
- **Thống kê:** **1** UC · **2** US · **4** AC · **6** TC

## 2. Tổng quan Use Cases

| UC ID | Tên Use Case | Tác nhân | Số US | Số AC | Số TC |
| --- | --- | --- | --- | --- | --- |
| `UC-01` | Đăng nhập / Chuyển đổi vai trò mô phỏng & Kiểm soát RBAC | Resident, BQL | 2 | 4 | 6 |

---

## 3. Đặc tả chi tiết (UC → US → AC → TC)

### UC-01: Đăng nhập / Chuyển đổi vai trò mô phỏng & Kiểm soát RBAC

- **Tác nhân:** Resident, BQL
- **Mục tiêu:** Cho phép người dùng xác thực hoặc chuyển đổi nhanh tài khoản mô phỏng, đồng thời đảm bảo mọi thao tác backend và AI Agent đều kiểm soát đúng vai trò và quyền sở hữu phiên.

#### US-01.01: Đăng nhập và chuyển đổi nhanh tài khoản mô phỏng

> Là Cư dân hoặc Ban quản lý, tôi muốn đăng nhập hoặc chuyển nhanh tài khoản mô phỏng để truy cập đúng giao diện và dữ liệu thuộc vai trò và căn hộ của mình.

##### `AC-01.01.01` — Đăng nhập bằng email và mật khẩu hợp lệ trả về JWT chứa đúng định danh *(Quy tắc: FR-01, FR-02)*

- **Given:** Tài khoản mô phỏng hợp lệ tồn tại trong CSDL (vd: an.s203@oceanpark.demo / demo123)
- **When:** Người dùng gửi yêu cầu POST /api/auth/login với email và mật khẩu
- **Then:** Hệ thống trả về access_token (JWT) và thông tin user kèm role, apartment_id, zone; nếu sai mật khẩu hoặc email không tồn tại thì trả về HTTP 401.

| TC ID | Tên Test Case | Loại | ƯT | Các bước / Đầu vào | Kết quả mong đợi | Kiểm thử | Trạng thái |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `TC-01.01.01.01` | Đăng nhập tài khoản cư dân hợp lệ và giải mã JWT thành công | `positive` | `P0` | Gửi LoginRequest(email='an.s203@oceanpark.demo', password='demo123') tới login(); Gọi get_current_user() với Bearer token nhận được | Nhận được access_token khác rỗng và user.role == 'resident'. | `api` (`backend/tests/test_system.py::test_api_rbac_and_chat_human_in_the_loop`) | `implemented` |
| `TC-01.01.01.02` | Đăng nhập sai mật khẩu bị từ chối với HTTP 401 | `negative` | `P1` | Gửi POST /api/auth/login với email='an.s203@oceanpark.demo', password='wrong_password' | Hệ thống trả về HTTP 401 Unauthorized cùng thông báo lỗi rõ ràng. | `api` (`backend/tests/test_spec_coverage.py::test_ft01_login_invalid_password_returns_401`) | `implemented` |

##### `AC-01.01.02` — Chuyển đổi nhanh tài khoản mô phỏng cập nhật đúng vai trò và phân khu *(Quy tắc: FR-01)*

- **Given:** Danh sách tài khoản demo gồm cư dân (S1, S2, Ruby, Ngọc Trai) và BQL
- **When:** Người dùng chọn tài khoản mới qua POST /api/auth/switch
- **Then:** Hệ thống cấp JWT mới gắn đúng user_id, role và phân khu (zone) của tài khoản vừa chọn.

| TC ID | Tên Test Case | Loại | ƯT | Các bước / Đầu vào | Kết quả mong đợi | Kiểm thử | Trạng thái |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `TC-01.01.02.01` | Chuyển nhanh từ tài khoản Cư dân sang tài khoản Ban quản lý | `positive` | `P1` | Gọi GET /api/auth/demo-accounts để lấy id tài khoản BQL; Gọi POST /api/auth/switch với user_id của BQL; Gọi GET /api/auth/me với token mới | Trả về token mới và thông tin user có role == 'manager'. | `api` (`backend/tests/test_spec_coverage.py::test_ft01_quick_switch_to_manager_updates_jwt`) | `implemented` |

#### US-01.02: Kiểm soát phân quyền RBAC và bảo vệ ngữ cảnh phiên từ Server

> Là Quản trị hệ thống, tôi muốn backend và AI Agent luôn lấy danh tính từ JWT phía Server và kiểm tra vai trò để ngăn cư dân thực hiện thao tác đặc quyền của BQL hoặc xem dữ liệu người khác.

##### `AC-01.02.01` — Cư dân bị chặn truy cập các API và công cụ dành riêng cho BQL *(Quy tắc: FR-02, NFR-03)*

- **Given:** Người dùng đăng nhập với vai trò resident
- **When:** Người dùng gọi endpoint yêu cầu require_role('manager') hoặc công cụ BQL
- **Then:** Hệ thống từ chối thực thi với HTTP 403 Forbidden hoặc mã lỗi FORBIDDEN_ROLE.

| TC ID | Tên Test Case | Loại | ƯT | Các bước / Đầu vào | Kết quả mong đợi | Kiểm thử | Trạng thái |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `TC-01.02.01.01` | Guard require_role('manager') chặn tài khoản resident với HTTP 403 | `security` | `P0` | Thực thi dependency require_role('manager')(user=resident_user) | Phát sinh HTTPException với status_code == 403. | `api` (`backend/tests/test_system.py::test_api_rbac_and_chat_human_in_the_loop`) | `implemented` |
| `TC-01.02.01.02` | Service assign_ticket từ chối khi người gọi là resident | `security` | `P0` | Gọi ticket_service.assign_ticket(db, resident, ticket_code, technician_id=1) | Trả về ok == False và error_code == 'FORBIDDEN_ROLE'. | `unit` (`backend/tests/test_system.py::test_ticket_workflow_and_transitions`) | `implemented` |

##### `AC-01.02.02` — Bảo vệ lịch sử phiên hội thoại theo quyền sở hữu *(Quy tắc: FR-02, NFR-03)*

- **Given:** Cư dân A có một phiên hội thoại thread_id đã lưu trong conversation_logs
- **When:** Cư dân B (role='resident', khác user_id) gọi GET /api/chat/threads/{thread_id}
- **Then:** Hệ thống từ chối truy cập với HTTP 403 Forbidden.

| TC ID | Tên Test Case | Loại | ƯT | Các bước / Đầu vào | Kết quả mong đợi | Kiểm thử | Trạng thái |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `TC-01.02.02.01` | Cư dân B không được xem lịch sử hội thoại của Cư dân A | `security` | `P1` | Đăng nhập với tài khoản Cư dân B; Gửi GET /api/chat/threads/T1 bằng JWT của Cư dân B | Trả về HTTP 403 Forbidden. | `api` (`backend/tests/test_spec_coverage.py::test_ft01_thread_history_forbidden_for_other_resident`) | `implemented` |
