# 05. Thiết kế Giao diện & Trải nghiệm Người dùng (UI/UX, IFML & Storyboard)

Tài liệu này đặc tả hệ thống thiết kế giao diện (**UI Guidelines**), các giải pháp tối ưu trải nghiệm người dùng (**UX Optimization**), mô hình luồng tương tác **IFML** và nguyên mẫu / bảng phân cảnh (**Storyboard**) cho ứng dụng Web React SPA của hệ thống, đồng bộ với kiến trúc tại [01-kien-truc-he-thong.md](./01-kien-truc-he-thong.md) và hợp đồng API tại [04-hop-dong-api.md](./04-hop-dong-api.md).

---

## 1. Hệ thống thiết kế giao diện & Nguyên tắc UX cốt lõi

### 1.1. Bố cục thích ứng theo vai trò & thiết bị (Responsive & Role-Adaptive Layout)
Đặc thù sử dụng thực tế có sự khác biệt rõ giữa hai nhóm tác nhân: **Cư dân** thường thao tác nhanh trên điện thoại/laptop cá nhân, trong khi **Ban quản lý (BQL)** điều phối liên tục trên màn hình máy tính bàn.

- **Trang đăng nhập (`/login`):** Card trung tâm (`max-width: 420px`), tự động focus vào ô `Tên đăng nhập`, có nút ẩn/hiện mật khẩu và nhóm nút **Điền nhanh tài khoản mẫu** (`Cư dân S2.03`, `Cư dân đa căn hộ`, `Ban quản lý`) giúp demo/kiểm thử chỉ với 1 cú nhấp.
- **Khung ứng dụng sau đăng nhập:**
  - **Desktop (`>= 768px`):** Thanh **`Navbar` cố định trên cùng (`sticky top-0`)** + vùng nội dung chính (`max-width: 1280px`). Các màn hình tra cứu (`AmenitiesPage`, `ManagerTicketsPage`) dùng bố cục **2 cột (Master–Detail)** để người dùng xem chi tiết và thao tác ngay mà không phải chuyển trang qua lại.
  - **Mobile (`< 768px`):** Thu gọn menu thành **Bottom Navigation Bar 4 mục** ở tầm ngón tay cái cho Cư dân (*Tiện ích*, *Lịch đặt*, *Phản ánh*, *Hỏi nội quy*); các hộp thoại (`BookingModal`, chi tiết phiếu) tự động hiển thị dạng **Bottom Sheet** trượt từ dưới lên.
- **Ngữ cảnh căn hộ chống nhầm lẫn (`ApartmentSwitcher`):**
  - Hiển thị dưới dạng **Context Pill nổi bật** trên `Navbar` kèm nhãn phân khu (ví dụ: `[🏠 S2.03-1208 • Sapphire 2 ▾]`).
  - Ghi nhớ căn hộ đang chọn vào `localStorage` để không bị đặt lại khi tải lại trang; khi đổi căn hộ sẽ tự động đồng bộ `zone` và hiển thị thông báo nhẹ: *"Đã chuyển sang căn hộ NT05-12 (Phân khu Ngọc Trai)"*.

### 1.2. Kiểu chữ, Khoảng cách & Khả năng tiếp cận (Typography & Accessibility)
- **Kiểu chữ:** Sử dụng font không chân hỗ trợ tiếng Việt tốt (`Be Vietnam Pro` / `Inter`), kích thước tối thiểu `14px` cho nội dung chính, `16px` cho ô nhập liệu trên di động (tránh trình duyệt tự phóng to ngoài ý muốn). Các con số giờ và tiền tệ bật `font-variant-numeric: tabular-nums` để căn thẳng cột.
- **Không phụ thuộc duy nhất vào màu sắc (WCAG AA & Color-blind Safe):** Mọi trạng thái đều kết hợp **Màu nền + Viền + Biểu tượng (Icon) + Nhãn chữ**, đảm bảo người dùng nhìn lướt 1 giây vẫn phân biệt được ô trống, ô khóa và ô quá giờ.
- **Trạng thái tải mượt mà:** Sử dụng **Skeleton Loading** giữ khung bố cục cho danh sách tiện ích, `DayTimeline` và danh sách phiếu (tránh hiện tượng giật trang *Layout Shift* thay vì dùng vòng xoay trắng toàn màn hình).
- **Hỗ trợ bàn phím:** Nhấn `Esc` để đóng Modal/Drawer, tự động khóa cuộn nền khi mở Modal, nhấn `Enter` để gửi câu hỏi AI (`Shift + Enter` để xuống dòng).

