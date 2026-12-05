# Thiết kế Kiến trúc Hệ thống

## 1. Chiến lược thiết kế & Công nghệ lựa chọn

### 1.1. Chiến lược thiết kế

Phát triển riêng kết hợp tích hợp dịch vụ API bên ngoài:

- **Phát triển riêng cho toàn bộ hệ thống lõi:** Tự xây dựng giao diện Web, máy chủ xử lý nghiệp vụ (Backend API), cơ sở dữ liệu quan hệ, cơ chế chống đặt trùng lịch và bộ truy xuất nội quy + kiểm soát đầu vào.

-  Tích hợp **Google Gemini API**

### 1.2. Công nghệ lựa chọn (Tech Stack)

| Thành phần | Công nghệ lựa chọn |
|---|---|
| **Frontend** | React + Vite + TailwindCSS |
| **Backend** | Python 3.11+ & FastAPI + Pydantic |
| **Cơ sở dữ liệu** | SQLite |
| **Lưu trữ tệp** | Hệ thống tệp cục bộ (`uploads/tickets/`, `data/regulations.md`) |
| **AI / RAG** | Python + Google GenAI SDK | 
| **Kiểm thử & DevOps** | Pytest, Docker / Docker Compose, Git & GitHub Actions |

## 2. Các yêu cầu phi chức năng (Non-Functional Requirements)

| Nhóm yêu cầu | Mã | Mô tả yêu cầu cụ thể | Giải pháp kiến trúc đáp ứng |
|---|---|---|---|
| **Hiệu năng** | NFR-01 | API nghiệp vụ thông thường phản hồi `< 500 ms` (local); luồng hỏi đáp AI (`UC-11`) phản hồi `≤ 10 giây`, không treo giao diện khi dịch vụ ngoài chậm. | Đánh chỉ mục (index) các cột hay truy vấn (`amenity_id`, `start_at`, `status`, `user_id`); đặt `timeout = 10s` cho Gemini API và kích hoạt **fallback** trả trực tiếp điều khoản nội quy liên quan khi lỗi/timeout. |
| **Bảo mật** | NFR-02 | Bảo vệ mật khẩu & phiên đăng nhập; phân quyền chặt giữa `Cư dân` và `BQL`; chặn truy cập trái phép phân khu/tài khoản khác; chống tải tệp độc hại và chống Prompt Injection ở `UC-11`. | Băm mật khẩu (`bcrypt`), xác thực JWT (`Bearer Token`), kiểm tra vai trò/quyền sở hữu/phân khu tại Backend (`401`/`403`); kiểm tra định dạng, dung lượng và đổi tên tệp upload sang UUID; áp dụng **AI Guardrail 3 lớp** (lọc đầu vào, cô lập dữ liệu trong prompt, kiểm tra trích dẫn `[Đ.x]` đầu ra). |
| **Truy vết hoạt động** | NFR-03 | Lưu lịch sử các thao tác quan trọng (lịch đặt/phiếu đã hủy, lịch sử cập nhật trạng thái, truy vấn AI bị chặn) để phục vụ đối soát. | Lưu `created_at` / `updated_at` trên các bảng nghiệp vụ; áp dụng **hủy mềm** (`status = cancelled`, không xóa bản ghi); ghi log lỗi hệ thống, xung đột đặt lịch và cảnh báo guardrail. |
| **Toàn vẹn & Đồng thời** | NFR-04 | Không cho phép 2 cư dân đặt trùng khung giờ tiện ích; không để BQL cập nhật đè lên phiếu cư dân vừa hủy; đảm bảo ràng buộc khóa ngoại và luồng trạng thái hợp lệ. | Bật `PRAGMA foreign_keys = ON` trên SQLite; kiểm tra giao nhau thời gian (`new_start < old_end AND new_end > old_start`) kết hợp giao dịch khóa loại trừ (`BEGIN IMMEDIATE` + Lock) trả `409 Conflict` khi xung đột; kiểm tra chặt luồng trạng thái 1 chiều (`new → in_progress → done`). |
| **Pháp lý & Riêng tư** | NFR-05 | Dữ liệu mô phỏng phục vụ học thuật; không lộ khóa API/bí mật lên Git và không gửi thông tin cá nhân cư dân sang dịch vụ AI bên ngoài. | Lưu `GEMINI_API_KEY`, `JWT_SECRET` trong `.env` (nằm trong `.gitignore`), chỉ đưa `.env.example` lên repo; chỉ gửi câu hỏi và đoạn nội quy liên quan sang Gemini API. |
| **Khả năng mở rộng** | NFR-06 | Dễ nâng cấp ở các học phần sau (`Project 2 → 3 → ĐATN`): chuyển SQLite → PostgreSQL và nâng BM25 → Hybrid Vector Search. | Tách tầng nghiệp vụ (`Services`) khỏi tầng truy cập dữ liệu (`DAO`); đóng gói quy trình RAG sau giao diện thống nhất (`RAGService` – mẫu Facade). |

