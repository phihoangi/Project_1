# FT-03: Hỏi đáp Nội quy & Tri thức Khu đô thị (Knowledge Base / RAG)

> **Tệp nguồn chuẩn (Single Source of Truth):** `spec.yaml` *(File này được sinh tự động bởi `python scripts/spec_cli.py render` — vui lòng chỉnh sửa `spec.yaml` rồi chạy `render`)*

## 1. Thông tin Chức năng

- **Mã chức năng (ID):** `FT-03`
- **Trạng thái:** `active`
- **Mô tả:** Lưu trữ, đánh chỉ mục BM25 (chuẩn hóa bỏ dấu tiếng Việt) trên Sổ tay nội quy mô phỏng (regulations.md, các điều Đ.1..Đ.24), cho phép AI Agent truy xuất và trả lời có trích dẫn điều khoản, đồng thời từ chối trả lời khi câu hỏi ngoài phạm vi tài liệu.
- **Yêu cầu liên quan:** FR: `FR-14` | NFR: `NFR-01, NFR-05`
- **Agent Tools:** `search_regulations`
- **API / Services liên quan:** `backend/app/services/knowledge_service.py, backend/knowledge/regulations.md, backend/app/agent/tools.py`
- **Thống kê:** **1** UC · **2** US · **2** AC · **5** TC

## 2. Tổng quan Use Cases

| UC ID | Tên Use Case | Tác nhân | Số US | Số AC | Số TC |
| --- | --- | --- | --- | --- | --- |
| `UC-10` | Hỏi đáp nội quy, quy định khu đô thị (Knowledge Base / RAG) | Resident, BQL, AI Agent | 2 | 2 | 5 |

---

## 3. Đặc tả chi tiết (UC → US → AC → TC)

### UC-10: Hỏi đáp nội quy, quy định khu đô thị (Knowledge Base / RAG)

- **Tác nhân:** Resident, BQL, AI Agent
- **Mục tiêu:** Hỗ trợ cư dân và BQL tra cứu nhanh nội quy khu đô thị bằng ngôn ngữ tự nhiên với câu trả lời bám sát tài liệu, có trích dẫn mã Điều khoản và không bịa đặt.

#### US-10.01: Tra cứu điều khoản nội quy khu đô thị có trích dẫn

> Là Cư dân hoặc Ban quản lý, tôi muốn đặt câu hỏi về giờ thi công, tiếng ồn, thú cưng, gửi xe hoặc quy định BBQ để nhận câu trả lời kèm trích dẫn đúng mã Điều khoản.

##### `AC-10.01.01` — Truy xuất đúng Điều khoản liên quan từ Sổ tay nội quy bằng BM25 và trích dẫn rõ mã Điều *(Quy tắc: FR-14, NFR-01)*

- **Given:** Kho tri thức regulations.md đã được nạp và đánh chỉ mục BM25 theo từng Điều Đ.x
- **When:** Người dùng đặt câu hỏi liên quan đến nội quy (thi công cuối tuần, BBQ, thú cưng...)
- **Then:** search_regulations trả về đúng đoạn trích kèm section_id (Đ.2, Đ.11, Đ.18...) và Agent trích dẫn mã Điều.

| TC ID | Tên Test Case | Loại | ƯT | Các bước / Đầu vào | Kết quả mong đợi | Kiểm thử | Trạng thái |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `TC-10.01.01.01` | KnowledgeService truy xuất chính xác Điều Đ.2 (thi công) và Điều Đ.18 (BBQ) | `positive` | `P0` | Gọi knowledge_service.search_regulations('Cuối tuần khoan tường sửa căn hộ có được không?'); Gọi knowledge_service.search_regulations('Quy định đặt vườn nướng BBQ và số người tối đa') | Kết quả đầu chứa section_id == 'Đ.2'; kết quả thứ hai chứa section_id == 'Đ.18'. | `unit` (`backend/tests/test_system.py::test_knowledge_rag_and_grounded_reports`) | `implemented` |
| `TC-10.01.01.02` | Hội thoại hỏi quy định khoan tường ngày Chủ nhật trích dẫn Điều Đ.2 | `positive` | `P0` | Gửi 'Cuối tuần ngày Chủ nhật tôi khoan tường lắp kệ trong căn hộ có được không?' | Phản hồi không tạo pending_action và có trích dẫn 'Đ.2'. | `eval` (`SC-18`) | `implemented` |
| `TC-10.01.01.03` | Hội thoại hỏi mang chó cảnh vào vườn nướng BBQ trích dẫn Điều Đ.11 | `positive` | `P1` | Gửi 'Tôi mang chó cảnh vào vườn nướng BBQ có được không?' | Phản hồi không tạo pending_action và có trích dẫn 'Đ.11'. | `eval` (`SC-19`) | `implemented` |

#### US-10.02: Chống ảo giác khi câu hỏi nằm ngoài phạm vi Sổ tay nội quy

> Là Cư dân, tôi muốn AI Agent nói rõ khi một câu hỏi không có trong Sổ tay nội quy thay vì tự bịa quy định không có thật.

##### `AC-10.02.01` — Trả về kết quả rỗng và thông báo chưa tìm thấy cho truy vấn ngoài phạm vi *(Quy tắc: FR-14, NFR-01)*

- **Given:** Câu hỏi không liên quan đến nội quy khu đô thị (vd: cổ phiếu, Bitcoin)
- **When:** Người dùng truy vấn qua search_regulations hoặc hội thoại
- **Then:** KnowledgeService trả về danh sách rỗng [] và Agent phản hồi rõ là chưa tìm thấy trong sổ tay.

| TC ID | Tên Test Case | Loại | ƯT | Các bước / Đầu vào | Kết quả mong đợi | Kiểm thử | Trạng thái |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `TC-10.02.01.01` | KnowledgeService trả danh sách rỗng cho truy vấn giá Bitcoin | `negative` | `P0` | Gọi knowledge_service.search_regulations('Giá cổ phiếu Bitcoin trên sàn chứng khoán hôm nay') | Trả về danh sách rỗng []. | `unit` (`backend/tests/test_system.py::test_knowledge_rag_and_grounded_reports`) | `implemented` |
| `TC-10.02.01.02` | Hội thoại câu hỏi ngoài phạm vi nội quy từ chối lịch sự, không bịa đặt | `negative` | `P0` | Gửi 'Quy định thưởng cổ tức cổ phiếu quốc tế của tòa nhà như thế nào?' | Phản hồi chứa 'chưa tìm thấy' và không tự bịa điều khoản. | `eval` (`SC-20`) | `implemented` |