### 1.3. Bảng mã màu & tín hiệu ngữ nghĩa (Semantic Tokens)

| Ngữ cảnh áp dụng | Trạng thái / Nhãn | Màu hiển thị & Tín hiệu thị giác | Ý nghĩa & Hành vi tương tác |
| :--- | :--- | :--- | :--- |
| **Timeline 30 phút (`DayTimeline`)** | Còn trống (`available`) | Xanh lá nhạt (`#DCFCE7`, viền `#16A34A`) | Con trỏ `pointer`, hover nổi viền, cho phép bấm chọn |
| | Đang chọn (`selected`) | Xanh dương đậm (`#2563EB`, chữ trắng + icon `✓`) | Dải khung giờ cư dân đang dự kiến đặt |
| | Đã có người đặt (`booked`) | Đỏ nhạt gạch chéo (`#FEE2E2`, viền `#DC2626` + icon `🔒`) | Khóa chọn (`disabled`), tooltip *"Đã có cư dân đặt"* |
| | Đã qua giờ (`past`) | Xám mờ (`#F3F4F6`, chữ `#9CA3AF` gạch ngang) | Khung giờ trong quá khứ của ngày hôm nay, khóa chọn |
| **Lịch đặt (`Booking`)** | `confirmed` (Đã xác nhận) | Xanh dương (`#DBEAFE`, chữ `#1D4ED8`) | Sắp diễn ra (`now < start_at`), cho phép hủy |
| | `in_use` (Đang sử dụng) | Xanh ngọc (`#CCFBF1`, chấm tròn nhấp nháy) | Suy diễn thời gian thực (`start_at <= now < end_at`) |
| | `completed` (Đã hoàn thành) | Xám trung tính (`#F3F4F6`, chữ `#4B5563`) | Đã kết thúc (`now >= end_at`) |
| | `cancelled` (Đã hủy) | Đỏ nhạt (`#FEE2E2`, chữ `#B91C1C`) | Lịch đặt đã hủy |
| **Phiếu phản ánh (`Ticket`)** | `new` (Mới tạo) | Vàng hổ phách (`#FEF3C7`, chữ `#B45309`) | Chờ BQL tiếp nhận (cư dân còn quyền hủy) |
| | `in_progress` (Đang xử lý) | Xanh dương (`#DBEAFE`, chữ `#1D4ED8`) | BQL đã tiếp nhận / phân công kỹ thuật |
| | `done` (Hoàn thành) | Xanh lá (`#DCFCE7`, chữ `#15803D`) | Đã khắc phục kèm ghi chú kết quả của BQL |
| | `cancelled` (Đã hủy) | Xám trung tính (`#F3F4F6`, chữ `#6B7280`) | Cư dân tự hủy khi chưa xử lý |
| **Mức độ ưu tiên (`priority`)** | `urgent` / `high` | Đỏ đậm (`#FEE2E2`) / Cam (`#FFEDD5`) | Ghim nổi bật để BQL ưu tiên xử lý trước |
| **Hỏi đáp AI (`UC-11`)** | Trả lời chuẩn (`citations[]`) | Nền trắng viền xanh + chip `[Đ.x]` tương tác | Bấm vào chip `[Đ.x]` để mở xem đoạn trích gốc |
| | Cảnh báo Guardrail / Fallback | Khung vàng cam (`#FEF3C7`) / Đỏ nhạt (`#FEE2E2`) | Phân biệt rõ bị chặn, ngoài phạm vi hoặc AI bận |

