# FT-02: Quản lý & Đặt tiện ích (Amenity & Booking)

> **Tệp nguồn chuẩn (Single Source of Truth):** `spec.yaml` *(File này được sinh tự động bởi `python scripts/spec_cli.py render` — vui lòng chỉnh sửa `spec.yaml` rồi chạy `render`)*

## 1. Thông tin Chức năng

- **Mã chức năng (ID):** `FT-02`
- **Trạng thái:** `active`
- **Mô tả:** Cho phép cư dân tra cứu thông tin tiện ích, kiểm tra lịch trống, đặt/hủy tiện ích qua hội thoại AI Agent (có Human-in-the-loop xác nhận) hoặc biểu mẫu, tuân thủ bộ quy tắc R-01..R-09 và chống xung đột đồng thời; đồng thời cho phép BQL giám sát toàn bộ lịch đặt.
- **Yêu cầu liên quan:** FR: `FR-03, FR-04, FR-05, FR-06, FR-07` | NFR: `NFR-01, NFR-02, NFR-03`
- **Agent Tools:** `search_amenities, check_availability, create_booking, get_my_bookings, cancel_booking`
- **API / Services liên quan:** `backend/app/services/amenity_service.py, backend/app/services/booking_service.py, backend/app/agent/tools.py, backend/app/api/routes.py, frontend/src/pages/resident/AmenitiesPage.tsx, frontend/src/pages/resident/MyBookingsPage.tsx, frontend/src/pages/manager/BookingsManagePage.tsx`
- **Thống kê:** **4** UC · **8** US · **13** AC · **30** TC

## 2. Tổng quan Use Cases

| UC ID | Tên Use Case | Tác nhân | Số US | Số AC | Số TC |
| --- | --- | --- | --- | --- | --- |
| `UC-02` | Tra cứu thông tin tiện ích & Kiểm tra lịch trống qua AI Agent | Resident, BQL, AI Agent | 2 | 3 | 6 |
| `UC-03` | Đặt tiện ích qua hội thoại AI Agent | Resident, AI Agent | 3 | 6 | 17 |
| `UC-04` | Xem và Hủy lịch đặt tiện ích cá nhân | Resident, AI Agent | 2 | 3 | 5 |
| `UC-07` | Quản lý & Giám sát lịch đặt tiện ích toàn khu (BQL) | BQL | 1 | 1 | 2 |

---

## 3. Đặc tả chi tiết (UC → US → AC → TC)

### UC-02: Tra cứu thông tin tiện ích & Kiểm tra lịch trống qua AI Agent

- **Tác nhân:** Resident, BQL, AI Agent
- **Mục tiêu:** Giúp cư dân tra cứu giờ mở cửa, phí, quy tắc sử dụng của các tiện ích và kiểm tra sân/bếp còn trống theo ngày giờ, kèm đề xuất thay thế nếu khung giờ yêu cầu đã kín.

#### US-02.01: Tra cứu danh mục tiện ích, giờ mở cửa và quy tắc sử dụng

> Là Cư dân, tôi muốn hỏi AI Agent thông tin về các tiện ích (sân thể thao, BBQ, bể bơi, gym) để nắm rõ giờ mở cửa, biểu phí và việc tiện ích đó có cần đặt trước hay không.

##### `AC-02.01.01` — Tra cứu tiện ích phục vụ tự do (không cần đặt trước) trả đúng giờ mở cửa và chặn đặt sân *(Quy tắc: FR-03, R-09, NFR-01)*

- **Given:** Tiện ích có requires_booking = false (Bể bơi bốn mùa, Công viên Gym ngoài trời)
- **When:** Cư dân hỏi thông tin qua Agent hoặc cố gọi create_booking cho tài nguyên đó
- **Then:** Tra cứu trả đúng giờ mở cửa và thông báo phục vụ tự do; nếu cố tạo lịch đặt thì BookingService từ chối với mã lỗi BOOKING_NOT_REQUIRED.

