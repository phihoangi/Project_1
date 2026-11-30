# Project 1 — Hệ thống Hỗ trợ Cư dân Khu đô thị (Vinhomes Ocean Park 1 Demo)

> **Mục đích tệp này:** Đây là tài liệu gốc duy nhất của dự án. Bất kỳ AI / phiên trò chuyện mới nào mở dự án này lên chỉ cần đọc tệp `README.md` này là nắm trọn bối cảnh, yêu cầu của GVHD, phạm vi Project 1, tiến độ SDLC và nguyên tắc đồng hành cùng sinh viên.

---

## 1. Nguyên tắc làm việc cho AI ở các phiên trò chuyện mới (BẮT BUỘC ĐỌC)

- **Bối cảnh người học:** Sinh viên làm học phần **Project 1** với mục tiêu **tự học và hiểu thật sự cách xây dựng phần mềm từ đầu**, không nộp sản phẩm "vibe code" mà mình không hiểu. Hiện tại sinh viên chưa rành sâu cả Python lẫn lập trình Web, nên cần giải thích chậm, rõ ràng, ít thuật ngữ phức tạp.
- **Vai trò của AI:** Đóng vai **Mentor hướng dẫn xây dựng theo quy trình SDLC từng giai đoạn**, tuyệt đối **KHÔNG tự ý code tràn lan hay sinh hàng loạt file phức tạp thay sinh viên**.
- **Cách hướng dẫn chuẩn:**
  1. Luôn nêu rõ đang ở **giai đoạn nào của SDLC**, *làm gì trước, làm như thế nào và đầu ra là gì*.
  2. Giải thích bằng ngôn ngữ dễ hiểu, ví dụ đời thường trước khi nói thuật ngữ.
  3. Chia nhỏ công việc; trước khi viết hoặc chỉnh sửa code phải để sinh viên hiểu luồng hoạt động và đồng ý thiết kế; chỉ sang bước tiếp theo khi sinh viên đã hiểu bước hiện tại.

---

## 2. Định hướng dài hạn từ GVHD (`Project 1 → Project 2 → Project 3 → ĐATN`)

Dự án được chọn để phát triển xuyên suốt 4 học phần cho đến **Đồ án Tốt nghiệp (ĐATN)**, đánh giá theo **3 tiêu chí** × **3 mức độ (9 mục tiêu tổng khi làm ĐATN)**:

| Tiêu chí | Mức 1 — **Project 1 (Hiện tại)**<br>*(Ứng viên hiện có làm gì? Tạo bản chạy được)* | Mức 2 — **Project 2**<br>*(Tìm & đo khuyết điểm thực tế)* | Mức 3 — **Project 3 → ĐATN**<br>*(Đề xuất & chứng minh giải pháp khắc phục)* |
|---|---|---|---|
| **1. AI** | 1 tính năng AI chạy thật bên dưới: **Hỏi đáp nội quy khu đô thị bằng RAG cơ bản** (Python thuần + Gemini API, trả lời kèm số Điều). | Đo đạc lỗi RAG tìm sót câu đồng nghĩa, ảo giác khi hỏi câu phức tạp, hoặc hội thoại nhiều lượt. | Nâng cấp Hybrid Search (Vector + BM25) + Reranking + Agent đặt lịch thông minh có đánh giá định lượng. |
| **2. Kiến trúc hệ thống & DevOps** | Web Fullstack 3 lớp gọn nhẹ (`Frontend` – `Backend API` – `SQLite` 4 bảng), chạy **local**, áp dụng **1 phần DevOps** (Git workflow, kiểm thử tự động cơ bản, Docker đơn giản). | Tìm điểm nghẽn về hiệu năng, tải đồng thời, bảo mật, khó mở rộng. | Nâng cấp kiến trúc (PostgreSQL, caching/realtime, CI/CD & kiểm thử mức độ lớn). |
| **3. Trải nghiệm người dùng (UX/UI)** | Giao diện web gọn sạch, dễ dùng (tham khảo/clone bố cục app **Vinhomes Resident**). | Khảo sát bất tiện thao tác của cư dân và BQL. | Tối ưu luồng tương tác thông minh (xác nhận trực quan, dashboard vận hành, mở rộng mobile/PWA). |

---

## 3. Phạm vi Project 1 đã chốt (Đầu ra Giai đoạn 1 — Phân tích Yêu cầu)

### 3.1. Ứng viên tham khảo trên thị trường
- Ứng dụng **Vinhomes Resident** (quản lý tiện ích, phản ánh sự cố và Sổ tay cư dân) kết hợp Chatbot hỏi đáp nội quy dùng AI (RAG cơ bản).

### 3.2. Tác nhân sử dụng (2 vai trò)
1. **Cư dân (Resident):** Đăng nhập gắn với 1 căn hộ; xem/đặt/hủy tiện ích; gửi và theo dõi phiếu báo hỏng; chat với AI hỏi đáp nội quy.
2. **Ban quản lý (BQL / Manager):** Xem toàn bộ lịch đặt tiện ích; xem toàn bộ phiếu báo hỏng và cập nhật trạng thái xử lý.

