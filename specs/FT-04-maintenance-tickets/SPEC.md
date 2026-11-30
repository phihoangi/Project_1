# FT-04: Bảo trì & Phản ánh Sự cố (Maintenance & Tickets)

> **Tệp nguồn chuẩn (Single Source of Truth):** `spec.yaml` *(File này được sinh tự động bởi `python scripts/spec_cli.py render` — vui lòng chỉnh sửa `spec.yaml` rồi chạy `render`)*

## 1. Thông tin Chức năng

- **Mã chức năng (ID):** `FT-04`
- **Trạng thái:** `active`
- **Mô tả:** Tiếp nhận sự cố/phản ánh của cư dân bằng ngôn ngữ tự nhiên, tự động hỏi bổ sung vị trí/mô tả, gợi ý phân loại và mức độ ưu tiên, tạo phiếu qua bước xác nhận, theo dõi trạng thái cá nhân và hỗ trợ BQL phân công kỹ thuật viên, cập nhật vòng đời phiếu.
- **Yêu cầu liên quan:** FR: `FR-08, FR-09, FR-10, FR-11` | NFR: `NFR-01, NFR-02, NFR-03`
- **Agent Tools:** `suggest_ticket_classification, create_ticket, get_ticket_status, assign_ticket, update_ticket_status`
- **API / Services liên quan:** `backend/app/services/ticket_service.py, backend/app/agent/tools.py, backend/app/api/routes.py, frontend/src/pages/resident/MyTicketsPage.tsx, frontend/src/pages/manager/TicketsManagePage.tsx`
- **Thống kê:** **3** UC · **4** US · **6** AC · **12** TC

## 2. Tổng quan Use Cases

| UC ID | Tên Use Case | Tác nhân | Số US | Số AC | Số TC |
| --- | --- | --- | --- | --- | --- |
| `UC-05` | Gửi yêu cầu bảo trì / phản ánh qua AI Agent | Resident, AI Agent | 2 | 3 | 6 |
| `UC-06` | Theo dõi trạng thái phiếu yêu cầu cá nhân | Resident, AI Agent | 1 | 1 | 2 |
| `UC-08` | Tiếp nhận, phân công kỹ thuật viên & Cập nhật phiếu (BQL) | BQL, AI Agent | 1 | 2 | 4 |

---

## 3. Đặc tả chi tiết (UC → US → AC → TC)

### UC-05: Gửi yêu cầu bảo trì / phản ánh qua AI Agent

- **Tác nhân:** Resident, AI Agent
- **Mục tiêu:** Cho phép cư dân gửi báo hỏng/phản ánh tự nhiên; Agent thu thập đủ vị trí và mô tả, gợi ý phân loại & độ ưu tiên, sau đó tạo phiếu sau khi cư dân xác nhận.

#### US-05.01: Hỏi bổ sung thông tin sự cố còn thiếu và tạo phiếu có xác nhận

> Là Cư dân, tôi muốn báo sự cố bằng câu nói ngắn gọn; nếu thiếu vị trí thì AI Agent hỏi thêm và hiển thị phiếu tóm tắt để tôi xác nhận trước khi gửi lên BQL.

##### `AC-05.01.01` — Khi thiếu vị trí sự cố, Agent hỏi bổ sung trước khi tạo ConfirmCard *(Quy tắc: FR-08, NFR-02)*

- **Given:** Cư dân báo hỏng nhưng không nêu vị trí cụ thể
- **When:** Cư dân gửi mô tả sự cố lần đầu, sau đó bổ sung vị trí và xác nhận
- **Then:** Lượt 1 không tạo pending_action và hỏi rõ vị trí; lượt 2 tạo ConfirmCard (create_ticket); sau khi xác nhận sinh mã phiếu TK-xxxx ở trạng thái 'new'.

| TC ID | Tên Test Case | Loại | ƯT | Các bước / Đầu vào | Kết quả mong đợi | Kiểm thử | Trạng thái |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `TC-05.01.01.01` | Luồng API báo hỏng đèn thiếu vị trí -> hỏi bổ sung -> xác nhận tạo phiếu TK | `e2e` | `P0` | Lượt 1: Gửi 'Đèn chiếu sáng bị hỏng không sáng'; Lượt 2: Gửi 'Sân bóng rổ gần tòa S2.03' trên cùng thread_id; Xác nhận confirm_chat_action(approved=True) | Lượt 1 yêu cầu 'vị trí' (pending_action=None); lượt 2 tạo pending_action='create_ticket'; xác nhận trả mã 'TK-'. | `api` (`backend/tests/test_system.py::test_api_rbac_and_chat_human_in_the_loop`) | `implemented` |
| `TC-05.01.01.02` | Kịch bản báo hỏng vòi nước khu BBQ thiếu vị trí cụ thể | `positive` | `P0` | Lượt 1: Gửi 'Khu BBQ bị hỏng vòi nước rồi'; Lượt 2: Gửi 'Ở bếp nướng BBQ số 3 Công viên San Hô' và xác nhận | Lượt 1 hỏi vị trí cụ thể; lượt 2 tạo phiếu thành công có mã 'TK-'. | `eval` (`SC-15`) | `implemented` |