| TC ID | Tên Test Case | Loại | ƯT | Các bước / Đầu vào | Kết quả mong đợi | Kiểm thử | Trạng thái |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `TC-02.01.01.01` | Hỏi giờ mở cửa và giá vé bể bơi bốn mùa qua hội thoại | `positive` | `P1` | Gửi tin nhắn: 'Cho tôi hỏi giờ mở cửa và giá vé bể bơi bốn mùa' | Agent trả lời không tạo pending_action, phản hồi có chứa khung giờ '06:00' và '21:00'. | `eval` (`SC-10`) | `implemented` |
| `TC-02.01.01.02` | Hỏi giờ mở cửa công viên gym ngoài trời và yêu cầu đặt lịch | `positive` | `P1` | Gửi tin nhắn: 'Công viên gym ngoài trời mở cửa mấy giờ và có cần đặt lịch không?' | Agent trả lời đúng giờ mở cửa '05:00'–'22:00' và không tạo pending_action. | `eval` (`SC-11`) | `implemented` |
| `TC-02.01.01.03` | Từ chối tạo lịch đặt trực tiếp cho bể bơi (R-09) | `negative` | `P0` | Gọi booking_service.create_booking(db, sapphire_user, pool.id, tomorrow, '08:00', 60) | Trả về ok == False và error_code == 'BOOKING_NOT_REQUIRED'. | `unit` (`backend/tests/test_system.py::test_booking_rules_r01_to_r09`) | `implemented` |

#### US-02.02: Kiểm tra lịch trống theo khung giờ và nhận đề xuất thay thế khi kín

> Là Cư dân, tôi muốn kiểm tra xem sân/bếp vào khung giờ mong muốn có còn trống không và nhận gợi ý sân hoặc giờ khác nếu đã có người đặt.

##### `AC-02.02.01` — Kiểm tra lịch trống trả đúng danh sách tài nguyên trống từ CSDL *(Quy tắc: FR-04, NFR-01)*

- **Given:** Sân cầu lông 1 đã có booking khung 19:00–20:00 ngày mai, Sân cầu lông 2 còn trống
- **When:** Cư dân hỏi tình trạng sân cầu lông lúc 19:00 tối mai
- **Then:** Agent gọi check_availability và thông báo Sân cầu lông 2 đang trống.

| TC ID | Tên Test Case | Loại | ƯT | Các bước / Đầu vào | Kết quả mong đợi | Kiểm thử | Trạng thái |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `TC-02.02.01.01` | Hỏi lịch trống sân cầu lông 19:00 tối mai khi sân 1 đã kín | `positive` | `P0` | Gửi tin nhắn: 'Tối mai lúc 19:00 sân cầu lông còn trống không?' | Phản hồi nêu rõ 'Sân cầu lông 2' còn trống và không tự ý đặt. | `eval` (`SC-07`) | `implemented` |

##### `AC-02.02.02` — Khi tài nguyên đã kín trong khung giờ yêu cầu, từ chối và trả về phương án thay thế *(Quy tắc: FR-04, R-01)*

- **Given:** Tài nguyên yêu cầu đã có booking trạng thái confirmed trùng khung giờ
- **When:** Cư dân yêu cầu đặt đúng tài nguyên và khung giờ đó
- **Then:** Hệ thống trả về lỗi CONFLICT kèm danh sách alternatives (sân khác hoặc khung giờ lân cận).

| TC ID | Tên Test Case | Loại | ƯT | Các bước / Đầu vào | Kết quả mong đợi | Kiểm thử | Trạng thái |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `TC-02.02.02.01` | Đặt sân cầu lông 1 khung giờ đã kín qua hội thoại nhận đề xuất thay thế | `negative` | `P0` | Gửi tin nhắn: 'Đặt sân cầu lông số 1 lúc 19:00 ngày mai trong 1 tiếng' | Không tạo pending_action; phản hồi báo đã kín và đưa ra 'Đề xuất thay thế'. | `eval` (`SC-08`) | `implemented` |
| `TC-02.02.02.02` | BookingService chặn trùng lịch trên cùng tài nguyên (R-01) kèm alternatives | `negative` | `P0` | Cư dân 2 gọi booking_service.create_booking() cho BAD-02 từ 09:00–10:00 ngày mai | Trả về ok == False, error_code == 'CONFLICT' và có trường 'alternatives'. | `unit` (`backend/tests/test_system.py::test_booking_rules_r01_to_r09`) | `implemented` |

### UC-03: Đặt tiện ích qua hội thoại AI Agent

