# Trích xuất & Tổng hợp Nội quy Vinhomes / Vinhomes Ocean Park 1 (Có Citations & References)

> **Mục đích tài liệu:**
> 1. Trích xuất dữ liệu thực tế từ các nguồn công khai (website dự án, cổng thông tin Vinhomes Market, VinWonders, OneHousing, App Store Vinhomes Resident và các trang hướng dẫn cư dân) kèm **trích dẫn chuẩn `[R1]` – `[R13]`**.
> 2. Làm cơ sở trích dẫn học thuật cho **Báo cáo Project 1** và làm nguồn dữ liệu đầu vào cho **Kho tri thức nội quy (Knowledge Base / RAG)** của công cụ `search_regulations`.
>
> *Lưu ý phương pháp luận:* Do các văn bản "Sổ tay cư dân PDF" chi tiết từng tòa là tài liệu lưu hành nội bộ trên ứng dụng Vinhomes Resident `[R4, R12]`, các thông số giờ mở cửa, biểu phí và hạn mức dưới đây được trích xuất từ các nguồn công khai kèm mã tham chiếu rõ ràng. Trong hệ thống phần mềm, các quy tắc này được đóng băng làm **tập quy tắc mô phỏng chuẩn** của bản demo.

---

## PHẦN 1: TRÍCH XUẤT NỘI DUNG TỪNG TRANG NGUỒN CHÍNH (SOURCE EXTRACTION)

### 1. Nguồn `[R1]` – Website chính thức Vinhomes Ocean Park (`oceanpark.vinhomes.vn`)
* **Nội dung trích xuất:**
  * Quy mô đại đô thị **420 ha**, mật độ xây dựng thấp (~19%), diện tích cây xanh và mặt nước **117 ha**, gồm **Hồ Ngọc Trai trung tâm 24,5 ha** và **Biển hồ nước mặn 6,1 ha** `[R1]`.
  * Hệ thống tiện ích thể thao và rèn luyện sức khỏe toàn khu: công viên Gym ngoài trời (hơn 700 máy tập tại công viên trung tâm và các công viên nội khu), khoảng **150 sân thể thao** các loại (tennis, cầu lông, bóng rổ, bóng chuyền hơi), **8 bể bơi** trong nhà và ngoài trời theo phong cách resort, hơn **60 sân chơi trẻ em** và các công viên BBQ với khoảng **100 điểm nướng** `[R1, R5]`.

### 2. Nguồn `[R2]` & `[R3]` – Cổng thông tin Vinhomes Market về Phân khu Sapphire 1 & Sapphire 2 (`market.vinhomes.vn`)
* **Nội dung trích xuất:**
  * **Mặt bằng cụm tiện ích Sapphire 1 (tài liệu S1.10 PDF) `[R2]`:** Bố trí cụm sân thể thao nội khu (sân bóng đá mini, tennis, cầu lông, bóng rổ, bóng chuyền hơi), bể bơi ngoài trời hình cá voi và khu vườn nướng BBQ nội khu; tài liệu ghi chú thông tin/quy hoạch có thể được điều chỉnh theo thực tế vận hành của Chủ đầu tư `[R2]`.
  * **Thông tin tòa S2.03 – Phân khu The Sapphire 2 `[R3]`:** Tòa căn hộ cao 26 tầng (750 căn hộ), đối diện công viên ven sông; cư dân tiếp cận trực tiếp hệ thống sân tennis, bóng rổ, cầu lông, bóng chuyền nội khu Sapphire 2, sân chơi trẻ em, bể bơi ngoài trời và tổ hợp **nhà để xe nổi 5 tầng kết hợp bể bơi bốn mùa mái kính** `[R3]`.

### 3. Nguồn `[R4]` – Ứng dụng Vinhomes Resident trên App Store (`apps.apple.com`)
* **Nội dung trích xuất:**
  * Là ứng dụng chính thức kết nối cư dân với Ban quản lý (thay thế cho tính năng quản lý nhà ở trước đây trên VinID) `[R4, R9]`.
  * **4 nhóm tính năng công bố chính thức `[R4]`:**
    1. *Đặt tiện ích:* Đăng ký sử dụng tiện ích nội khu và toàn khu (BBQ, sân thể thao, bể bơi...).
    2. *Yêu cầu dịch vụ tòa nhà:* Đăng ký thi công sửa chữa, đăng ký chuyển đồ ra/vào, đăng ký thẻ cư dân/thẻ xe, đăng ký khách.
    3. *Phản ánh & Góp ý:* Gửi yêu cầu sửa chữa kỹ thuật, phản ánh vệ sinh/an ninh trực tiếp tới Ban quản lý và theo dõi tiến độ xử lý.
    4. *Tra cứu thông tin & Thanh toán:* Nhận thông báo từ BQL, xem Sổ tay cư dân nội bộ và thanh toán hóa đơn phí dịch vụ/điện/nước.