---

## 3. Kiến trúc tổng thể & Mô-đun hóa hệ thống

### 3.1. Mô hình kiến trúc 3-dãy (3-Tier Architecture)

Hệ thống áp dụng kiến trúc **Máy khách – Máy chủ 3-dãy** kết hợp tích hợp dịch vụ ngoài:

- **Dãy trình diễn (Presentation Tier):** Ứng dụng Web SPA xây dựng bằng React chạy trên trình duyệt của Cư dân và Ban quản lý; đảm nhận hiển thị giao diện, kiểm tra hợp lệ cơ bản phía khách và gọi REST API (JSON / FormData).
- **Dãy ứng dụng (Application Tier):** Máy chủ Backend FastAPI chạy trên Python; tổ chức theo mô hình phân tầng (`Routers` tiếp nhận & điều hướng → `Services` xử lý luật nghiệp vụ → `DAO` truy cập dữ liệu), đồng thời gọi ra **Google Gemini API** qua HTTPS cho `UC-11`.
- **Dãy dữ liệu (Data Tier):** Lưu trữ cố định cục bộ gồm CSDL quan hệ **SQLite** (`app.db`, 7 bảng chuẩn hóa 3NF) và hệ thống tệp cục bộ (`uploads/tickets/` chứa ảnh/video đính kèm, `data/regulations.md` chứa văn bản nội quy).

### 3.2. Phân chia mô-đun nghiệp vụ (Modular Monolith)

Ở mức Mức 1 (Project 1), Backend được triển khai theo kiến trúc **Nguyên khối mô-đun hóa (Modular Monolith)** — gom các thành phần có bậc liên kết cao thành 4 mô-đun nghiệp vụ độc lập để dễ bảo trì và kiểm thử:

| Mô-đun | Ca sử dụng phụ trách | Trách nhiệm chính |
|---|---|---|
| `Auth` | UC-01 | Xác thực đăng nhập/đăng xuất (JWT + `bcrypt`), trả danh sách căn hộ theo quan hệ `N–N`, quản lý ngữ cảnh căn hộ đang thao tác và kiểm tra phân quyền vai trò (`resident` / `manager`). |
| `Booking` | UC-02, UC-03, UC-04, UC-05 | Lọc tiện ích theo phân khu của căn hộ, sinh khung giờ Timeline theo ngày, tính phí dự kiến, đặt lịch có khóa chống trùng giờ (`409 Conflict`) và hủy lịch trước giờ bắt đầu. |
| `Ticket` | UC-06, UC-07, UC-08, UC-09, UC-10 | Tiếp nhận phiếu phản ánh & kiểm tra tệp ảnh/video đính kèm (tối đa 10 tệp, đổi tên UUID), cho cư dân xem/hủy khi ở trạng thái `new`, cho BQL lọc toàn khu và chuyển trạng thái `new → in_progress → done`. |
| `AI_RAG` | UC-11 | Thực hiện quy trình hỏi đáp nội quy: lọc Prompt Injection (lớp 1), truy xuất điều khoản từ `regulations.md` bằng BM25, tạo prompt cô lập & gọi Gemini API kèm trích dẫn `[Đ.x]`, kiểm tra đầu ra và fallback khi lỗi. |

---

## 4. Sơ đồ Gói (Package Diagram)

![Sơ đồ Gói](./diagrams/01-package.drawio.png)

**Giải thích tổ chức gói và chiều phụ thuộc:**
- Các gói được phân tầng với **chiều phụ thuộc một chiều từ trên xuống dưới** (không phụ thuộc vòng tròn):
  - `Tương tác người-máy (Frontend)` phụ thuộc vào `Điều khiển API (Routers)` qua HTTP/REST.
  - `Điều khiển API (Routers)` phụ thuộc vào `Lĩnh vực nghiệp vụ (Services)` (`<<import>>`) để ủy thác toàn bộ xử lý nghiệp vụ.
  - `Lĩnh vực nghiệp vụ (Services)` gồm 4 gói con (`Auth`, `Booking`, `Ticket`, `AI_RAG`), chỉ đọc/ghi dữ liệu qua `Quản lý dữ liệu (DAO)` (`<<access>>`); riêng `AI_RAG` phụ thuộc thêm vào `Tích hợp dịch vụ ngoài (Gemini Client)`.
  - Các tầng Backend cùng sử dụng `Nền tảng (Platform & Schemas)` gồm cấu hình (`Config`), bảo mật (`JWT / bcrypt`) và khuôn dữ liệu (`Pydantic Schemas`).

---

## 5. Sơ đồ Thành phần (Component Diagram — UML 2.x)

![Sơ đồ Thành phần](./diagrams/02-component.drawio.png)