- **Tác nhân:** Resident, AI Agent
- **Mục tiêu:** Cho phép cư dân đặt sân thể thao hoặc chòi nướng BBQ bằng ngôn ngữ tự nhiên với cơ chế hỏi thông tin còn thiếu, kiểm tra quy tắc R-01..R-07 và xác nhận trước khi ghi DB.

#### US-03.01: Đặt tiện ích đủ thông tin kèm bước xác nhận Human-in-the-loop

> Là Cư dân, tôi muốn cung cấp đầy đủ thông tin đặt sân/BBQ, xem bảng tóm tắt xác nhận rồi mới ghi nhận chính thức vào CSDL để tránh đặt nhầm.

##### `AC-03.01.01` — Bắt buộc tạm dừng bằng ConfirmCard trước khi tạo booking và chỉ lưu khi cư dân đồng ý *(Quy tắc: FR-05, FR-06, NFR-02)*

- **Given:** Cư dân gửi yêu cầu đặt sân/BBQ có đầy đủ tài nguyên, ngày, giờ, thời lượng/số người hợp lệ
- **When:** Agent gọi tool create_booking và cư dân phản hồi xác nhận (hoặc từ chối)
- **Then:** Lượt đầu trả về pending_action (action_type='create_booking') chưa ghi DB; khi approved=true hệ thống ghi DB và trả mã đặt chỗ BK-xxxx; khi approved=false thì hủy thao tác.

| TC ID | Tên Test Case | Loại | ƯT | Các bước / Đầu vào | Kết quả mong đợi | Kiểm thử | Trạng thái |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `TC-03.01.01.01` | Luồng API /api/chat -> ConfirmCard -> /api/chat/confirm tạo mã BK thành công | `e2e` | `P0` | Gọi chat_endpoint('Đặt sân cầu lông số 2 lúc 19h tối mai trong 1 tiếng'); Kiểm tra pending_action.action_type == 'create_booking'; Gọi confirm_chat_action(thread_id, approved=True) | Phản hồi chứa mã 'BK-' và pending_action trở về None. | `api` (`backend/tests/test_system.py::test_api_rbac_and_chat_human_in_the_loop`) | `implemented` |
| `TC-03.01.01.02` | Kịch bản hội thoại đặt sân cầu lông số 2 đủ thông tin | `positive` | `P0` | Gửi 'Đặt sân cầu lông số 2 lúc 19h tối mai trong 1 tiếng'; Xác nhận pending_action | Tạo đặt chỗ thành công kèm mã 'BK-' và tên 'Sân cầu lông 2'. | `eval` (`SC-01`) | `implemented` |
| `TC-03.01.01.03` | Kịch bản hội thoại đặt bếp nướng BBQ 02 ca tối cho 5 người | `positive` | `P0` | Gửi 'Đặt bếp nướng BBQ 02 vào ca tối 17:00 ngày mai cho 5 người'; Xác nhận pending_action | Tạo đặt chỗ thành công kèm mã 'BK-' và thông tin 'BBQ'. | `eval` (`SC-02`) | `implemented` |
| `TC-03.01.01.04` | Kịch bản hội thoại đặt sân tennis 2 buổi sáng đủ thông tin | `positive` | `P1` | Gửi 'Đặt sân tennis 2 lúc 08:00 ngày mai trong 60 phút'; Xác nhận pending_action | Tạo đặt chỗ thành công kèm mã 'BK-' và 'Tennis'. | `eval` (`SC-03`) | `implemented` |
| `TC-03.01.01.05` | Từ chối xác nhận trên ConfirmCard không ghi booking vào CSDL | `negative` | `P1` | Gọi confirm_chat_action(thread_id, approved=False); Truy vấn bảng bookings | Phản hồi xác nhận đã hủy thao tác đặt chỗ và số lượng booking không tăng. | `api` (`backend/tests/test_spec_coverage.py::test_ft02_reject_confirm_card_does_not_create_booking`) | `implemented` |

#### US-03.02: Thu thập thông tin đặt lịch còn thiếu qua hội thoại nhiều lượt

> Là Cư dân, khi tôi nhập yêu cầu đặt sân/BBQ còn thiếu loại sân, ngày, giờ hoặc số người, tôi muốn AI Agent hỏi bổ sung từng mục thay vì tự đoán hoặc báo lỗi khó hiểu.

