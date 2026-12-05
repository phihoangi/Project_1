# Giai đoạn 1: Phân tích Hệ thống (Mức Toàn hệ thống)

## 1. Danh sách Tác nhân (Actors)

| Tác nhân | Mô tả vai trò |
|---|---|
| **Cư dân** | Tra cứu tiện ích, đặt/hủy lịch đặt, gửi/xem/hủy phiếu phản ánh, hỏi đáp nội quy. |
| **Ban quản lý** | Tra cứu tiện ích & lịch trống, quản lý & cập nhật trạng thái phiếu phản ánh, hỏi đáp nội quy. |

---

## 2. Sơ đồ Use Case chung & Danh mục Ca sử dụng

![Sơ đồ Use Case chung](./diagrams/01-use-case-chung.drawio.png)

### Danh mục Ca sử dụng

| Mã UC | Tên Ca sử dụng | Tác nhân | Quan hệ | Chi tiết đặc tả |
|---|---|---|---|---|
| UC-01 | Đăng nhập / Đăng xuất | Cư dân, BQL | – | [dac-ta.md](./use-cases/UC-01-dang-nhap/dac-ta.md) |
| UC-02 | Tra cứu tiện ích & lịch trống | Cư dân, BQL | Được `extend` bởi UC-03 | [dac-ta.md](./use-cases/UC-02-tra-cuu-tien-ich/dac-ta.md) |
| UC-03 | Đặt tiện ích | Cư dân | `<<extend>>` UC-02 | [dac-ta.md](./use-cases/UC-03-dat-tien-ich/dac-ta.md) |
| UC-04 | Xem danh sách lịch đặt | Cư dân | Được `extend` bởi UC-05 | [dac-ta.md](./use-cases/UC-04-xem-lich-dat/dac-ta.md) |
| UC-05 | Hủy đặt lịch | – | `<<extend>>` UC-04 | [dac-ta.md](./use-cases/UC-05-huy-lich-dat/dac-ta.md) |
| UC-06 | Gửi phiếu phản ánh / bảo hỏng | Cư dân | – | [dac-ta.md](./use-cases/UC-06-gui-phieu/dac-ta.md) |
| UC-07 | Xem danh sách phiếu | Cư dân | Được `extend` bởi UC-08 | [dac-ta.md](./use-cases/UC-07-xem-phieu/dac-ta.md) |
| UC-08 | Hủy phiếu | – | `<<extend>>` UC-07 | [dac-ta.md](./use-cases/UC-08-huy-phieu/dac-ta.md) |
| UC-09 | Quản lý phiếu phản ánh | BQL | Được `extend` bởi UC-10 | [dac-ta.md](./use-cases/UC-09-quan-ly-phieu/dac-ta.md) |
| UC-10 | Cập nhật trạng thái phiếu | – | `<<extend>>` UC-09 | [dac-ta.md](./use-cases/UC-10-cap-nhat-trang-thai-phieu/dac-ta.md) |
| UC-11 | Hỏi đáp nội quy khu đô thị | Cư dân, BQL | – | [dac-ta.md](./use-cases/UC-11-hoi-dap-noi-quy/dac-ta.md) |

---

## 3. Sơ đồ Máy trạng thái (State Machine Diagrams)

### 3.1. Máy trạng thái của Lịch đặt tiện ích (`Booking`)
![Sơ đồ máy trạng thái Booking](./diagrams/02-state-booking.drawio.png)

*(Ghi ngắn gọn bảng các trạng thái và điều kiện chuyển trạng thái: `Đã xác nhận`, `Đã hủy`, `Đã hoàn thành`.)*

### 3.2. Máy trạng thái của Phiếu phản ánh / bảo hỏng (`Ticket`)
![Sơ đồ máy trạng thái Ticket](./diagrams/03-state-ticket.drawio.png)

*(Ghi ngắn gọn bảng các trạng thái và điều kiện chuyển trạng thái: `Mới tạo`, `Đang xử lý`, `Hoàn thành`, `Đã hủy` — lưu ý chỉ cư dân mới hủy được khi đang ở `Mới tạo`.)*

---

## 4. Quy tắc nghiệp vụ cốt lõi (Business Rules)

- **BR-01 (Giờ mở cửa):** Lịch đặt phải nằm trọn trong giờ mở cửa của tiện ích.
- **BR-02 (Chống trùng lịch):** Không được trùng khoảng thời gian (`new_start < old_end && new_end > old_start`) với lịch đang ở trạng thái `Đã xác nhận`; dùng khóa xếp hàng chống xung đột đồng thời.
- **BR-03 (Quyền sở hữu):** Cư dân chỉ được xem/hủy lịch đặt và phiếu của chính mình; chỉ hủy được phiếu khi ở trạng thái `Mới tạo`.
- **BR-04 (Phân quyền BQL):** Chỉ Ban quản lý được xem toàn bộ phiếu và cập nhật trạng thái xử lý.
- **BR-05 (Hỏi đáp nội quy AI):** Câu trả lời phải bám sát nội quy kèm số Điều; ngoài phạm vi phải báo chưa có thông tin, không tự bịa.