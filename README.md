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
| **UC-11** | Hỏi đáp nội quy khu đô thị | Cư dân, BQL | Truy xuất điều khoản nội quy (BM25) → gọi Gemini API trả lời kèm trích dẫn `[Đ.x]`; có lớp bảo vệ đầu vào và fallback khi mất kết nối. |