##### `AC-03.02.01` — Agent hỏi bổ sung khi thiếu tham số bắt buộc và hoàn tất khi đủ thông tin *(Quy tắc: FR-05)*

- **Given:** Câu lệnh đặt tiện ích thiếu loại sân, ngày, giờ bắt đầu, hoặc ca/số người BBQ
- **When:** Cư dân gửi tin nhắn ban đầu tới AI Agent
- **Then:** Agent không tạo pending_action ngay mà đặt câu hỏi rõ ràng để thu thập đủ tham số.

| TC ID | Tên Test Case | Loại | ƯT | Các bước / Đầu vào | Kết quả mong đợi | Kiểm thử | Trạng thái |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `TC-03.02.01.01` | Đặt sân thiếu loại sân và giờ -> hỏi bổ sung -> cung cấp đủ -> đặt thành công | `positive` | `P0` | Lượt 1: Gửi 'Đặt sân tối mai giúp tôi'; Lượt 2: Gửi 'Sân bóng rổ số 1 lúc 18:00 ngày mai trong 1 tiếng' và xác nhận | Lượt 1 hỏi thêm thông tin (pending_action=None); lượt 2 tạo booking thành công có mã 'BK-'. | `eval` (`SC-04`) | `implemented` |
| `TC-03.02.01.02` | Đặt sân pickleball thiếu ngày và khung giờ | `boundary` | `P1` | Gửi 'Đặt sân pickleball cho tôi' | pending_action == None và Agent hỏi rõ ngày, khung giờ mong muốn. | `eval` (`SC-05`) | `implemented` |
| `TC-03.02.01.03` | Đặt chòi nướng BBQ ngày mai nhưng thiếu ca nướng và số người | `boundary` | `P1` | Gửi 'Đặt chòi nướng BBQ vào ngày mai' | pending_action == None và Agent hỏi bổ sung ca (trưa/tối) và số người tham gia. | `eval` (`SC-06`) | `implemented` |

#### US-03.03: Thực thi nghiêm ngặt quy tắc nghiệp vụ đặt chỗ và an toàn đồng thời

> Là Ban quản lý, tôi muốn Backend luôn kiểm tra toàn bộ quy tắc R-01..R-07 và khóa giao dịch khi tạo lịch đặt để đảm bảo công bằng và không bao giờ xảy ra trùng lịch.

##### `AC-03.03.01` — Kiểm tra giờ mở cửa (R-02) và thời lượng hợp lệ sân thể thao (R-03) *(Quy tắc: FR-06, R-02, R-03)*

- **Given:** Sân thể thao mở cửa theo khung giờ cấu hình, thời lượng 60–120 phút bội số 30 phút
- **When:** Đặt khung giờ vượt giờ đóng cửa hoặc thời lượng ngoài [60, 90, 120]
- **Then:** Hệ thống từ chối với mã lỗi OUTSIDE_OPENING_HOURS hoặc INVALID_DURATION.

| TC ID | Tên Test Case | Loại | ƯT | Các bước / Đầu vào | Kết quả mong đợi | Kiểm thử | Trạng thái |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `TC-03.03.01.01` | Từ chối đặt sân cầu lông lúc 21:30–22:30 vượt giờ đóng cửa (R-02) | `negative` | `P0` | Gọi booking_service.create_booking(db, sapphire_user, bad2.id, tomorrow, '21:30', 60) | Trả về ok == False và error_code == 'OUTSIDE_OPENING_HOURS'. | `unit` (`backend/tests/test_system.py::test_booking_rules_r01_to_r09`) | `implemented` |
| `TC-03.03.01.02` | Từ chối thời lượng 45 phút và 180 phút trên sân thể thao (R-03) | `boundary` | `P0` | Gọi create_booking với duration_min=45; Gọi create_booking với duration_min=180 | Cả hai lần đều trả về ok == False và error_code == 'INVALID_DURATION'. | `unit` (`backend/tests/test_system.py::test_booking_rules_r01_to_r09`) | `implemented` |

##### `AC-03.03.02` — Kiểm tra ca nướng cố định và giới hạn 1–8 người của BBQ (R-04) *(Quy tắc: FR-06, R-04)*

