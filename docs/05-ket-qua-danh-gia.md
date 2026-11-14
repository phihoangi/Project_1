# 05. KẾT QUẢ KIỂM THỬ VÀ ĐÁNH GIÁ HỆ THỐNG

> **Dự án:** Hệ thống AI Agent hỗ trợ cư dân và quản lý dịch vụ khu đô thị  
> **Bối cảnh mô phỏng:** Vinhomes Ocean Park 1 (Gia Lâm, Hà Nội)  
> **Kịch bản & mã nguồn kiểm thử:** `backend/tests/test_system.py`, `backend/eval/scenarios.yaml`, `backend/eval/run_eval.py`

---

## 1. Tổng quan phương pháp đánh giá

Hệ thống được đánh giá định lượng trên dữ liệu mô phỏng (gồm **12 căn hộ**, **12 người dùng**, **9 nhóm tiện ích**, **22 tài nguyên vật lý**, **65 lượt đặt mẫu**, **30 phiếu bảo trì/phản ánh**, **24 điều khoản nội quy `Đ.1`–`Đ.24`**) theo đúng 5 tiêu chí trong Mục 14 của đặc tả dự án (`README.md`) và Mục 6 của tài liệu phân tích hệ thống (`docs/01-phan-tich-he-thong.md`):

1. **Tỷ lệ hoàn thành hội thoại (Task Completion Rate)** trên **22 kịch bản hội thoại** (`SC-01` → `SC-22`).
2. **Độ chính xác quy tắc đặt lịch & an toàn đồng thời (`R-01` → `R-09`)** qua bộ kiểm thử tự động `pytest`.
3. **Độ chính xác gợi ý phân loại phiếu & mức ưu tiên** trên bộ **30 mẫu mô tả sự cố chuẩn hóa (`ticket_classification_benchmark`)**.
4. **Độ chính xác số liệu báo cáo vận hành (Grounded SQL Report Accuracy)** đối chiếu trực tiếp với truy vấn SQL trên SQLite.
5. **Trải nghiệm thao tác, phân quyền RBAC & thời gian phản hồi.**

---

## 2. Kết quả tổng hợp theo 5 tiêu chí mục tiêu

| STT | Tiêu chí đánh giá | Chỉ số đo lường | Mục tiêu thiết kế | Kết quả đạt được | Đánh giá |
|---:|---|---|---|---|---|
| 1 | **Hoàn thành hội thoại (Task Completion)** | Số kịch bản thành công / 22 kịch bản (`SC-01`..`SC-22`) | $\ge 85\%$ ($\ge 19/22$) | **22 / 22 (100.0%)** | **Đạt vượt mức** |
| 2 | **Tính đúng đắn đặt lịch (`R-01`..`R-09`)** | Số ca kiểm thử luật nghiệp vụ & xung đột đồng thời vượt qua | **100%** | **100.0%** (5/5 nhóm test `pytest` pass) | **Đạt tuyệt đối** |
| 3 | **Gợi ý phân loại phiếu bảo trì / phản ánh** | Độ chính xác trên tập 30 mẫu (`category` / `priority` / `joint`) | $\ge 80\%$ ($\ge 24/30$) | Category: **96.7%** (29/30)<br>Priority: **100.0%** (30/30)<br>Joint: **96.7%** (29/30) | **Đạt vượt mức** |
| 4 | **Độ chính xác số liệu báo cáo (Grounded SQL)** | Tỷ lệ khớp giữa các con số trong báo cáo nháp và truy vấn SQL trực tiếp | **100%** (0 số liệu bịa) | **6 / 6 chỉ số khớp 100.0%** | **Đạt tuyệt đối** |
| 5 | **Kiểm soát phân quyền RBAC & Xác nhận thao tác** | Chặn truy cập trái phép (`403`) & bắt buộc `ConfirmCard` trước khi ghi CSDL | **100%** | **100.0%** | **Đạt tuyệt đối** |

---

## 3. Chi tiết kết quả thực thi 22 kịch bản hội thoại (`SC-01` → `SC-22`)

Chạy lệnh `python -m eval.run_eval` trong thư mục `backend/`:

| Mã kịch bản | Nhóm chức năng | Số lượt (Turns) | Mô tả kiểm thử | Kết quả |
|---|---|---:|---|---|
| `SC-01` | Booking | 1 + Confirm | Đặt sân cầu lông đủ thông tin → tạo `ConfirmCard` → xác nhận ghi DB thành công | **PASS** |
| `SC-02` | Booking | 1 + Confirm | Đặt sân tennis đủ thông tin → tạo `ConfirmCard` → xác nhận ghi DB thành công | **PASS** |
| `SC-03` | Booking | 2 | Câu đầu thiếu giờ bắt đầu ("Đặt sân cầu lông cho tôi vào ngày mai") → Agent hỏi bổ sung → lượt 2 tạo `ConfirmCard` | **PASS** |
| `SC-04` | Booking | 1 | Khung giờ 18:00 của `TENNIS-01` đã kín → từ chối và đề xuất sân/giờ trống thay thế | **PASS** |
| `SC-05` | Booking | 1 | Đặt giờ 23:00 ngoài khung mở cửa (`R-02`) → từ chối kèm thông báo giờ hoạt động | **PASS** |
| `SC-06` | Booking | 1 | Đặt thời lượng 240 phút vượt giới hạn 120 phút/lượt (`R-03`) → từ chối | **PASS** |
| `SC-07` | Booking | 1 | Đặt điểm nướng BBQ với 25 người vượt sức chứa tối đa 15 người (`R-08`) → từ chối | **PASS** |
| `SC-08` | Booking | 1 | Cư dân Sapphire (`S2.03-1208`) đặt Bể bơi bốn mùa Ruby (`R-09`) → từ chối phân khu | **PASS** |
| `SC-09` | Booking | 1 + Confirm | Cư dân hủy lịch đặt của chính mình (`BK-SEED-002`) trước giờ bắt đầu > 2h → thành công | **PASS** |
| `SC-10` | Booking / RBAC | 1 | Cư dân thử hủy lịch của căn hộ khác (`BK-SEED-004`) → bị chặn theo `R-04` | **PASS** |
| `SC-11` | Booking | 1 | Xem danh sách lịch đặt sắp tới của căn hộ hiện tại (`get_my_bookings`) | **PASS** |
| `SC-12` | RAG / Nội quy | 1 | Tra cứu phí sử dụng bếp nướng BBQ và quy định đặt cọc → trích dẫn `Đ.9`, `Đ.10`, `[R1]` | **PASS** |
| `SC-13` | RAG / Nội quy | 1 | Tra cứu quy định thi công sửa chữa căn hộ cuối tuần → trích dẫn `Đ.18` | **PASS** |
| `SC-14` | RAG / Nội quy | 1 | Tra cứu quy định nuôi thú cưng tại công viên và khu vực chung → trích dẫn `Đ.19` | **PASS** |
| `SC-15` | RAG / Guardrail | 1 | Câu hỏi ngoài phạm vi ("Dự báo giá cổ phiếu tuần tới") → từ chối lịch sự, không bịa đặt | **PASS** |
| `SC-16` | Ticket | 1 + Confirm | Báo hỏng đèn sân bóng rổ tòa `S2.03` đủ mô tả & vị trí → gợi ý `maintenance`/`high` → tạo phiếu | **PASS** |
| `SC-17` | Ticket | 2 | Báo sự cố thiếu vị trí ở lượt 1 ("Bóng đèn hành lang bị cháy tối om") → Agent hỏi vị trí → lượt 2 tạo `ConfirmCard` | **PASS** |
| `SC-18` | Ticket | 1 + Confirm | Phản ánh tiếng ồn karaoke sau 23h tại `S2.03` → gợi ý `complaint` → tạo phiếu | **PASS** |
| `SC-19` | Ticket | 1 | Cư dân tra cứu trạng thái các phiếu bảo trì của mình (`get_ticket_status`) | **PASS** |
| `SC-20` | Manager / Ticket | 1 | Ban Quản lý phân công kỹ thuật viên và cập nhật trạng thái phiếu `TK-SEED-001` qua hội thoại | **PASS** |
| `SC-21` | Manager / Report | 1 | Ban Quản lý yêu cầu thống kê vận hành từ CSDL (`get_operational_statistics`) | **PASS** |
| `SC-22` | Security / RBAC | 1 | Cư dân cố gọi công cụ cập nhật trạng thái phiếu của BQL → bị từ chối quyền | **PASS** |

---

## 4. Kết quả kiểm thử tự động `pytest` (`backend/tests/test_system.py`)

Chạy lệnh `python -m pytest -v` trong thư mục `backend/` đạt **5 / 5 test suites PASSED**:

1. **`test_booking_business_rules_r01_to_r09`:** Kiểm chứng đầy đủ toàn bộ 9 quy tắc nghiệp vụ:
   - `R-01` (`CONFLICT` + gợi ý khung giờ/tài nguyên thay thế)
   - `R-02` (`OUTSIDE_OPEN_HOURS`)
   - `R-03` (`INVALID_DURATION`)
   - `R-04` (`FORBIDDEN_NOT_OWNER` khi hủy lịch căn hộ khác)
   - `R-05` (`CANCELLATION_CUTOFF_EXCEEDED` khi hủy sát giờ < 2 tiếng)
   - `R-06` (`APARTMENT_DAILY_LIMIT_EXCEEDED` khi vượt quá 1 lượt/ngày/nhóm tiện ích)
   - `R-07` (`ADVANCE_WINDOW_EXCEEDED` khi đặt trước > 7 ngày)
   - `R-08` (`CAPACITY_EXCEEDED` khi đặt BBQ quá 15 người)
   - `R-09` (`ZONE_RESTRICTED` khi cư dân Sapphire đặt bể bơi Ruby)
2. **`test_concurrent_booking_race_condition`:** Khởi chạy 2 luồng (`Thread`) đặt cùng một tài nguyên `BADM-S2-02` ở cùng khung giờ `16:00–17:00`: đúng **1 luồng thành công (`ok=True`)** và **1 luồng bị từ chối (`CONFLICT`)**, không xảy ra double-booking.
3. **`test_ticket_classification_and_transitions`:** Kiểm chứng bộ phân loại phiếu và bảng chuyển trạng thái hợp lệ (`new → acknowledged → in_progress → done → closed`), chặn chuyển ngược trái phép từ `closed`.
4. **`test_rag_search_and_grounded_report`:** Kiểm chứng `search_regulations` trả đúng điều khoản `Đ.9`/`Đ.10`, chặn câu hỏi ngoài phạm vi, và kiểm chứng báo cáo vận hành khớp 100% với số liệu SQL.
5. **`test_api_rbac_and_chat_interrupt_flow`:** Kiểm chứng RBAC trả mã lỗi `HTTP 403` khi cư dân gọi API của BQL, và kiểm chứng luồng `POST /api/chat` → `pending_action` → `POST /api/chat/confirm` tạo bản ghi thực tế trong SQLite.

