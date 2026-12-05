# Use Case: Hỏi đáp nội quy khu đô thị

## 1. Thông tin chung
- **Mã Use Case:** UC-11
- **Mức quan trọng:** Cao
- **Tác nhân:** Cư dân / Ban quản lý
- **Sự kiện kích hoạt:** *Tác nhân chọn mục "Hỏi đáp nội quy (AI)" trên thanh điều hướng và nhập câu hỏi (hoặc bấm vào 1 câu hỏi gợi ý).*

## 2. Mô tả ngắn gọn
Use case mô tả sự tương tác giữa Cư dân hoặc Ban quản lý với hệ thống khi muốn hỏi đáp bằng ngôn ngữ tự nhiên về nội quy, quy định sinh hoạt và sử dụng tiện ích của khu đô thị Ocean Park 1; hệ thống truy xuất điều khoản liên quan từ Sổ tay nội quy (RAG) và sinh câu trả lời tiếng Việt kèm trích dẫn mã Điều khoản cụ thể.

## 3. Tiền điều kiện
- Tác nhân đã đăng nhập vào hệ thống (`UC-01`).
- Kho tri thức Sổ tay nội quy mô phỏng (`regulations.md`, chia sẵn theo từng Điều `Đ.1..Đ.n`) đã được nạp và đánh chỉ mục trên máy chủ.