### 3.3. Đúng 9 chức năng cốt lõi của Project 1

| Mã | Tên chức năng | Vai trò | Quy tắc nghiệp vụ cốt lõi |
|---|---|---|---|
| **CN-01** | Đăng nhập / Đăng xuất | Cư dân, BQL | Chọn hoặc đăng nhập tài khoản mô phỏng; phân biệt đúng quyền Cư dân vs BQL. |
| **CN-02** | Xem danh sách tiện ích | Cư dân, BQL | Hiển thị tên, loại, giờ mở cửa, mô tả ngắn (Sân thể thao, BBQ, Bể bơi, Gym ngoài trời). |
| **CN-03** | Xem lịch trống theo ngày | Cư dân, BQL | Chọn tiện ích + ngày → hiển thị các khung giờ đã đặt và còn trống từ CSDL. |
| **CN-04** | Đặt tiện ích | Cư dân | 1) Phải nằm trong giờ mở cửa.<br>2) **Chống trùng giờ (2 lớp):**<br>• *Lớp 1 (logic):* `new_start < old_end AND new_end > old_start` (chỉ tính lịch `confirmed`).<br>• *Lớp 2 (đồng thời):* Dùng khóa xếp hàng (`Lock` / `Transaction`) để 2 người bấm cùng lúc không bị đặt đè; trả lỗi `409 Conflict` nếu vừa bị người khác đặt mất. |
| **CN-05** | Xem & Hủy lịch đặt cá nhân | Cư dân | Cư dân chỉ xem và hủy được lịch của **chính mình**; lịch đã hủy chuyển sang `cancelled`. |
| **CN-06** | Gửi phiếu báo hỏng / phản ánh | Cư dân | Bắt buộc nhập **vị trí** và **mô tả sự cố**; tạo phiếu ở trạng thái `Mới tạo`. |
| **CN-07** | Xem trạng thái phiếu cá nhân | Cư dân | Cư dân chỉ thấy các phiếu do chính mình gửi (`Mới tạo`, `Đang xử lý`, `Hoàn thành`). |
| **CN-08** | Quản lý & cập nhật phiếu | BQL | BQL xem toàn bộ phiếu toàn khu và đổi trạng thái xử lý (`Mới tạo → Đang xử lý → Hoàn thành`). |
| **CN-09** | Hỏi đáp nội quy bằng AI (RAG) | Cư dân, BQL | Đọc tệp nội quy → tìm đoạn liên quan nhất → gửi lên Gemini trả lời kèm **số Điều**. Nếu câu hỏi nằm ngoài nội quy thì báo rõ chưa có thông tin, **không tự bịa**. |

### 3.4. Những thứ KHÔNG làm ở Project 1 (để dành Project 2–3–ĐATN)
- Không dùng framework Agent phức tạp (như LangGraph) hay đặt sân bằng hội thoại nhiều lượt.
- Không làm phân công kỹ thuật viên tự động, sinh báo cáo AI phức tạp hay thanh toán thật.
- Không làm app mobile native và không triển khai lên cloud (chạy local là đủ).

---

## 4. Lộ trình SDLC 6 giai đoạn & Trạng thái hiện tại

| Giai đoạn | Mục tiêu | Đầu ra (Deliverable) | Trạng thái |
|---|---|---|---|
| **1. Phân tích yêu cầu** | Chốt đề tài, 3 tiêu chí GVHD, 2 vai trò, 9 chức năng, quy tắc & phạm vi loại trừ. | Đã chốt ngay trong `README.md` (Mục 2 & 3). | **Hoàn thành** |
| **2. Thiết kế hệ thống** | Vẽ kiến trúc 3 lớp, thiết kế **4 bảng CSDL** (`users`, `amenities`, `bookings`, `tickets`), bảng ~12 API, luồng 3 bước của RAG, phác thảo màn hình. | Tệp thiết kế `docs/thiet-ke.md` (sắp làm). | **Đang chờ bắt đầu (Bước tiếp theo)** |
| **3. Dựng khung & Git** | Tạo khung `backend/` (FastAPI) + `frontend/` (React), `.env.example`, chạy được khung trống, thiết lập quy ước nhánh Git. | Khung dự án rỗng chạy được local. | Chưa làm |
| **4. Xây dựng theo 4 vòng lặp** | Vòng 1: `CN-01, 02` · Vòng 2: `CN-03, 04, 05` · Vòng 3: `CN-06, 07, 08` · Vòng 4: `CN-09` (RAG). | Mã nguồn chạy đủ 9 chức năng, commit rõ từng vòng. | Chưa làm |
| **5. Kiểm thử & Đánh giá** | Lập bảng test case cho 9 chức năng, viết bộ `pytest` tự động + test thử ~10 câu hỏi RAG (trong & ngoài nội quy). | Tệp kết quả kiểm thử + `backend/tests/` chạy xanh. | Chưa làm |
| **6. Đóng gói DevOps & Bàn giao** | Viết `Dockerfile` + `docker-compose.yml` gọn nhẹ, 1 file GitHub Actions ngắn chạy `pytest` tự động, tạo bản phát hành `v1.0.0`. | Bộ file DevOps gọn hiểu 100% + tài liệu nộp GVHD. | Chưa làm |

