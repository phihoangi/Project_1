# Hệ thống AI Agent hỗ trợ cư dân và quản lý dịch vụ khu đô thị

[![CI Pipeline](https://github.com/phihoangi/Project_1/actions/workflows/ci.yml/badge.svg)](https://github.com/phihoangi/Project_1/actions/workflows/ci.yml)

> Bối cảnh mô phỏng: Vinhomes Ocean Park 1 · Quy trình **Spec-Driven (`specs/`)** & **DevOps Local-First (`docs/06-quy-trinh-devops.md`)**

## 1. Tóm tắt dự án

Dự án xây dựng một ứng dụng web mô phỏng hệ thống dịch vụ cư dân cho khu đô thị. Cư dân trao đổi với AI Agent bằng ngôn ngữ tự nhiên để đặt tiện ích, gửi yêu cầu bảo trì hoặc phản ánh. Ban quản lý sử dụng hệ thống để theo dõi lịch đặt, xử lý phiếu yêu cầu và xem báo cáo vận hành.

AI Agent sử dụng mô hình ngôn ngữ qua API Gemini. Agent không tự quyết định hoặc tự lưu dữ liệu dựa trên câu trả lời của mô hình. Sau khi hiểu yêu cầu, Agent gọi các công cụ nghiệp vụ để kiểm tra dữ liệu, áp dụng quy tắc và thực hiện thao tác. Ví dụ, trước khi xác nhận đặt sân, hệ thống kiểm tra lịch trống trong cơ sở dữ liệu; trước khi tạo phiếu bảo trì, Agent thu thập đủ thông tin cần thiết.


## 2. Bối cảnh và đặt vấn đề

Một khu đô thị có nhiều tiện ích và dịch vụ phục vụ cư dân: sân thể thao, khu BBQ, bể bơi, thiết bị công cộng, bảo trì và phản ánh. Các yêu cầu nghe có vẻ đơn giản, nhưng mỗi yêu cầu cần đủ thông tin và tuân thủ quy tắc khác nhau.

Các pain point mà dự án mô phỏng và giải quyết gồm:

1. **Nhiều loại tiện ích và quy tắc khác nhau.** Mỗi tiện ích có thể có giờ mở cửa, thời lượng sử dụng, sức chứa, số tài nguyên, điều kiện cư dân được phép sử dụng và chính sách hủy riêng.
2. **Yêu cầu bằng ngôn ngữ tự nhiên thường không đủ dữ liệu.** Câu như “Đặt sân tối mai” thiếu loại sân, thời gian và thời lượng. Câu “Khu BBQ bị hỏng” thiếu vị trí và mô tả sự cố.
3. **Nhiều tình huống cần kiểm tra trước khi thực hiện.** Một khung giờ có thể đã kín; hai yêu cầu có thể trùng nhau; người gửi có thể không được phép sửa hoặc hủy lịch của người khác.
4. **Bảo trì và phản ánh là dữ liệu phi cấu trúc.** Ban quản lý cần biết vấn đề gì, ở đâu, mức độ ưu tiên nào và bộ phận nào tiếp nhận trước khi có thể theo dõi xử lý.
5. **Dữ liệu vận hành cần được chuyển thành thông tin hữu ích.** Lịch đặt và phiếu yêu cầu chỉ có ý nghĩa khi BQL có thể thống kê, theo dõi trạng thái và nhận ra các nhóm vấn đề xuất hiện nhiều.

## 3. Mục tiêu

### Mục tiêu sản phẩm

- Xây dựng ứng dụng web có hai vai trò: cư dân và Ban quản lý.
- Cho phép cư dân thực hiện một số nghiệp vụ qua hội thoại.
- Bảo đảm các thay đổi dữ liệu quan trọng đi qua công cụ nghiệp vụ và bước xác nhận phù hợp.
- Cho phép BQL theo dõi yêu cầu, cập nhật trạng thái và xem số liệu tổng hợp.

## 4. Phạm vi 4 tuần

### Có trong phiên bản đầu

| Nhóm chức năng | Phạm vi bắt buộc |
|---|---|
| Đặt tiện ích & Hỏi đáp nội quy | Tra cứu tiện ích, lịch trống và hỏi đáp nội quy/quy định khu đô thị (Knowledge Base / RAG nhẹ); Agent hỏi thông tin còn thiếu; đề xuất khung giờ; đặt, hủy và xem lịch đã đặt. |
| Bảo trì, phản ánh | Cư dân tạo yêu cầu qua hội thoại; Agent hỏi bổ sung và gợi ý phân loại; hệ thống tạo phiếu; BQL phân công và cập nhật trạng thái. |
| Báo cáo vận hành | Thống kê lịch đặt và phiếu theo khoảng thời gian; tổng hợp nhóm phản ánh; Agent tạo báo cáo nháp từ số liệu đã tính. |
| Quản trị | Hai vai trò cư dân/BQL, dữ liệu mẫu, kiểm tra quyền thao tác cơ bản. |

### Chưa thuộc phạm vi bắt buộc

- Ứng dụng di động native.
- Tự động điều phối kỹ thuật viên ngoài các quy tắc mô phỏng đơn giản.
- Dự báo sự cố, tối ưu tuyến đường.
- Hệ thống RAG quy mô lớn xử lý hàng trăm trang PDF pháp lý phức tạp (phiên bản đầu dùng Knowledge Base / RAG gọn nhẹ trên tập nội quy mô phỏng; nâng cấp Full RAG ở bước mở rộng).
- Hệ nhiều Agent phối hợp, thanh toán thật và xuất PDF/Word hoàn chỉnh.
- Huấn luyện hoặc fine-tune mô hình ngôn ngữ.

Nếu tiến độ có rủi ro, ưu tiên giữ luồng đặt tiện ích, tạo phiếu và báo cáo cơ bản; giảm các phần giao diện cầu kỳ, biểu đồ nâng cao và xuất file.

## 5. Bối cảnh Ocean Park 1 và dữ liệu tiện ích

 [Tiện ích Ocean Park](https://market.vinhomes.vn/en/blog/giai-ma-dac-quyen-tien-ich-5-sao-tai-thanh-pho-bien-ho-vinhomes-ocean-park), [thông tin Sapphire 2](https://market.vinhomes.vn/blog/toa-s203-vinhomes-ocean-park), [giới thiệu dự án](https://oceanpark.vinhomes.vn/gioi-thieu-diem-nhan/).

Danh mục dữ liệu mẫu dự kiến:

| Tiện ích | Cách xử lý trong hệ thống mô phỏng |
|---|---|
| Tennis, cầu lông, bóng rổ, bóng chuyền | Đặt một sân cụ thể theo khung giờ. |
| BBQ | Đặt điểm/bếp nướng, lưu số người tham gia. |
| Bể bơi | Tra cứu; có thể đăng ký theo sức chứa nếu hoàn thành luồng chính. |
| Gym ngoài trời | Tra cứu thông tin và gửi phản ánh/báo hỏng. |

Tên sân, số lượng sân, giờ mở cửa, sức chứa, lịch đặt, căn hộ, cư dân và phí trong ứng dụng là dữ liệu giả lập nếu không có nguồn thực tế được xác minh. Các quy tắc dưới đây là **quy tắc thiết kế cho bản demo**, không được trình bày như nội quy của Ocean Park 1.

## 6. Người dùng và quyền hạn

### Cư dân

- Đăng nhập vào tài khoản mô phỏng gắn với một căn hộ.
- Trò chuyện với AI Agent để hỏi thông tin, đặt hoặc hủy tiện ích.
- Tạo yêu cầu bảo trì/phản ánh và xem trạng thái các phiếu của mình.
- Xem lịch đặt của bản thân.

### Ban quản lý

- Xem lịch đặt tiện ích và danh sách phiếu yêu cầu.
- Phân công kỹ thuật viên mô phỏng hoặc cập nhật trạng thái xử lý.
- Xem thống kê và tạo báo cáo nháp.
- Không sử dụng hội thoại của cư dân để thao tác thay đổi dữ liệu nếu không có quyền phù hợp.

## 7. Nghiệp vụ chi tiết

### 7.1. Đặt tiện ích

Ví dụ đầu vào: “Đặt sân cầu lông cho tôi lúc 19 giờ ngày mai trong 1 tiếng.”

Luồng xử lý:

1. Agent xác định ý định đặt tiện ích và trích xuất loại tiện ích, ngày, giờ, thời lượng.
2. Nếu thiếu thông tin, Agent hỏi lại. Ví dụ: chưa có loại sân hoặc chưa có thời gian.
3. Agent gọi công cụ `check_availability` để kiểm tra lịch trống và điều kiện sử dụng.
4. Nếu không có chỗ, Agent đề xuất các khung giờ hoặc sân còn trống.
5. Agent trình bày chi tiết đặt chỗ và yêu cầu cư dân xác nhận.
6. Sau xác nhận, Agent gọi `create_booking`.
7. Backend kiểm tra lại quyền và xung đột lịch ngay trước khi ghi dữ liệu.
8. Hệ thống thông báo kết quả và cập nhật lịch của cư dân.

Quy tắc mô phỏng tối thiểu:

- Một tài nguyên riêng chỉ có một lượt đặt trong cùng một khoảng thời gian.
- Một lượt đặt phải nằm trong giờ mở cửa của tiện ích.
- Người dùng chỉ được xem hoặc hủy lịch của chính mình.
- Hệ thống yêu cầu xác nhận trước khi tạo hoặc hủy đặt chỗ.
- Có thể cấu hình thời lượng tối thiểu/tối đa và số lượt đặt tối đa mỗi tuần nếu còn thời gian.

### 7.2. Bảo trì và phản ánh

Ví dụ đầu vào: “Đèn ở sân bóng rổ gần tòa S2.03 không sáng.”

Luồng xử lý:

1. Agent nhận mô tả và xác định loại yêu cầu: bảo trì, vệ sinh, an ninh hoặc góp ý.
2. Agent hỏi vị trí và thông tin còn thiếu.
3. Agent đề xuất mức ưu tiên dựa trên tập luật mô phỏng; BQL có quyền điều chỉnh.
4. Sau xác nhận, Agent gọi `create_ticket` để tạo phiếu.
5. BQL xem phiếu, phân công kỹ thuật viên mô phỏng và cập nhật trạng thái.
6. Cư dân theo dõi trạng thái: `mới tạo`, `đã tiếp nhận`, `đang xử lý`, `hoàn thành` hoặc `đã đóng`.

Trong phiên bản đầu, Agent chỉ **gợi ý** phân loại và mức ưu tiên. BQL là người xác nhận quyết định xử lý.

### 7.3. Báo cáo vận hành

Ví dụ đầu vào của BQL: “Tổng hợp tình hình sử dụng tiện ích và phản ánh trong tuần này.”

Luồng xử lý:

1. Backend truy vấn số liệu theo thời gian: số lượt đặt, số lượt hủy, số phiếu mới, trạng thái phiếu và nhóm vấn đề.
2. Agent nhận số liệu đã tính cùng danh sách sự kiện liên quan.
3. Agent tạo bản báo cáo nháp bằng tiếng Việt, nêu số liệu và xu hướng mô tả.
4. BQL xem, chỉnh sửa hoặc duyệt báo cáo.

Agent không được tự tạo số liệu. Mọi số lượng và tỷ lệ phải bắt nguồn từ truy vấn cơ sở dữ liệu.

## 8. Kiến trúc dự kiến

```text
Người dùng
    │
    ▼
Giao diện web
    │
    ▼
Backend / API ───── Cơ sở dữ liệu
    │                    │
    ▼                    ▼
AI Agent            Người dùng, tiện ích, lịch đặt,
(LangGraph)         phiếu yêu cầu, kỹ thuật viên
    │
    ▼
AI API + Function Calling
```

Vai trò của từng phần:

| Thành phần | Trách nhiệm |
|---|---|
| Giao diện web | Hiển thị hội thoại, lịch, phiếu và báo cáo cho cư dân/BQL. |
| Backend | Xác thực, phân quyền, kiểm tra quy tắc và cung cấp API. |
| Cơ sở dữ liệu | Lưu người dùng, căn hộ, tiện ích, lịch đặt, phiếu và trạng thái. |
| AI Agent | Hiểu yêu cầu, hỏi thông tin thiếu, chọn công cụ và diễn đạt kết quả. |
| Công cụ nghiệp vụ | Truy vấn lịch, tạo/hủy lịch, tạo/cập nhật phiếu, lấy thống kê. |
| API Gemini | Cung cấp khả năng hiểu và sinh ngôn ngữ; không thay thế cơ sở dữ liệu hoặc luật nghiệp vụ. |

## 9. Công nghệ dự kiến

Các lựa chọn dưới đây sẽ được chốt sau khi khảo sát repo và chạy thử trong tuần đầu:

| Tầng | Lựa chọn dự kiến |
|---|---|
| Mô hình ngôn ngữ | Gemini API |
| Điều phối Agent | LangGraph và Function Calling |
| Backend | Python/FastAPI hoặc backend của repository nền phù hợp |
| Cơ sở dữ liệu | PostgreSQL hoặc SQLite cho bản demo đầu tiên |
| Giao diện | Next.js/React hoặc frontend của repository nền phù hợp |
| Phân quyền và xác thực | Cơ chế đơn giản theo vai trò, có thể dùng Supabase nếu phù hợp |
| Triển khai | Railway/Render/Vercel hoặc môi trường phù hợp sau khi hệ thống chạy ổn định |

Không chọn công nghệ chỉ vì phổ biến. Tiêu chí ưu tiên là chạy được trong 4 tuần, có tài liệu, phù hợp với repo nền và giúp người thực hiện hiểu được hệ thống.

## 10. Mô hình dữ liệu tối thiểu

| Bảng/đối tượng | Thuộc tính chính |
|---|---|
| `users` | id, họ tên, email, vai trò, apartment_id |
| `apartments` | id, mã căn hộ, tòa/phân khu mô phỏng |
| `amenities` | id, tên, loại, giờ mở cửa, mô tả, quy tắc |
| `resources` | id, amenity_id, tên sân/điểm/bếp, sức chứa, trạng thái |
| `bookings` | id, resident_id, resource_id, thời gian bắt đầu/kết thúc, trạng thái |
| `tickets` | id, resident_id, loại, mô tả, vị trí, mức ưu tiên, trạng thái |
| `technicians` | id, tên, chuyên môn, trạng thái khả dụng |
| `ticket_assignments` | ticket_id, technician_id, thời điểm phân công |
| `conversation_logs` | id, user_id, nội dung, thời điểm, trạng thái phiên hội thoại |

## 11. Công cụ mà Agent được phép gọi

| Công cụ | Mục đích |
|---|---|
| `search_amenities` | Tìm tiện ích theo tên hoặc loại, kèm giờ mở cửa và quy tắc riêng. |
| `search_regulations` | Tra cứu nội quy, quy định chung của khu đô thị từ kho tri thức (Knowledge Base / RAG). |
| `check_availability` | Kiểm tra tài nguyên trống trong một thời gian. |
| `create_booking` | Tạo lịch đặt sau khi cư dân xác nhận. |
| `cancel_booking` | Hủy lịch đặt của chính cư dân. |
| `get_my_bookings` | Xem lịch đã đặt của cư dân hiện tại. |
| `create_ticket` | Tạo phiếu bảo trì/phản ánh sau khi đủ thông tin. |
| `get_ticket_status` | Tra cứu trạng thái phiếu. |
| `assign_ticket` | BQL phân công người xử lý. |
| `update_ticket_status` | BQL cập nhật tiến độ phiếu. |
| `get_operational_statistics` | Truy vấn số liệu phục vụ báo cáo. |

Các công cụ tạo, hủy hoặc cập nhật dữ liệu phải nhận `user_id`/vai trò từ phiên đăng nhập phía server. Agent không được tự truyền hoặc tự tin tưởng mã người dùng do người chat cung cấp.

## 12. Nguyên tắc an toàn và tính đúng đắn

- Model chỉ hỗ trợ hiểu ngôn ngữ và điều phối công cụ.
- Cơ sở dữ liệu là nguồn dữ liệu chính thức của bản demo.
- Backend kiểm tra quyền và xung đột lịch, kể cả khi Agent đã kiểm tra ở bước trước.
- Người dùng xác nhận trước thao tác tạo hoặc hủy lịch.
- BQL duyệt các quyết định cần đánh giá nghiệp vụ, đặc biệt là phân công và mức ưu tiên.
- Báo cáo chỉ dựa trên kết quả truy vấn; Agent không được bịa số liệu.
- Không đưa khóa API, dữ liệu cá nhân thật hoặc dữ liệu nội bộ của khu đô thị vào repository.

## 13. Kế hoạch 4 tuần

| Tuần | Công việc | Đầu ra |
|---|---|---|
| 1 | Chốt yêu cầu; khảo sát, chạy thử 1–2 repo; thiết kế dữ liệu; dựng khung ứng dụng; thử API Gemini và gọi công cụ. | Agent trả lời câu hỏi lịch tiện ích dựa trên dữ liệu mẫu. |
| 2 | Hoàn thiện luồng đặt/hủy; giao diện lịch; kiểm tra trùng lịch, quyền truy cập và xác nhận thao tác. | Demo hoàn chỉnh đặt tiện ích. |
| 3 | Xây dựng tạo phiếu, màn hình BQL, cập nhật trạng thái, thống kê và báo cáo nháp. | Tích hợp đủ ba nhóm chức năng. |
| 4 | Chuẩn bị dữ liệu thử nghiệm; kiểm thử; sửa lỗi; triển khai demo; hoàn thiện báo cáo, slide và video dự phòng. | Sản phẩm bàn giao và kết quả đánh giá. |

Phương pháp làm việc: phát triển lặp theo định hướng Agile, chu kỳ một tuần. Mỗi tuần có một phiên bản chạy được, buổi rà soát ngắn và điều chỉnh backlog cho tuần tiếp theo.

## 14. Đánh giá sản phẩm

Hệ thống được đánh giá bằng bộ kịch bản trên dữ liệu mô phỏng, không phải thử nghiệm vận hành thật.

| Tiêu chí | Cách đánh giá |
|---|---|
| Hoàn thành hội thoại | Số kịch bản Agent thu thập đủ thông tin và gọi đúng công cụ / tổng số kịch bản. |
| Tính đúng đắn đặt lịch | Kiểm tra các ca hợp lệ, trùng lịch, hết chỗ, thiếu thông tin và sai quyền. |
| Phân loại phiếu | So sánh nhãn Agent đề xuất với nhãn chuẩn bị trước trên tập yêu cầu mô phỏng. |
| Độ chính xác báo cáo | Đối chiếu số liệu trong báo cáo với kết quả truy vấn cơ sở dữ liệu. |
| Trải nghiệm thao tác | Ghi nhận số lượt hỏi lại, lỗi API và thời gian phản hồi trong các kịch bản chính. |

Tập kịch bản tối thiểu nên có:

- Đặt sân với đầy đủ thông tin.
- Đặt sân thiếu ngày hoặc thiếu thời gian.
- Đặt khung giờ đã kín và nhận đề xuất thay thế.
- Hai người cùng cố đặt một sân trong cùng khung giờ.
- Hủy lịch của bản thân và thử hủy lịch của người khác.
- Gửi yêu cầu bảo trì thiếu vị trí.
- Gửi phản ánh để Agent đề xuất phân loại.
- BQL cập nhật phiếu và yêu cầu báo cáo theo tuần.

## 15. Kết quả bàn giao

- Mã nguồn ứng dụng.
- Ứng dụng web demo hoặc hướng dẫn chạy cục bộ.
- Cơ sở dữ liệu/dữ liệu mẫu và hướng dẫn khởi tạo.
- Tài liệu kiến trúc, mô hình dữ liệu và hướng dẫn sử dụng.
- Bộ kịch bản kiểm thử cùng kết quả đánh giá.
- Slide thuyết trình kế hoạch và slide/báo cáo tổng kết.

## 16. Hướng phát triển thành ĐATN

Sau khi bản thử nghiệm chạy ổn định, có thể chọn một bài toán hẹp và khó hơn để nghiên cứu:

- **Nâng cấp hệ thống RAG (Retrieval-Augmented Generation) chuyên sâu cho Sổ tay cư dân & Văn bản quy định:** Xây dựng pipeline bóc tách tài liệu PDF nhiều trang (chunking theo cấu trúc Điều/Khoản), kết hợp Hybrid Search (Vector Embedding + BM25), Reranking và trích dẫn chính xác điều khoản để giải đáp các tình huống nội quy phức tạp.
- Điều phối kỹ thuật viên theo kỹ năng, lịch làm việc, thời gian xử lý và vị trí.
- Phân bổ tiện ích khi nhiều nhóm cư dân cạnh tranh khung giờ giới hạn.
- Thiết kế hàm mục tiêu, ràng buộc và so sánh thuật toán tối ưu với phương án quy tắc hoặc thủ công.
- Thu thập dữ liệu thực tế thông qua khảo sát có sự đồng ý, rồi đánh giá trải nghiệm và hiệu quả vận hành.

Phần này là hướng nghiên cứu tiếp theo, không phải cam kết của Project 1.

## 17. Tài liệu tham khảo bối cảnh

- [Giới thiệu Vinhomes Ocean Park](https://oceanpark.vinhomes.vn/gioi-thieu-diem-nhan/)
- [Tiện ích Vinhomes Ocean Park](https://market.vinhomes.vn/en/blog/giai-ma-dac-quyen-tien-ich-5-sao-tai-thanh-pho-bien-ho-vinhomes-ocean-park)
- [Thông tin tiện ích Sapphire 2](https://market.vinhomes.vn/blog/toa-s203-vinhomes-ocean-park)
- [Mô tả ứng dụng Vinhomes Resident trên App Store](https://apps.apple.com/vn/app/vinhomes-resident/id6450522818)
- [Khảo sát nguồn công khai chi tiết](research/ocean-park-1-khao-sat.md)
- [Kết quả kiểm thử và đánh giá hệ thống](docs/05-ket-qua-danh-gia.md)

## 18. Hướng dẫn cài đặt, chạy hệ thống và kiểm thử

### 18.1. Khởi chạy Backend (FastAPI + LangGraph + SQLite)

```bash
cd backend
cp .env.example .env
# Điền GEMINI_API_KEY vào file .env (Nếu để trống, hệ thống tự động dùng bộ điều phối deterministic phục vụ kiểm thử/offline demo)
python -m pip install -r requirements.txt
python -m app.seed.seed --reset
python -m uvicorn app.main:app --reload --port 8000
```

- Tài liệu Swagger OpenAPI trực quan: `http://localhost:8000/docs`
- Kiểm tra trạng thái hệ thống: `http://localhost:8000/api/health`

### 18.2. Khởi chạy Frontend (React + Vite + TypeScript)

```bash
cd frontend
npm install
npm run dev
```

- Truy cập giao diện web tại: `http://localhost:5173`
- Hỗ trợ chuyển nhanh giữa 4 tài khoản Cư dân (`S2.03-1208`, `S2.03-0810`, `S1.06-1502`, `R1.02-0905`) và tài khoản Ban Quản lý (`manager@oceanpark.demo`, mật khẩu mặc định: `demo123`).

### 18.3. Chạy bộ kiểm thử tự động & đánh giá kịch bản

```bash
cd backend
# 1. Chạy kiểm thử đơn vị, tích hợp, đồng thời (race condition) và RBAC
python -m pytest -v

# 2. Chạy bộ 22 kịch bản hội thoại + 30 mẫu phân loại phiếu + đối chiếu báo cáo SQL
python -m eval.run_eval --check
```

### 18.4. Khởi chạy bằng Docker Compose & Quy trình DevOps (Local-First)

```bash
# 1. Sao chép file biến môi trường và khởi chạy toàn bộ hệ thống (Backend + Frontend Nginx)
cp .env.example .env
docker compose up --build
```

- Giao diện Web: `http://localhost:5173` · Swagger API: `http://localhost:8000/docs` · Healthcheck: `http://localhost:8000/api/health`
- Chạy trọn bộ kiểm tra CI tại local trước khi commit/push:
  - **Windows PowerShell:** `.\scripts\dev.ps1 check`
  - **Linux / macOS / Git Bash:** `make check`
- Tài liệu chi tiết:
  - Quy trình DevOps, CI/CD & Versioning: [docs/06-quy-trinh-devops.md](docs/06-quy-trinh-devops.md)
  - Đặc tả Spec & Ma trận truy vết (`FT → UC → US → AC → TC`): [specs/TRACEABILITY_MATRIX.md](specs/TRACEABILITY_MATRIX.md)
  - Lịch sử phiên bản: [CHANGELOG.md](CHANGELOG.md)


