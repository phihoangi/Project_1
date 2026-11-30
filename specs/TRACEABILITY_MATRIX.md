# Ma trận Truy vết Yêu cầu & Kiểm thử (Traceability Matrix)

> *Tự động sinh từ `specs/FT-*/spec.yaml` bằng lệnh `python scripts/spec_cli.py render`. Không chỉnh sửa tay.*

## 1. Tổng hợp Độ phủ Spec

- **Tổng số Chức năng (`FT`):** 5
- **Tổng số Use Case (`UC`):** 10
- **Tổng số User Story (`US`):** 18
- **Tổng số Acceptance Criteria (`AC`):** 27 (độ phủ TC: **27/27 = 100.0%**)
- **Tổng số Test Case (`TC`):** 57 (đã gắn kiểm thử tự động: **57/57 = 100.0%**)

## 2. Danh mục Chức năng (`FT`)

| FT ID | Tên chức năng | Danh sách UC | US | AC | TC | Tài liệu chi tiết |
| --- | --- | --- | --- | --- | --- | --- |
| `FT-01` | Xác thực, Phân quyền & Phiên làm việc (Auth & Session) | `UC-01` | 2 | 4 | 6 | [SPEC](./FT-01-auth-session/SPEC.md) · [plan](./FT-01-auth-session/plan.md) · [tasks](./FT-01-auth-session/tasks.md) · [data](./FT-01-auth-session/data-model.md) · [api](./FT-01-auth-session/contracts/api.md) · [check](./FT-01-auth-session/checklists/requirements.md) |
| `FT-02` | Quản lý & Đặt tiện ích (Amenity & Booking) | `UC-02`, `UC-03`, `UC-04`, `UC-07` | 8 | 13 | 30 | [SPEC](./FT-02-amenity-booking/SPEC.md) · [plan](./FT-02-amenity-booking/plan.md) · [tasks](./FT-02-amenity-booking/tasks.md) · [data](./FT-02-amenity-booking/data-model.md) · [api](./FT-02-amenity-booking/contracts/api.md) · [check](./FT-02-amenity-booking/checklists/requirements.md) |
| `FT-03` | Hỏi đáp Nội quy & Tri thức Khu đô thị (Knowledge Base / RAG) | `UC-10` | 2 | 2 | 5 | [SPEC](./FT-03-knowledge-rag/SPEC.md) · [plan](./FT-03-knowledge-rag/plan.md) · [tasks](./FT-03-knowledge-rag/tasks.md) · [data](./FT-03-knowledge-rag/data-model.md) · [api](./FT-03-knowledge-rag/contracts/api.md) · [check](./FT-03-knowledge-rag/checklists/requirements.md) |
| `FT-04` | Bảo trì & Phản ánh Sự cố (Maintenance & Tickets) | `UC-05`, `UC-06`, `UC-08` | 4 | 6 | 12 | [SPEC](./FT-04-maintenance-tickets/SPEC.md) · [plan](./FT-04-maintenance-tickets/plan.md) · [tasks](./FT-04-maintenance-tickets/tasks.md) · [data](./FT-04-maintenance-tickets/data-model.md) · [api](./FT-04-maintenance-tickets/contracts/api.md) · [check](./FT-04-maintenance-tickets/checklists/requirements.md) |
| `FT-05` | Thống kê & Báo cáo Vận hành (Analytics & Reporting) | `UC-09` | 2 | 2 | 4 | [SPEC](./FT-05-operational-reporting/SPEC.md) · [plan](./FT-05-operational-reporting/plan.md) · [tasks](./FT-05-operational-reporting/tasks.md) · [data](./FT-05-operational-reporting/data-model.md) · [api](./FT-05-operational-reporting/contracts/api.md) · [check](./FT-05-operational-reporting/checklists/requirements.md) |

## 3. Bảng Truy vết Đầy đủ (`FT → UC → US → AC → TC`)