### 4. Nguồn `[R5]` & `[R8]` – Vinhomes Market: Hệ sinh thái tiện ích & FAQ Quyền lợi theo Phân khu (`market.vinhomes.vn`)
* **Nội dung trích xuất:**
  * Cập nhật danh mục tiện ích thể thao có bổ sung các môn mới như **Pickleball** bên cạnh tennis, cầu lông, bóng rổ, bóng chuyền `[R5]`.
  * **FAQ trên trang tòa BE2 (The Beverly) `[R8]`:** Nêu rõ sự phân tầng quyền lợi sử dụng tiện ích (đặc biệt là mức phí bể bơi và đặc quyền nội khu) giữa các dòng căn hộ **The Sapphire**, **The Ruby (The Zenpark)** và **Phân khu thấp tầng**; đồng thời khẳng định việc đặt lịch và thanh toán phí tiện ích BBQ được thực hiện qua ứng dụng **Vinhomes Resident** `[R8]`.

### 5. Nguồn `[R6]` – Cẩm nang VinWonders về Giờ mở cửa & Giá vé Tiện ích Ocean Park 1 (`vinwonders.com`)
* **Nội dung trích xuất bảng thông số vận hành tham khảo `[R6]`:**
  * **Vườn nướng BBQ:** Mở cửa `10:00 – 21:30`; mức phí **200.000 VNĐ / lượt (2 giờ)** cho nhóm tối đa **5 người** `[R6]`.
  * **Bể bơi bốn mùa (Tầng 6 nhà để xe nổi Sapphire 2):** Mở cửa sáng `06:00 – 12:00`, chiều `14:00 – 21:00` (nghỉ trưa từ `12:00 – 14:00` để vệ sinh và xử lý nước). Giá vé tham khảo: Cư dân khoảng **30.000 VNĐ/lượt** (hoặc vé tháng ~400.000 VNĐ/tháng); Khách đi cùng cư dân bảo lãnh khoảng **200.000 VNĐ/lượt** `[R6]`.
  * **Chèo thuyền Kayak (Hồ Ngọc Trai):** Mở cửa sáng `09:00 – 12:00`, chiều `14:00 – 17:00`; giá thuê **100.000 VNĐ/giờ** (Kayak đơn) và **200.000 VNĐ/giờ** (Kayak đôi) `[R6]`.
  * **Sàn câu cá Hồ Ngọc Trai:** Mở cửa sáng `08:00 – 12:00`, chiều `14:00 – 18:00`; miễn phí vé nhưng cần đăng ký khung giờ trước theo quy định của BQL `[R6]`.

### 6. Nguồn `[R7]` & `[R10]` – OneHousing: Hướng dẫn Đặt BBQ, Bể bơi & Đặc quyền Phân khu (`onehousing.vn`)
* **Nội dung trích xuất:**
  * **Luồng đặt BBQ trên App `[R7]`:** Vào *Tiện ích $\rightarrow$ Đặt nướng BBQ* $\rightarrow$ Chọn khu vực (Công viên San Hô, Sao Biển, Hồ Ngọc Trai...) $\rightarrow$ Chọn ngày, ca sử dụng và số người. Đề cập quy định đặt trước từ **1 – 6 ngày** `[R7]`.
  * **Các hành vi nghiêm cấm tại vườn nướng BBQ `[R7]`:** Cấm mang chất nổ, chất độc hại, vũ khí; cấm mang gia súc, gia cầm, thú cưng vào khu vực nướng; cấm gây ồn quá mức ảnh hưởng cư dân xung quanh; bắt buộc giữ gìn vệ sinh và không làm hư hại cảnh quan `[R7]`.
  * **Đặc quyền phân khu The Zenpark (dòng Ruby) & Khu thấp tầng `[R10]`:** Phân khu The Zenpark có Vườn Nhật nội khu >6.000m² và bể bơi 4 mùa mái kính tiêu chuẩn Olympic; khu thấp tầng **Ngọc Trai** vận hành theo mô hình Compound khép kín (bể bơi, sân thể thao nội khu Ngọc Trai chỉ phục vụ cư dân Ngọc Trai) `[R10]`.

