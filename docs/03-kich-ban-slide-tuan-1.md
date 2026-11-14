# Kịch bản & Nội dung Slide Báo cáo Tiến độ (Project 1 - Tuần 1)

> **Đề tài:** Hệ thống AI Agent hỗ trợ cư dân và quản lý dịch vụ khu đô thị (Bối cảnh mô phỏng: Vinhomes Ocean Park 1)
> **Cấu trúc:** 12 Slides chia theo 3 phần lớn:
> - **I. Giới thiệu** (Slide 2 – 4)
> - **II. Phân tích và Thiết kế hệ thống (Xen kẽ sơ đồ UML)** (Slide 5 – 10)
> - **III. Báo cáo thực hiện (Đã làm, Sắp làm & Vướng mắc)** (Slide 11 – 12)

---

## SLIDE 1: TRANG BÌA (TITLE SLIDE)
* **Tiêu đề chính:** BÁO CÁO TIẾN ĐỘ PROJECT 1 (TUẦN 1)
* **Tên đề tài:** Xây dựng Hệ thống AI Agent Hỗ trợ Cư dân và Quản lý Dịch vụ Khu đô thị
* **Bối cảnh mô phỏng:** Khu đô thị Vinhomes Ocean Park 1 (Gia Lâm, Hà Nội)
* **Thông tin sinh viên / GVHD:** Họ tên, MSSV, Giảng viên hướng dẫn.

---

# PHẦN I: GIỚI THIỆU

## SLIDE 2: Bối cảnh khảo sát — Khu đô thị Vinhomes Ocean Park 1
* **Nội dung trên Slide (Bullet points ngắn gọn):**
  * **Đối tượng khảo sát:** Toàn khu đô thị **Vinhomes Ocean Park 1** (quy mô 420 ha, gồm các phân khu Sapphire 1, Sapphire 2, Ruby/The Zenpark, khu thấp tầng và công viên/hồ trung tâm).
  * **Hệ sinh thái tiện ích đa dạng trên toàn khu:**
    * *Đặt theo sân/khung giờ:* Cầu lông, Tennis, Bóng rổ, Bóng chuyền tại các cụm nội khu (Sapphire, Ruby...).
    * *Đặt theo điểm/sức chứa:* Các công viên Vườn nướng BBQ ven hồ (lưu số người, quy định đặt trước).
    * *Tra cứu & Phản ánh:* Bể bơi ngoài trời & bốn mùa, Gym ngoài trời, công viên, cảnh quan nội khu.
  * **Nguyên tắc minh bạch dữ liệu:** Phân tách rõ thông tin công khai có nguồn và quy tắc/dữ liệu giả lập phục vụ bản thử nghiệm độc lập.
* **Hình ảnh minh họa trên Slide:**
  * Bảng phân loại 4 nhóm tiện ích Ocean Park 1 hoặc bản đồ tổng thể các phân khu tại Vinhomes Ocean Park 1.
* **Lời thuyết trình (Speaker Notes):**
  > "Thưa thầy/cô, đề tài lấy bối cảnh mô phỏng cho toàn khu đô thị Vinhomes Ocean Park 1. Qua khảo sát các nguồn công khai, khu đô thị có nhiều phân khu (như Sapphire 1, Sapphire 2, Ruby...) và hệ thống tiện ích chung ven hồ với cách vận hành rất khác nhau: từ sân thể thao đặt theo giờ, vườn BBQ đặt theo bếp và số người, đến thiết bị gym ngoài trời và cảnh quan phục vụ tra cứu và báo hỏng. Toàn bộ số sân, lịch trống và nội quy chi tiết trong hệ thống được gắn nhãn dữ liệu mô phỏng để phục vụ đánh giá kỹ thuật."

---

## SLIDE 3: Đặt vấn đề (Pain Points)
* **Nội dung trên Slide:**
  1. **Quy tắc tiện ích và nội quy phức tạp:** Mỗi tiện ích có giờ mở cửa, thời lượng tối đa, sức chứa riêng; cư dân khó nhớ hết sổ tay nội quy (giờ sửa nhà, gửi xe, hủy lịch...).
  2. **Ngôn ngữ tự nhiên thường thiếu thông tin:** Câu nói như *"Đặt sân tối mai"* thiếu loại sân, giờ cụ thể; *"Khu BBQ bị hỏng"* thiếu vị trí bếp và mô tả lỗi.
  3. **Rủi ro nếu chỉ dùng Chatbot LLM thuần túy:** LLM dễ tự bịa lịch trống (Hallucination), không kiểm tra được xung đột đặt trùng lịch hoặc quyền hạn người dùng.
  4. **Dữ liệu bảo trì & vận hành phân tán:** BQL cần phân loại sự cố, mức độ ưu tiên, gán kỹ thuật viên và tổng hợp số liệu báo cáo chính xác từ CSDL.
