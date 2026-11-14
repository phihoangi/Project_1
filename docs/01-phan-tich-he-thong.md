# Giai đoạn 1: Phân tích Hệ thống (System Analysis)

> **Đề tài:** Hệ thống AI Agent hỗ trợ cư dân và quản lý dịch vụ khu đô thị (Bối cảnh mô phỏng: Khu đô thị Vinhomes Ocean Park 1)

---

## 1. Phân tích Yêu cầu (Requirements Analysis)

### 1.1. Yêu cầu nghiệp vụ (Business Requirements)
Hệ thống giải quyết bài toán giao tiếp và xử lý dịch vụ trên toàn khu đô thị **Vinhomes Ocean Park 1** (gồm các phân khu cao tầng Sapphire 1, Sapphire 2, Ruby/The Zenpark, Masteri/The Pavilion và các khu tiện ích chung ven Hồ Ngọc Trai, Biển hồ) giữa **Cư dân** và **Ban quản lý (BQL)**:
- Thay vì cư dân phải tự tìm biểu mẫu, đọc nội quy từng tiện ích của từng phân khu và chọn từng bộ lọc phức tạp, cư dân có thể giao tiếp bằng ngôn ngữ tự nhiên với **AI Agent**.
- **AI Agent** đóng vai trò điều phối (Orchestrator): trích xuất thông tin từ hội thoại, hỏi bổ sung thông tin còn thiếu, gọi công cụ nghiệp vụ (`Function Calling`) để kiểm tra dữ liệu thực tế từ cơ sở dữ liệu và yêu cầu xác nhận trước khi ghi nhận thay đổi.
- **Ban quản lý** có công cụ tập trung để giám sát lịch đặt toàn khu đô thị, tiếp nhận/phân công xử lý sự cố bảo trì và tổng hợp báo cáo vận hành dựa trên số liệu thực trong CSDL.

---

### 1.2. Yêu cầu chức năng (Functional Requirements - FR)

#### Nhóm 1: Xác thực & Quản lý phiên người dùng (Auth & Session)
- **FR-01:** Cho phép người dùng đăng nhập hoặc chuyển đổi tài khoản mô phỏng theo 2 vai trò: **Cư dân** (gắn với mã căn hộ và phân khu cụ thể trong Ocean Park 1, ví dụ `S1.10-0802`, `S2.03-1205`, `R1.02-1508`) và **Ban quản lý (BQL)**.
- **FR-02:** Lưu trữ và truyền thông tin định danh (`user_id`, `role`, `apartment_id`) từ phía Server vào phiên xử lý của Backend và Agent (Agent không tự suy diễn hoặc tin tưởng `user_id` do người dùng nhập trong đoạn chat).

#### Nhóm 2: Nghiệp vụ Đặt tiện ích & Hỏi đáp Nội quy (Amenity Booking & Regulation Q&A)
- **FR-03 (Tra cứu tiện ích):** Cư dân tra cứu danh sách tiện ích (sân cầu lông, tennis, bóng rổ, bóng chuyền, điểm nướng BBQ, bể bơi, gym ngoài trời), giờ mở cửa, sức chứa và quy tắc sử dụng qua hội thoại hoặc giao diện.
- **FR-04 (Kiểm tra lịch trống):** Hệ thống kiểm tra tài nguyên (`resources` như Sân cầu lông 1, Bếp BBQ 02) còn trống hay đã kín trong khung giờ cụ thể. Nếu đã kín, hệ thống đề xuất khung giờ hoặc sân/bếp thay thế.
- **FR-05 (Thu thập thông tin & Xác nhận đặt chỗ):** Khi yêu cầu đặt tiện ích thiếu thông tin (loại tiện ích, ngày, giờ bắt đầu, thời lượng, hoặc số người với BBQ), Agent tự động hỏi lại. Trước khi lưu vào DB, Agent phải tóm tắt thông tin và yêu cầu cư dân xác nhận.
- **FR-06 (Tạo lịch đặt):** Sau khi cư dân xác nhận, hệ thống kiểm tra lại xung đột lịch (double-booking) và giờ mở cửa ở tầng Backend rồi mới ghi bản ghi `bookings`.
- **FR-07 (Xem & Hủy lịch đặt):** Cư dân xem danh sách lịch đặt của bản thân và yêu cầu hủy lịch (chỉ được hủy lịch của chính mình và phải xác nhận trước khi hủy).
- **FR-14 (Hỏi đáp nội quy, quy định khu đô thị - Knowledge Base / RAG):** Cư dân đặt câu hỏi về nội quy chung của khu đô thị (giờ giấc thi công sửa chữa căn hộ, quy định tiếng ồn, nuôi thú cưng, gửi xe, đăng ký khách, quy định hủy tiện ích...). AI Agent gọi công cụ `search_regulations` để truy xuất các điều khoản từ Kho tri thức (Knowledge Base) và trả lời chính xác kèm trích dẫn điều khoản, không tự suy diễn ngoài tài liệu. (Trong 4 tuần đầu triển khai ở mức Lightweight RAG / Keyword Search trên bộ nội quy mô phỏng; định hướng nâng cấp lên Full Vector RAG trên tài liệu PDF ở giai đoạn mở rộng).