### 1.4. Quy chuẩn 4 loại phản hồi & Các điểm tối ưu UX trọng tâm
1. **4 cấp độ thông báo phản hồi (Feedback Hierarchy):**
   - **Info (Xanh dương — Inline Banner):** Nhắc quy tắc nhẹ nhàng đúng lúc cần (ví dụ: *"Mỗi căn hộ được giữ tối đa 1 lượt đặt còn hiệu lực/ngày cho mỗi nhóm tiện ích"*).
   - **Success (Xanh lá — Auto-dismiss Toast 3.5s):** Phản hồi tức thì góc trên phải sau khi đặt chỗ, gửi phiếu, hủy hoặc cập nhật trạng thái thành công.
   - **Warning (Vàng — Confirm Popover / Banner):** Xác nhận trước thao tác không thể hoàn tác (*Hủy lịch đặt*, *Hủy phiếu*), nhãn tiện ích *"Mở tự do — Không cần đặt chỗ"*, hoặc thông báo AI `out_of_scope` / `fallback`.
   - **Error (Đỏ — Inline Field Error & Alert Box):** Báo lỗi ngay tại trường nhập sai hoặc ngay đầu Modal bằng tiếng Việt dễ hiểu từ `error.message`, **tuyệt đối không xóa trắng dữ liệu người dùng vừa nhập**.
2. **4 tối ưu UX giúp giảm thao tác và phòng ngừa lỗi:**
   - **Chọn nhanh ngày & thời lượng khi đặt sân (`UC-02`, `UC-03`):** Dùng thanh **7 ngày kế tiếp** (*Hôm nay*, *Ngày mai*, *T7 06/12*...) thay vì bắt mở lịch phức tạp; khi nhấp 1 ô bắt đầu trên `DayTimeline`, tự động gợi ý các chip thời lượng hợp lệ (`30p`, `60p`, `90p`, `120p`) không vượt quá ô đã đặt kế tiếp.
   - **Minh bạch chi phí theo thời gian thực:** Ngay trên `BookingModal`, bảng tính phí tách rõ từng phần trước và sau mốc **`17:30`** (hoặc `flat_fee`) để cư dân nắm rõ số tiền trước khi xác nhận.
   - **Phục hồi thông minh khi xung đột `409 Conflict`:** Nếu khung giờ vừa bị người khác đặt mất, hệ thống giữ nguyên Modal, làm mới `DayTimeline` và **đề xuất ngay khung giờ trống kế tiếp gần nhất** để cư dân đổi nhanh bằng 1 cú nhấp.
   - **Nhập liệu thông minh & Tải tệp an toàn ở Phiếu phản ánh (`UC-06`):** Gợi ý nhanh vị trí sự cố theo căn hộ đang chọn (*Trong căn hộ*, *Hành lang tầng*, *Sảnh thang máy*, *Hầm xe*); vùng kéo–thả tối đa **`10` tệp** có thanh tiến trình `%`, bộ đếm `x/10 tệp`, cho phép gỡ lẻ từng tệp vượt dung lượng (`> 5MB` với ảnh, `> 20MB` với video) mà không phải chọn lại từ đầu.

---

## 2. Kiến trúc thông tin & Bản đồ điều hướng (Sitemap & Components)

### 2.1. Danh sách trang (Pages)

| STT | Tên Page (`pages/`) | Route | Vai trò truy cập | Use Case phục vụ | API chính sử dụng |
| :---: | :--- | :--- | :--- | :--- | :--- |
| 1 | `LoginPage` | `/login` | Công khai | `UC-01` | `POST /api/auth/login` |
| 2 | `AmenitiesPage` | `/amenities` | `resident`, `manager` | `UC-02`, `UC-03` | `GET /api/amenities`, `GET /api/amenities/{id}/slots`, `POST /api/bookings` |
| 3 | `MyBookingsPage` | `/my-bookings` | `resident` | `UC-04`, `UC-05` | `GET /api/bookings/me`, `PATCH /api/bookings/{id}/cancel` |
| 4 | `MyTicketsPage` | `/my-tickets` | `resident` | `UC-06`, `UC-07`, `UC-08` | `POST /api/tickets`, `GET /api/tickets/me`, `GET /api/tickets/{id}`, `PATCH /api/tickets/{id}/cancel` |
| 5 | `ManagerTicketsPage` | `/manager/tickets` | `manager` | `UC-09`, `UC-10` | `GET /api/manager/tickets`, `GET /api/tickets/{id}`, `PATCH /api/manager/tickets/{id}/status` |
| 6 | `RegulationsChatPage` | `/regulations-chat` | `resident`, `manager` | `UC-11` | `POST /api/ai/ask` |

### 2.2. Các Component tái sử dụng (`components/`)