**Mô tả các thành phần và giao diện chính:**
- **Nhóm `<<giao diện>>` (Frontend):** Gồm `Giao diện Cư dân` và `Giao diện Ban quản lý`, sử dụng các giao diện REST API do tầng dịch vụ cung cấp.
- **Nhóm `<<dịch vụ>>` (Backend Services):** Gồm 4 thành phần `Xác thực & Căn hộ`, `Tiện ích & Đặt lịch`, `Phiếu phản ánh`, `Hỏi đáp AI (RAG)`; mỗi thành phần cung cấp giao diện tương ứng (`Auth API`, `Booking API`, `Ticket API`, `AI Chat API`).
- **Nhóm `<<dữ liệu>>` & `<<dịch vụ ngoài>>`:**
  - `Tầng truy cập CSDL (DAO)` cung cấp `Data API` cho các dịch vụ nghiệp vụ và kết nối `CSDL SQLite` qua giao diện `SQL`.
  - `Kho tệp cục bộ` cung cấp `File I/O` cho `Phiếu phản ánh` (lưu ảnh/video) và `Hỏi đáp AI (RAG)` (đọc tệp nội quy).
  - `Google Gemini API` cung cấp giao diện `HTTPS GenAI` cho `Hỏi đáp AI (RAG)`.

---

## 6. Sơ đồ Triển khai (Deployment Diagram)

![Sơ đồ Triển khai](./diagrams/03-deployment.drawio.png)

**Mô tả các nút triển khai và giao thức kết nối:**
- **Máy khách (`Trình duyệt Web`):** Chạy `Giao diện Web React (SPA)` tại `http://localhost:5173`, kết nối Máy chủ ứng dụng qua **`HTTP / REST JSON`**.
- **Máy chủ ứng dụng (`Local / Docker` — môi trường `Python 3.11 + FastAPI/Uvicorn`):** Chạy tại cổng `8000`, triển khai thành phẩm `Backend API (app/)` và `Mô-đun RAG & Guardrails`.
- **Lưu trữ cục bộ (`SQLite & Hệ thống tệp`):** Lưu trữ `app.db` (7 bảng), `uploads/tickets/` và `data/regulations.md`, kết nối nội bộ qua **`SQL / File I/O`**.
- **Máy chủ dịch vụ `Google Gemini API`:** Dịch vụ ngoài được gọi qua giao thức **`HTTPS`** (chỉ dùng cho `UC-11` sau khi qua lớp Guardrail và truy xuất BM25).

---

## 7. Cấu trúc thư mục mã nguồn dự kiến

```text
Project_1/
├── docs/
│   ├── 01-phantich/            # Đặc tả UC-01..UC-11, sơ đồ Use Case & State Machine
│   ├── 02-thietke/             # Kiến trúc, CSDL 7 bảng, Lớp & AI RAG, API Contract, UI
│   └── 03-kiemthu/             # Kế hoạch kiểm thử, Test Cases & đánh giá RAG
├── backend/
│   ├── app/
│   │   ├── main.py             # Khởi chạy FastAPI, CORS & mount static uploads
│   │   ├── config.py           # Nạp biến môi trường từ .env (Singleton Config)
│   │   ├── database.py         # Kết nối SQLite, PRAGMA foreign_keys & khởi tạo 7 bảng
│   │   ├── seed.py             # Dữ liệu mẫu Vinhomes Ocean Park 1
│   │   ├── security.py         # Mã hóa bcrypt & sinh/xác thực JWT
│   │   ├── schemas/            # Pydantic DTO đầu vào / đầu ra API
│   │   ├── routers/            # auth.py, amenities.py, bookings.py, tickets.py, ai.py
│   │   ├── services/           # auth_service.py, booking_service.py, ticket_service.py, rag_service.py
│   │   ├── dao/                # user_dao.py, amenity_dao.py, booking_dao.py, ticket_dao.py
│   │   └── ai/                 # guardrail.py, retriever.py (BM25), gemini_client.py
│   ├── data/
│   │   └── regulations.md      # Văn bản nội quy khu đô thị đánh mã Đ.1 .. Đ.n
│   ├── uploads/
│   │   └── tickets/            # Ảnh/video đính kèm theo UUID (không commit lên Git)
│   ├── tests/                  # Kiểm thử tự động pytest theo từng UC & bộ test Prompt Injection
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── api/                # Cấu hình fetch/axios kèm Bearer Token
│   │   ├── context/            # AuthContext (user, role, apartments[], current_apartment_id)
│   │   ├── components/         # Navbar, ApartmentSwitcher, DayTimeline, BookingModal, TicketCard, ChatWidget
│   │   └── pages/              # LoginPage, AmenitiesPage, MyBookingsPage, MyTicketsPage, ManagerTicketsPage, RegulationsChatPage
│   ├── package.json
│   └── Dockerfile
├── .env.example
└── docker-compose.yml
```