#### Nhóm 3: Nghiệp vụ Bảo trì & Phản ánh (Maintenance & Feedback Tickets)
- **FR-08 (Tiếp nhận & Hỏi bổ sung thông tin sự cố):** Cư dân gửi yêu cầu bảo trì hoặc phản ánh bằng ngôn ngữ tự nhiên (có thể kèm theo ảnh/vidoe minh chứng) (ví dụ: *"Đèn sân bóng rổ gần S2.03 bị cháy"*). Agent kiểm tra và hỏi bổ sung nếu thiếu vị trí hoặc mô tả sự cố.
- **FR-09 (Gợi ý phân loại & Mức độ ưu tiên):** Agent tự động gợi ý nhóm vấn đề (`bảo trì`, `vệ sinh`, `an ninh`, `góp ý`) và mức độ ưu tiên (`thấp`, `trung bình`, `cao`, `khẩn cấp`) dựa trên tập quy tắc mô phỏng, sau đó tạo phiếu (`tickets`) khi cư dân xác nhận.
- **FR-10 (Tra cứu trạng thái phiếu):** Cư dân xem danh sách và trạng thái xử lý các phiếu do mình gửi (`mới tạo`, `đã tiếp nhận`, `đang xử lý`, `hoàn thành`, `đã đóng`).
- **FR-11 (Điều phối & Cập nhật phiếu - BQL):** BQL xem toàn bộ phiếu yêu cầu, điều chỉnh mức độ ưu tiên/phân loại nếu cần, phân công kỹ thuật viên (`technicians`) và cập nhật trạng thái xử lý.

#### Nhóm 4: Nghiệp vụ Báo cáo vận hành (Operational Reporting)
- **FR-12 (Thống kê dữ liệu vận hành):** Hệ thống truy vấn trực tiếp từ CSDL số lượng lượt đặt tiện ích, lượt hủy, số lượng phiếu theo trạng thái và theo nhóm vấn đề trong khoảng thời gian chỉ định.
- **FR-13 (Sinh báo cáo nháp bằng AI):** BQL yêu cầu tổng hợp báo cáo; Agent nhận số liệu thống kê thực tế từ Backend để viết bản báo cáo nháp bằng tiếng Việt (nêu số liệu, nhận xét xu hướng). BQL có thể xem và chỉnh sửa/duyệt.

---