### 7. Nguồn `[R9]` & `[R11]` – Hướng dẫn Vận hành Đặt lịch Sân thể thao & Bể bơi (`onpro.vn`, `vhsgroup.vn`)
* **Nội dung trích xuất:**
  * **Ca sử dụng BBQ tiêu chuẩn trên App `[R9]`:** Thường chia làm 2 ca cố định: **Ca Trưa (`10:00 – 14:00`)** và **Ca Tối (`17:00 – 21:00`)**, cổng đặt mở trước tối đa **07 ngày** `[R9]`.
  * **Quy định đặt Sân thể thao (Tennis, Cầu lông, Bóng rổ, Pickleball) `[R9]`:**
    * Giờ mở cửa sân: `06:00 – 21:30` (hoặc `22:00`).
    * Mở cổng đặt mới hàng ngày (hoặc trước 1–3 ngày); giới hạn **mỗi căn hộ tối đa 01 khung giờ đặt sân / ngày** để đảm bảo công bằng `[R9]`.
    * **Chi phí:** Ban ngày (ánh sáng tự nhiên) **miễn phí** cho cư dân; buổi tối (bật đèn cao áp từ ~17:30/18:00) thu phí điện chiếu sáng khoảng **30.000 – 50.000 VNĐ/giờ** `[R9]`.
  * **Nội quy an toàn Bể bơi `[R11]`:** Bắt buộc quét mã QR thẻ cư dân/FaceID tại cổng; mặc trang phục bơi chuyên dụng và **tắm tráng trước khi xuống bể**; **trẻ em dưới 12 tuổi bắt buộc có người lớn đi kèm**; không mang đồ ăn, nước có màu hoặc chai lọ thủy tinh vào khu vực thành bể `[R9, R11]`.

### 8. Nguồn `[R12]` & `[R13]` – Nội quy Quản lý Sử dụng Nhà chung cư Vinhomes nói chung (`canhovinhomes.info`, `xaydunghoanmy.com.vn`)
* **Nội dung trích xuất:**
  * **Thi công & sửa chữa căn hộ `[R12, R13]`:** Phải đăng ký bản vẽ và ký quỹ với BQL trước khi thi công. Chỉ được phép thi công trong giờ hành chính từ Thứ Hai đến Thứ Sáu (`08:00 – 12:00` và `13:30 – 17:30`) và sáng Thứ Bảy. **Nghiêm cấm khoan cắt, đục phá gây tiếng ồn vào giờ nghỉ trưa, buổi tối, ngày Chủ nhật và ngày Lễ/Tết** `[R13]`. Vật liệu xây dựng bắt buộc đi bằng **thang hàng (thang tải)**, có che chắn hành lang, tuyệt đối không dùng thang khách `[R13]`.
  * **Nuôi thú cưng `[R12]`:** Nghiêm cấm chăn thả gia súc, gia cầm. Thú cưng khi ra hành lang, sảnh, công viên phải **đeo rọ mõm, dây xích hoặc cho vào lồng/xe đẩy chuyên dụng**, hạn chế đi thang máy giờ cao điểm, chủ nuôi phải dọn sạch chất thải ngay lập tức `[R12]`.
  * **Gửi xe & Thẻ cư dân `[R12]`:** Đăng ký biển số xe chính chủ theo định mức căn hộ; tốc độ trong hầm gửi xe tối đa **5 – 10 km/h**, đỗ đúng vạch/ô quy định, không để vật liệu dễ cháy nổ `[R12]`. Thẻ cư dân dùng định danh theo tầng thang máy; mất thẻ phải báo khóa ngay cho BQL `[R12]`.

---

## PHẦN 2: BẢNG TỔNG HỢP QUY TẮC CHUẨN HÓA (ÁP DỤNG CHO HỆ THỐNG AI AGENT)

Dưới đây là bảng tổng hợp đã chuẩn hóa từ các nguồn `[R1]` – `[R13]` để nạp trực tiếp vào bảng `amenities` (SQL) và tài liệu `regulations.md` (RAG):

### 2.1. Bảng Quy tắc Đặt & Sử dụng Tiện ích (Amenity Rules Matrix)