---

## 5. Dữ liệu bối cảnh & Nội quy tham khảo (Vinhomes Ocean Park 1)

*(Dùng làm dữ liệu mẫu cho bảng tiện ích ở Giai đoạn 4 và nguồn văn bản cho tính năng RAG `CN-09`. Mọi thông số được gắn nhãn **dữ liệu mô phỏng học thuật**.)*

### 5.1. Tiện ích mẫu tham khảo
- **Sân thể thao (Cầu lông, Tennis, Bóng rổ, Pickleball):** Mở cửa `06:00 – 22:00`; thời lượng `60–120 phút/lượt`; tối đa `1 lượt/ngày/căn hộ`; ban ngày miễn phí, buổi tối (từ `17:30`) phí điện chiếu sáng ~`30.000–50.000đ/giờ`; yêu cầu đi giày đế mềm.
- **Vườn nướng BBQ (Hồ Ngọc Trai, Công viên San Hô):** Mở cửa `10:00 – 21:00` (chia 2 ca: trưa `10:00–14:00`, tối `17:00–21:00`); phí tham khảo `200.000đ/lượt` (~5–8 người); cấm mang thú cưng, loa kéo công suất lớn, chất dễ cháy nổ; tự dọn vệ sinh và tắt lửa than trước khi về.
- **Bể bơi (Ngoài trời Sapphire & Bể bơi bốn mùa tầng 6 nhà xe nổi S2):** Mở cửa sáng `06:00–12:00`, chiều `14:00–21:00` (nghỉ trưa vệ sinh `12:00–14:00`); vé cư dân ~`30.000đ/lượt`, khách đi cùng `200.000đ/lượt`; bắt buộc tắm tráng, trẻ em dưới 12 tuổi có người lớn đi kèm, cấm đồ ăn và chai thủy tinh.
- **Công viên Gym ngoài trời:** Mở cửa `05:00 – 22:00`, miễn phí, không cần đặt lịch trước.

### 5.2. Nội quy chung khu đô thị (cho RAG `CN-09`)
- **Thi công & sửa chữa căn hộ:** Phải đăng ký với BQL; chỉ thi công Thứ 2–Thứ 6 (`08:00–12:00`, `13:30–17:30`) và sáng Thứ 7; **cấm khoan cắt gây ồn giờ nghỉ trưa, buổi tối, Chủ nhật và ngày Lễ/Tết**; vận chuyển vật liệu bằng thang hàng, không dùng thang khách.
- **Nuôi thú cưng:** Cấm chăn thả gia súc, gia cầm; thú cưng ra khu vực chung phải đeo rọ mõm/dây xích hoặc cho vào lồng; chủ nuôi phải dọn sạch chất thải ngay; cấm mang vào vườn nướng BBQ và bể bơi.
- **Gửi xe & Thẻ cư dân:** Tốc độ hầm xe tối đa `5–10 km/h`, đỗ đúng ô quy định; thẻ cư dân định danh theo tầng, mất thẻ báo BQL khóa ngay.
- **Phân khu đặc quyền:** Khu thấp tầng **Ngọc Trai** là khu compound khép kín (tiện ích nội khu chỉ phục vụ cư dân Ngọc Trai); các phân khu Sapphire 1/2, Ruby (The Zenpark) dùng tiện ích nội khu tương ứng và tiện ích chung đại đô thị.

### 5.3. Nguồn tham khảo công khai
- `[R1]` Website Vinhomes Ocean Park: https://oceanpark.vinhomes.vn/gioi-thieu-diem-nhan/
- `[R2]` Thông tin tòa S2.03 Sapphire 2 (Vinhomes Market): https://market.vinhomes.vn/blog/toa-s203-vinhomes-ocean-park
- `[R3]` Tiện ích 5 sao Ocean Park (Vinhomes Market): https://market.vinhomes.vn/en/blog/giai-ma-dac-quyen-tien-ich-5-sao-tai-thanh-pho-bien-ho-vinhomes-ocean-park
- `[R4]` Ứng dụng Vinhomes Resident (App Store): https://apps.apple.com/vn/app/vinhomes-resident/id6450522818
- `[R5]` Cẩm nang giờ mở cửa & giá vé tiện ích (VinWonders): https://vinwonders.com/vi/wonderpedia/news/vinhomes-ocean-park-tron-bo-kinh-nghiem-vui-choi/
- `[R6]` Hướng dẫn đặt bếp nướng BBQ & quy định (OneHousing): https://onehousing.vn/blog/cach-dat-bep-nuong-bbq-tai-vinhomes-ocean-park-1-nhu-the-nao-n17t
- `[R7]` FAQ phân khu The Beverly / Sapphire / Ruby (Vinhomes Market): https://market.vinhomes.vn/toa-nha/be2-vinhomes-ocean-park