### 1.3. Yêu cầu phi chức năng (Non-Functional Requirements - NFR)
- **NFR-01 (Tính đúng đắn & Chống ảo giác - Groundedness):** AI Agent tuyệt đối không tự bịa trạng thái sân trống, mã phiếu hay số liệu thống kê. Mọi thông tin trả lời phải thông qua kết quả trả về của Function Calling từ CSDL.
- **NFR-02 (An toàn thao tác - Human-in-the-loop):** Mọi thao tác làm thay đổi dữ liệu quan trọng của cư dân (`create_booking`, `cancel_booking`, `create_ticket`) bắt buộc phải qua bước xác nhận rõ ràng.
- **NFR-03 (Kiểm soát truy cập & Toàn vẹn dữ liệu):** Backend phải kiểm tra lại quyền hạn (`role`, quyền sở hữu booking/ticket) và ràng buộc không trùng lịch (ACID/Transaction) ngay tại thời điểm thực thi hàm nghiệp vụ.
- **NFR-04 (Hiệu năng & Trải nghiệm):** Thời gian phản hồi hội thoại trung bình từ 2–6 giây (phụ thuộc độ trễ LLM API); giao diện hiển thị rõ trạng thái Agent đang xử lý.
- **NFR-05 (Bảo mật & Minh bạch dữ liệu):** Không lưu API Key trong mã nguồn; toàn bộ dữ liệu khu đô thị, cư dân, căn hộ, biểu phí được gắn nhãn dữ liệu mô phỏng phục vụ học tập.

---

## 2. Phân tích Tác nhân và Ca sử dụng (Actors & Use Cases)

### 2.1. Danh sách Tác nhân (Actors)

| STT | Tác nhân | Loại | Mô tả vai trò trong hệ thống |
|---|---|---|---|
| 1 | **Cư dân (Resident)** | Tác nhân chính (Primary Actor) | Người dùng sử dụng hệ thống để tra cứu tiện ích, đặt/hủy lịch tiện ích, gửi phiếu bảo trì/phản ánh và theo dõi lịch/phiếu cá nhân thông qua AI Agent hoặc giao diện. |
| 2 | **Ban quản lý (Property Manager / BQL)** | Tác nhân chính (Primary Actor) | Người vận hành hệ thống: theo dõi toàn bộ lịch đặt tiện ích, tiếp nhận/phân công kỹ thuật viên xử lý phiếu bảo trì, cập nhật trạng thái phiếu và tạo báo cáo vận hành. |
| 3 | **Dịch vụ LLM / AI Agent (Gemini API + LangGraph)** | Tác nhân phụ / Hệ thống ngoài (Secondary Actor) | Tiếp nhận ngữ cảnh hội thoại và danh sách công cụ (Tools), phân tích ý định, trích xuất tham số, quyết định gọi công cụ và sinh câu trả lời tự nhiên. |

---

### 2.2. Danh mục Ca sử dụng (Use Case Catalog)

| Mã UC | Tên Ca sử dụng (Use Case) | Tác nhân chính | Mức ưu tiên | Tuần thực hiện |
|---|---|---|---|---|
| **UC-01** | Đăng nhập / Chuyển đổi vai trò mô phỏng | Cư dân, BQL | Cao | Tuần 1 |
| **UC-02** | Tra cứu thông tin tiện ích & Lịch trống qua AI Agent | Cư dân | Cao | Tuần 1 |
| **UC-03** | Đặt tiện ích qua hội thoại AI Agent | Cư dân | Cao | Tuần 2 |
| **UC-04** | Xem và Hủy lịch đặt tiện ích cá nhân | Cư dân | Cao | Tuần 2 |
| **UC-05** | Gửi yêu cầu bảo trì / phản ánh qua AI Agent | Cư dân | Cao | Tuần 3 |
| **UC-06** | Theo dõi trạng thái phiếu yêu cầu cá nhân | Cư dân | Trung bình | Tuần 3 |
| **UC-07** | Quản lý & Giám sát lịch đặt tiện ích toàn khu | BQL | Trung bình | Tuần 2–3 |
| **UC-08** | Tiếp nhận, phân công kỹ thuật viên & Cập nhật phiếu | BQL | Cao | Tuần 3 |
| **UC-09** | Xem thống kê & Tạo báo cáo vận hành nháp với AI | BQL | Cao | Tuần 3 |
| **UC-10** | Hỏi đáp nội quy, quy định khu đô thị (Knowledge Base / RAG) | Cư dân, BQL | Trung bình – Cao | Tuần 1–2 (Cơ bản) / Mở rộng (Full RAG) |

---

### 2.3. Đặc tả chi tiết các Ca sử dụng cốt lõi (Use Case Specifications)