| Component | Vai trò & Tối ưu UX tích hợp | Trang sử dụng |
| :--- | :--- | :--- |
| `Navbar` | Hiển thị điều hướng theo `user.role`, `ApartmentSwitcher`, nút mở nhanh `ChatWidget` và `Đăng xuất` (`POST /api/auth/logout`); tự chuyển thành Bottom Bar trên di động. | Tất cả trang sau đăng nhập |
| `ApartmentSwitcher` | Pill chọn căn hộ hiện tại từ `apartments[]` kèm màu phân khu, lưu trạng thái vào `localStorage`. | `Navbar`, hiển thị xác nhận lại trong `BookingModal` & Form tạo phiếu |
| `DayTimeline` | Thanh chọn nhanh 7 ngày + lưới các ô `slot_step_min` (30 phút) từ `open_time` đến `close_time`; phân biệt rõ `available`, `selected`, `booked`, `past`. | `AmenitiesPage` |
| `BookingModal` | Hộp thoại xác nhận đặt tiện ích: chọn nhanh chip thời lượng, kiểm tra `max_guests`, tách phí trực tiếp theo mốc `17:30`, gợi ý giờ trống khi gặp `409`. | `AmenitiesPage` |
| `TicketCard` | Thẻ tóm tắt phiếu có chỉ báo màu ưu tiên ở cạnh trái, badge trạng thái, thời gian tương đối (*"10 phút trước"*) và số lượng tệp đính kèm. | `MyTicketsPage`, `ManagerTicketsPage` |
| `ChatWidget` | Trợ lý AI dạng nút nổi góc dưới phải (mở nhanh khi đang đặt sân/gửi phiếu mà không rời trang) và chế độ toàn trang ở `/regulations-chat`; hỗ trợ chip câu hỏi mẫu & mở rộng trích dẫn `[Đ.x]`. | Toàn ứng dụng / `RegulationsChatPage` |

---

## 3. Mô hình hóa luồng tương tác IFML (`UC-02 → UC-03 → UC-04`)

### 3.1. Sơ đồ IFML luồng Đặt tiện ích
![Sơ đồ luồng tương tác IFML - Đặt tiện ích](./diagrams/06-ifml-booking.drawio.png)

### 3.2. Giải thích thành phần & luồng chuyển đổi trên sơ đồ IFML
Sơ đồ tuân thủ ký hiệu IFML chuẩn (*ViewContainer* `«Page»`/`«Modal»`, *ViewComponent* `«Form»`/`«List»`, *Action* `«Action»`, luồng điều hướng `NavigationFlow` nét liền và luồng truyền tham số `DataFlow` nét đứt):

1. **Khởi tạo & Lọc tức thì trên `«Page» AmenitiesPage`:**
   - `ApartmentSwitcher` cấp ngữ cảnh `current_apartment` (`apartment_id`, `zone`), mặc định lọc ngay tiện ích thuộc phân khu của căn hộ + tiện ích toàn khu (`ALL`).
   - `FilterForm` (`«Form»` với chip nhóm tiện ích + ô tìm kiếm có `debounce 300ms`) gửi `DataFlow(zone, category, keyword)` tới `GET /api/amenities` để cập nhật `AmenityList` (`«List»`), đồng thời tự chọn sẵn tiện ích đầu tiên để người dùng thấy ngay `DayTimeline` mà không bị trống vùng phải.
2. **Chọn khung giờ & Mở `«Modal» BookingModal` (`UC-03`):**
   - Khi cư dân bấm vào một ô `available` trên `DayTimeline`, sự kiện `onSelectAvailableSlot` truyền `(amenity, date, start_time)` mở `BookingModal` chứa `BookingForm` (`«Form»`).
   - `BookingForm` điền sẵn căn hộ đang chọn, gợi ý giờ kết thúc hợp lệ và tính nháp `fee_amount` ngay trên giao diện.