| Nhóm tiện ích | Giờ mở cửa | Quy định đặt trước & Thời lượng | Chi phí tham khảo | Yêu cầu & Điều kiện bắt buộc | Nguồn trích dẫn |
|---|---|---|---|---|---|
| **Sân Cầu lông, Tennis, Bóng rổ, Bóng chuyền, Pickleball** | `06:00 – 22:00` hàng ngày | - Đặt qua App trước **1–3 ngày**.<br>- Thời lượng: **60 – 120 phút/lượt**.<br>- Hạn mức: **Tối đa 1 lượt/ngày/căn hộ**. | - Ban ngày (`06:00–17:30`): **Miễn phí**.<br>- Ban đêm (`17:30–22:00`, bật đèn): **30.000 – 50.000đ/giờ**. | - Có Thẻ cư dân hợp lệ thuộc phân khu được phép.<br>- Mặc đồ thể thao, **đi giày đế mềm** (cấm giày đinh/đế cứng).<br>- Hủy lịch trước giờ chơi nếu không sử dụng. | `[R3, R5, R9]` |
| **Vườn nướng BBQ (Hồ Ngọc Trai, Công viên San Hô, Sao Biển)** | `09:30 – 21:30` (Chia 2 ca:<br>- Ca trưa: `10:00–14:00`<br>- Ca tối: `17:00–21:00`) | - Đặt qua App trước **1 – 7 ngày**.<br>- Đặt theo điểm/chòi nướng kèm số người tham gia. | - **200.000đ / chòi / ca** (tiêu chuẩn $\le 5$ người; tối đa ~8 người/bếp, có phụ thu nếu vượt người). | - Quét QR đặt chỗ tại cổng.<br>- **Cấm mang thú cưng**, chất dễ nổ, loa kéo công suất lớn.<br>- Tự dọn vệ sinh và tắt lửa than an toàn PCCC trước khi về. | `[R6, R7, R8, R9]` |
| **Bể bơi ngoài trời (Nội khu Sapphire, Ngọc Trai...)** | Sáng: `06:00 – 12:00`<br>Chiều: `14:00 – 21:00`<br>*(Nghỉ trưa vệ sinh: `12:00–14:00`)* | - Tra cứu giờ mở cửa; quét QR Thẻ cư dân hoặc **FaceID** tại cổng (có thể giới hạn sức chứa giờ cao điểm). | - Cư dân nội khu: **Miễn phí** hoặc phí tượng trưng (15.000–20.000đ).<br>- Khách đi cùng: **200.000đ/lượt**. | - Bắt buộc mặc đồ bơi chuyên dụng & **tắm tráng** trước khi xuống bể.<br>- **Trẻ em < 12 tuổi** bắt buộc có người lớn đi kèm.<br>- Cấm mang đồ ăn, chai thủy tinh lên thành bể. | `[R3, R6, R9, R11]` |
| **Bể bơi bốn mùa mái kính (Tầng 6 nhà xe nổi S2, The Zenpark)** | Sáng: `06:00 – 12:00`<br>Chiều: `14:00 – 21:00` | - Mua vé lượt/vé tháng trên App hoặc quầy lễ tân. | - Cư dân Sapphire: ~**30.000đ/lượt** (400.000đ/tháng).<br>- Khách đi cùng: **200.000đ/lượt**.<br>- Cư dân Ruby: Đặc quyền theo thẻ Ruby. | - Khách ngoài bắt buộc phải có cư dân đi cùng bảo lãnh.<br>- Tuân thủ nội quy an toàn bơi lội và hướng dẫn cứu hộ. | `[R6, R8, R9, R10]` |
| **Chèo thuyền Kayak & Sàn câu cá Hồ Ngọc Trai** | - Kayak: `09:00–12:00` & `14:00–17:00`<br>- Câu cá: `08:00–12:00` & `14:00–18:00` | - Câu cá: Đăng ký khung giờ trước trên App.<br>- Kayak: Thuê trực tiếp tại bến thuyền. | - Câu cá: **Miễn phí**.<br>- Kayak đơn: **100.000đ/giờ**.<br>- Kayak đôi: **200.000đ/giờ**. | - Kayak: **Bắt buộc mặc áo phao 100% thời gian**.<br>- Câu cá: Chỉ câu đúng sàn/vị trí quy định, cấm bơi lội tự do dưới hồ. | `[R6]` |
| **Công viên Gym ngoài trời & Sân chơi trẻ em** | `05:00 – 22:00` hàng ngày | - Mở cửa tự do cho cư dân, **không cần đặt lịch trước**. | - **Miễn phí**. | - Giữ gìn thiết bị chung; trẻ em dùng máy tập người lớn phải có giám sát.<br>- Nếu phát hiện thiết bị hỏng/rỉ sét, gửi phản ánh qua AI Agent / App để BQL bảo trì. | `[R1, R3, R4]` |