#### Đặc tả UC-02: Tra cứu thông tin tiện ích & Lịch trống qua AI Agent (Mục tiêu Tuần 1)
- **Tác nhân:** Cư dân (Chính), AI Agent / LLM (Phụ).
- **Điều kiện tiên quyết (Preconditions):** Cư dân đã chọn phiên đăng nhập hợp lệ. Dữ liệu tiện ích (`amenities`, `resources`) và lịch đặt (`bookings`) đã có trong CSDL.
- **Luồng sự kiện chính (Basic Flow):**
  1. Cư dân nhập câu hỏi bằng ngôn ngữ tự nhiên (VD: *"Tối mai 19h sân cầu lông còn trống không?"*).
  2. Hệ thống gửi tin nhắn kèm lịch sử hội thoại và danh sách công cụ sang AI Agent.
  3. AI Agent nhận diện ý định tra cứu lịch trống, trích xuất loại tiện ích (`cầu lông`), ngày (`ngày mai`), khung giờ (`19:00`).
  4. AI Agent yêu cầu gọi công cụ `check_availability` (hoặc `search_amenities` nếu cư dân hỏi thông tin chung).
  5. Backend thực thi truy vấn CSDL, đối chiếu danh sách sân cầu lông với các bản ghi `bookings` đang có hiệu lực và trả về danh sách sân trống/sân đã kín.
  6. AI Agent tổng hợp kết quả và trả lời cư dân bằng tiếng Việt tự nhiên (VD: *"Ngày mai lúc 19:00–20:00, Sân cầu lông 1 đã có người đặt, hiện còn Sân cầu lông 2 đang trống. Bạn có muốn đặt sân này không?"*).
- **Luồng rẽ nhánh / Ngoại lệ (Alternative / Exception Flows):**
  - *3a. Thiếu thông tin thời gian hoặc loại sân (VD: "Kiểm tra sân trống giúp tôi"):* Agent chưa gọi `check_availability` hoặc chỉ gọi `search_amenities` để lấy danh mục sân, sau đó hỏi lại cư dân muốn tìm loại sân nào và vào ngày/giờ nào.
  - *5a. Khung giờ yêu cầu nằm ngoài giờ mở cửa:* Công cụ trả về cảnh báo ngoài giờ mở cửa; Agent thông báo giờ mở cửa hợp lệ của tiện ích cho cư dân.

---

#### Đặc tả UC-03: Đặt tiện ích qua hội thoại AI Agent
- **Tác nhân:** Cư dân (Chính), AI Agent / LLM (Phụ).
- **Điều kiện tiên quyết:** Cư dân đã đăng nhập với tài khoản gắn căn hộ hợp lệ.
- **Luồng sự kiện chính (Basic Flow):**
  1. Cư dân gửi yêu cầu đặt tiện ích (VD: *"Đặt cho tôi sân cầu lông số 2 từ 19h đến 20h tối mai"*).
  2. AI Agent trích xuất các tham số: `resource/amenity`, `date`, `start_time`, `duration/end_time` (và `participants` nếu là BBQ).
  3. AI Agent gọi `check_availability` để kiểm tra sân số 2 trong khung giờ 19:00–20:00 ngày mai.
  4. Backend xác nhận sân còn trống và hợp lệ với quy tắc mở cửa.
  5. AI Agent **chưa tạo lịch ngay** mà hiển thị thông tin tóm tắt (Tên sân, Ngày, Giờ, Căn hộ đặt) và yêu cầu cư dân xác nhận.
  6. Cư dân phản hồi xác nhận (VD: *"Đồng ý đặt nhé"*).
  7. AI Agent gọi công cụ `create_booking` với `user_id` lấy từ phiên đăng nhập.
  8. Backend kiểm tra lại quyền và kiểm tra xung đột lịch lần cuối trong Transaction, tạo bản ghi `bookings` mới với trạng thái `confirmed`.
  9. AI Agent thông báo đặt lịch thành công kèm mã đặt chỗ.