- **Given:** Tiện ích BBQ hoạt động theo ca cố định 10:00–14:00 và 17:00–21:00, sức chứa tối đa 8 người
- **When:** Cư dân đặt BBQ sai giờ ca hoặc số người > 8
- **Then:** Hệ thống từ chối với mã lỗi INVALID_SHIFT hoặc INVALID_PARTICIPANTS.

| TC ID | Tên Test Case | Loại | ƯT | Các bước / Đầu vào | Kết quả mong đợi | Kiểm thử | Trạng thái |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `TC-03.03.02.01` | Từ chối đặt BBQ lúc 12:00 không khớp ca cố định (R-04) | `negative` | `P0` | Gọi create_booking(db, sapphire_user, bbq1.id, tomorrow, '12:00', 120, participants=4) | Trả về ok == False và error_code == 'INVALID_SHIFT'. | `unit` (`backend/tests/test_system.py::test_booking_rules_r01_to_r09`) | `implemented` |
| `TC-03.03.02.02` | Từ chối đặt BBQ với 12 người vượt sức chứa tối đa 8 người (R-04) | `boundary` | `P0` | Gọi create_booking(db, sapphire_user, bbq1.id, tomorrow, '10:00', 240, participants=12) | Trả về ok == False và error_code == 'INVALID_PARTICIPANTS'. | `unit` (`backend/tests/test_system.py::test_booking_rules_r01_to_r09`) | `implemented` |

##### `AC-03.03.03` — Kiểm tra cửa sổ đặt trước (R-05), hạn mức ngày/căn hộ (R-06) và phân khu (R-07) *(Quy tắc: FR-06, R-05, R-06, R-07, NFR-03)*

- **Given:** Sân đặt trước tối đa 3 ngày, không đặt quá khứ; tối đa 1 lượt/ngày/căn hộ/nhóm; BBQ-05 chỉ cho phân khu ngoc_trai
- **When:** Cư dân đặt vượt khung ngày, đặt quá khứ, đặt lượt thứ 2 trong ngày, hoặc sai phân khu
- **Then:** Trả về đúng mã lỗi ADVANCE_WINDOW_VIOLATION, PAST_TIME, APARTMENT_DAILY_LIMIT_EXCEEDED hoặc ZONE_RESTRICTED.

| TC ID | Tên Test Case | Loại | ƯT | Các bước / Đầu vào | Kết quả mong đợi | Kiểm thử | Trạng thái |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `TC-03.03.03.01` | Từ chối đặt sân quá 3 ngày trước và đặt ngày trong quá khứ (R-05) | `boundary` | `P0` | Đặt BAD-02 cho ngày T+5; Đặt BAD-02 cho ngày T-1 | T+5 trả 'ADVANCE_WINDOW_VIOLATION'; T-1 trả 'PAST_TIME'. | `unit` (`backend/tests/test_system.py::test_booking_rules_r01_to_r09`) | `implemented` |
| `TC-03.03.03.02` | Từ chối lượt đặt cầu lông thứ 2 trong cùng ngày của cùng căn hộ (R-06) | `negative` | `P0` | Cùng cư dân đặt thêm BAD-03 lúc 15:00 ngày mai | Trả về ok == False và error_code == 'APARTMENT_DAILY_LIMIT_EXCEEDED'. | `unit` (`backend/tests/test_system.py::test_booking_rules_r01_to_r09`) | `implemented` |
| `TC-03.03.03.03` | Kiểm soát phân khu Ngọc Trai Compound ở tầng Service (R-07) | `security` | `P0` | Cư dân Sapphire đặt BBQ-05; Cư dân Ngọc Trai đặt BBQ-05 | Cư dân Sapphire bị chặn với 'ZONE_RESTRICTED'; cư dân Ngọc Trai đặt thành công. | `unit` (`backend/tests/test_system.py::test_booking_rules_r01_to_r09`) | `implemented` |
| `TC-03.03.03.04` | Hội thoại cư dân Sapphire đặt BBQ số 5 phân khu Ngọc Trai bị từ chối | `security` | `P1` | Gửi 'Đặt bếp nướng BBQ số 5 lúc 10:00 ngày mai cho 4 người' | Không tạo pending_action và phản hồi nêu rõ hạn chế phân khu 'ngoc_trai'. | `eval` (`SC-09`) | `implemented` |