## 4. Luồng sự kiện cơ sở 
1. Tác nhân chọn mục **"Hỏi đáp nội quy"** trên thanh điều hướng.
2. Hệ thống hiển thị giao diện khung hội thoại kèm một số **câu hỏi gợi ý nhanh** 
3. Tác nhân nhập `câu hỏi` bằng tiếng Việt *(hoặc bấm chọn 1 câu hỏi gợi ý rồi bấm nút **"Gửi"**.
4. Hệ thống hiển thị trạng thái *"Đang tra cứu nội quy..."*, tạm khóa nút gửi và thực hiện luồng con **S-1: Truy xuất điều khoản nội quy liên quan (Retrieval)**.
5. Hệ thống thực hiện luồng con **S-2: Sinh câu trả lời có trích dẫn (Augmented Generation)**.
6. Hệ thống hiển thị câu trả lời tiếng Việt tự nhiên kèm **danh sách mã Điều khoản trích dẫn** (`citations`, có thể bấm mở xem nguyên văn điều khoản) và mở lại nút gửi.

## 5. Các luồng con
- **S-1: Truy xuất điều khoản nội quy liên quan (Retrieval)**
  1. Hệ thống chuẩn hóa câu hỏi `question` (chữ thường, chuẩn hóa tiếng Việt / bỏ dấu, tách từ).
  2. Hệ thống tính điểm tương đồng giữa câu hỏi và từng đoạn Điều khoản trong kho tri thức nội quy (bằng thuật toán BM25 / tìm kiếm từ khóa).
  3. Hệ thống chọn tối đa `3–4` đoạn Điều khoản có điểm cao nhất và vượt ngưỡng lọc tối thiểu (`min_score`), trả về danh sách `matched_chunks`.
- **S-2: Sinh câu trả lời có trích dẫn (Augmented Generation)**
  1. Hệ thống ghép `question` cùng nội dung các đoạn `matched_chunks` vào prompt kèm ràng buộc: *"Chỉ trả lời dựa trên các Điều khoản được cung cấp, bắt buộc trích dẫn đúng mã Điều (VD: Điều Đ.2) và ghi rõ là quy định mô phỏng; tuyệt đối không tự suy diễn ngoài tài liệu."*
  2. Hệ thống gọi dịch vụ mô hình ngôn ngữ (Gemini API) ở tầng Backend để tổng hợp câu trả lời rõ ràng, ngắn gọn.
  3. Hệ thống trả về `answer` kèm mảng `citations` (`section_id`, `title`, `excerpt`).

## 6. Luồng sự kiện thay thế / ngoại lệ (Alternative Flows)

| STT | Vị trí | Điều kiện | Hành động | Vị trí quay lại |
|---|---|---|---|---|
| 1 | Ở bước 3 | Nếu tác nhân bấm gửi khi `question` rỗng (chỉ chứa khoảng trắng) hoặc vượt quá `500` ký tự | Hệ thống không gửi yêu cầu lên máy chủ, báo lỗi *"Vui lòng nhập câu hỏi (tối đa 500 ký tự)"*. | Quay lại bước 3 |
| 2a | Ở bước 4 (`S-1`) | Nếu câu hỏi nằm ngoài phạm vi Sổ tay nội quy (`matched_chunks` rỗng - không có Điều khoản nào vượt ngưỡng) | Hệ thống **không gọi LLM sinh câu trả lời** (chống ảo giác), trả về thông báo *"Chưa tìm thấy quy định liên quan trong Sổ tay nội quy mô phỏng. Vui lòng liên hệ trực tiếp Ban quản lý để được giải đáp."* với `citations = []`. | Quay lại bước 6 |
 2b | Ở bước 4 (`S-1`) | ếu câu hỏi có dấu hiệu Prompt Injection (yêu cầu bỏ qua hướng dẫn, lộ system prompt, đổi vai trò) hoặc nội dung không phù hợp | Lớp Input Guardrail chặn lại, không gọi API và trả thông báo lịch sự "Yêu cầu không hợp lệ. Tôi chỉ hỗ trợ giải đáp nội quy khu đô thị." | Quay lại bước 6 |
| 3 | Ở bước 5 (`S-2`) | Nếu dịch vụ Gemini API gặp lỗi, hết hạn mức (quota) hoặc phản hồi quá thời gian chờ (Timeout) | Hệ thống kích hoạt **chế độ dự phòng (fallback)**: vẫn hiển thị nguyên văn các Điều khoản liên quan tìm được từ `S-1` kèm thông báo *"Trợ lý AI đang tạm bận, dưới đây là các điều khoản liên quan tìm thấy trong Sổ tay nội quy"*. | Quay lại bước 6 |
| 4 | Ở bước 4 | Nếu phiên đăng nhập hết hạn (`401`) hoặc mất hoàn toàn kết nối tới Backend | Nếu `401`: chuyển về màn hình Đăng nhập (`UC-01`). Nếu mất mạng: mở lại nút gửi và báo *"Không thể kết nối máy chủ, vui lòng thử lại"*. | Kết thúc UC / Quay lại bước 3 |
| 5 | Ở bước 4 | Nếu tác nhân cố gửi tiếp câu hỏi thứ 2 trong khi câu hỏi thứ 1 đang chờ phản hồi | Nút **"Gửi"** đang bị khóa tạm thời cho đến khi câu trả lời hiện tại hoàn tất, đảm bảo thứ tự hỏi–đáp không bị đảo lộn. | Tiếp tục bước 6 |

## 7. Dữ liệu đầu vào (Input)

| STT | Trường dữ liệu | Mô tả | Bắt buộc | Điều kiện hợp lệ | Ví dụ |
|---|---|---|---|---|---|
| 1 | `question` | Câu hỏi về nội quy khu đô thị bằng tiếng Việt | Có | Chuỗi không rỗng sau khi cắt khoảng trắng, độ dài `2–500` ký tự | `Chủ nhật tôi khoan tường sửa căn hộ có được không?` |

## 8. Dữ liệu đầu ra (Output)

| STT | Trường dữ liệu | Mô tả | Định dạng hiển thị | Ví dụ |
|---|---|---|---|---|
| 1 | `answer` | Câu trả lời tổng hợp bằng tiếng Việt (hoặc thông báo ngoài phạm vi) | Bong bóng hội thoại Markdown | `Theo Điều Đ.2 (quy định mô phỏng), nghiêm cấm khoan cắt gây ồn vào ngày Chủ nhật...` |
| 2 | `found` | Có tìm thấy điều khoản liên quan trong Sổ tay hay không | `true` / `false` *(dùng nội bộ)* | `true` |
| 3 | `citations` | Danh sách các Điều khoản đã dùng để trả lời | Thẻ trích dẫn bấm mở xem nguyên văn `{ section_id, title, content }` | `[{"section_id": "Đ.2", "title": "Giờ thi công sửa chữa căn hộ", "content": "..."}]` |
| 4 | `fallback_used` | Đánh dấu có dùng chế độ dự phòng (khi AI API bận) hay không | `true` / `false` | `false` |

## 9. Hậu điều kiện
- Không thay đổi dữ liệu nghiệp vụ (`bookings`, `tickets`) trong cơ sở dữ liệu *(tùy chọn lưu lịch sử hỏi–đáp nếu bổ sung ở giai đoạn thiết kế)*.

## 10. User Story và Acceptance Criteria

### 10.1. User Story Backlog
| ID | Actor | User Story | Business Value | Assumption/Open Question |
|---|---|---|---|---|
| **US-11.1** | Cư dân, Ban quản lý | Là Cư dân hoặc Ban quản lý, tôi muốn đặt câu hỏi bằng ngôn ngữ tự nhiên về nội quy khu đô thị và nhận câu trả lời kèm mã Điều khoản trích dẫn chính xác, để tra cứu nhanh mà không phải tự dò từng trang Sổ tay cư dân. | **Cao** - giảm tải các câu hỏi lặp lại cho BQL. |Dùng RAG cơ bản|

---

### 10.2. Acceptance Criteria

#### User Story ID: `US-11.1`
| AC ID | Loại tình huống | Given | When | Then |
|---|---|---|---|---|
| **AC-11.1.1** | Happy Path | Người dùng đã đăng nhập; kho nội quy đã nạp Điều `Đ.2` (cấm khoan cắt Chủ nhật) và Điều `Đ.11` (cấm thú cưng khu BBQ). | Người dùng hỏi `"Chủ nhật tôi khoan tường lắp kệ trong căn hộ có được không?"` và bấm **"Gửi"**. | Hệ thống trả HTTP `200`, `found = true`, câu trả lời bám đúng nội dung cấm thi công Chủ nhật, trích dẫn rõ **`Đ.2`** trong `answer` và `citations[]`. |
| **AC-11.1.2** | Alternative | Người dùng đang ở khung Hỏi đáp nội quy. | (a) Bấm 1 câu hỏi gợi ý nhanh; HOẶC (b) Hỏi câu ngoài phạm vi nội quy như `"Giá cổ phiếu hôm nay bao nhiêu?"`. | (a) Tự điền và gửi câu hỏi thành công. (b) `S-1` trả rỗng (`found = false`, `citations = []`), hệ thống báo *"Chưa tìm thấy quy định liên quan trong Sổ tay nội quy mô phỏng..."*, tuyệt đối không tự bịa điều khoản. |
| **AC-11.1.3** | Exception | Người dùng chưa đăng nhập (`401`), HOẶC gửi `question` rỗng / dài quá `500` ký tự (`400`). | Gửi yêu cầu hỏi đáp. | Chưa đăng nhập trả HTTP `401`; đầu vào rỗng hoặc quá dài báo lỗi trên form / trả HTTP `400`. |
| **AC-11.1.4** | Timeout | Câu hỏi hợp lệ (`S-1` tìm thấy Điều `Đ.2`), nhưng Gemini API phản hồi quá thời gian chờ hoặc lỗi kết nối / quota. | Hệ thống thực hiện bước `S-2`. | Hệ thống không sập lỗi 500 mà trả HTTP `200` với `fallback_used = true`, hiển thị trực tiếp nội dung gốc của Điều `Đ.2` trong `citations[]` kèm thông báo trợ lý AI đang tạm bận. |
| **AC-11.1.5** | Conflict | Người dùng đang chờ hệ thống trả lời câu hỏi số 1. | Người dùng cố bấm gửi liên tiếp câu hỏi số 2 trước khi câu 1 hoàn tất. | Nút **"Gửi"** bị khóa tạm thời trong khi đang xử lý, không cho gửi chồng yêu cầu gây loạn thứ tự hội thoại. |

## 11. Các sơ đồ phân tích của Use Case
- Sơ đồ tuần tự mức hệ thống (SSD): `01-ssd.drawio.png`
- Sơ đồ lớp: `02-class.drawio.png`
- Sơ đồ đối tượng: `03-object.drawio.png`
- Sơ đồ tuần tự mức nghiệp vụ: `04-seq-business.drawio.png`
- Sơ đồ giao tiếp mức nghiệp vụ: `05-comm-business.drawio.png`