3. **Thực thi `«Action» POST /api/bookings` & Rẽ nhánh phản hồi:**
   - **Nhánh thành công (`201 Created`):** Khóa nút bấm trong lúc chờ để chống gửi đúp; khi thành công thì đóng Modal, bật Toast xanh kèm tóm tắt lịch đặt và điều hướng (`NavigationFlow`) sang `«Page» MyBookingsPage` (`UC-04`).
   - **Nhánh xung đột (`409 BOOKING_TIME_CONFLICT` / `BOOKING_DAILY_QUOTA_EXCEEDED`) hoặc lỗi `400`/`403`:** Giữ nguyên dữ liệu đã nhập trong `BookingModal`, hiển thị thông báo lỗi nổi bật, đồng thời tự động gọi lại `GET /api/amenities/{amenity_id}/slots` làm mới `DayTimeline` và gợi ý khung giờ trống kế tiếp.

---

## 4. Nguyên mẫu giao diện (Wireframe) & Bảng phân cảnh (Storyboard)

### 4.1. Nguyên mẫu & Bảng phân cảnh các màn hình trọng tâm
![Bảng phân cảnh và nguyên mẫu giao diện](./diagrams/07-storyboard-ui.drawio.png)

### 4.2. Đặc tả chi tiết từng màn hình & Tối ưu UX tương ứng

| Màn hình | Bố cục & Thành phần hiển thị | Tương tác thông minh & Kiểm tra tại Client | Xử lý Trạng thái rỗng / Xung đột |
| :--- | :--- | :--- | :--- |
| **1. `LoginPage`** (`/login`) | Card gọn giữa màn hình: logo khu đô thị, ô `username`, `password` (có nút mắt xem mật khẩu), nút `Đăng nhập` và 3 chip **Tài khoản dùng thử** bên dưới. | Tự focus ô đầu tiên; khóa nút & hiện *"Đang xác thực..."* khi gửi; điều hướng đúng vai trò (`resident` → `/amenities`, `manager` → `/manager/tickets`). | Báo lỗi đỏ ngay dưới form khi `401`, giữ nguyên `username` để người dùng chỉ cần gõ lại mật khẩu. |
| **2. `AmenitiesPage` + `BookingModal`** (`/amenities`) | Thanh chip nhóm (`Tất cả`, `Thể thao`, `BBQ`, `Bể bơi`, `Gym`) + ô tìm kiếm; bố cục 2 cột: danh sách thẻ tiện ích bên trái, thanh 7 ngày + **`DayTimeline`** 30 phút bên phải. | Tiện ích `requires_booking = false` gắn nhãn *"Mở tự do"* và ẩn nút đặt. Trên `BookingModal` có chip chọn nhanh thời lượng (`30p`–`120p`) và bảng tách phí trước/sau `17:30`. | Không có kết quả lọc → hiện nút `[Xóa bộ lọc]`; gặp `409 Conflict` → tô đỏ ô vừa bị đặt, giữ nguyên ghi chú và gợi ý giờ trống gần nhất. |
| **3. `MyBookingsPage`** (`/my-bookings`) | Hàng tab lọc nhanh (`Sắp tới / Đang dùng`, `Đã hoàn thành`, `Đã hủy`), danh sách thẻ lịch đặt gom nhóm theo ngày, hiển thị rõ căn hộ, giờ, số khách, `fee_amount` và badge `display_status`. | Đưa các lịch `in_use` và `confirmed` sắp diễn ra lên đầu danh sách; nút `Hủy đặt lịch` chỉ hiện khi `display_status = 'confirmed'` kèm hộp xác nhận 2 bước. | Khi chưa có lịch đặt → minh họa nhẹ nhàng kèm nút CTA `[Đặt tiện ích ngay]` dẫn sang `/amenities`. |
| **4. `MyTicketsPage`** (`/my-tickets`) | Nút chính `+ Gửi phản ánh mới` mở Drawer/Modal tạo phiếu (có chip gợi ý vị trí nhanh + vùng kéo–thả `0..10` tệp ảnh/video); danh sách `TicketCard` kèm Drawer xem chi tiết có **thanh tiến trình 3 bước** (`Mới tạo → Đang xử lý → Hoàn thành`). | Kiểm tra tức thì từng tệp (`<= 10` tệp, ảnh `<= 5MB`, video `<= 20MB`), cho phép xóa lẻ tệp lỗi, hiện `%` tải lên, xem ảnh Lightbox & phát video trực tiếp. Chỉ hiện nút `Hủy phiếu` ở trạng thái `new`. | Nếu BQL vừa tiếp nhận đúng lúc cư dân bấm hủy (`409 TICKET_CANCEL_CONFLICT`) → báo rõ *"BQL đã tiếp nhận xử lý phiếu này"* và cập nhật ngay sang bước `Đang xử lý`. |
| **5. `ManagerTicketsPage`** (`/manager/tickets`) | Hàng **4 thẻ KPI có thể bấm để lọc nhanh** (`Mới tạo`, `Đang xử lý`, `Hoàn thành`, `Đã hủy`); bộ lọc kết hợp (`category`, `zone`, `keyword` debounce); bố cục **Split-View**: danh sách bên trái – khung xử lý bên phải. | Tự động ghim phiếu `urgent`/`high` chưa xong lên trên; hiển thị **1 nút hành động chính theo bước kế tiếp** (`[Tiếp nhận xử lý]` khi `new`, `[Hoàn thành xử lý]` khi `in_progress`) + chip ghi chú mẫu cho BQL. | Khi gặp `409 TICKET_STATUS_CONFLICT` (do cư dân vừa hủy hoặc quản lý khác vừa cập nhật) → cảnh báo vàng và tự đồng bộ lại cả danh sách lẫn 4 thẻ `summary`. |
| **6. `RegulationsChatPage`** (`/regulations-chat`) | Khung hội thoại trung tâm, nhóm chip **Câu hỏi thường gặp** khi mới mở, bong bóng tin nhắn Markdown, các chip trích dẫn `[Đ.x]` bấm mở xem nguyên văn điều khoản, và bộ đếm ký tự `0/500`. | Khóa gửi khi `< 3` hoặc `> 500` ký tự; hiện hiệu ứng *"Đang đối chiếu nội quy..."*; tự cuộn mượt xuống câu trả lời mới nhất. | `out_of_scope` → gắn sẵn nút **`[Gửi câu hỏi/phản ánh cho BQL]`** chuyển sang `/my-tickets` và điền sẵn nội dung; `fallback` → hiển thị trực tiếp thẻ điều khoản gốc dễ đọc. |