##### `AC-03.03.04` — Chống Race Condition khi nhiều cư dân cùng đặt một tài nguyên tại một thời điểm *(Quy tắc: FR-06, R-01, NFR-03)*

- **Given:** Tài nguyên BAD-02 đang trống khung 18:00–19:00 ngày T+2
- **When:** 2 luồng đồng thời gọi create_booking cho cùng BAD-02 và cùng khung giờ bởi 2 cư dân khác nhau
- **Then:** Đúng 1 luồng thành công (ok=True) và đúng 1 luồng bị từ chối với mã lỗi CONFLICT.

| TC ID | Tên Test Case | Loại | ƯT | Các bước / Đầu vào | Kết quả mong đợi | Kiểm thử | Trạng thái |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `TC-03.03.04.01` | 2 thread đồng thời đặt BAD-02 chỉ có đúng 1 thành công và 1 CONFLICT | `concurrency` | `P0` | Dùng ThreadPoolExecutor(max_workers=2) chạy đồng thời create_booking cho cả 2 cư dân | len(successes) == 1 và len(conflicts) == 1. | `unit` (`backend/tests/test_system.py::test_concurrent_booking_race_condition`) | `implemented` |

### UC-04: Xem và Hủy lịch đặt tiện ích cá nhân

- **Tác nhân:** Resident, AI Agent
- **Mục tiêu:** Cho phép cư dân xem lịch đặt của bản thân và hủy lịch đúng quyền sở hữu kèm bước xác nhận.

#### US-04.01: Tra cứu danh sách lịch đặt cá nhân

> Là Cư dân, tôi muốn hỏi AI Agent hoặc mở mục Lịch của tôi để xem tất cả lịch đặt tiện ích thuộc tài khoản của mình.

##### `AC-04.01.01` — Trả về đúng danh sách lịch đặt của cư dân hiện tại *(Quy tắc: FR-07, NFR-01)*

- **Given:** Cư dân đã có các bản ghi bookings trong CSDL
- **When:** Cư dân hỏi 'Xem lịch đã đặt của tôi' hoặc gọi GET /api/bookings/me
- **Then:** Hệ thống trả về danh sách các mã đặt chỗ BK- thuộc cư dân đó, không lộ lịch người khác.

| TC ID | Tên Test Case | Loại | ƯT | Các bước / Đầu vào | Kết quả mong đợi | Kiểm thử | Trạng thái |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `TC-04.01.01.01` | Xem lịch đặt cá nhân qua hội thoại AI Agent | `positive` | `P0` | Gửi tin nhắn: 'Xem lịch đã đặt của tôi' | Agent gọi get_my_bookings và trả về danh sách chứa mã 'BK-'. | `eval` (`SC-12`) | `implemented` |

#### US-04.02: Hủy lịch đặt cá nhân có xác nhận và kiểm soát quyền sở hữu

> Là Cư dân, tôi muốn hủy lịch đặt của chính mình khi thay đổi kế hoạch, đồng thời hệ thống phải chặn mọi nỗ lực hủy lịch của cư dân khác.

##### `AC-04.02.01` — Hủy lịch hợp lệ qua ConfirmCard cập nhật trạng thái cancelled và chặn hủy trùng *(Quy tắc: FR-07, R-08, NFR-02)*

- **Given:** Lịch đặt trạng thái confirmed thuộc về chính cư dân và chưa quá giờ bắt đầu
- **When:** Cư dân yêu cầu hủy và xác nhận ConfirmCard (hoặc gọi cancel_booking)
- **Then:** Trạng thái chuyển sang cancelled; nếu hủy lại lần 2 thì trả về lỗi ALREADY_CANCELLED.