- **Luồng rẽ nhánh / Ngoại lệ:**
  - *2a. Thiếu thông tin (chưa rõ ngày, giờ, thời lượng hoặc số người BBQ):* Agent hỏi bổ sung từng thông tin còn thiếu rồi mới sang Bước 3.
  - *4a. Sân đã kín trong khung giờ yêu cầu:* Backend trả về danh sách sân khác hoặc khung giờ trống lân cận; Agent đề xuất phương án thay thế cho cư dân.
  - *8a. Xung đột lịch phát sinh ngay lúc xác nhận (Race Condition - có người khác vừa đặt xong):* Backend từ chối ghi dữ liệu và trả về lỗi xung đột; Agent xin lỗi cư dân và đề xuất khung giờ khác.

---

#### Đặc tả UC-05: Gửi yêu cầu bảo trì / phản ánh qua AI Agent
- **Tác nhân:** Cư dân (Chính), AI Agent / LLM (Phụ).
- **Điều kiện tiên quyết:** Cư dân đã đăng nhập vào hệ thống.
- **Luồng sự kiện chính (Basic Flow):**
  1. Cư dân mô tả sự cố hoặc phản ánh trong khung chat (VD: *"Vòi nước ở bếp nướng BBQ số 3 bị rò nước mạnh"*).
  2. AI Agent phân tích nội dung, xác định đã đủ 2 thông tin bắt buộc: **vị trí** (*Bếp nướng BBQ số 3*) và **mô tả sự cố** (*vòi nước bị rò nước mạnh*).
  3. AI Agent tự động suy luận gợi ý: Phân loại = `bảo trì` (Maintenance), Mức độ ưu tiên = `cao` (High).
  4. AI Agent trình bày tóm tắt phiếu dự kiến tạo (Loại, Vị trí, Mô tả, Độ ưu tiên gợi ý) và hỏi cư dân xác nhận.
  5. Cư dân xác nhận đồng ý.
  6. AI Agent gọi công cụ `create_ticket`.
  7. Backend lưu phiếu vào bảng `tickets` với trạng thái mặc định là `mới tạo` (`new`) và trả về mã phiếu.
  8. Hệ thống thông báo mã phiếu để cư dân theo dõi.
- **Luồng rẽ nhánh:**
  - *2a. Thiếu vị trí hoặc mô tả quá mơ hồ (VD: "Khu BBQ bị hỏng rồi"):* Agent hỏi lại vị trí điểm/bếp BBQ nào và hỏng thiết bị gì trước khi sang Bước 3.

---

#### Đặc tả UC-08: Tiếp nhận, phân công kỹ thuật viên & Cập nhật phiếu (BQL)
- **Tác nhân:** Ban quản lý (Chính).
- **Điều kiện tiên quyết:** Người dùng đăng nhập với vai trò `BQL` (`manager`).
- **Luồng sự kiện chính (Basic Flow):**
  1. BQL mở bảng điều khiển quản lý phiếu yêu cầu (`tickets`) hoặc yêu cầu Agent tra cứu danh sách phiếu mới.
  2. BQL xem chi tiết một phiếu ở trạng thái `mới tạo`, kiểm tra nhãn phân loại và mức độ ưu tiên do AI gợi ý (có thể sửa lại nếu cần).
  3. BQL chọn một kỹ thuật viên phù hợp từ danh sách `technicians` (theo chuyên môn: điện, nước, cảnh quan, vệ sinh...) và thực hiện phân công (`assign_ticket`).
  4. Hệ thống lưu bản ghi vào `ticket_assignments` và chuyển trạng thái phiếu sang `đã tiếp nhận` hoặc `đang xử lý`.
  5. Khi công việc hoàn tất, BQL cập nhật trạng thái phiếu (`update_ticket_status`) sang `hoàn thành` hoặc `đã đóng`.

---