---

### 2.2. Bảng Phân quyền Tiện ích theo Phân khu tại Vinhomes Ocean Park 1

| Phân khu cư dân (`zone`) | Tòa / Khu đại diện | Phạm vi tiện ích được phép sử dụng & Đặc quyền | Nguồn trích dẫn |
|---|---|---|---|
| **The Sapphire 1 & The Sapphire 2** | `S1.01` – `S1.12`, `S2.01` – `S2.19` | - Đặt và sử dụng toàn bộ cụm sân thể thao nội khu Sapphire 1 & 2.<br>- Sử dụng bể bơi ngoài trời Sapphire và bể bơi 4 mùa nhà xe nổi S2 (với mức vé ưu đãi cư dân Sapphire).<br>- Đặt toàn bộ tiện ích chung đại đô thị (BBQ ven hồ, Sàn câu cá, Kayak). | `[R2, R3, R6, R8]` |
| **The Zenpark (Dòng Vinhomes Ruby)** | `R1.01` – `R1.05` | - Sử dụng Vườn Nhật nội khu, cụm sân thể thao chuẩn Ruby và bể bơi 4 mùa tiêu chuẩn Olympic ngay nội khu.<br>- Hưởng đặc quyền thẻ cư dân dòng cao cấp Ruby đối với bể bơi nội khu.<br>- Đặt toàn bộ tiện ích chung đại đô thị. | `[R8, R10]` |
| **The Metropolitan (The Beverly / The Zurich / Pavilion)** | `BE1` – `BE4`, `ZR1` – `ZR3`, `P1` – `P4` | - Sử dụng tiện ích nội khu riêng theo tiêu chuẩn từng tiểu khu (bể bơi nước mặn/nhiệt đới nội khu, vườn cảnh quan) và toàn bộ tiện ích chung đại đô thị. | `[R8]` |
| **Khu Thấp tầng Khép kín (Ngọc Trai) & Mở (San Hô, Sao Biển, Hải Âu)** | Biệt thự / Liền kề `NT`, `SH`, `SB`, `HA` | - Riêng phân khu **Ngọc Trai** là khu **Compound khép kín (an ninh 24/7)**: Bể bơi, sân thể thao và vườn BBQ nội khu Ngọc Trai **chỉ dành riêng cho cư dân Ngọc Trai** (cư dân cao tầng không được đặt hoặc tự ý vào nếu không có chủ nhà bảo lãnh). | `[R8, R10]` |

---

## PHẦN 3: DANH MỤC TÀI LIỆU THAM KHẢO (REFERENCES)