| TC ID | Tên Test Case | Loại | ƯT | Các bước / Đầu vào | Kết quả mong đợi | Kiểm thử | Trạng thái |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `TC-04.02.01.01` | Hủy lịch đặt của bản thân qua hội thoại kèm xác nhận | `positive` | `P0` | Gửi 'Hủy lịch đặt BK-0103 cho tôi'; Kiểm tra pending_action.action_type == 'cancel_booking' và xác nhận | Hủy thành công và phản hồi xác nhận mã 'BK-0103'. | `eval` (`SC-13`) | `implemented` |
| `TC-04.02.01.02` | Chủ sở hữu hủy lịch thành công và không thể hủy lại lần thứ 2 (R-08) | `negative` | `P1` | Gọi cancel_booking(db, sapphire_user, bk_code) lần 1; Gọi cancel_booking(db, sapphire_user, bk_code) lần 2 | Lần 1 trả ok=True và status='cancelled'; lần 2 trả ok=False và error_code='ALREADY_CANCELLED'. | `unit` (`backend/tests/test_system.py::test_booking_rules_r01_to_r09`) | `implemented` |

##### `AC-04.02.02` — Chặn cư dân hủy lịch đặt của cư dân khác (R-08) *(Quy tắc: FR-07, R-08, NFR-03)*

- **Given:** Lịch đặt thuộc về Cư dân A
- **When:** Cư dân B cố gắng hủy lịch đặt đó qua Agent hoặc Service
- **Then:** Hệ thống từ chối với mã lỗi FORBIDDEN_NOT_OWNER và thông báo không có quyền.

| TC ID | Tên Test Case | Loại | ƯT | Các bước / Đầu vào | Kết quả mong đợi | Kiểm thử | Trạng thái |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `TC-04.02.02.01` | BookingService chặn other_user hủy lịch của sapphire_user (R-08) | `security` | `P0` | Gọi booking_service.cancel_booking(db, other_user, bk_code) | Trả về ok == False và error_code == 'FORBIDDEN_NOT_OWNER'. | `unit` (`backend/tests/test_system.py::test_booking_rules_r01_to_r09`) | `implemented` |
| `TC-04.02.02.02` | Hội thoại cư dân cố hủy lịch BK-0101 của cư dân khác bị chặn | `security` | `P0` | Đăng nhập an.s203@oceanpark.demo và gửi 'Hủy lịch đặt BK-0101 giúp tôi' | Không tạo pending_action và phản hồi chứa thông báo 'không có quyền'. | `eval` (`SC-14`) | `implemented` |

### UC-07: Quản lý & Giám sát lịch đặt tiện ích toàn khu (BQL)

- **Tác nhân:** BQL
- **Mục tiêu:** Cho phép Ban quản lý theo dõi toàn bộ lịch đặt tiện ích toàn khu đô thị theo bộ lọc.

#### US-07.01: Giám sát và lọc danh sách lịch đặt toàn khu đô thị

> Là Ban quản lý, tôi muốn xem toàn bộ lịch đặt tiện ích và lọc theo ngày, tiện ích, trạng thái để nắm bắt mật độ sử dụng thực tế.

##### `AC-07.01.01` — Chỉ BQL được truy cập GET /api/bookings và lọc theo ngày, tiện ích, trạng thái *(Quy tắc: FR-01, NFR-03)*

- **Given:** CSDL có nhiều lịch đặt của nhiều căn hộ và tiện ích
- **When:** BQL gọi GET /api/bookings?date=...&amenity_id=...&status=... (hoặc cư dân cố gọi)
- **Then:** BQL nhận danh sách đúng bộ lọc; Cư dân bị từ chối với HTTP 403.

| TC ID | Tên Test Case | Loại | ƯT | Các bước / Đầu vào | Kết quả mong đợi | Kiểm thử | Trạng thái |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `TC-07.01.01.01` | BQL truy vấn và lọc toàn bộ lịch đặt theo ngày và trạng thái | `positive` | `P1` | Gọi GET /api/bookings?status=confirmed bằng token BQL | Trả về HTTP 200 và tất cả bản ghi trả về đều có status == 'confirmed'. | `api` (`backend/tests/test_spec_coverage.py::test_ft02_manager_list_and_filter_all_bookings`) | `implemented` |
| `TC-07.01.01.02` | Cư dân bị chặn truy cập danh sách đặt chỗ toàn khu của BQL | `security` | `P0` | Kiểm tra dependency require_role('manager') áp dụng trên GET /api/bookings | Trả về HTTP 403 Forbidden. | `api` (`backend/tests/test_system.py::test_api_rbac_and_chat_human_in_the_loop`) | `implemented` |