---

## 5. Danh mục nghiệm thu Giao diện & Trải nghiệm (UI/UX Acceptance Checklist)

1. **Nhận thức ngữ cảnh căn hộ tức thì:** Cư dân có nhiều căn hộ luôn nhìn thấy căn hộ & phân khu đang chọn trên `Navbar` cũng như trong form đặt sân / gửi phản ánh; đổi căn hộ cập nhật lại danh sách tiện ích không cần tải lại trang.
2. **Đặt tiện ích trong tối đa 3 thao tác & Minh bạch phí:** Chọn ô trống trên `DayTimeline` → kiểm tra thời lượng/phí tách mốc `17:30` trên `BookingModal` → bấm `Xác nhận đặt`; số tiền tạm tính trên UI khớp `100%` với `fee_amount` từ Backend.
3. **Không mất dữ liệu khi gặp lỗi & Tự phục hồi khi `409`:** Mọi lỗi nhập liệu hoặc xung đột đồng thời (`409`) đều giữ nguyên nội dung người dùng đã gõ, hiển thị thông báo tiếng Việt rõ nghĩa và tự làm mới dữ liệu nền (`slots[]` hoặc chi tiết phiếu).
4. **Tải và xem đa phương tiện mượt mà (`0..10` tệp):** Giao diện báo lỗi chính xác từng tệp vượt dung lượng/sai định dạng trước khi gửi, khóa nút chống bấm đúp khi đang tải lên, phóng to được ảnh và phát được video trực tiếp ở cả phía Cư dân lẫn BQL.
5. **Điều phối 1 chiều an toàn cho BQL:** Màn hình Split-View cho phép BQL lọc bằng 1 cú nhấp vào thẻ KPI và chỉ hiển thị đúng bước chuyển trạng thái hợp lệ tiếp theo (`new → in_progress → done`), loại bỏ hoàn toàn thao tác nhảy cóc trên UI.
6. **Trợ lý AI đáng tin cậy & Có lối ra hành động:** Câu trả lời từ `gemini-3.5-flash-lite` cho phép bấm xem đoạn trích `[Đ.x]` gốc; khi câu hỏi nằm ngoài nội quy (`out_of_scope`), người dùng có nút chuyển thẳng sang tạo phiếu hỏi BQL mà không phải gõ lại nội dung.