* **`[R1]`** Vinhomes (Chính thức). *Giới thiệu điểm nhấn Vinhomes Ocean Park Gia Lâm*. Truy cập tại: https://oceanpark.vinhomes.vn/gioi-thieu-diem-nhan/
* **`[R2]`** Vinhomes (2020). *Tài liệu mặt bằng và cụm tiện ích nội khu Tòa S1.10 – Phân khu The Sapphire 1 (PDF)*. Truy cập tại: https://oceanpark.vinhomes.vn/wp-content/uploads/2020/11/S1.10.pdf
* **`[R3]`** Vinhomes Market (2021). *Thông tin Tòa S2.03 Vinhomes Ocean Park – Phân khu The Sapphire 2*. Truy cập tại: https://market.vinhomes.vn/blog/toa-s203-vinhomes-ocean-park
* **`[R4]`** Vingroup / Vinhomes (2026). *Ứng dụng Vinhomes Resident trên Apple App Store*. Truy cập tại: https://apps.apple.com/vn/app/vinhomes-resident/id6450522818
* **`[R5]`** Vinhomes Market (2025). *Giải mã đặc quyền tiện ích 5 sao tại Thành phố biển hồ Vinhomes Ocean Park*. Truy cập tại: https://market.vinhomes.vn/en/blog/giai-ma-dac-quyen-tien-ich-5-sao-tai-thanh-pho-bien-ho-vinhomes-ocean-park
* **`[R6]`** VinWonders (2025). *Vinhomes Ocean Park: Trọn bộ kinh nghiệm vui chơi, giờ mở cửa và giá vé tiện ích (BBQ, Bể bơi bốn mùa, Kayak, Câu cá)*. Truy cập tại: https://vinwonders.com/vi/wonderpedia/news/vinhomes-ocean-park-tron-bo-kinh-nghiem-vui-choi/
* **`[R7]`** OneHousing (2024). *Cách đặt bếp nướng BBQ tại Vinhomes Ocean Park 1 như thế nào và các quy định cần lưu ý*. Truy cập tại: https://onehousing.vn/blog/cach-dat-bep-nuong-bbq-tai-vinhomes-ocean-park-1-nhu-the-nao-n17t
* **`[R8]`** Vinhomes Market. *Thông tin tòa BE2 Vinhomes Ocean Park – Phần Câu hỏi thường gặp (FAQ) về quyền lợi tiện ích Bể bơi & BBQ giữa các phân khu*. Truy cập tại: https://market.vinhomes.vn/toa-nha/be2-vinhomes-ocean-park
* **`[R9]`** Onpro. *Tổng hợp quy định đặt lịch tiện ích (Vườn nướng BBQ, Sân thể thao, Bể bơi) trên ứng dụng Vinhomes Resident tại Vinhomes Ocean Park*. Truy cập tại: [Link bài viết Onpro](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHCTP-qY-1y_xblDU2cxZ0ho2Bp-hhGixMf200Nu0Gxx02IBY7Lu467KZ1VA01GzxP4ugwApmSHdGGIQ0jpq5sDZlveamtIr9Lyr6m4WFC7tNMjBeJl_HqQffrlUkRp4_S_ENMgOMKXAi1UrsjwImA4cVrIdAR5HWnlzIHY8kj4NsN9zO5Nz77YS8D2txOA)
* **`[R10]`** OneHousing. *Đặc quyền tiện ích phân khu The Zenpark (Vinhomes Ruby) và hệ thống bể bơi tại Vinhomes Ocean Park 1*. Truy cập tại: [Link bài viết OneHousing](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEcjOqFOidK7-gNRn9rfgqRr78mvEFWf8zlDPZaBFgPZGeeUFoBHOyw10WvRexjHSYflMd-8iortzdfaog57durBBsqZ_wwwSplsirOZaGxpk70nMobJx4pbPU5QfIrYaBTtv58oyr7ZWOrvtbOyiM=)
* **`[R11]`** VHS Group / Vinhomes Grand Park & Ocean Park. *Quy định chung khi sử dụng hệ thống bể bơi nội khu Vinhomes*. Truy cập tại: [Link quy định bể bơi Vinhomes](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQH7pahMhbQksC2Kxrkr6Dn2JDcZ4GU-94vASYc1WkZQw-BtV5-C_2Pzh9wS8jGpcBg3jx2oNcOaqy-WsdW62h2uohqy8eTfH8AkdJUMx-i5ZJH2JwfJp-uNpu2BByKIaCR1HbjUY1Uq72flCR_dCj4jtTuOmJ8cOkJec7HtL9cYMoiSAlo=)
* **`[R12]`** Cổng thông tin Căn hộ Vinhomes (`canhovinhomes.info`). *Nội quy quản lý và sử dụng nhà chung cư Vinhomes (Quy định gửi xe, thẻ cư dân, nuôi thú cưng)*. Truy cập tại: [Link nội quy chung cư Vinhomes](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQH1bA9Ry_EGlD6U-1N4ol8eV8hXoF68x1vOtKeW6yPSxuqJYbQn7i4xJYfoDLHLLfIVztX01O9IlawYl1gAijpdFf9oPrSre1FSHeqMWjV4e64hvXsUiuzugVlHu8rRpx1Ie6EubZZsH0ag4A1SIdlytv6Rsr6x0k2-JFdHZOFHalNHtdNWixJ32P4HuXPXNYM=)
* **`[R13]`** Xây dựng Hoàn Mỹ (`xaydunghoanmy.com.vn`). *Quy định đăng ký và khung giờ thi công sửa chữa cải tạo căn hộ tại khu đô thị Vinhomes*. Truy cập tại: [Link quy định thi công Vinhomes](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQErykxbAKhzMFB7x4Mnnq9llHUvKfMJrR_7JguSrdsEQ8-ro-tlMO7gNwkkTqErxpjJ8tDH95gt3bMirsIxBBN5rem5Zppz9OsY1y8T_94Cnu5Z8ncciz5UcTn5bPd85ZY0o9yi15IScNEjUrh8hDC04tD039U=)
