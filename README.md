# Hệ thống hỗ trợ cư dân khu đô thị 

Ứng dụng Web hỗ trợ cư dân và Ban quản lý khu đô thị thực hiện tra cứu và đặt tiện ích nội khu, gửi và theo dõi phiếu phản ánh sự cố, cùng tính năng hỏi đáp nội quy khu đô thị bằng kỹ thuật RAG cơ bản.

### 1. Tác nhân sử dụng
- **Cư dân (Resident):** Đăng nhập tài khoản; tra cứu tiện ích & đặt/hủy lịch; gửi/xem/hủy phiếu phản ánh kèm ảnh/video; hỏi đáp nội quy với AI.
- **Ban quản lý (Manager):** Tra cứu tiện ích & lịch trống; xem toàn bộ phiếu phản ánh toàn khu và cập nhật trạng thái xử lý; hỏi đáp nội quy với AI.

### 2. Danh mục Ca sử dụng

| Mã UC | Tên chức năng | Vai trò | Ghi chú |
|---|---|---|---|
| **UC-01** | Đăng nhập / Đăng xuất | Cư dân, BQL | Xác thực tài khoản, phân quyền theo vai trò và chuyển đổi căn hộ đang thao tác. |
| **UC-02** | Tra cứu tiện ích & lịch trống | Cư dân, BQL | Lọc tiện ích theo phân khu của căn hộ; hiển thị lịch trống/đã đặt theo ngày (Timeline). |
| **UC-03** | Đặt tiện ích | Cư dân | Kéo chọn khung giờ linh hoạt, tự tính phí dự kiến, chống đặt trùng 2 lớp (logic + khóa giao dịch `409 Conflict`). |
| **UC-04** | Xem danh sách lịch đặt | Cư dân | Theo dõi lịch đặt cá nhân (`Đã xác nhận`, `Đã hoàn thành`, `Đã hủy`). |
| **UC-05** | Hủy đặt lịch | Cư dân | Chỉ chủ lịch được hủy trước giờ bắt đầu; tự động giải phóng khung giờ. |
| **UC-06** | Gửi phiếu phản ánh / bảo hỏng | Cư dân | Nhập thông tin sự cố và đính kèm tùy chọn tối đa 10 tệp ảnh/video. |
| **UC-07** | Xem danh sách phiếu | Cư dân | Tra cứu trạng thái, tệp đính kèm và ghi chú phản hồi từ BQL cho các phiếu cá nhân. |
| **UC-08** | Hủy phiếu | Cư dân | Chỉ hủy được khi phiếu đang ở trạng thái `Mới tạo` (chưa được BQL tiếp nhận). |
| **UC-09** | Quản lý phiếu phản ánh | BQL | Xem, lọc toàn bộ phiếu toàn khu theo phân khu/trạng thái và xem tệp đính kèm. |
| **UC-10** | Cập nhật trạng thái phiếu | BQL | Chuyển trạng thái theo đúng luồng `Mới tạo → Đang xử lý → Hoàn thành`, bổ sung ghi chú xử lý. |
| **UC-11** | Hỏi đáp nội quy khu đô thị | Cư dân, BQL | Truy xuất điều khoản nội quy (BM25) → gọi Gemini API trả lời kèm trích dẫn `[Đ.x]` (mở & highlight trực tiếp trên tệp PDF/DOCX gốc); có lớp bảo vệ 3 lớp và fallback khi mất kết nối. |

---

### 3. Yêu cầu môi trường

- **Python**: `3.11+`
- **Node.js**: `18+` (khuyến nghị `20+`) kèm `npm`
- **Google Gemini API Key** (để sử dụng tính năng AI RAG `UC-11`; nếu chưa cấu hình, hệ thống vẫn hoạt động bình thường ở chế độ Fallback trả trực tiếp các điều khoản nội quy gốc).

---

### 4. Hướng dẫn cài đặt & khởi chạy dự án

#### Bước 1: Cấu hình biến môi trường (`.env`)
Sao chép tệp mẫu `.env.example` thành `.env` ở thư mục gốc dự án:

**Windows (PowerShell):**
```powershell
Copy-Item .env.example .env
```

**macOS / Linux:**
```bash
cp .env.example .env
```

Mở tệp `.env` và cập nhật tối thiểu `JWT_SECRET` cùng `GEMINI_API_KEY`:
```env
JWT_SECRET=your-random-secret-key
GEMINI_API_KEY=your-gemini-api-key-here
GEMINI_MODEL=gemini-3.5-flash-lite
MIN_BM25_SCORE=3.5
```

#### Bước 2: Cài đặt và khởi chạy Backend (FastAPI)
Mở terminal tại **thư mục gốc dự án** (`Project_1/`):

**Windows (PowerShell):**
```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r backend/requirements.txt
python -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000 --reload
```

**macOS / Linux:**
```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r backend/requirements.txt
python -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000 --reload
```

> Khi khởi chạy lần đầu, Backend sẽ tự động tạo cơ sở dữ liệu SQLite (`backend/app.db`) và nạp sẵn dữ liệu mẫu (tài khoản, căn hộ, 27 tiện ích).
> - API Backend: `http://127.0.0.1:8000`
> - Tài liệu API (Swagger UI): `http://127.0.0.1:8000/docs`

#### Bước 3: Cài đặt và khởi chạy Frontend (React + Vite)
Mở **một terminal thứ hai** tại thư mục gốc dự án:

```bash
cd frontend
npm install
npm run dev
```

Truy cập ứng dụng tại: **`http://localhost:5173`** (Vite đã cấu hình sẵn proxy `/api` và `/uploads` sang `http://127.0.0.1:8000`).

---

### 5. Tài khoản demo có sẵn

| Vai trò | Tên đăng nhập | Mật khẩu | Mô tả |
|---|---|---|---|
| **Cư dân (đa căn hộ)** | `cudan.s203` | `Password123!` | Sở hữu 2 căn `S2.03-1208` (Sapphire 2) và `NT05-12` (Ngọc Trai) |
| **Cư dân** | `cudan.s101` | `Password123!` | Căn hộ `S1.01-0805` (Sapphire 1) |
| **Ban Quản Lý (BQL)** | `bql.admin` | `Admin123!` | Điều phối toàn bộ phiếu phản ánh & tái nạp kho nội quy AI |
| **Cư dân (chưa gán căn)** | `cudan.noapt` | `Password123!` | Dùng kiểm thử trường hợp chưa được gán căn hộ |
| **Cư dân (bị khóa)** | `cudan.locked` | `Password123!` | Dùng kiểm thử chặn đăng nhập tài khoản bị khóa (`403`) |

---