#### Đặc tả UC-09: Xem thống kê & Tạo báo cáo vận hành nháp với AI (BQL)
- **Tác nhân:** Ban quản lý (Chính), AI Agent / LLM (Phụ).
- **Điều kiện tiên quyết:** Người dùng đăng nhập với vai trò `BQL`.
- **Luồng sự kiện chính (Basic Flow):**
  1. BQL yêu cầu tạo báo cáo (VD: *"Tổng hợp tình hình sử dụng tiện ích và xử lý phản ánh trong 7 ngày qua"*).
  2. AI Agent gọi công cụ `get_operational_statistics(start_date, end_date)`.
  3. Backend thực hiện các truy vấn tổng hợp (`COUNT`, `GROUP BY`) trên bảng `bookings` và `tickets` để lấy số liệu chính xác: tổng lượt đặt theo từng tiện ích, tỷ lệ hủy, tổng số phiếu theo loại sự cố, số phiếu tồn đọng/đã hoàn thành.
  4. AI Agent nhận cấu trúc JSON số liệu từ Backend và sinh văn bản báo cáo nháp bằng tiếng Việt (có tiêu đề, bảng số liệu tóm tắt, nhận xét nhóm sự cố nổi bật).
  5. BQL xem bản nháp trên giao diện, chỉnh sửa nội dung nếu cần và lưu/duyệt báo cáo.

---

#### Đặc tả UC-10: Hỏi đáp nội quy, quy định khu đô thị (Knowledge Base / RAG)
- **Tác nhân:** Cư dân hoặc BQL (Chính), AI Agent / LLM (Phụ).
- **Điều kiện tiên quyết:** Kho tri thức nội quy mô phỏng (`regulations.md` / Vector Index) đã được khởi tạo.
- **Luồng sự kiện chính (Basic Flow):**
  1. Cư dân đặt câu hỏi về quy định sinh hoạt hoặc nội quy khu đô thị (VD: *"Cuối tuần tôi muốn khoan tường lắp kệ trong căn hộ có được không?"* hoặc *"Quy định hủy lịch đặt bếp BBQ như thế nào?"*).
  2. AI Agent nhận diện ý định tra cứu quy định/nội quy và gọi công cụ `search_regulations(query)`.
  3. Hệ thống truy xuất (Retrieval) các đoạn/điều khoản liên quan nhất từ Kho tri thức nội quy (sử dụng tìm kiếm ngữ nghĩa Vector/RAG hoặc tìm kiếm văn bản).
  4. Hệ thống trả về danh sách các đoạn trích nội quy kèm tiêu đề mục/điều khoản cho Agent.
  5. AI Agent tổng hợp câu trả lời bám sát nội dung văn bản truy xuất được và nêu rõ đó là quy định mô phỏng tại khu đô thị.
- **Luồng rẽ nhánh:**
  - *3a. Câu hỏi nằm ngoài phạm vi nội quy đã có trong Kho tri thức:* Công cụ trả về kết quả rỗng hoặc độ tương đồng thấp; Agent trả lời rõ là chưa tìm thấy quy định cụ thể trong sổ tay hiện tại và hướng dẫn cư dân liên hệ trực tiếp BQL.

---

## 3. Phân rã Chức năng Hệ thống (Functional Decomposition)

Hệ thống được phân rã thành **5 phân hệ chức năng chính** kết nối với tầng công cụ của AI Agent (Hybrid Agent: kết hợp Database Tools + Knowledge Base RAG):