* **Hình ảnh minh họa trên Slide:**
  * Sơ đồ so sánh 2 cột: **Biểu mẫu truyền thống / Chatbot thuần túy** $\leftrightarrow$ **AI Agent kết hợp Function Calling & RAG**.
* **Lời thuyết trình:**
  > "Bài toán đặt ra không phải là khu đô thị chưa có app, mà là làm sao để giao diện hội thoại thực sự thực thi được nghiệp vụ một cách an toàn. Khi cư dân nói một câu thiếu thông tin, hệ thống phải biết hỏi lại; trước khi chốt lịch, hệ thống phải kiểm tra CSDL; và khi hỏi nội quy, hệ thống phải tra cứu đúng văn bản quy định chứ không được tự suy diễn."

---

## SLIDE 4: Mục tiêu sản phẩm & Phạm vi 4 tuần
* **Nội dung trên Slide:**
  * **Mục tiêu cốt lõi:** Xây dựng ứng dụng Web tích hợp **Hybrid AI Agent** phục vụ 2 vai trò (**Cư dân** & **Ban quản lý**).
  * **4 Nhóm chức năng trong phạm vi 4 tuần:**
    1. **Đặt tiện ích & Hỏi đáp nội quy:** Tra cứu lịch trống, hỏi bổ sung thông tin, đặt/hủy sân & BBQ; hỏi đáp nội quy khu đô thị (Knowledge Base / RAG nhẹ).
    2. **Bảo trì & Phản ánh:** Tạo phiếu sự cố qua chat, AI gợi ý phân loại & độ ưu tiên; BQL phân công kỹ thuật viên và cập nhật tiến độ.
    3. **Báo cáo vận hành:** Truy vấn số liệu thống kê thực từ CSDL và dùng AI sinh báo cáo nháp theo tuần cho BQL.
    4. **Kiểm soát an toàn (Safety & RBAC):** Xác nhận trước khi ghi dữ liệu (Human-in-the-loop) và kiểm tra chống trùng lịch tại Backend.
* **Lời thuyết trình:**
  > "Trong khuôn khổ 4 tuần của Project 1, mục tiêu là hoàn thiện một hệ thống chạy được đầu-cuối cho cả Cư dân và Ban quản lý với 4 phân hệ chính, trong đó đảm bảo nguyên tắc: AI chỉ điều phối ngôn ngữ, còn CSDL và Backend chịu trách nhiệm kiểm chứng nghiệp vụ."

---

# PHẦN II: PHÂN TÍCH VÀ THIẾT KẾ HỆ THỐNG (LỒNG GHÉP SƠ ĐỒ UML)

## SLIDE 5: Phân tích Tác nhân & Ca sử dụng (Use Case Analysis)
* **Nội dung trên Slide (Cột trái - 40%):**
  * **3 Tác nhân:**
    * **Cư dân (Primary):** Tra cứu, đặt/hủy tiện ích, hỏi nội quy, gửi phiếu bảo trì (`UC-01` $\rightarrow$ `UC-06`, `UC-10`).
    * **Ban quản lý - BQL (Primary):** Giám sát lịch toàn khu, điều phối kỹ thuật viên, tạo báo cáo tuần (`UC-07` $\rightarrow$ `UC-09`).
    * **AI Agent / Gemini API (Secondary):** Phân tích ý định, trích xuất tham số và gọi công cụ.