##### `AC-05.01.02` — Khi đủ mô tả và vị trí, Agent gợi ý phân loại và tạo phiếu sau xác nhận *(Quy tắc: FR-08, FR-09, NFR-02)*

- **Given:** Cư dân mô tả sự cố kèm rõ vị trí
- **When:** Cư dân gửi tin nhắn và xác nhận ConfirmCard
- **Then:** Agent đề xuất đúng loại sự cố (bảo trì / vệ sinh / an ninh / góp ý) và tạo phiếu mã TK-xxxx.

| TC ID | Tên Test Case | Loại | ƯT | Các bước / Đầu vào | Kết quả mong đợi | Kiểm thử | Trạng thái |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `TC-05.01.02.01` | Báo hỏng đèn pha sân bóng rổ S2.03 đủ thông tin -> gợi ý bảo trì -> tạo phiếu | `positive` | `P0` | Gửi 'Đèn pha ở sân bóng rổ 1 gần tòa S2.03 bị cháy không sáng'; Xác nhận pending_action='create_ticket' | Phản hồi chứa mã 'TK-' và phân loại 'bảo trì'. | `eval` (`SC-16`) | `implemented` |
| `TC-05.01.02.02` | Báo rác sinh hoạt bốc mùi tại chòi BBQ 2 -> gợi ý vệ sinh -> tạo phiếu | `positive` | `P0` | Gửi 'Rác sinh hoạt bốc mùi hôi tại chòi BBQ số 2 Hồ Ngọc Trai'; Xác nhận pending_action='create_ticket' | Phản hồi chứa mã 'TK-' và phân loại 'vệ sinh'. | `eval` (`SC-17`) | `implemented` |

#### US-05.02: Tự động gợi ý phân loại và mức độ ưu tiên sự cố

> Là Ban quản lý, tôi muốn hệ thống tự động gợi ý phân loại và mức ưu tiên (đặc biệt gắn 'urgent' cho sự cố cháy nổ/chập điện/ngập/kẹt thang máy) để ưu tiên xử lý nhanh.

##### `AC-05.02.01` — Bộ phân loại rule-based phân đúng 4 nhóm và 4 mức ưu tiên, đạt độ chính xác >= 80% *(Quy tắc: FR-09)*

- **Given:** Văn bản mô tả sự cố và vị trí bằng tiếng Việt
- **When:** Gọi ticket_service.classify_ticket(description, location)
- **Then:** Trả về đúng category thuộc {maintenance, cleaning, security, feedback} và priority thuộc {low, medium, high, urgent}; đạt >= 80% trên 30 mẫu benchmark.

| TC ID | Tên Test Case | Loại | ƯT | Các bước / Đầu vào | Kết quả mong đợi | Kiểm thử | Trạng thái |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `TC-05.02.01.01` | Unit test phân loại đúng sự cố chập điện (urgent), rác thải (cleaning) và karaoke (security) | `positive` | `P0` | classify_ticket('Tủ điện hành lang chập điện tóe lửa và có khói', 'Tầng 5 S2.03'); classify_ticket('Rác sinh hoạt bốc mùi hôi chưa dọn ở chòi nướng', 'BBQ 01'); classify_ticket('Căn hộ mở karaoke gây ồn sau 23h đêm', 'Tòa S1.10') | Lần lượt trả về (maintenance, urgent), (cleaning), và (security). | `unit` (`backend/tests/test_system.py::test_ticket_workflow_and_transitions`) | `implemented` |
| `TC-05.02.01.02` | Đánh giá độ chính xác phân loại phiếu trên tập 30 mẫu chuẩn hóa | `e2e` | `P1` | Chạy python -m eval.run_eval để đo category accuracy, priority accuracy và joint accuracy | Độ chính xác category và priority đạt >= 80%. | `eval` (`ticket_classification_benchmark`) | `implemented` |

### UC-06: Theo dõi trạng thái phiếu yêu cầu cá nhân

- **Tác nhân:** Resident, AI Agent
- **Mục tiêu:** Cho phép cư dân tra cứu danh sách và tiến độ xử lý các phiếu bảo trì/phản ánh do mình gửi.

#### US-06.01: Tra cứu danh sách và trạng thái phiếu cá nhân

> Là Cư dân, tôi muốn kiểm tra trạng thái các phiếu mình đã gửi qua hội thoại hoặc màn hình Phiếu của tôi để biết BQL đã tiếp nhận hay hoàn thành chưa.

##### `AC-06.01.01` — Cư dân chỉ nhìn thấy các phiếu thuộc tài khoản của chính mình *(Quy tắc: FR-10, NFR-03)*

- **Given:** Cư dân đã tạo tối thiểu 1 phiếu yêu cầu
- **When:** Cư dân hỏi trạng thái phiếu qua Agent hoặc gọi GET /api/tickets/me
- **Then:** Hệ thống trả về đúng danh sách mã TK- và trạng thái của cư dân đó, không hiển thị phiếu người khác.