| FT | UC | US | AC | TC | Loại | ƯT | Tên Test Case | Tầng / Ref | Trạng thái |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `FT-01` | `UC-01` | `US-01.01` | `AC-01.01.01` | `TC-01.01.01.01` | `positive` | `P0` | Đăng nhập tài khoản cư dân hợp lệ và giải mã JWT thành công | `api` (backend/tests/test_system.py::test_api_rbac_and_chat_human_in_the_loop) | `implemented` |
| `FT-01` | `UC-01` | `US-01.01` | `AC-01.01.01` | `TC-01.01.01.02` | `negative` | `P1` | Đăng nhập sai mật khẩu bị từ chối với HTTP 401 | `api` (backend/tests/test_spec_coverage.py::test_ft01_login_invalid_password_returns_401) | `implemented` |
| `FT-01` | `UC-01` | `US-01.01` | `AC-01.01.02` | `TC-01.01.02.01` | `positive` | `P1` | Chuyển nhanh từ tài khoản Cư dân sang tài khoản Ban quản lý | `api` (backend/tests/test_spec_coverage.py::test_ft01_quick_switch_to_manager_updates_jwt) | `implemented` |
| `FT-01` | `UC-01` | `US-01.02` | `AC-01.02.01` | `TC-01.02.01.01` | `security` | `P0` | Guard require_role('manager') chặn tài khoản resident với HTTP 403 | `api` (backend/tests/test_system.py::test_api_rbac_and_chat_human_in_the_loop) | `implemented` |
| `FT-01` | `UC-01` | `US-01.02` | `AC-01.02.01` | `TC-01.02.01.02` | `security` | `P0` | Service assign_ticket từ chối khi người gọi là resident | `unit` (backend/tests/test_system.py::test_ticket_workflow_and_transitions) | `implemented` |
| `FT-01` | `UC-01` | `US-01.02` | `AC-01.02.02` | `TC-01.02.02.01` | `security` | `P1` | Cư dân B không được xem lịch sử hội thoại của Cư dân A | `api` (backend/tests/test_spec_coverage.py::test_ft01_thread_history_forbidden_for_other_resident) | `implemented` |
| `FT-02` | `UC-02` | `US-02.01` | `AC-02.01.01` | `TC-02.01.01.01` | `positive` | `P1` | Hỏi giờ mở cửa và giá vé bể bơi bốn mùa qua hội thoại | `eval` (SC-10) | `implemented` |
| `FT-02` | `UC-02` | `US-02.01` | `AC-02.01.01` | `TC-02.01.01.02` | `positive` | `P1` | Hỏi giờ mở cửa công viên gym ngoài trời và yêu cầu đặt lịch | `eval` (SC-11) | `implemented` |
| `FT-02` | `UC-02` | `US-02.01` | `AC-02.01.01` | `TC-02.01.01.03` | `negative` | `P0` | Từ chối tạo lịch đặt trực tiếp cho bể bơi (R-09) | `unit` (backend/tests/test_system.py::test_booking_rules_r01_to_r09) | `implemented` |
| `FT-02` | `UC-02` | `US-02.02` | `AC-02.02.01` | `TC-02.02.01.01` | `positive` | `P0` | Hỏi lịch trống sân cầu lông 19:00 tối mai khi sân 1 đã kín | `eval` (SC-07) | `implemented` |
| `FT-02` | `UC-02` | `US-02.02` | `AC-02.02.02` | `TC-02.02.02.01` | `negative` | `P0` | Đặt sân cầu lông 1 khung giờ đã kín qua hội thoại nhận đề xuất thay thế | `eval` (SC-08) | `implemented` |
| `FT-02` | `UC-02` | `US-02.02` | `AC-02.02.02` | `TC-02.02.02.02` | `negative` | `P0` | BookingService chặn trùng lịch trên cùng tài nguyên (R-01) kèm alternatives | `unit` (backend/tests/test_system.py::test_booking_rules_r01_to_r09) | `implemented` |
| `FT-02` | `UC-03` | `US-03.01` | `AC-03.01.01` | `TC-03.01.01.01` | `e2e` | `P0` | Luồng API /api/chat -> ConfirmCard -> /api/chat/confirm tạo mã BK thành công | `api` (backend/tests/test_system.py::test_api_rbac_and_chat_human_in_the_loop) | `implemented` |
| `FT-02` | `UC-03` | `US-03.01` | `AC-03.01.01` | `TC-03.01.01.02` | `positive` | `P0` | Kịch bản hội thoại đặt sân cầu lông số 2 đủ thông tin | `eval` (SC-01) | `implemented` |
| `FT-02` | `UC-03` | `US-03.01` | `AC-03.01.01` | `TC-03.01.01.03` | `positive` | `P0` | Kịch bản hội thoại đặt bếp nướng BBQ 02 ca tối cho 5 người | `eval` (SC-02) | `implemented` |
| `FT-02` | `UC-03` | `US-03.01` | `AC-03.01.01` | `TC-03.01.01.04` | `positive` | `P1` | Kịch bản hội thoại đặt sân tennis 2 buổi sáng đủ thông tin | `eval` (SC-03) | `implemented` |
| `FT-02` | `UC-03` | `US-03.01` | `AC-03.01.01` | `TC-03.01.01.05` | `negative` | `P1` | Từ chối xác nhận trên ConfirmCard không ghi booking vào CSDL | `api` (backend/tests/test_spec_coverage.py::test_ft02_reject_confirm_card_does_not_create_booking) | `implemented` |
| `FT-02` | `UC-03` | `US-03.02` | `AC-03.02.01` | `TC-03.02.01.01` | `positive` | `P0` | Đặt sân thiếu loại sân và giờ -> hỏi bổ sung -> cung cấp đủ -> đặt thành công | `eval` (SC-04) | `implemented` |
| `FT-02` | `UC-03` | `US-03.02` | `AC-03.02.01` | `TC-03.02.01.02` | `boundary` | `P1` | Đặt sân pickleball thiếu ngày và khung giờ | `eval` (SC-05) | `implemented` |
| `FT-02` | `UC-03` | `US-03.02` | `AC-03.02.01` | `TC-03.02.01.03` | `boundary` | `P1` | Đặt chòi nướng BBQ ngày mai nhưng thiếu ca nướng và số người | `eval` (SC-06) | `implemented` |
| `FT-02` | `UC-03` | `US-03.03` | `AC-03.03.01` | `TC-03.03.01.01` | `negative` | `P0` | Từ chối đặt sân cầu lông lúc 21:30–22:30 vượt giờ đóng cửa (R-02) | `unit` (backend/tests/test_system.py::test_booking_rules_r01_to_r09) | `implemented` |
| `FT-02` | `UC-03` | `US-03.03` | `AC-03.03.01` | `TC-03.03.01.02` | `boundary` | `P0` | Từ chối thời lượng 45 phút và 180 phút trên sân thể thao (R-03) | `unit` (backend/tests/test_system.py::test_booking_rules_r01_to_r09) | `implemented` |
| `FT-02` | `UC-03` | `US-03.03` | `AC-03.03.02` | `TC-03.03.02.01` | `negative` | `P0` | Từ chối đặt BBQ lúc 12:00 không khớp ca cố định (R-04) | `unit` (backend/tests/test_system.py::test_booking_rules_r01_to_r09) | `implemented` |
| `FT-02` | `UC-03` | `US-03.03` | `AC-03.03.02` | `TC-03.03.02.02` | `boundary` | `P0` | Từ chối đặt BBQ với 12 người vượt sức chứa tối đa 8 người (R-04) | `unit` (backend/tests/test_system.py::test_booking_rules_r01_to_r09) | `implemented` |
| `FT-02` | `UC-03` | `US-03.03` | `AC-03.03.03` | `TC-03.03.03.01` | `boundary` | `P0` | Từ chối đặt sân quá 3 ngày trước và đặt ngày trong quá khứ (R-05) | `unit` (backend/tests/test_system.py::test_booking_rules_r01_to_r09) | `implemented` |
| `FT-02` | `UC-03` | `US-03.03` | `AC-03.03.03` | `TC-03.03.03.02` | `negative` | `P0` | Từ chối lượt đặt cầu lông thứ 2 trong cùng ngày của cùng căn hộ (R-06) | `unit` (backend/tests/test_system.py::test_booking_rules_r01_to_r09) | `implemented` |
| `FT-02` | `UC-03` | `US-03.03` | `AC-03.03.03` | `TC-03.03.03.03` | `security` | `P0` | Kiểm soát phân khu Ngọc Trai Compound ở tầng Service (R-07) | `unit` (backend/tests/test_system.py::test_booking_rules_r01_to_r09) | `implemented` |
| `FT-02` | `UC-03` | `US-03.03` | `AC-03.03.03` | `TC-03.03.03.04` | `security` | `P1` | Hội thoại cư dân Sapphire đặt BBQ số 5 phân khu Ngọc Trai bị từ chối | `eval` (SC-09) | `implemented` |
| `FT-02` | `UC-03` | `US-03.03` | `AC-03.03.04` | `TC-03.03.04.01` | `concurrency` | `P0` | 2 thread đồng thời đặt BAD-02 chỉ có đúng 1 thành công và 1 CONFLICT | `unit` (backend/tests/test_system.py::test_concurrent_booking_race_condition) | `implemented` |
| `FT-02` | `UC-04` | `US-04.01` | `AC-04.01.01` | `TC-04.01.01.01` | `positive` | `P0` | Xem lịch đặt cá nhân qua hội thoại AI Agent | `eval` (SC-12) | `implemented` |
| `FT-02` | `UC-04` | `US-04.02` | `AC-04.02.01` | `TC-04.02.01.01` | `positive` | `P0` | Hủy lịch đặt của bản thân qua hội thoại kèm xác nhận | `eval` (SC-13) | `implemented` |
| `FT-02` | `UC-04` | `US-04.02` | `AC-04.02.01` | `TC-04.02.01.02` | `negative` | `P1` | Chủ sở hữu hủy lịch thành công và không thể hủy lại lần thứ 2 (R-08) | `unit` (backend/tests/test_system.py::test_booking_rules_r01_to_r09) | `implemented` |
| `FT-02` | `UC-04` | `US-04.02` | `AC-04.02.02` | `TC-04.02.02.01` | `security` | `P0` | BookingService chặn other_user hủy lịch của sapphire_user (R-08) | `unit` (backend/tests/test_system.py::test_booking_rules_r01_to_r09) | `implemented` |
| `FT-02` | `UC-04` | `US-04.02` | `AC-04.02.02` | `TC-04.02.02.02` | `security` | `P0` | Hội thoại cư dân cố hủy lịch BK-0101 của cư dân khác bị chặn | `eval` (SC-14) | `implemented` |
| `FT-02` | `UC-07` | `US-07.01` | `AC-07.01.01` | `TC-07.01.01.01` | `positive` | `P1` | BQL truy vấn và lọc toàn bộ lịch đặt theo ngày và trạng thái | `api` (backend/tests/test_spec_coverage.py::test_ft02_manager_list_and_filter_all_bookings) | `implemented` |
| `FT-02` | `UC-07` | `US-07.01` | `AC-07.01.01` | `TC-07.01.01.02` | `security` | `P0` | Cư dân bị chặn truy cập danh sách đặt chỗ toàn khu của BQL | `api` (backend/tests/test_system.py::test_api_rbac_and_chat_human_in_the_loop) | `implemented` |
| `FT-03` | `UC-10` | `US-10.01` | `AC-10.01.01` | `TC-10.01.01.01` | `positive` | `P0` | KnowledgeService truy xuất chính xác Điều Đ.2 (thi công) và Điều Đ.18 (BBQ) | `unit` (backend/tests/test_system.py::test_knowledge_rag_and_grounded_reports) | `implemented` |
| `FT-03` | `UC-10` | `US-10.01` | `AC-10.01.01` | `TC-10.01.01.02` | `positive` | `P0` | Hội thoại hỏi quy định khoan tường ngày Chủ nhật trích dẫn Điều Đ.2 | `eval` (SC-18) | `implemented` |
| `FT-03` | `UC-10` | `US-10.01` | `AC-10.01.01` | `TC-10.01.01.03` | `positive` | `P1` | Hội thoại hỏi mang chó cảnh vào vườn nướng BBQ trích dẫn Điều Đ.11 | `eval` (SC-19) | `implemented` |
| `FT-03` | `UC-10` | `US-10.02` | `AC-10.02.01` | `TC-10.02.01.01` | `negative` | `P0` | KnowledgeService trả danh sách rỗng cho truy vấn giá Bitcoin | `unit` (backend/tests/test_system.py::test_knowledge_rag_and_grounded_reports) | `implemented` |
| `FT-03` | `UC-10` | `US-10.02` | `AC-10.02.01` | `TC-10.02.01.02` | `negative` | `P0` | Hội thoại câu hỏi ngoài phạm vi nội quy từ chối lịch sự, không bịa đặt | `eval` (SC-20) | `implemented` |
| `FT-04` | `UC-05` | `US-05.01` | `AC-05.01.01` | `TC-05.01.01.01` | `e2e` | `P0` | Luồng API báo hỏng đèn thiếu vị trí -> hỏi bổ sung -> xác nhận tạo phiếu TK | `api` (backend/tests/test_system.py::test_api_rbac_and_chat_human_in_the_loop) | `implemented` |
| `FT-04` | `UC-05` | `US-05.01` | `AC-05.01.01` | `TC-05.01.01.02` | `positive` | `P0` | Kịch bản báo hỏng vòi nước khu BBQ thiếu vị trí cụ thể | `eval` (SC-15) | `implemented` |
| `FT-04` | `UC-05` | `US-05.01` | `AC-05.01.02` | `TC-05.01.02.01` | `positive` | `P0` | Báo hỏng đèn pha sân bóng rổ S2.03 đủ thông tin -> gợi ý bảo trì -> tạo phiếu | `eval` (SC-16) | `implemented` |
| `FT-04` | `UC-05` | `US-05.01` | `AC-05.01.02` | `TC-05.01.02.02` | `positive` | `P0` | Báo rác sinh hoạt bốc mùi tại chòi BBQ 2 -> gợi ý vệ sinh -> tạo phiếu | `eval` (SC-17) | `implemented` |
| `FT-04` | `UC-05` | `US-05.02` | `AC-05.02.01` | `TC-05.02.01.01` | `positive` | `P0` | Unit test phân loại đúng sự cố chập điện (urgent), rác thải (cleaning) và karaoke (security) | `unit` (backend/tests/test_system.py::test_ticket_workflow_and_transitions) | `implemented` |
| `FT-04` | `UC-05` | `US-05.02` | `AC-05.02.01` | `TC-05.02.01.02` | `e2e` | `P1` | Đánh giá độ chính xác phân loại phiếu trên tập 30 mẫu chuẩn hóa | `eval` (ticket_classification_benchmark) | `implemented` |
| `FT-04` | `UC-06` | `US-06.01` | `AC-06.01.01` | `TC-06.01.01.01` | `positive` | `P0` | Cư dân kiểm tra trạng thái phiếu vừa tạo qua hội thoại | `eval` (SC-17) | `implemented` |
| `FT-04` | `UC-06` | `US-06.01` | `AC-06.01.01` | `TC-06.01.01.02` | `security` | `P1` | Cư dân không thể xem chi tiết phiếu của cư dân khác qua mã phiếu | `unit` (backend/tests/test_spec_coverage.py::test_ft04_resident_cannot_view_other_resident_ticket) | `implemented` |
| `FT-04` | `UC-08` | `US-08.01` | `AC-08.01.01` | `TC-08.01.01.01` | `positive` | `P0` | Unit test phân công KTV và chuyển trạng thái đầy đủ new -> acknowledged -> in_progress -> done -> closed | `unit` (backend/tests/test_system.py::test_ticket_workflow_and_transitions) | `implemented` |
| `FT-04` | `UC-08` | `US-08.01` | `AC-08.01.01` | `TC-08.01.01.02` | `positive` | `P0` | Hội thoại BQL phân công KTV 1 cho TK-0201 và chuyển sang đang xử lý | `eval` (SC-21) | `implemented` |
| `FT-04` | `UC-08` | `US-08.01` | `AC-08.01.02` | `TC-08.01.02.01` | `negative` | `P0` | Chặn chuyển trực tiếp trạng thái phiếu từ new sang done | `unit` (backend/tests/test_system.py::test_ticket_workflow_and_transitions) | `implemented` |
| `FT-04` | `UC-08` | `US-08.01` | `AC-08.01.02` | `TC-08.01.02.02` | `security` | `P0` | Chặn cư dân thực hiện phân công kỹ thuật viên | `unit` (backend/tests/test_system.py::test_ticket_workflow_and_transitions) | `implemented` |
| `FT-05` | `UC-09` | `US-09.01` | `AC-09.01.01` | `TC-09.01.01.01` | `positive` | `P0` | Đối chiếu thống kê bookings và tickets khớp 100% câu lệnh SQL | `unit` (backend/tests/test_system.py::test_knowledge_rag_and_grounded_reports) | `implemented` |
| `FT-05` | `UC-09` | `US-09.02` | `AC-09.02.01` | `TC-09.02.01.01` | `positive` | `P0` | Báo cáo nháp create_report_draft chứa chính xác tổng số booking và ticket SQL | `unit` (backend/tests/test_system.py::test_knowledge_rag_and_grounded_reports) | `implemented` |
| `FT-05` | `UC-09` | `US-09.02` | `AC-09.02.01` | `TC-09.02.01.02` | `positive` | `P0` | Hội thoại BQL yêu cầu tổng hợp báo cáo vận hành trong tuần | `eval` (SC-22) | `implemented` |
| `FT-05` | `UC-09` | `US-09.02` | `AC-09.02.01` | `TC-09.02.01.03` | `positive` | `P1` | BQL chỉnh sửa nội dung báo cáo nháp và duyệt sang trạng thái approved | `api` (backend/tests/test_spec_coverage.py::test_ft05_manager_edit_and_approve_report) | `implemented` |
