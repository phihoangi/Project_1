# Kế hoạch triển khai: AI Agent hỗ trợ cư dân Ocean Park 1

> Dựa trên: [README.md](file:///c:/Users/Admin/Documents/Tài%20liệu%20đại%20học/Năm%20ba/2026.1/Project_1/README.md), [01-phan-tich-he-thong.md](file:///c:/Users/Admin/Documents/Tài%20liệu%20đại%20học/Năm%20ba/2026.1/Project_1/docs/01-phan-tich-he-thong.md), [02-thiet-ke-uml.md](file:///c:/Users/Admin/Documents/Tài%20liệu%20đại%20học/Năm%20ba/2026.1/Project_1/docs/02-thiet-ke-uml.md), [04-tong-hop-noi-quy-va-nguon-tham-khao.md](file:///c:/Users/Admin/Documents/Tài%20liệu%20đại%20học/Năm%20ba/2026.1/Project_1/docs/04-tong-hop-noi-quy-va-nguon-tham-khao.md)
> Phạm vi: FR-01 → FR-14, UC-01 → UC-10, 11 công cụ Agent, NFR-01 → NFR-05.

---

## 1. Chốt công nghệ (đề xuất)

| Tầng | Lựa chọn | Lý do |
|---|---|---|
| LLM | Gemini API (`gemini-2.5-flash`, cấu hình qua `.env`) | Đúng đặc tả, hỗ trợ function calling, có free tier |
| Điều phối Agent | **LangGraph** + `langchain-google-genai` | `interrupt()` + checkpointer giải quyết gọn Human-in-the-loop |
| Backend | **Python FastAPI** + SQLAlchemy 2 + Pydantic v2 | Cùng ngôn ngữ với LangGraph, tự sinh Swagger |
| CSDL | **SQLite** (bản demo) — code tương thích PostgreSQL | Không cần cài đặt; đổi `DATABASE_URL` là chạy Postgres |
| RAG | BM25 (`rank-bm25`) trên `regulations.md` chunk theo Điều/Mục, chuẩn hóa bỏ dấu tiếng Việt | "Lightweight RAG" đúng phạm vi 4 tuần; có điểm mở rộng sang embedding |
| Frontend | **React + Vite + TypeScript**, TailwindCSS, React Router, TanStack Query | Nhẹ hơn Next.js, không cần SSR |
| Auth | Đăng nhập tài khoản mô phỏng → JWT (`user_id`, `role`) | Đáp ứng FR-01/FR-02, không phụ thuộc Supabase |
| Test | `pytest` (service + API), script đánh giá kịch bản Agent | Phục vụ mục 14 README |

> [!WARNING]
> README đang lẫn **DeepSeek** (mục 8, 13) và **Gemini** (mục 1, 9). Kế hoạch này dùng Gemini, nhưng lớp `llm.py` sẽ tách riêng để đổi provider dễ dàng. Nên sửa lại README cho thống nhất.

> [!NOTE]
> Máy hiện có Python 3.14 và `pip.exe` bị chặn bởi Application Control → sẽ dùng `python -m pip` trong virtualenv. Nếu thư viện nào chưa hỗ trợ 3.14, sẽ cần cài Python 3.12.

---

## 2. Kiến trúc tổng thể

```mermaid
flowchart LR
    U["Cư dân / BQL"] --> FE["React SPA"]
    FE -->|"REST + JWT"| API["FastAPI routers"]
    API --> SVC["Services: Amenity, Booking, Ticket, Report, Knowledge"]
    API --> AG["LangGraph Agent"]
    AG -->|"tool calls (user ctx từ JWT)"| SVC
    AG --> LLM["Gemini API"]
    SVC --> DB[("SQLite / Postgres")]
    SVC --> KB["regulations.md + BM25 index"]
    AG --> CP[("Checkpointer: lịch sử hội thoại + pending action")]
```

**Nguyên tắc cốt lõi (map với NFR):**
1. **Service là nguồn sự thật duy nhất** — cả REST API (UI) và Agent tools đều gọi cùng một service, nên mọi kiểm tra quyền/xung đột chỉ viết một lần (NFR-03).
2. **User context không bao giờ là tham số của LLM** — tool đọc `user_id/role/apartment_id` từ `RunnableConfig["configurable"]`, do server điền từ JWT (FR-02).
3. **Tool theo vai trò** — cư dân chỉ được bind các tool cư dân; BQL được bind tool BQL. Service vẫn kiểm tra lại role (phòng thủ 2 lớp).
4. **Human-in-the-loop bằng `interrupt()`** — tool ghi (`create_booking`, `cancel_booking`, `create_ticket`) gọi `interrupt(payload)` trước khi ghi; UI hiển thị thẻ xác nhận; chỉ khi người dùng bấm *Xác nhận* (hoặc gõ "đồng ý") graph mới resume và service mới ghi DB (NFR-02).
5. **Groundedness** — system prompt cấm bịa; báo cáo chỉ được viết từ JSON của `get_operational_statistics`; RAG trả lời kèm mã điều khoản (NFR-01).

### Luồng xác nhận (Human-in-the-loop)

```mermaid
sequenceDiagram
    participant FE as React
    participant API as /api/chat
    participant G as LangGraph
    participant S as BookingService
    FE->>API: message "Đặt sân cầu lông 2 19h mai"
    API->>G: invoke(thread_id, config{user})
    G->>S: check_availability (read-only)
    G->>G: create_booking → interrupt(summary)
    API-->>FE: {reply, pending_action{id, type, summary}}
    FE->>API: POST /api/chat/confirm {approved: true}
    API->>G: Command(resume=approved)
    G->>S: create_booking (transaction + recheck)
    S-->>G: BK-0102 / lỗi xung đột
    API-->>FE: {reply: "Đặt thành công BK-0102"}
```

---

## 3. Cấu trúc thư mục

```text
Project_1/
├── backend/
│   ├── app/
│   │   ├── main.py                 # FastAPI app, CORS, router include
│   │   ├── config.py               # pydantic-settings, đọc .env
│   │   ├── db.py                   # engine, SessionLocal, Base
│   │   ├── security.py             # JWT, get_current_user, require_role
│   │   ├── models/                 # SQLAlchemy: user, apartment, amenity, resource,
│   │   │                           #   booking, ticket, technician, assignment, report, conversation
│   │   ├── schemas/                # Pydantic request/response
│   │   ├── services/
│   │   │   ├── amenity_service.py
│   │   │   ├── booking_service.py  # rules + transaction chống trùng lịch
│   │   │   ├── ticket_service.py   # + classify_ticket (rule-based)
│   │   │   ├── report_service.py
│   │   │   └── knowledge_service.py
│   │   ├── agent/
│   │   │   ├── llm.py              # factory Gemini (đổi provider tại đây)
│   │   │   ├── prompts.py          # system prompt cư dân / BQL
│   │   │   ├── tools.py            # 11 tool + wrapper interrupt
│   │   │   └── graph.py            # StateGraph, checkpointer
│   │   ├── api/                    # auth, chat, amenities, bookings, tickets,
│   │   │                           #   technicians, reports, admin
│   │   └── seed/seed.py            # dữ liệu mẫu (gắn nhãn "mô phỏng")
│   ├── knowledge/regulations.md    # sổ tay nội quy mô phỏng (từ docs/04)
│   ├── tests/                      # pytest
│   ├── eval/                       # scenarios.yaml + run_eval.py
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   └── src/
│       ├── api/                    # axios client + hooks
│       ├── components/             # ChatWindow, ConfirmCard, BookingTable, TicketCard...
│       ├── pages/resident/         # Chat, MyBookings, MyTickets, Amenities
│       ├── pages/manager/          # Dashboard, Bookings, Tickets, Reports, Chat
│       └── pages/Login.tsx
├── docs/ ...
└── README.md
```

---

## 4. Mô hình dữ liệu (chi tiết hóa từ Class Diagram)

| Bảng | Cột chính | Ghi chú thay đổi so với UML |
|---|---|---|
| `apartments` | id, code (`S2.03-1205`), building, zone (`sapphire`, `ruby`, `ngoc_trai`, …) | |
| `users` | id, full_name, email, password_hash, role (`resident`/`manager`), apartment_id? | thêm `password_hash` (mật khẩu demo chung) |
| `amenities` | id, code, name, category (`court`, `bbq`, `pool`, `gym`), open_time, close_time, requires_booking, min/max_duration_min, advance_days_min/max, max_per_day_per_apartment, slot_mode (`free`/`shift`), shifts (JSON), allowed_zones (JSON), fee_note, rules | mở rộng để cấu hình quy tắc thay vì hard-code |
| `resources` | id, amenity_id, name, capacity, location_detail, status (`active`/`maintenance`) | |
| `bookings` | id, code (`BK-0001`), resident_id, apartment_id, resource_id, **start_at, end_at** (datetime), participants, status (`confirmed`/`cancelled`), created_at, cancelled_at | dùng `start_at/end_at` thay cho `date + time string` để truy vấn overlap đơn giản |
| `tickets` | id, code (`TK-0001`), resident_id, category, description, location, priority, suggested_category, suggested_priority, status, created_at, updated_at | lưu cả nhãn AI gợi ý và nhãn BQL chốt → phục vụ đánh giá phân loại |
| `ticket_status_history` | ticket_id, from_status, to_status, changed_by, note, changed_at | phục vụ báo cáo và timeline |
| `technicians` | id, full_name, specialty (`electric`, `plumbing`, `cleaning`, `security`, `landscape`), is_available | |
| `ticket_assignments` | id, ticket_id, technician_id, assigned_by, assigned_at, note | |
| `reports` | id, period_start, period_end, stats_json, draft_markdown, final_markdown, status (`draft`/`approved`), created_by | **mới** — để BQL sửa/duyệt (FR-13) |
| `conversation_logs` | id, user_id, thread_id, role, content, tool_name?, created_at | |

**Trạng thái phiếu:** `new → acknowledged → in_progress → done → closed` (hiển thị: mới tạo / đã tiếp nhận / đang xử lý / hoàn thành / đã đóng). Chuyển trạng thái được kiểm tra bằng bảng transition hợp lệ.

---

## 5. Quy tắc nghiệp vụ (BookingService)

Lấy từ bảng 2.1 & 2.2 của [docs/04](file:///c:/Users/Admin/Documents/Tài%20liệu%20đại%20học/Năm%20ba/2026.1/Project_1/docs/04-tong-hop-noi-quy-va-nguon-tham-khao.md), gắn nhãn *quy tắc mô phỏng*:

| Mã | Quy tắc | Áp dụng |
|---|---|---|
| R-01 | Không trùng lịch trên cùng `resource` (overlap: `start < other.end AND end > other.start`) | Tất cả |
| R-02 | Nằm trọn trong giờ mở cửa | Tất cả |
| R-03 | Thời lượng 60–120 phút, bội số 30 phút | Sân thể thao |
| R-04 | BBQ đặt theo ca cố định 10:00–14:00 / 17:00–21:00; số người 1–8 | BBQ |
| R-05 | Đặt trước: sân 0–3 ngày, BBQ 1–7 ngày; không đặt quá khứ | Tất cả |
| R-06 | Tối đa 1 lượt/ngày/căn hộ cho mỗi loại tiện ích | Sân, BBQ |
| R-07 | Phân khu: tài nguyên `ngoc_trai` chỉ cho cư dân zone `ngoc_trai` | Theo `allowed_zones` |
| R-08 | Chỉ chủ booking được hủy; chỉ hủy trước giờ bắt đầu | Hủy |
| R-09 | Tiện ích `requires_booking = false` (gym, bể bơi) → chỉ tra cứu | Gym, bể bơi |

**Chống race condition (FR-06, 8a):** `create_booking` mở transaction, khóa dòng `resource` (`SELECT … FOR UPDATE` trên Postgres; `BEGIN IMMEDIATE` trên SQLite), kiểm tra lại R-01→R-07, rồi mới `INSERT`. Lỗi trả về dạng có cấu trúc `{ok:false, error_code:"CONFLICT", alternatives:[…]}` để Agent đề xuất phương án khác.

**Đề xuất thay thế (FR-04):** khi kín, trả về (a) các resource cùng amenity còn trống đúng khung giờ, (b) tối đa 3 khung giờ trống gần nhất trong ngày trên resource yêu cầu.

**Gợi ý phân loại phiếu (FR-09):** hàm `classify_ticket(text)` rule-based (từ khóa: *rò, nước, điện, đèn, cháy, khói, mất trộm, rác, bẩn…*) → `(category, priority, specialty)`; Agent dùng kết quả này làm gợi ý, BQL chốt. Có từ khóa nguy hiểm (*cháy, chập điện, khói, ngập*) → `urgent`.

---

## 6. Agent (LangGraph)

- **Graph:** `agent` node (Gemini bind tools theo role) ⇄ `tools` node (`ToolNode`), lặp tới khi không còn tool call. Checkpointer `SqliteSaver` lưu theo `thread_id` (mỗi phiên chat).
- **System prompt** chèn: ngày giờ hiện tại (Asia/Ho_Chi_Minh, để hiểu "tối mai"), họ tên, căn hộ, phân khu, vai trò; quy tắc: hỏi lại khi thiếu tham số, luôn `check_availability` trước khi đặt, không tự báo số liệu/trạng thái, trích dẫn mã điều khoản khi trả lời nội quy, nói rõ là dữ liệu mô phỏng.
- **Tools:**

| Tool | Role | Ghi | Ghi chú |
|---|---|---|---|
| `search_amenities(query?, category?)` | cả hai | – | |
| `search_regulations(query, top_k=4)` | cả hai | – | trả về `[{section_id, title, content, score}]`; rỗng nếu score thấp |
| `check_availability(amenity, date, start_time?, duration_min?, resource?)` | cả hai | – | thiếu giờ → trả danh sách khung trống trong ngày |
| `create_booking(resource_id, date, start_time, duration_min, participants?)` | cư dân | ✅ interrupt | |
| `cancel_booking(booking_code)` | cư dân | ✅ interrupt | |
| `get_my_bookings(upcoming_only=True)` | cư dân | – | |
| `suggest_ticket_classification(description)` | cả hai | – | rule-based, hỗ trợ FR-09 |
| `create_ticket(category, description, location, priority)` | cư dân | ✅ interrupt | |
| `get_ticket_status(ticket_code?)` | cả hai | – | cư dân chỉ thấy của mình |
| `assign_ticket(ticket_code, technician_id, note?)` | BQL | – | BQL là người ra lệnh trực tiếp |
| `update_ticket_status(ticket_code, status, priority?, note?)` | BQL | – | |
| `get_operational_statistics(start_date, end_date)` | BQL | – | |

- **Xác nhận bằng chữ:** khi graph đang chờ `interrupt` mà người dùng gõ chữ thay vì bấm nút → regex khẳng định (*đồng ý, ok, xác nhận, có, đặt đi…*) ⇒ approve; ngược lại ⇒ reject kèm nội dung để Agent xử lý tiếp (ví dụ "đổi sang 20h").

---

## 7. REST API

| Method & path | Role | Mô tả |
|---|---|---|
| `POST /api/auth/login`, `GET /api/auth/me`, `GET /api/auth/demo-accounts` | – | Đăng nhập/chọn tài khoản mô phỏng |
| `POST /api/chat` `{thread_id?, message}` | cả hai | → `{thread_id, reply, pending_action?, tool_trace[]}` |
| `POST /api/chat/confirm` `{thread_id, approved}` | cả hai | Resume interrupt |
| `GET /api/chat/threads/{id}` | chủ thread | Lịch sử |
| `GET /api/amenities`, `GET /api/amenities/{id}/availability?date=` | cả hai | Tra cứu + lưới lịch |
| `GET /api/bookings/me`, `POST /api/bookings`, `POST /api/bookings/{id}/cancel` | cư dân | Thao tác qua form (song song chat) |
| `GET /api/bookings?date=&amenity=` | BQL | Giám sát toàn khu (UC-07) |
| `GET /api/tickets/me`, `POST /api/tickets` | cư dân | |
| `GET /api/tickets?status=&category=`, `PATCH /api/tickets/{id}`, `POST /api/tickets/{id}/assign` | BQL | UC-08 |
| `GET /api/technicians` | BQL | |
| `GET /api/reports/stats?from=&to=` | BQL | Số liệu thô (FR-12) |
| `POST /api/reports/draft`, `PUT /api/reports/{id}`, `POST /api/reports/{id}/approve`, `GET /api/reports` | BQL | FR-13 |

---

## 8. Giao diện

| Màn hình | Vai trò | Nội dung |
|---|---|---|
| Login | – | Chọn nhanh tài khoản demo (3 cư dân thuộc S1, S2, Ruby + 1 cư dân Ngọc Trai + 1 BQL) |
| Chat (trang chính) | cả hai | Bong bóng hội thoại, chỉ báo "Agent đang xử lý…", **ConfirmCard** (Xác nhận/Hủy), gợi ý câu hỏi nhanh, (tùy chọn) panel "tool trace" để demo minh bạch |
| Tiện ích | cư dân | Danh sách tiện ích + lưới khung giờ trống theo ngày |
| Lịch của tôi / Phiếu của tôi | cư dân | Bảng, nút hủy (có modal xác nhận), timeline trạng thái phiếu |
| Dashboard | BQL | KPI: lượt đặt hôm nay, phiếu mới, phiếu quá hạn; biểu đồ đơn giản (recharts) |
| Lịch đặt toàn khu | BQL | Lọc theo ngày/tiện ích |
| Quản lý phiếu | BQL | Bảng lọc, drawer chi tiết: sửa loại/ưu tiên, chọn KTV, đổi trạng thái |
| Báo cáo | BQL | Chọn khoảng thời gian → bảng số liệu + nút "Tạo nháp bằng AI" → editor markdown → Duyệt |

---

## 9. Dữ liệu mẫu (seed)

- ~12 căn hộ trên 4 phân khu, 10 cư dân, 2 BQL, 6 kỹ thuật viên.
- Tiện ích: Cầu lông (4 sân), Tennis (2), Bóng rổ (2), Bóng chuyền (1), Pickleball (2), BBQ (6 chòi, trong đó 2 chòi Ngọc Trai), Bể bơi ngoài trời, Bể bơi bốn mùa S2, Gym ngoài trời (chỉ tra cứu).
- ~60 booking & ~30 ticket rải trong 3 tuần gần nhất (nhiều trạng thái) để báo cáo có số liệu.
- `regulations.md`: ~25 điều chia 6 chương (thi công, tiếng ồn, thú cưng, gửi xe/thẻ cư dân, khách, tiện ích & hủy lịch) — viết lại từ docs/04, mỗi điều có mã `Đ.x` và nhãn *mô phỏng*.
- Lệnh `python -m app.seed.seed --reset` để khởi tạo lại.

---

## 10. Lộ trình theo tuần & checklist

### Tuần 1 — Nền tảng + Agent tra cứu *(đầu ra: Agent trả lời lịch trống từ dữ liệu mẫu)*
- [x] Khởi tạo repo `backend/` (venv, requirements, cấu hình, `.env.example`, `.gitignore`)
- [x] Models + seed + `regulations.md`
- [x] Auth JWT + tài khoản demo (UC-01)
- [x] `AmenityService`, `KnowledgeService` (BM25) + `check_availability`
- [x] LangGraph agent với 3 tool đọc: `search_amenities`, `check_availability`, `search_regulations`
- [x] `POST /api/chat`; khung frontend (Vite, router, Login, Chat)
- [x] Unit test availability & tìm kiếm nội quy

### Tuần 2 — Đặt / hủy tiện ích hoàn chỉnh *(UC-03, UC-04, UC-07)*
- [x] `BookingService.create/cancel` với R-01→R-09 + transaction
- [x] Cơ chế `interrupt` + `/api/chat/confirm` + `ConfirmCard`
- [x] Đề xuất khung giờ/sân thay thế
- [x] Trang Tiện ích, Lịch của tôi, Lịch đặt toàn khu (BQL)
- [x] Test: hợp lệ, trùng lịch, ngoài giờ, sai quyền, race condition (2 thread đồng thời)

### Tuần 3 — Phiếu, BQL, Báo cáo *(UC-05, 06, 08, 09)*
- [x] `TicketService` + `classify_ticket` + lịch sử trạng thái
- [x] Tool `create_ticket` (interrupt), `get_ticket_status`, `assign_ticket`, `update_ticket_status`
- [x] `ReportService.get_operational_statistics` + sinh nháp + lưu/duyệt
- [x] Màn hình Phiếu của tôi, Quản lý phiếu, Dashboard, Báo cáo; chat cho BQL

### Tuần 4 — Kiểm thử, đánh giá, bàn giao
- [x] `eval/scenarios.yaml` (≥ 20 kịch bản phủ 8 nhóm ở mục 14 README) + `run_eval.py` đo: tỉ lệ gọi đúng tool, số lượt hỏi lại, độ trễ, lỗi API
- [x] Bộ nhãn chuẩn 30 phản ánh → đo accuracy phân loại
- [x] Đối chiếu số liệu báo cáo với SQL
- [x] Sửa lỗi, README hướng dẫn chạy, (tùy chọn) deploy Render + Vercel
- [x] Ghi lại kết quả đánh giá vào `docs/05-ket-qua-danh-gia.md`

---

## 11. Kế hoạch kiểm thử

| Loại | Công cụ | Nội dung |
|---|---|---|
| Unit (không gọi LLM) | pytest + SQLite in-memory | Toàn bộ quy tắc R-01→R-09, transition trạng thái phiếu, phân quyền, thống kê, BM25 |
| API | FastAPI `TestClient` | Luồng login → đặt → hủy; cư dân gọi API BQL ⇒ 403 |
| Concurrency | 2 thread cùng `create_booking` | Đúng 1 thành công |
| Agent (có LLM) | `run_eval.py` | Kịch bản hội thoại nhiều lượt, kiểm tra tool được gọi & tham số; chạy khi có `GEMINI_API_KEY` |
| E2E thủ công | Trình duyệt | Kịch bản demo cho buổi bảo vệ |

---

## 12. Rủi ro & phương án

| Rủi ro | Phương án |
|---|---|
| Hạn mức / độ trễ Gemini free tier | Model flash, giới hạn lịch sử gửi lên (cắt 20 tin gần nhất), retry có backoff; UI có form thay thế để vẫn demo được |
| LLM tính sai ngày ("thứ 7 tuần sau") | Chèn ngày hiện tại + lịch 14 ngày tới vào prompt; tool nhận `YYYY-MM-DD` và validate |
| Thư viện chưa hỗ trợ Python 3.14 | Cài Python 3.12 song song |
| Trễ tiến độ | Ưu tiên theo README: đặt tiện ích → tạo phiếu → báo cáo cơ bản; cắt dashboard biểu đồ, tool trace, deploy |

---

## 13. Câu hỏi cần bạn chốt

1. **Frontend:** React + Vite (đề xuất) hay Next.js?
2. **Phạm vi lần làm này:** triển khai **toàn bộ** tuần 1→3 trong một lượt, hay chỉ **Tuần 1** trước rồi rà soát?
3. Bạn đã có **`GEMINI_API_KEY`** chưa? (Không có vẫn code & chạy unit test được, chỉ không chạy được chat thật.)
4. Đồng ý sửa README để thống nhất **Gemini** thay cho DeepSeek?