| TC ID | Tên Test Case | Loại | ƯT | Các bước / Đầu vào | Kết quả mong đợi | Kiểm thử | Trạng thái |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `TC-06.01.01.01` | Cư dân kiểm tra trạng thái phiếu vừa tạo qua hội thoại | `positive` | `P0` | Gửi tin nhắn: 'Kiểm tra trạng thái phiếu của tôi' | Agent gọi get_ticket_status và trả về danh sách có mã 'TK-'. | `eval` (`SC-17`) | `implemented` |
| `TC-06.01.01.02` | Cư dân không thể xem chi tiết phiếu của cư dân khác qua mã phiếu | `security` | `P1` | Gọi ticket_service.get_ticket_status(db, user=resident_b, ticket_code='TK-A') | Không trả về nội dung phiếu TK-A của Cư dân A. | `unit` (`backend/tests/test_spec_coverage.py::test_ft04_resident_cannot_view_other_resident_ticket`) | `implemented` |

### UC-08: Tiếp nhận, phân công kỹ thuật viên & Cập nhật phiếu (BQL)

- **Tác nhân:** BQL, AI Agent
- **Mục tiêu:** Cho phép BQL xem toàn bộ phiếu, phân công kỹ thuật viên theo chuyên môn và cập nhật trạng thái theo đúng vòng đời quy định.

#### US-08.01: Phân công kỹ thuật viên và cập nhật trạng thái phiếu theo luồng hợp lệ

> Là Ban quản lý, tôi muốn phân công kỹ thuật viên xử lý phiếu và cập nhật tiến độ (new -> acknowledged -> in_progress -> done -> closed) để kiểm soát chất lượng dịch vụ.

##### `AC-08.01.01` — Phân công KTV tự động chuyển trạng thái new -> acknowledged và cho phép đi hết vòng đời *(Quy tắc: FR-11)*

- **Given:** BQL đã đăng nhập và tồn tại phiếu trạng thái new cùng kỹ thuật viên khả dụng
- **When:** BQL gọi assign_ticket rồi cập nhật trạng thái lần lượt sang in_progress -> done -> closed
- **Then:** Hệ thống lưu ticket_assignments, ticket_status_history và cập nhật đúng trạng thái ở từng bước.

| TC ID | Tên Test Case | Loại | ƯT | Các bước / Đầu vào | Kết quả mong đợi | Kiểm thử | Trạng thái |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `TC-08.01.01.01` | Unit test phân công KTV và chuyển trạng thái đầy đủ new -> acknowledged -> in_progress -> done -> closed | `positive` | `P0` | Gọi assign_ticket(db, manager, tcode, technician_id=1) -> kiểm tra status == 'acknowledged'; Gọi update_ticket_status tuần tự sang 'in_progress', 'done', 'closed' | Tất cả bước đều trả về ok == True và trạng thái cập nhật chính xác. | `unit` (`backend/tests/test_system.py::test_ticket_workflow_and_transitions`) | `implemented` |
| `TC-08.01.01.02` | Hội thoại BQL phân công KTV 1 cho TK-0201 và chuyển sang đang xử lý | `positive` | `P0` | Lượt 1: Gửi 'Phân công KTV 1 xử lý phiếu TK-0201'; Lượt 2: Gửi 'Cập nhật trạng thái phiếu TK-0201 sang đang xử lý' | Phản hồi xác nhận phân công và trạng thái 'đang xử lý' cho 'TK-0201'. | `eval` (`SC-21`) | `implemented` |

##### `AC-08.01.02` — Chặn chuyển trạng thái nhảy cóc trái phép và chặn vai trò không phải BQL *(Quy tắc: FR-11, NFR-03)*

- **Given:** Phiếu đang ở trạng thái new
- **When:** BQL cố chuyển trực tiếp new -> done, hoặc Cư dân cố gọi assign_ticket
- **Then:** Hệ thống từ chối với INVALID_STATUS_TRANSITION hoặc FORBIDDEN_ROLE.

| TC ID | Tên Test Case | Loại | ƯT | Các bước / Đầu vào | Kết quả mong đợi | Kiểm thử | Trạng thái |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `TC-08.01.02.01` | Chặn chuyển trực tiếp trạng thái phiếu từ new sang done | `negative` | `P0` | Gọi ticket_service.update_ticket_status(db, manager, tcode, status='done') | Trả về ok == False và error_code == 'INVALID_STATUS_TRANSITION'. | `unit` (`backend/tests/test_system.py::test_ticket_workflow_and_transitions`) | `implemented` |
| `TC-08.01.02.02` | Chặn cư dân thực hiện phân công kỹ thuật viên | `security` | `P0` | Gọi ticket_service.assign_ticket(db, resident, tcode, technician_id=1) | Trả về ok == False và error_code == 'FORBIDDEN_ROLE'. | `unit` (`backend/tests/test_system.py::test_ticket_workflow_and_transitions`) | `implemented` |