* **Hình ảnh UML trên Slide (Cột phải - 60%):**
  * 📌 **Chèn Ảnh 1:** Xuất từ **Tab 1 (`1. Use Case Diagram`)** trong file [docs/thiet-ke-uml.drawio](file:///c:/Users/Admin/Documents/T%C3%A0i%20li%E1%BB%87u%20%C4%91%E1%BA%A1i%20h%E1%BB%8Dc/N%C4%83m%20ba/2026.1/Project_1/docs/thiet-ke-uml.drawio).
* **Lời thuyết trình:**
  > "Bước vào giai đoạn Phân tích, em đã xác định 10 Use Cases chia cho 2 tác nhân chính là Cư dân và Ban quản lý. Trên sơ đồ Use Case bên phải, các ca sử dụng màu xanh lá thuộc nhóm Đặt tiện ích (trong đó Đặt tiện ích `UC-03` luôn `<<include>>` bước Kiểm tra lịch trống `UC-02`), màu tím là Hỏi đáp nội quy qua RAG (`UC-10`), màu vàng là Bảo trì phản ánh và màu cam dành riêng cho Ban quản lý."

---

## SLIDE 6: Kiến trúc Công nghệ (Tech Stack) & Ma trận 11 Công cụ của AI Agent
* **Nội dung trên Slide (Phần 1 - Tech Stack lựa chọn):**
  * **AI / LLM & Orchestration:** `Gemini API` (`gemini-2.5-flash`) + `LangGraph` / `LangChain` (Function Calling & Quản lý trạng thái hội thoại).
  * **Knowledge Base / RAG (Hỏi đáp nội quy):** Markdown Knowledge Base + `BM25 / ChromaDB` (In-memory Vector Search gọn nhẹ; định hướng mở rộng Full RAG).
  * **Backend & API:** `Python 3.11+` + `FastAPI` + `Pydantic v2` + `SQLAlchemy` (ORM).
  * **Cơ sở dữ liệu:** `SQLite` (phát triển nhanh, đóng gói dữ liệu mẫu dễ dàng trong 4 tuần; tương thích nâng cấp lên `PostgreSQL`).
  * **Frontend (Giao diện Web 2 vai trò):** `Next.js (React)` + `Tailwind CSS` (hoặc `Streamlit/Chainlit` cho bản prototype Tuần 1).
* **Nội dung trên Slide (Phần 2 - Ma trận 11 Công cụ của Hybrid AI Agent):**
  * **Nhóm Tool CSDL (SQL Read-only):** `search_amenities`, `check_availability`, `get_my_bookings`, `get_ticket_status`, `get_operational_statistics`.
  * **Nhóm Tool Tri thức (RAG / Knowledge Base):** `search_regulations` (tra cứu nội quy khu đô thị: giờ sửa chữa, tiếng ồn, thú cưng, quy định BBQ...).
  * **Nhóm Tool Ghi dữ liệu (Write - Cần xác nhận & Kiểm tra RBAC):** `create_booking`, `cancel_booking`, `create_ticket`, `assign_ticket` (BQL), `update_ticket_status` (BQL).
  * **Nguyên tắc bảo mật:** `user_id` và `role` được Backend gắn trực tiếp từ Session đăng nhập, không cho phép Agent tự truyền từ lời nói của người chat.
* **Hình ảnh minh họa trên Slide:**
  * Bảng ma trận RBAC (Tóm tắt từ Mục 4 file [docs/01-phan-tich-he-thong.md](file:///c:/Users/Admin/Documents/T%C3%A0i%20li%E1%BB%87u%20%C4%91%E1%BA%A1i%20h%E1%BB%8Dc/N%C4%83m%20ba/2026.1/Project_1/docs/01-phan-tich-he-thong.md)).

---

## SLIDE 7: Thiết kế Luồng suy luận của AI Agent (Activity Diagram)
* **Nội dung trên Slide (Cột trái - 35%):**
  * **3 nhánh điều phối thông minh của Agent:**
    1. *Nhánh Tra cứu SQL:* Gọi thẳng tool đọc DB và trả lời.
    2. *Nhánh Hỏi nội quy (RAG):* Gọi `search_regulations`, tổng hợp kèm trích dẫn điều khoản.
    3. *Nhánh Thay đổi dữ liệu (Đặt/Hủy/Tạo phiếu):*
       * Kiểm tra đủ tham số $\rightarrow$ Thiếu thì hỏi lại.
       * Kiểm tra điều kiện (`check_availability`).
       * **Chốt chặn xác nhận (Human-in-the-loop):** Phải được người dùng đồng ý mới gọi Tool ghi vào CSDL.
* **Hình ảnh UML trên Slide (Cột phải - 65%):**
  * 📌 **Chèn Ảnh 2:** Xuất từ **Tab 5 (`5. Activity Diagram - Luồng AI Agent`)** trong file [docs/thiet-ke-uml.drawio](file:///c:/Users/Admin/Documents/T%C3%A0i%20li%E1%BB%87u%20%C4%91%E1%BA%A1i%20h%E1%BB%8Dc/N%C4%83m%20ba/2026.1/Project_1/docs/thiet-ke-uml.drawio).
* **Lời thuyết trình:**
  > "Sơ đồ Activity này thể hiện thuật toán điều phối của Agent ở mỗi lượt hội thoại. Điểm quan trọng nhất trong thiết kế là nhánh ở giữa: với mọi thao tác ghi dữ liệu, Agent bắt buộc đi qua 2 nút thắt kiểm tra: một là kiểm tra đủ tham số bắt buộc, hai là kiểm tra người dùng đã xác nhận hay chưa rồi mới gọi hàm thực thi."

---

## SLIDE 8: Thiết kế Luồng Tương tác Đặt tiện ích (Sequence Diagram 1)
* **Nội dung trên Slide (Phía trên hoặc cột bên):**
  * **Kịch bản:** Cư dân đặt sân cầu lông lúc 19h tối mai.
  * **Điểm nhấn thiết kế:**
    * Bước 4–7: Agent gọi `check_availability`, phát hiện Sân 1 kín, Sân 2 trống $\rightarrow$ Đề xuất Sân 2 và dừng lại chờ xác nhận.
    * Bước 9–12 (`alt` frame): Khi cư dân đồng ý, Backend mở Transaction kiểm tra lại xung đột lịch lần cuối (chống Race Condition khi 2 người đặt cùng lúc) trước khi `INSERT`.
* **Hình ảnh UML trên Slide (Chính giữa):**
  * 📌 **Chèn Ảnh 3:** Xuất từ **Tab 3 (`3. Sequence - Đặt tiện ích`)** trong file [docs/thiet-ke-uml.drawio](file:///c:/Users/Admin/Documents/T%C3%A0i%20li%E1%BB%87u%20%C4%91%E1%BA%A1i%20h%E1%BB%8Dc/N%C4%83m%20ba/2026.1/Project_1/docs/thiet-ke-uml.drawio).

---

## SLIDE 9: Thiết kế Luồng Hỏi đáp Nội quy (RAG) & Bảo trì (Sequence Diagram 2)
* **Nội dung trên Slide:**
  * **Luồng 1 (Bước 1–4): Hỏi đáp nội quy (RAG):** Cư dân hỏi quy định sửa chữa cuối tuần $\rightarrow$ Agent gọi `KnowledgeService.search_regulations` $\rightarrow$ Trả lời kèm trích dẫn điều khoản.
  * **Luồng 2 (Bước 5–12): Báo hỏng & Điều phối BQL:**
    * Cư dân báo *"Đèn sân bóng rổ hỏng"* (thiếu vị trí) $\rightarrow$ Agent hỏi lại vị trí tòa.
    * Agent gợi ý `[Loại: Bảo trì | Ưu tiên: Cao]`, cư dân xác nhận $\rightarrow$ Tạo phiếu `#TK205`.
    * BQL tiếp nhận, phân công kỹ thuật viên (`assign_ticket`) và cập nhật trạng thái.
* **Hình ảnh UML trên Slide:**
  * 📌 **Chèn Ảnh 4:** Xuất từ **Tab 4 (`4. Sequence - Bảo trì & Hỏi đáp Nội quy`)** trong file [docs/thiet-ke-uml.drawio](file:///c:/Users/Admin/Documents/T%C3%A0i%20li%E1%BB%87u%20%C4%91%E1%BA%A1i%20h%E1%BB%8Dc/N%C4%83m%20ba/2026.1/Project_1/docs/thiet-ke-uml.drawio).

---

## SLIDE 10: Thiết kế Sơ đồ Lớp (Class Diagram) & Sơ đồ Trạng thái (State Machine)
* **Nội dung trên Slide:**
  * **Tầng Thực thể (9 bảng SQL + 1 cấu trúc RAG):** `Apartment`, `User`, `Amenity`, `Resource`, `Booking`, `Ticket`, `Technician`, `TicketAssignment`, `ConversationLog` và `RegulationChunk`.
  * **Tầng Dịch vụ & Điều phối:** Tách biệt rõ `AgentOrchestrator` với 4 Service nghiệp vụ (`BookingService`, `TicketService`, `ReportService`, `KnowledgeService`).
  * **Kiểm soát vòng đời trạng thái:** Chuẩn hóa trạng thái của `Booking` (`PendingConfirmation` $\rightarrow$ `Confirmed` $\rightarrow$ `Completed/Cancelled`) và `Ticket` (`New` $\rightarrow$ `Received` $\rightarrow$ `InProgress` $\rightarrow$ `Completed` $\rightarrow$ `Closed`).
* **Hình ảnh UML trên Slide (Chia 2 ảnh hoặc Carousel):**
  * 📌 **Chèn Ảnh 5 & 6:** Xuất từ **Tab 2 (`2. Class Diagram`)** và **Tab 6 (`6. State Machine & ERD`)** trong file [docs/thiet-ke-uml.drawio](file:///c:/Users/Admin/Documents/T%C3%A0i%20li%E1%BB%87u%20%C4%91%E1%BA%A1i%20h%E1%BB%8Dc/N%C4%83m%20ba/2026.1/Project_1/docs/thiet-ke-uml.drawio).

---

# PHẦN III: BÁO CÁO THỰC HIỆN (TIẾN ĐỘ, KẾ HOẠCH & VƯỚNG MẮC)

## SLIDE 11: Kết quả đã làm được (Tuần 1) & Các vướng mắc gặp phải
* **Nội dung trên Slide (Chia 2 cột):**
  * **✅ Những gì đã hoàn thành trong Tuần 1:**
    1. **Khảo sát khu đô thị Vinhomes Ocean Park 1:** Thu thập danh sách các phân khu (Sapphire, Ruby/The Zenpark, Ngọc Trai...) và danh mục các tiện ích chung/nội khu.
    2. **Tổng hợp nội quy & quy định tiện ích:** Tìm kiếm từ các nguồn công khai và tự chuẩn hóa thành bộ quy định sử dụng tiện ích, khung giờ mở cửa, biểu phí đặt chỗ...
    3. **Thu thập tài nguyên giao diện:** Đã thu thập được ~30% hình ảnh minh họa thực tế của các dịch vụ/tiện ích.
    4. **Phân tích & Thiết kế hệ thống:** Hoàn thành phân tích yêu cầu, luồng nghiệp vụ và bộ 6 sơ đồ thiết kế UML/ERD trên Draw.io.
    5. **Xây dựng giao diện Web:** Đã dựng được khung giao diện chung (Layout/UI cơ bản) của ứng dụng Web.
  * **⚠️ Vướng mắc gặp phải & Hướng xử lý:**
    1. **Nội quy & quy định cư dân chưa đầy đủ (do Sổ tay cư dân gốc là tài liệu nội bộ, chỉ tìm được qua các web public):** Các thông tin về giá vé/giờ giấc đôi chỗ chênh lệch theo thời điểm $\rightarrow$ *Hướng xử lý:* Tự tổng hợp và đóng băng thành một bộ quy tắc mô phỏng thống nhất cho bản demo, gắn nhãn dữ liệu mô phỏng rõ ràng.
    2. **Hình ảnh minh họa dịch vụ mới đạt ~30%:** $\rightarrow$ *Hướng xử lý:* Tiếp tục thu thập bổ sung trong Tuần 2 song song với quá trình tạo dữ liệu mẫu (`seed data`).

---

## SLIDE 12: Kế hoạch thực hiện trong 3 tuần tiếp theo (Tuần 2 – Tuần 4)
* **Nội dung trên Slide:**
  * **📅 Tuần 2: Xây dựng CSDL, Tích hợp AI Agent & Hoàn thiện Luồng Đặt tiện ích + Hỏi đáp Nội quy**
    * Khởi tạo CSDL (`SQLite`/`PostgreSQL` với 9 bảng) và nạp dữ liệu mẫu Ocean Park 1 + hoàn thiện 70% hình ảnh minh họa còn lại.
    * Tích hợp **Gemini API + LangGraph** vào Backend (`FastAPI`), xây dựng cơ chế gọi công cụ (Function Calling).
    * Làm chức năng **Hỏi đáp nội quy & Tra cứu tiện ích** (`search_amenities`, `search_regulations` với RAG nhẹ).
    * Hoàn thiện luồng **Đặt / Xem / Hủy lịch tiện ích** (`check_availability`, `create_booking`, `cancel_booking`), kiểm tra trùng lịch, bước xác nhận của cư dân và ghép nối vào giao diện Web.
  * **📅 Tuần 3: Xây dựng Phân hệ Bảo trì/Phản ánh, Phân hệ Ban Quản Lý & Báo cáo Vận hành**
    * Xây dựng luồng cư dân **Gửi yêu cầu bảo trì / phản ánh qua hội thoại** (`create_ticket`, `get_ticket_status`), AI tự động hỏi bổ sung vị trí và gợi ý phân loại/mức độ ưu tiên.
    * Hoàn thiện giao diện & chức năng dành cho **Ban quản lý (BQL)**: Xem toàn bộ lịch đặt, tiếp nhận phiếu, phân công kỹ thuật viên (`assign_ticket`) và cập nhật trạng thái xử lý (`update_ticket_status`).
    * Xây dựng chức năng **Thống kê & Sinh báo cáo vận hành nháp bằng AI** (`get_operational_statistics`) từ dữ liệu thật trong CSDL.
  * **📅 Tuần 4: Kiểm thử Kịch bản, Tối ưu Hệ thống & Hoàn thiện Báo cáo Tổng kết**
    * Chuẩn bị bộ kịch bản kiểm thử toàn diện (đặt lịch đủ/thiếu thông tin, đặt trùng giờ, hủy lịch sai quyền, hỏi nội quy, tạo phiếu và xuất báo cáo).
    * Kiểm thử tích hợp đầu-cuối (End-to-End), sửa lỗi giao diện và tối ưu tốc độ phản hồi của AI Agent.
    * Triển khai bản Demo, quay video dự phòng, hoàn thiện quyển Báo cáo tổng kết và Slide bảo vệ Project 1.
  * **🚀 Định hướng phát triển mở rộng (Sau Project 1 / Hướng tới ĐATN):**
    * **Advanced RAG cho Sổ tay cư dân:** Xử lý tài liệu PDF dài theo Điều/Khoản, kết hợp Hybrid Search (Vector + BM25) và trích dẫn nguồn chính xác.
    * **Multimodal AI (Đa phương thức):** Cư dân gửi ảnh chụp sự cố (hỏng thiết bị, vệ sinh...) để AI tự nhận diện mức độ hư hỏng và tạo phiếu.
    * **Tối ưu hóa điều phối & Phân bổ tài nguyên:** Thuật toán tự động điều phối kỹ thuật viên theo vị trí tòa nhà/kỹ năng/tải công việc và phân bổ công bằng khung giờ tiện ích cao điểm.
* **Lời thuyết trình kết thúc:**
  > "Trong tuần đầu, em đã hoàn thành phần khảo sát Ocean Park 1, tổng hợp bộ quy tắc tiện ích, phân tích thiết kế UML và dựng được khung giao diện chung của Web. Trong 3 tuần tới: Tuần 2 em sẽ tập trung dựng CSDL, kết nối AI Agent và hoàn thiện trọn vẹn luồng Đặt tiện ích cùng Hỏi đáp nội quy; Tuần 3 sẽ hoàn thiện luồng Bảo trì phản ánh và Dashboard báo cáo cho Ban quản lý; và Tuần 4 dành cho kiểm thử bộ kịch bản đánh giá và hoàn thiện báo cáo cuối kỳ. Em xin cảm ơn thầy/cô và rất mong nhận được góp ý ạ!"

---

## PHỤ LỤC: CÂU HỎI XIN Ý KIẾN THẦY GVHD (NGẮN GỌN)

1. **Về phạm vi & khối lượng đề tài:** Khối lượng chức năng và bản thiết kế hiện tại đã vừa sức với yêu cầu của Project 1 chưa, có phần nào thầy thấy cần lược bớt hoặc làm kỹ hơn không ạ?
2. **Về trọng tâm đánh giá:** Giữa phần hoàn thiện **giao diện Web** và phần xử lý thông minh của **AI Agent**, thầy muốn em ưu tiên đầu tư thời gian vào phần nào nhiều hơn ạ?
3. **Về hình thức chạy Demo cuối kỳ:** Cuối kỳ sản phẩm chỉ cần chạy Demo local ổn định trên máy cá nhân hay có bắt buộc phải deploy lên server/cloud public không ạ?
4. **Về quyển Báo cáo Project 1:** Thầy có mẫu khung (template) báo cáo hoặc yêu cầu cụ thể nào về cấu trúc các chương để em viết cuốn chiếu dần từ tuần sau không ạ?