```text
Hệ thống AI Agent Dịch vụ Cư dân & Quản lý Đô thị (Ocean Park 1 Demo)
├── 1. Phân hệ Xác thực & Phiên làm việc (Auth & Context Module)
│   ├── 1.1. Chuyển đổi / Đăng nhập tài khoản mô phỏng (Cư dân / BQL)
│   ├── 1.2. Gắn ngữ cảnh căn hộ & quyền hạn vào phiên (Session Context Injection)
│   └── 1.3. Lưu trữ lịch sử hội thoại (Conversation Logging)
│
├── 2. Phân hệ Quản lý & Đặt tiện ích (Amenity & Booking Module)
│   ├── 2.1. Tra cứu danh mục tiện ích, tài nguyên & nội quy riêng (`search_amenities`)
│   ├── 2.2. Kiểm tra lịch trống & Đề xuất khung giờ thay thế (`check_availability`)
│   ├── 2.3. Tạo lịch đặt mới có kiểm tra xung đột (`create_booking`)
│   ├── 2.4. Tra cứu lịch đặt cá nhân (`get_my_bookings`)
│   ├── 2.5. Hủy lịch đặt cá nhân (`cancel_booking`)
│   └── 2.6. Xem & Giám sát toàn bộ lịch đặt (Dành cho BQL)
│
├── 3. Phân hệ Hỏi đáp Nội quy & Tri thức Khu đô thị (Knowledge Base / RAG Module)
│   ├── 3.1. Lưu trữ & Đánh chỉ mục tài liệu nội quy khu đô thị (Markdown / Vector Index)
│   ├── 3.2. Truy xuất điều khoản nội quy theo câu hỏi (`search_regulations`)
│   └── 3.3. Tổng hợp câu trả lời có trích dẫn điều khoản (Grounded Generation)
│
├── 4. Phân hệ Bảo trì & Phản ánh (Maintenance & Ticket Module)
│   ├── 4.1. Trích xuất thông tin sự cố & Gợi ý phân loại/mức ưu tiên bằng AI
│   ├── 4.2. Tạo phiếu yêu cầu bảo trì/phản ánh (`create_ticket`)
│   ├── 4.3. Tra cứu trạng thái phiếu (`get_ticket_status`)
│   ├── 4.4. Phân công kỹ thuật viên xử lý (`assign_ticket` - BQL)
│   └── 4.5. Cập nhật trạng thái & mức độ ưu tiên phiếu (`update_ticket_status` - BQL)
│
└── 5. Phân hệ Thống kê & Báo cáo Vận hành (Analytics & Reporting Module)
    ├── 5.1. Truy vấn thống kê lượt đặt/hủy tiện ích theo thời gian (`get_operational_statistics`)
    ├── 5.2. Truy vấn thống kê phiếu phản ánh theo loại & trạng thái (`get_operational_statistics`)
    └── 5.3. Tổng hợp & Sinh báo cáo vận hành nháp bằng LLM (Dành cho BQL)
```

---

## 4. Ma trận Ánh xạ Chức năng – Công cụ AI Agent – Phân quyền (RBAC Matrix)

| Công cụ Agent (Tool Name) | Nguồn dữ liệu | Chức năng tương ứng | Cư dân (Resident) | Ban quản lý (BQL) | Cần xác nhận trước khi chạy? |
|---|---|---|:---:|:---:|:---:|
| `search_amenities` | Relational DB (SQL) | Tìm tiện ích, xem giờ mở cửa & quy tắc | ✅ | ✅ | Không (Read-only) |
| `search_regulations` | Knowledge Base (RAG) | Hỏi đáp nội quy, quy định chung khu đô thị | ✅ | ✅ | Không (Read-only) |
| `check_availability` | Relational DB (SQL) | Kiểm tra sân/bếp trống theo ngày giờ | ✅ | ✅ | Không (Read-only) |
| `create_booking` | Relational DB (SQL) | Tạo lượt đặt sân/BBQ mới | ✅ | ❌ (Hoặc hỗ trợ) | **Có (Bắt buộc)** |
| `get_my_bookings` | Relational DB (SQL) | Xem danh sách lịch đã đặt của bản thân | ✅ | ✅ | Không (Read-only) |
| `cancel_booking` | Relational DB (SQL) | Hủy lịch đặt của chính mình | ✅ (Chỉ của mình) | ✅ | **Có (Bắt buộc)** |
| `create_ticket` | Relational DB (SQL) | Tạo phiếu báo hỏng / phản ánh mới | ✅ | ✅ | **Có (Bắt buộc)** |
| `get_ticket_status` | Relational DB (SQL) | Xem danh sách & trạng thái phiếu | ✅ (Chỉ của mình) | ✅ (Toàn khu) | Không (Read-only) |
| `assign_ticket` | Relational DB (SQL) | Phân công kỹ thuật viên xử lý phiếu | ❌ | ✅ | Không / Thực thi bởi BQL |
| `update_ticket_status` | Relational DB (SQL) | Cập nhật trạng thái xử lý phiếu | ❌ | ✅ | Không / Thực thi bởi BQL |
| `get_operational_statistics` | Relational DB (SQL) | Lấy số liệu thống kê để viết báo cáo tuần | ❌ | ✅ | Không (Read-only) |

