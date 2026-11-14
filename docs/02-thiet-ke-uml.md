# Giai đoạn 2: Thiết kế Hệ thống bằng Sơ đồ UML (Draw.io XML)

> Tài liệu này cụ thể hóa kết quả phân tích từ [01-phan-tich-he-thong.md](./01-phan-tich-he-thong.md) thành các sơ đồ thiết kế UML định dạng **Draw.io XML (`<mxfile>`)**.
>
> **Cách sử dụng:**
> 1. **Mở trực tiếp:** Mở file tổng hợp 6 trang sơ đồ tại [thiet-ke-uml.drawio](./thiet-ke-uml.drawio) bằng ứng dụng **Draw.io Desktop**, trang web [app.diagrams.net](https://app.diagrams.net), hoặc cài extension **Draw.io Integration** ngay trong VS Code.
> 2. **Copy-paste từng sơ đồ:** Sao chép đoạn mã `<mxfile>...</mxfile>` của từng sơ đồ bên dưới, vào [app.diagrams.net](https://app.diagrams.net) chọn **Extras $\rightarrow$ Edit Diagram...** và dán vào.

---

## 1. Sơ đồ Ca sử dụng (Use Case Diagram)

Biểu diễn 2 tác nhân chính (**Cư dân**, **Ban quản lý**), tác nhân phụ (**AI Agent / Gemini API**) và 10 Use Cases (bao gồm **UC-10: Hỏi đáp nội quy khu đô thị qua RAG / Knowledge Base**):

```xml
<mxfile host="app.diagrams.net" agent="Antigravity" version="24.0.0">
  <diagram id="use-case-diagram" name="1. Use Case Diagram">
    <mxGraphModel dx="1422" dy="794" grid="1" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" pageScale="1" pageWidth="1169" pageHeight="827" math="0" shadow="0">
      <root>
        <mxCell id="0" />
        <mxCell id="1" parent="0" />
        <mxCell id="sys_box" value="Hệ thống AI Agent Dịch vụ Cư dân Vinhomes Ocean Park 1" style="swimlane;whiteSpace=wrap;html=1;startSize=30;fillColor=#f8cecc;strokeColor=#b85450;fontStyle=1;fontSize=14;" vertex="1" parent="1">
          <mxGeometry x="260" y="30" width="600" height="750" as="geometry" />
        </mxCell>
        <mxCell id="uc01" value="UC-01: Đăng nhập / Chuyển đổi vai trò mô phỏng" style="ellipse;whiteSpace=wrap;html=1;fillColor=#dae8fc;strokeColor=#6c8ebf;fontSize=12;" vertex="1" parent="sys_box">
          <mxGeometry x="140" y="45" width="320" height="50" as="geometry" />
        </mxCell>
        <mxCell id="uc02" value="UC-02: Tra cứu tiện ích &amp; Kiểm tra lịch trống" style="ellipse;whiteSpace=wrap;html=1;fillColor=#d5e8d4;strokeColor=#82b366;fontSize=12;" vertex="1" parent="sys_box">
          <mxGeometry x="40" y="120" width="290" height="55" as="geometry" />
        </mxCell>
        <mxCell id="uc03" value="UC-03: Đặt tiện ích qua hội thoại AI Agent" style="ellipse;whiteSpace=wrap;html=1;fillColor=#d5e8d4;strokeColor=#82b366;fontSize=12;" vertex="1" parent="sys_box">
          <mxGeometry x="240" y="200" width="300" height="55" as="geometry" />
        </mxCell>
        <mxCell id="uc04" value="UC-04: Xem và Hủy lịch đặt tiện ích cá nhân" style="ellipse;whiteSpace=wrap;html=1;fillColor=#d5e8d4;strokeColor=#82b366;fontSize=12;" vertex="1" parent="sys_box">
          <mxGeometry x="140" y="280" width="320" height="55" as="geometry" />
        </mxCell>
        <mxCell id="uc10" value="UC-10: Hỏi đáp nội quy, quy định khu đô thị (RAG / Knowledge Base)" style="ellipse;whiteSpace=wrap;html=1;fillColor=#e1d5e7;strokeColor=#9673a6;fontSize=12;fontStyle=1;" vertex="1" parent="sys_box">
          <mxGeometry x="120" y="355" width="360" height="55" as="geometry" />
        </mxCell>
        <mxCell id="uc05" value="UC-05: Gửi yêu cầu bảo trì / phản ánh qua AI Agent" style="ellipse;whiteSpace=wrap;html=1;fillColor=#fff2cc;strokeColor=#d6b656;fontSize=12;" vertex="1" parent="sys_box">
          <mxGeometry x="130" y="430" width="340" height="55" as="geometry" />
        </mxCell>
        <mxCell id="uc06" value="UC-06: Theo dõi trạng thái phiếu yêu cầu cá nhân" style="ellipse;whiteSpace=wrap;html=1;fillColor=#fff2cc;strokeColor=#d6b656;fontSize=12;" vertex="1" parent="sys_box">
          <mxGeometry x="130" y="505" width="340" height="50" as="geometry" />
        </mxCell>
        <mxCell id="uc07" value="UC-07: Giám sát lịch đặt tiện ích toàn khu" style="ellipse;whiteSpace=wrap;html=1;fillColor=#ffe6cc;strokeColor=#d79b00;fontSize=12;" vertex="1" parent="sys_box">
          <mxGeometry x="140" y="575" width="320" height="50" as="geometry" />
        </mxCell>
        <mxCell id="uc08" value="UC-08: Phân công KTV &amp; Cập nhật trạng thái phiếu" style="ellipse;whiteSpace=wrap;html=1;fillColor=#ffe6cc;strokeColor=#d79b00;fontSize=12;" vertex="1" parent="sys_box">
          <mxGeometry x="130" y="635" width="340" height="50" as="geometry" />
        </mxCell>
        <mxCell id="uc09" value="UC-09: Xem thống kê &amp; Tạo báo cáo vận hành nháp với AI" style="ellipse;whiteSpace=wrap;html=1;fillColor=#ffe6cc;strokeColor=#d79b00;fontSize=12;" vertex="1" parent="sys_box">
          <mxGeometry x="120" y="695" width="360" height="50" as="geometry" />
        </mxCell>
        <mxCell id="inc1" value="&amp;lt;&amp;lt;include&amp;gt;&amp;gt;" style="edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=1;dashed=1;endArrow=open;endFill=0;" edge="1" parent="sys_box" source="uc03" target="uc02">
          <mxGeometry relative="1" as="geometry" />
        </mxCell>
        <mxCell id="actor_resident" value="Cư dân&#xa;(Resident)" style="shape=umlActor;verticalLabelPosition=bottom;verticalAlign=top;html=1;outlineConnect=0;fontStyle=1;" vertex="1" parent="1">
          <mxGeometry x="80" y="220" width="50" height="90" as="geometry" />
        </mxCell>
        <mxCell id="actor_manager" value="Ban quản lý&#xa;(BQL)" style="shape=umlActor;verticalLabelPosition=bottom;verticalAlign=top;html=1;outlineConnect=0;fontStyle=1;" vertex="1" parent="1">
          <mxGeometry x="80" y="560" width="50" height="90" as="geometry" />
        </mxCell>
        <mxCell id="actor_llm" value="AI Agent /&#xa;Gemini API" style="shape=umlActor;verticalLabelPosition=bottom;verticalAlign=top;html=1;outlineConnect=0;fontStyle=1;" vertex="1" parent="1">
          <mxGeometry x="990" y="360" width="50" height="90" as="geometry" />
        </mxCell>
        <mxCell id="e_r1" style="endArrow=none;html=1;" edge="1" parent="1" source="actor_resident" target="uc01"><mxGeometry relative="1" as="geometry" /></mxCell>
        <mxCell id="e_r2" style="endArrow=none;html=1;" edge="1" parent="1" source="actor_resident" target="uc02"><mxGeometry relative="1" as="geometry" /></mxCell>
        <mxCell id="e_r3" style="endArrow=none;html=1;" edge="1" parent="1" source="actor_resident" target="uc03"><mxGeometry relative="1" as="geometry" /></mxCell>
        <mxCell id="e_r4" style="endArrow=none;html=1;" edge="1" parent="1" source="actor_resident" target="uc04"><mxGeometry relative="1" as="geometry" /></mxCell>
        <mxCell id="e_r10" style="endArrow=none;html=1;" edge="1" parent="1" source="actor_resident" target="uc10"><mxGeometry relative="1" as="geometry" /></mxCell>
        <mxCell id="e_r5" style="endArrow=none;html=1;" edge="1" parent="1" source="actor_resident" target="uc05"><mxGeometry relative="1" as="geometry" /></mxCell>
        <mxCell id="e_r6" style="endArrow=none;html=1;" edge="1" parent="1" source="actor_resident" target="uc06"><mxGeometry relative="1" as="geometry" /></mxCell>
        <mxCell id="e_m1" style="endArrow=none;html=1;" edge="1" parent="1" source="actor_manager" target="uc01"><mxGeometry relative="1" as="geometry" /></mxCell>
        <mxCell id="e_m10" style="endArrow=none;html=1;" edge="1" parent="1" source="actor_manager" target="uc10"><mxGeometry relative="1" as="geometry" /></mxCell>
        <mxCell id="e_m7" style="endArrow=none;html=1;" edge="1" parent="1" source="actor_manager" target="uc07"><mxGeometry relative="1" as="geometry" /></mxCell>
        <mxCell id="e_m8" style="endArrow=none;html=1;" edge="1" parent="1" source="actor_manager" target="uc08"><mxGeometry relative="1" as="geometry" /></mxCell>
        <mxCell id="e_m9" style="endArrow=none;html=1;" edge="1" parent="1" source="actor_manager" target="uc09"><mxGeometry relative="1" as="geometry" /></mxCell>
        <mxCell id="e_l2" style="endArrow=none;html=1;" edge="1" parent="1" source="uc02" target="actor_llm"><mxGeometry relative="1" as="geometry" /></mxCell>
        <mxCell id="e_l3" style="endArrow=none;html=1;" edge="1" parent="1" source="uc03" target="actor_llm"><mxGeometry relative="1" as="geometry" /></mxCell>
        <mxCell id="e_l4" style="endArrow=none;html=1;" edge="1" parent="1" source="uc04" target="actor_llm"><mxGeometry relative="1" as="geometry" /></mxCell>
        <mxCell id="e_l10" style="endArrow=none;html=1;" edge="1" parent="1" source="uc10" target="actor_llm"><mxGeometry relative="1" as="geometry" /></mxCell>
        <mxCell id="e_l5" style="endArrow=none;html=1;" edge="1" parent="1" source="uc05" target="actor_llm"><mxGeometry relative="1" as="geometry" /></mxCell>
        <mxCell id="e_l9" style="endArrow=none;html=1;" edge="1" parent="1" source="uc09" target="actor_llm"><mxGeometry relative="1" as="geometry" /></mxCell>
      </root>
    </mxGraphModel>
  </diagram>
</mxfile>
```

---

## 2. Sơ đồ Lớp (Class Diagram)

Biểu diễn 9 lớp thực thể CSDL (`Apartment`, `User`, `ConversationLog`, `Amenity`, `Resource`, `Booking`, `Ticket`, `TicketAssignment`, `Technician`), thực thể tri thức RAG (`RegulationChunk`) và 5 lớp điều phối/dịch vụ (`AgentOrchestrator`, `BookingService`, `TicketService`, `ReportService`, `KnowledgeService`):

```xml
<mxfile host="app.diagrams.net" agent="Antigravity" version="24.0.0">
  <diagram id="class-diagram" name="2. Class Diagram">
    <mxGraphModel dx="1422" dy="794" grid="1" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" pageScale="1" pageWidth="1654" pageHeight="1169" math="0" shadow="0">
      <root>
        <mxCell id="0" />
        <mxCell id="1" parent="0" />
        <mxCell id="cls_apt" value="&lt;p style=&quot;margin:0px;margin-top:4px;text-align:center;&quot;&gt;&lt;b&gt;Apartment&lt;/b&gt;&lt;/p&gt;&lt;hr size=&quot;1&quot;/&gt;&lt;p style=&quot;margin:0 0 0 4px;&quot;&gt;+ id: int&lt;br/&gt;+ apartment_code: string&lt;br/&gt;+ building: string&lt;br/&gt;+ zone: string&lt;/p&gt;" style="verticalAlign=top;align=left;overflow=fill;fontSize=12;fontFamily=Helvetica;html=1;whiteSpace=wrap;fillColor=#dae8fc;strokeColor=#6c8ebf;" vertex="1" parent="1">
          <mxGeometry x="40" y="40" width="200" height="120" as="geometry" />
        </mxCell>
        <mxCell id="cls_user" value="&lt;p style=&quot;margin:0px;margin-top:4px;text-align:center;&quot;&gt;&lt;b&gt;User&lt;/b&gt;&lt;/p&gt;&lt;hr size=&quot;1&quot;/&gt;&lt;p style=&quot;margin:0 0 0 4px;&quot;&gt;+ id: int&lt;br/&gt;+ full_name: string&lt;br/&gt;+ email: string&lt;br/&gt;+ role: string (resident|manager)&lt;br/&gt;+ apartment_id: int&lt;/p&gt;" style="verticalAlign=top;align=left;overflow=fill;fontSize=12;fontFamily=Helvetica;html=1;whiteSpace=wrap;fillColor=#dae8fc;strokeColor=#6c8ebf;" vertex="1" parent="1">
          <mxGeometry x="40" y="220" width="210" height="140" as="geometry" />
        </mxCell>
        <mxCell id="cls_conv" value="&lt;p style=&quot;margin:0px;margin-top:4px;text-align:center;&quot;&gt;&lt;b&gt;ConversationLog&lt;/b&gt;&lt;/p&gt;&lt;hr size=&quot;1&quot;/&gt;&lt;p style=&quot;margin:0 0 0 4px;&quot;&gt;+ id: int&lt;br/&gt;+ user_id: int&lt;br/&gt;+ session_id: string&lt;br/&gt;+ sender_role: string&lt;br/&gt;+ content: text&lt;br/&gt;+ created_at: datetime&lt;/p&gt;" style="verticalAlign=top;align=left;overflow=fill;fontSize=12;fontFamily=Helvetica;html=1;whiteSpace=wrap;fillColor=#dae8fc;strokeColor=#6c8ebf;" vertex="1" parent="1">
          <mxGeometry x="40" y="430" width="210" height="150" as="geometry" />
        </mxCell>
        <mxCell id="cls_amenity" value="&lt;p style=&quot;margin:0px;margin-top:4px;text-align:center;&quot;&gt;&lt;b&gt;Amenity&lt;/b&gt;&lt;/p&gt;&lt;hr size=&quot;1&quot;/&gt;&lt;p style=&quot;margin:0 0 0 4px;&quot;&gt;+ id: int&lt;br/&gt;+ name: string&lt;br/&gt;+ category: string&lt;br/&gt;+ open_time: string&lt;br/&gt;+ close_time: string&lt;br/&gt;+ max_duration_minutes: int&lt;br/&gt;+ requires_booking: bool&lt;br/&gt;+ rules: text&lt;/p&gt;" style="verticalAlign=top;align=left;overflow=fill;fontSize=12;fontFamily=Helvetica;html=1;whiteSpace=wrap;fillColor=#d5e8d4;strokeColor=#82b366;" vertex="1" parent="1">
          <mxGeometry x="340" y="40" width="220" height="180" as="geometry" />
        </mxCell>
        <mxCell id="cls_resource" value="&lt;p style=&quot;margin:0px;margin-top:4px;text-align:center;&quot;&gt;&lt;b&gt;Resource&lt;/b&gt;&lt;/p&gt;&lt;hr size=&quot;1&quot;/&gt;&lt;p style=&quot;margin:0 0 0 4px;&quot;&gt;+ id: int&lt;br/&gt;+ amenity_id: int&lt;br/&gt;+ name: string&lt;br/&gt;+ capacity: int&lt;br/&gt;+ status: string&lt;br/&gt;+ location_detail: string&lt;/p&gt;" style="verticalAlign=top;align=left;overflow=fill;fontSize=12;fontFamily=Helvetica;html=1;whiteSpace=wrap;fillColor=#d5e8d4;strokeColor=#82b366;" vertex="1" parent="1">
          <mxGeometry x="640" y="40" width="210" height="150" as="geometry" />
        </mxCell>
        <mxCell id="cls_booking" value="&lt;p style=&quot;margin:0px;margin-top:4px;text-align:center;&quot;&gt;&lt;b&gt;Booking&lt;/b&gt;&lt;/p&gt;&lt;hr size=&quot;1&quot;/&gt;&lt;p style=&quot;margin:0 0 0 4px;&quot;&gt;+ id: int&lt;br/&gt;+ resident_id: int&lt;br/&gt;+ resource_id: int&lt;br/&gt;+ booking_date: date&lt;br/&gt;+ start_time: string&lt;br/&gt;+ end_time: string&lt;br/&gt;+ participants_count: int&lt;br/&gt;+ status: string&lt;br/&gt;+ created_at: datetime&lt;/p&gt;" style="verticalAlign=top;align=left;overflow=fill;fontSize=12;fontFamily=Helvetica;html=1;whiteSpace=wrap;fillColor=#d5e8d4;strokeColor=#82b366;" vertex="1" parent="1">
          <mxGeometry x="340" y="260" width="220" height="190" as="geometry" />
        </mxCell>
        <mxCell id="cls_ticket" value="&lt;p style=&quot;margin:0px;margin-top:4px;text-align:center;&quot;&gt;&lt;b&gt;Ticket&lt;/b&gt;&lt;/p&gt;&lt;hr size=&quot;1&quot;/&gt;&lt;p style=&quot;margin:0 0 0 4px;&quot;&gt;+ id: int&lt;br/&gt;+ resident_id: int&lt;br/&gt;+ category: string&lt;br/&gt;+ description: text&lt;br/&gt;+ location: string&lt;br/&gt;+ priority: string&lt;br/&gt;+ status: string&lt;br/&gt;+ created_at: datetime&lt;/p&gt;" style="verticalAlign=top;align=left;overflow=fill;fontSize=12;fontFamily=Helvetica;html=1;whiteSpace=wrap;fillColor=#fff2cc;strokeColor=#d6b656;" vertex="1" parent="1">
          <mxGeometry x="340" y="490" width="220" height="180" as="geometry" />
        </mxCell>
        <mxCell id="cls_assign" value="&lt;p style=&quot;margin:0px;margin-top:4px;text-align:center;&quot;&gt;&lt;b&gt;TicketAssignment&lt;/b&gt;&lt;/p&gt;&lt;hr size=&quot;1&quot;/&gt;&lt;p style=&quot;margin:0 0 0 4px;&quot;&gt;+ id: int&lt;br/&gt;+ ticket_id: int&lt;br/&gt;+ technician_id: int&lt;br/&gt;+ assigned_at: datetime&lt;br/&gt;+ note: string&lt;/p&gt;" style="verticalAlign=top;align=left;overflow=fill;fontSize=12;fontFamily=Helvetica;html=1;whiteSpace=wrap;fillColor=#fff2cc;strokeColor=#d6b656;" vertex="1" parent="1">
          <mxGeometry x="640" y="490" width="210" height="140" as="geometry" />
        </mxCell>
        <mxCell id="cls_tech" value="&lt;p style=&quot;margin:0px;margin-top:4px;text-align:center;&quot;&gt;&lt;b&gt;Technician&lt;/b&gt;&lt;/p&gt;&lt;hr size=&quot;1&quot;/&gt;&lt;p style=&quot;margin:0 0 0 4px;&quot;&gt;+ id: int&lt;br/&gt;+ full_name: string&lt;br/&gt;+ specialty: string&lt;br/&gt;+ is_available: bool&lt;/p&gt;" style="verticalAlign=top;align=left;overflow=fill;fontSize=12;fontFamily=Helvetica;html=1;whiteSpace=wrap;fillColor=#fff2cc;strokeColor=#d6b656;" vertex="1" parent="1">
          <mxGeometry x="640" y="680" width="210" height="120" as="geometry" />
        </mxCell>
        <mxCell id="cls_reg" value="&lt;p style=&quot;margin:0px;margin-top:4px;text-align:center;&quot;&gt;&lt;b&gt;RegulationChunk (RAG)&lt;/b&gt;&lt;/p&gt;&lt;hr size=&quot;1&quot;/&gt;&lt;p style=&quot;margin:0 0 0 4px;&quot;&gt;+ id: string&lt;br/&gt;+ section_title: string&lt;br/&gt;+ category: string&lt;br/&gt;+ content: text&lt;br/&gt;+ source_label: string&lt;/p&gt;" style="verticalAlign=top;align=left;overflow=fill;fontSize=12;fontFamily=Helvetica;html=1;whiteSpace=wrap;fillColor=#e1d5e7;strokeColor=#9673a6;" vertex="1" parent="1">
          <mxGeometry x="940" y="660" width="240" height="140" as="geometry" />
        </mxCell>
        <mxCell id="cls_orch" value="&lt;p style=&quot;margin:0px;margin-top:4px;text-align:center;&quot;&gt;&lt;b&gt;AgentOrchestrator (LangGraph)&lt;/b&gt;&lt;/p&gt;&lt;hr size=&quot;1&quot;/&gt;&lt;p style=&quot;margin:0 0 0 4px;&quot;&gt;+ llm_client: GeminiModel&lt;br/&gt;+ tools: List[Tool]&lt;/p&gt;&lt;hr size=&quot;1&quot;/&gt;&lt;p style=&quot;margin:0 0 0 4px;&quot;&gt;+ process_message(user_ctx, msg)&lt;br/&gt;+ execute_tool(tool_name, args)&lt;/p&gt;" style="verticalAlign=top;align=left;overflow=fill;fontSize=12;fontFamily=Helvetica;html=1;whiteSpace=wrap;fillColor=#f8cecc;strokeColor=#b85450;" vertex="1" parent="1">
          <mxGeometry x="1280" y="260" width="260" height="150" as="geometry" />
        </mxCell>
        <mxCell id="cls_bservice" value="&lt;p style=&quot;margin:0px;margin-top:4px;text-align:center;&quot;&gt;&lt;b&gt;BookingService&lt;/b&gt;&lt;/p&gt;&lt;hr size=&quot;1&quot;/&gt;&lt;p style=&quot;margin:0 0 0 4px;&quot;&gt;+ search_amenities(query, category)&lt;br/&gt;+ check_availability(amenity, date, start, end)&lt;br/&gt;+ create_booking(resident_id, resource_id, ...)&lt;br/&gt;+ cancel_booking(resident_id, booking_id)&lt;br/&gt;+ get_my_bookings(resident_id)&lt;/p&gt;" style="verticalAlign=top;align=left;overflow=fill;fontSize=12;fontFamily=Helvetica;html=1;whiteSpace=wrap;fillColor=#f5f5f5;strokeColor=#666666;" vertex="1" parent="1">
          <mxGeometry x="940" y="40" width="270" height="150" as="geometry" />
        </mxCell>
        <mxCell id="cls_tservice" value="&lt;p style=&quot;margin:0px;margin-top:4px;text-align:center;&quot;&gt;&lt;b&gt;TicketService&lt;/b&gt;&lt;/p&gt;&lt;hr size=&quot;1&quot;/&gt;&lt;p style=&quot;margin:0 0 0 4px;&quot;&gt;+ create_ticket(resident_id, category, desc, loc)&lt;br/&gt;+ get_ticket_status(user_id, role, ticket_id)&lt;br/&gt;+ assign_ticket(manager_id, ticket_id, tech_id)&lt;br/&gt;+ update_ticket_status(manager_id, ticket_id, st)&lt;/p&gt;" style="verticalAlign=top;align=left;overflow=fill;fontSize=12;fontFamily=Helvetica;html=1;whiteSpace=wrap;fillColor=#f5f5f5;strokeColor=#666666;" vertex="1" parent="1">
          <mxGeometry x="940" y="230" width="270" height="140" as="geometry" />
        </mxCell>
        <mxCell id="cls_rservice" value="&lt;p style=&quot;margin:0px;margin-top:4px;text-align:center;&quot;&gt;&lt;b&gt;ReportService&lt;/b&gt;&lt;/p&gt;&lt;hr size=&quot;1&quot;/&gt;&lt;p style=&quot;margin:0 0 0 4px;&quot;&gt;+ get_operational_statistics(start_date, end_date)&lt;/p&gt;" style="verticalAlign=top;align=left;overflow=fill;fontSize=12;fontFamily=Helvetica;html=1;whiteSpace=wrap;fillColor=#f5f5f5;strokeColor=#666666;" vertex="1" parent="1">
          <mxGeometry x="940" y="400" width="270" height="90" as="geometry" />
        </mxCell>
        <mxCell id="cls_kservice" value="&lt;p style=&quot;margin:0px;margin-top:4px;text-align:center;&quot;&gt;&lt;b&gt;KnowledgeService (RAG)&lt;/b&gt;&lt;/p&gt;&lt;hr size=&quot;1&quot;/&gt;&lt;p style=&quot;margin:0 0 0 4px;&quot;&gt;+ search_regulations(query, top_k)&lt;br/&gt;+ index_documents(markdown_path)&lt;/p&gt;" style="verticalAlign=top;align=left;overflow=fill;fontSize=12;fontFamily=Helvetica;html=1;whiteSpace=wrap;fillColor=#e1d5e7;strokeColor=#9673a6;" vertex="1" parent="1">
          <mxGeometry x="940" y="520" width="270" height="100" as="geometry" />
        </mxCell>
        <mxCell id="rel1" value="1..*" style="endArrow=open;html=1;" edge="1" parent="1" source="cls_apt" target="cls_user"><mxGeometry relative="1" as="geometry" /></mxCell>
        <mxCell id="rel2" value="0..*" style="endArrow=open;html=1;" edge="1" parent="1" source="cls_user" target="cls_conv"><mxGeometry relative="1" as="geometry" /></mxCell>
        <mxCell id="rel3" value="0..*" style="endArrow=open;html=1;" edge="1" parent="1" source="cls_user" target="cls_booking"><mxGeometry relative="1" as="geometry" /></mxCell>
        <mxCell id="rel4" value="0..*" style="endArrow=open;html=1;" edge="1" parent="1" source="cls_user" target="cls_ticket"><mxGeometry relative="1" as="geometry" /></mxCell>
        <mxCell id="rel5" value="1..*" style="endArrow=open;html=1;" edge="1" parent="1" source="cls_amenity" target="cls_resource"><mxGeometry relative="1" as="geometry" /></mxCell>
        <mxCell id="rel6" value="0..*" style="endArrow=open;html=1;" edge="1" parent="1" source="cls_resource" target="cls_booking"><mxGeometry relative="1" as="geometry" /></mxCell>
        <mxCell id="rel7" value="0..*" style="endArrow=open;html=1;" edge="1" parent="1" source="cls_ticket" target="cls_assign"><mxGeometry relative="1" as="geometry" /></mxCell>
        <mxCell id="rel8" value="0..*" style="endArrow=open;html=1;" edge="1" parent="1" source="cls_tech" target="cls_assign"><mxGeometry relative="1" as="geometry" /></mxCell>
        <mxCell id="rel9" value="retrieves" style="endArrow=open;html=1;dashed=1;" edge="1" parent="1" source="cls_kservice" target="cls_reg"><mxGeometry relative="1" as="geometry" /></mxCell>
        <mxCell id="rel10" value="calls" style="endArrow=open;html=1;dashed=1;" edge="1" parent="1" source="cls_orch" target="cls_bservice"><mxGeometry relative="1" as="geometry" /></mxCell>
        <mxCell id="rel11" value="calls" style="endArrow=open;html=1;dashed=1;" edge="1" parent="1" source="cls_orch" target="cls_tservice"><mxGeometry relative="1" as="geometry" /></mxCell>
        <mxCell id="rel12" value="calls" style="endArrow=open;html=1;dashed=1;" edge="1" parent="1" source="cls_orch" target="cls_rservice"><mxGeometry relative="1" as="geometry" /></mxCell>
        <mxCell id="rel13" value="calls RAG" style="endArrow=open;html=1;dashed=1;" edge="1" parent="1" source="cls_orch" target="cls_kservice"><mxGeometry relative="1" as="geometry" /></mxCell>
      </root>
    </mxGraphModel>
  </diagram>
</mxfile>
```

---

## 3. Sơ đồ Tuần tự (Sequence Diagrams)

### 3.1. Luồng Tra cứu & Đặt tiện ích qua AI Agent (UC-02 & UC-03)

```xml
<mxfile host="app.diagrams.net" agent="Antigravity" version="24.0.0">
  <diagram id="seq-booking" name="3. Sequence - Đặt tiện ích">
    <mxGraphModel dx="1422" dy="794" grid="1" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" pageScale="1" pageWidth="1400" pageHeight="850" math="0" shadow="0">
      <root>
        <mxCell id="0" />
        <mxCell id="1" parent="0" />
        <mxCell id="lf_res" value="Cư dân" style="shape=umlLifeline;perimeter=lifelinePerimeter;whiteSpace=wrap;html=1;container=1;collapsible=0;recursiveResize=0;outlineConnect=0;fillColor=#dae8fc;strokeColor=#6c8ebf;fontStyle=1;" vertex="1" parent="1">
          <mxGeometry x="60" y="40" width="110" height="740" as="geometry" />
        </mxCell>
        <mxCell id="lf_ui" value="Giao diện Web" style="shape=umlLifeline;perimeter=lifelinePerimeter;whiteSpace=wrap;html=1;container=1;collapsible=0;recursiveResize=0;outlineConnect=0;fillColor=#dae8fc;strokeColor=#6c8ebf;fontStyle=1;" vertex="1" parent="1">
          <mxGeometry x="260" y="40" width="120" height="740" as="geometry" />
        </mxCell>
        <mxCell id="lf_api" value="Backend API" style="shape=umlLifeline;perimeter=lifelinePerimeter;whiteSpace=wrap;html=1;container=1;collapsible=0;recursiveResize=0;outlineConnect=0;fillColor=#d5e8d4;strokeColor=#82b366;fontStyle=1;" vertex="1" parent="1">
          <mxGeometry x="470" y="40" width="120" height="740" as="geometry" />
        </mxCell>
        <mxCell id="lf_agent" value="AI Agent&#xa;(LangGraph)" style="shape=umlLifeline;perimeter=lifelinePerimeter;whiteSpace=wrap;html=1;container=1;collapsible=0;recursiveResize=0;outlineConnect=0;fillColor=#f8cecc;strokeColor=#b85450;fontStyle=1;" vertex="1" parent="1">
          <mxGeometry x="690" y="40" width="130" height="740" as="geometry" />
        </mxCell>
        <mxCell id="lf_tool" value="BookingService&#xa;(Tools)" style="shape=umlLifeline;perimeter=lifelinePerimeter;whiteSpace=wrap;html=1;container=1;collapsible=0;recursiveResize=0;outlineConnect=0;fillColor=#fff2cc;strokeColor=#d6b656;fontStyle=1;" vertex="1" parent="1">
          <mxGeometry x="920" y="40" width="130" height="740" as="geometry" />
        </mxCell>
        <mxCell id="lf_db" value="Cơ sở dữ liệu&#xa;(SQLite/Postgres)" style="shape=umlLifeline;perimeter=lifelinePerimeter;whiteSpace=wrap;html=1;container=1;collapsible=0;recursiveResize=0;outlineConnect=0;fillColor=#e1d5e7;strokeColor=#9673a6;fontStyle=1;" vertex="1" parent="1">
          <mxGeometry x="1150" y="40" width="130" height="740" as="geometry" />
        </mxCell>
        <mxCell id="m1" value="1: &quot;Đặt sân cầu lông lúc 19h tối mai trong 1 tiếng&quot;" style="html=1;verticalAlign=bottom;endArrow=block;rounded=0;" edge="1" parent="1">
          <mxGeometry relative="1" as="geometry"><mxPoint x="115" y="110" as="sourcePoint" /><mxPoint x="320" y="110" as="targetPoint" /></mxGeometry>
        </mxCell>
        <mxCell id="m2" value="2: POST /api/chat (message, session_token)" style="html=1;verticalAlign=bottom;endArrow=block;rounded=0;" edge="1" parent="1">
          <mxGeometry relative="1" as="geometry"><mxPoint x="320" y="145" as="sourcePoint" /><mxPoint x="530" y="145" as="targetPoint" /></mxGeometry>
        </mxCell>
        <mxCell id="m3" value="3: invoke(message, resident_id, apartment_id)" style="html=1;verticalAlign=bottom;endArrow=block;rounded=0;" edge="1" parent="1">
          <mxGeometry relative="1" as="geometry"><mxPoint x="530" y="180" as="sourcePoint" /><mxPoint x="755" y="180" as="targetPoint" /></mxGeometry>
        </mxCell>
        <mxCell id="m4" value="4: check_availability(type=&quot;cầu lông&quot;, date, 19:00-20:00)" style="html=1;verticalAlign=bottom;endArrow=block;rounded=0;" edge="1" parent="1">
          <mxGeometry relative="1" as="geometry"><mxPoint x="755" y="220" as="sourcePoint" /><mxPoint x="985" y="220" as="targetPoint" /></mxGeometry>
        </mxCell>
        <mxCell id="m5" value="5: SELECT resources &amp; bookings (check conflict)" style="html=1;verticalAlign=bottom;endArrow=block;rounded=0;" edge="1" parent="1">
          <mxGeometry relative="1" as="geometry"><mxPoint x="985" y="255" as="sourcePoint" /><mxPoint x="1215" y="255" as="targetPoint" /></mxGeometry>
        </mxCell>
        <mxCell id="m6" value="6: Sân 1: Đã đặt | Sân 2: Còn trống" style="html=1;verticalAlign=bottom;endArrow=open;dashed=1;endSize=8;rounded=0;" edge="1" parent="1">
          <mxGeometry relative="1" as="geometry"><mxPoint x="1215" y="290" as="sourcePoint" /><mxPoint x="985" y="290" as="targetPoint" /></mxGeometry>
        </mxCell>
        <mxCell id="m7" value="7: JSON {available: [&quot;Sân cầu lông 2&quot;]}" style="html=1;verticalAlign=bottom;endArrow=open;dashed=1;endSize=8;rounded=0;" edge="1" parent="1">
          <mxGeometry relative="1" as="geometry"><mxPoint x="985" y="325" as="sourcePoint" /><mxPoint x="755" y="325" as="targetPoint" /></mxGeometry>
        </mxCell>
        <mxCell id="m8" value="8: Yêu cầu xác nhận đặt Sân cầu lông 2 (19:00-20:00)" style="html=1;verticalAlign=bottom;endArrow=open;dashed=1;endSize=8;rounded=0;" edge="1" parent="1">
          <mxGeometry relative="1" as="geometry"><mxPoint x="755" y="365" as="sourcePoint" /><mxPoint x="115" y="365" as="targetPoint" /></mxGeometry>
        </mxCell>
        <mxCell id="m9" value="9: &quot;Đồng ý, đặt Sân 2 cho tôi&quot;" style="html=1;verticalAlign=bottom;endArrow=block;rounded=0;" edge="1" parent="1">
          <mxGeometry relative="1" as="geometry"><mxPoint x="115" y="415" as="sourcePoint" /><mxPoint x="755" y="415" as="targetPoint" /></mxGeometry>
        </mxCell>
        <mxCell id="m10" value="10: create_booking(resident_id, resource=&quot;Sân 2&quot;, 19:00-20:00)" style="html=1;verticalAlign=bottom;endArrow=block;rounded=0;" edge="1" parent="1">
          <mxGeometry relative="1" as="geometry"><mxPoint x="755" y="455" as="sourcePoint" /><mxPoint x="985" y="455" as="targetPoint" /></mxGeometry>
        </mxCell>
        <mxCell id="alt_box" value="alt [Kiểm tra Transaction chống trùng lịch]" style="shape=umlFrame;whiteSpace=wrap;html=1;width=240;height=30;fillColor=none;strokeColor=#b85450;fontStyle=1;" vertex="1" parent="1">
          <mxGeometry x="80" y="485" width="1180" height="250" as="geometry" />
        </mxCell>
        <mxCell id="m11" value="11a: [Không trùng lịch] INSERT INTO bookings (status=&quot;confirmed&quot;)" style="html=1;verticalAlign=bottom;endArrow=block;rounded=0;" edge="1" parent="1">
          <mxGeometry relative="1" as="geometry"><mxPoint x="985" y="535" as="sourcePoint" /><mxPoint x="1215" y="535" as="targetPoint" /></mxGeometry>
        </mxCell>
        <mxCell id="m12" value="12a: Trả về mã đặt lịch #BK102 &amp; Thông báo thành công" style="html=1;verticalAlign=bottom;endArrow=open;dashed=1;endSize=8;rounded=0;" edge="1" parent="1">
          <mxGeometry relative="1" as="geometry"><mxPoint x="985" y="580" as="sourcePoint" /><mxPoint x="115" y="580" as="targetPoint" /></mxGeometry>
        </mxCell>
        <mxCell id="m13" value="11b: [Xung đột lịch phát sinh] ROLLBACK &amp; Báo lỗi" style="html=1;verticalAlign=bottom;endArrow=open;dashed=1;endSize=8;rounded=0;strokeColor=#b85450;" edge="1" parent="1">
          <mxGeometry relative="1" as="geometry"><mxPoint x="1215" y="650" as="sourcePoint" /><mxPoint x="985" y="650" as="targetPoint" /></mxGeometry>
        </mxCell>
        <mxCell id="m14" value="12b: Xin lỗi cư dân &amp; Đề xuất khung giờ trống thay thế (20:00-21:00)" style="html=1;verticalAlign=bottom;endArrow=open;dashed=1;endSize=8;rounded=0;strokeColor=#b85450;" edge="1" parent="1">
          <mxGeometry relative="1" as="geometry"><mxPoint x="755" y="700" as="sourcePoint" /><mxPoint x="115" y="700" as="targetPoint" /></mxGeometry>
        </mxCell>
      </root>
    </mxGraphModel>
  </diagram>
</mxfile>
```

---

### 3.2. Luồng Hỏi đáp Nội quy (RAG) & Báo hỏng Bảo trì (UC-10, UC-05 & UC-08)

```xml
<mxfile host="app.diagrams.net" agent="Antigravity" version="24.0.0">
  <diagram id="seq-ticket-rag" name="4. Sequence - Bảo trì &amp; Hỏi đáp Nội quy">
    <mxGraphModel dx="1422" dy="794" grid="1" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" pageScale="1" pageWidth="1400" pageHeight="850" math="0" shadow="0">
      <root>
        <mxCell id="0" />
        <mxCell id="1" parent="0" />
        <mxCell id="t_res" value="Cư dân" style="shape=umlLifeline;perimeter=lifelinePerimeter;whiteSpace=wrap;html=1;container=1;collapsible=0;recursiveResize=0;outlineConnect=0;fillColor=#dae8fc;strokeColor=#6c8ebf;fontStyle=1;" vertex="1" parent="1">
          <mxGeometry x="60" y="40" width="110" height="740" as="geometry" />
        </mxCell>
        <mxCell id="t_agent" value="AI Agent&#xa;(LangGraph)" style="shape=umlLifeline;perimeter=lifelinePerimeter;whiteSpace=wrap;html=1;container=1;collapsible=0;recursiveResize=0;outlineConnect=0;fillColor=#f8cecc;strokeColor=#b85450;fontStyle=1;" vertex="1" parent="1">
          <mxGeometry x="330" y="40" width="130" height="740" as="geometry" />
        </mxCell>
        <mxCell id="t_rag" value="KnowledgeService&#xa;(RAG Nội quy)" style="shape=umlLifeline;perimeter=lifelinePerimeter;whiteSpace=wrap;html=1;container=1;collapsible=0;recursiveResize=0;outlineConnect=0;fillColor=#e1d5e7;strokeColor=#9673a6;fontStyle=1;" vertex="1" parent="1">
          <mxGeometry x="600" y="40" width="140" height="740" as="geometry" />
        </mxCell>
        <mxCell id="t_srv" value="TicketService&#xa;(Tools)" style="shape=umlLifeline;perimeter=lifelinePerimeter;whiteSpace=wrap;html=1;container=1;collapsible=0;recursiveResize=0;outlineConnect=0;fillColor=#fff2cc;strokeColor=#d6b656;fontStyle=1;" vertex="1" parent="1">
          <mxGeometry x="880" y="40" width="130" height="740" as="geometry" />
        </mxCell>
        <mxCell id="t_mgr" value="Ban quản lý&#xa;(BQL)" style="shape=umlLifeline;perimeter=lifelinePerimeter;whiteSpace=wrap;html=1;container=1;collapsible=0;recursiveResize=0;outlineConnect=0;fillColor=#ffe6cc;strokeColor=#d79b00;fontStyle=1;" vertex="1" parent="1">
          <mxGeometry x="1150" y="40" width="120" height="740" as="geometry" />
        </mxCell>
        <mxCell id="tm1" value="1: &quot;Cuối tuần khoan tường sửa căn hộ có được không?&quot;" style="html=1;verticalAlign=bottom;endArrow=block;rounded=0;" edge="1" parent="1">
          <mxGeometry relative="1" as="geometry"><mxPoint x="115" y="110" as="sourcePoint" /><mxPoint x="395" y="110" as="targetPoint" /></mxGeometry>
        </mxCell>
        <mxCell id="tm2" value="2: search_regulations(query=&quot;thi công sửa chữa cuối tuần&quot;)" style="html=1;verticalAlign=bottom;endArrow=block;rounded=0;" edge="1" parent="1">
          <mxGeometry relative="1" as="geometry"><mxPoint x="395" y="150" as="sourcePoint" /><mxPoint x="670" y="150" as="targetPoint" /></mxGeometry>
        </mxCell>
        <mxCell id="tm3" value="3: Trả về Điều khoản thi công (Thứ 2-Thứ 6, cấm gây ồn Chủ nhật)" style="html=1;verticalAlign=bottom;endArrow=open;dashed=1;endSize=8;rounded=0;" edge="1" parent="1">
          <mxGeometry relative="1" as="geometry"><mxPoint x="670" y="190" as="sourcePoint" /><mxPoint x="395" y="190" as="targetPoint" /></mxGeometry>
        </mxCell>
        <mxCell id="tm4" value="4: Trả lời cư dân kèm trích dẫn nội quy mô phỏng" style="html=1;verticalAlign=bottom;endArrow=open;dashed=1;endSize=8;rounded=0;" edge="1" parent="1">
          <mxGeometry relative="1" as="geometry"><mxPoint x="395" y="230" as="sourcePoint" /><mxPoint x="115" y="230" as="targetPoint" /></mxGeometry>
        </mxCell>
        <mxCell id="tm5" value="5: &quot;Đèn sân bóng rổ bị hỏng không sáng&quot; (Thiếu vị trí)" style="html=1;verticalAlign=bottom;endArrow=block;rounded=0;" edge="1" parent="1">
          <mxGeometry relative="1" as="geometry"><mxPoint x="115" y="300" as="sourcePoint" /><mxPoint x="395" y="300" as="targetPoint" /></mxGeometry>
        </mxCell>
        <mxCell id="tm6" value="6: Hỏi bổ sung vị trí sân bóng rổ gần tòa nào" style="html=1;verticalAlign=bottom;endArrow=open;dashed=1;endSize=8;rounded=0;" edge="1" parent="1">
          <mxGeometry relative="1" as="geometry"><mxPoint x="395" y="340" as="sourcePoint" /><mxPoint x="115" y="340" as="targetPoint" /></mxGeometry>
        </mxCell>
        <mxCell id="tm7" value="7: &quot;Sân bóng rổ gần tòa S2.03, tắt 2 đèn pha&quot;" style="html=1;verticalAlign=bottom;endArrow=block;rounded=0;" edge="1" parent="1">
          <mxGeometry relative="1" as="geometry"><mxPoint x="115" y="385" as="sourcePoint" /><mxPoint x="395" y="385" as="targetPoint" /></mxGeometry>
        </mxCell>
        <mxCell id="tm8" value="8: Gợi ý [Loại: Bảo trì | Ưu tiên: Cao] &amp; Hỏi xác nhận tạo phiếu" style="html=1;verticalAlign=bottom;endArrow=open;dashed=1;endSize=8;rounded=0;" edge="1" parent="1">
          <mxGeometry relative="1" as="geometry"><mxPoint x="395" y="430" as="sourcePoint" /><mxPoint x="115" y="430" as="targetPoint" /></mxGeometry>
        </mxCell>
        <mxCell id="tm9" value="9: &quot;Xác nhận gửi phiếu&quot;" style="html=1;verticalAlign=bottom;endArrow=block;rounded=0;" edge="1" parent="1">
          <mxGeometry relative="1" as="geometry"><mxPoint x="115" y="475" as="sourcePoint" /><mxPoint x="395" y="475" as="targetPoint" /></mxGeometry>
        </mxCell>
        <mxCell id="tm10" value="10: create_ticket(resident_id, category=&quot;maintenance&quot;, priority=&quot;high&quot;)" style="html=1;verticalAlign=bottom;endArrow=block;rounded=0;" edge="1" parent="1">
          <mxGeometry relative="1" as="geometry"><mxPoint x="395" y="515" as="sourcePoint" /><mxPoint x="945" y="515" as="targetPoint" /></mxGeometry>
        </mxCell>
        <mxCell id="tm11" value="11: Trả về ticket_id = #TK205 (status=&quot;new&quot;)" style="html=1;verticalAlign=bottom;endArrow=open;dashed=1;endSize=8;rounded=0;" edge="1" parent="1">
          <mxGeometry relative="1" as="geometry"><mxPoint x="945" y="555" as="sourcePoint" /><mxPoint x="115" y="555" as="targetPoint" /></mxGeometry>
        </mxCell>
        <mxCell id="tm12" value="12: BQL duyệt phiếu #TK205, phân công KTV (assign_ticket) &amp; đổi trạng thái" style="html=1;verticalAlign=bottom;endArrow=block;rounded=0;" edge="1" parent="1">
          <mxGeometry relative="1" as="geometry"><mxPoint x="1210" y="620" as="sourcePoint" /><mxPoint x="945" y="620" as="targetPoint" /></mxGeometry>
        </mxCell>
      </root>
    </mxGraphModel>
  </diagram>
</mxfile>
```

---

## 4. Sơ đồ Hoạt động (Activity Diagram) — Luồng suy luận Hybrid AI Agent

```xml
<mxfile host="app.diagrams.net" agent="Antigravity" version="24.0.0">
  <diagram id="activity-diagram" name="5. Activity Diagram - Luồng AI Agent">
    <mxGraphModel dx="1422" dy="794" grid="1" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" pageScale="1" pageWidth="1169" pageHeight="827" math="0" shadow="0">
      <root>
        <mxCell id="0" />
        <mxCell id="1" parent="0" />
        <mxCell id="act_start" value="Bắt đầu: Nhận tin nhắn + Session" style="ellipse;whiteSpace=wrap;html=1;fillColor=#d5e8d4;strokeColor=#82b366;fontStyle=1;" vertex="1" parent="1">
          <mxGeometry x="440" y="20" width="220" height="45" as="geometry" />
        </mxCell>
        <mxCell id="act_ctx" value="Nạp lịch sử hội thoại &amp; User Context (user_id, role, apartment)" style="rounded=1;whiteSpace=wrap;html=1;fillColor=#dae8fc;strokeColor=#6c8ebf;" vertex="1" parent="1">
          <mxGeometry x="390" y="95" width="320" height="45" as="geometry" />
        </mxCell>
        <mxCell id="act_intent" value="LLM phân tích Ý định (Intent) &amp; Trích xuất Thực thể" style="rounded=1;whiteSpace=wrap;html=1;fillColor=#f8cecc;strokeColor=#b85450;fontStyle=1;" vertex="1" parent="1">
          <mxGeometry x="390" y="170" width="320" height="45" as="geometry" />
        </mxCell>
        <mxCell id="dec_type" value="Loại yêu cầu?" style="rhombus;whiteSpace=wrap;html=1;fillColor=#fff2cc;strokeColor=#d6b656;fontStyle=1;" vertex="1" parent="1">
          <mxGeometry x="470" y="245" width="160" height="70" as="geometry" />
        </mxCell>
        <mxCell id="act_sql_read" value="Gọi Tool Read-only SQL&#xa;(search_amenities / check_availability /&#xa;get_my_bookings / get_ticket_status)" style="rounded=1;whiteSpace=wrap;html=1;fillColor=#d5e8d4;strokeColor=#82b366;" vertex="1" parent="1">
          <mxGeometry x="40" y="245" width="250" height="70" as="geometry" />
        </mxCell>
        <mxCell id="act_rag" value="Gọi Tool RAG (search_regulations)&#xa;Truy xuất điều khoản nội quy &amp; Trích dẫn" style="rounded=1;whiteSpace=wrap;html=1;fillColor=#e1d5e7;strokeColor=#9673a6;fontStyle=1;" vertex="1" parent="1">
          <mxGeometry x="810" y="245" width="260" height="70" as="geometry" />
        </mxCell>
        <mxCell id="dec_params" value="Đủ tham số&#xa;bắt buộc?" style="rhombus;whiteSpace=wrap;html=1;fillColor=#fff2cc;strokeColor=#d6b656;" vertex="1" parent="1">
          <mxGeometry x="470" y="360" width="160" height="70" as="geometry" />
        </mxCell>
        <mxCell id="act_ask_more" value="Hỏi bổ sung thông tin còn thiếu&#xa;(loại sân, ngày giờ, vị trí sự cố...)" style="rounded=1;whiteSpace=wrap;html=1;fillColor=#ffe6cc;strokeColor=#d79b00;" vertex="1" parent="1">
          <mxGeometry x="810" y="365" width="250" height="60" as="geometry" />
        </mxCell>
        <mxCell id="act_precheck" value="Kiểm tra điều kiện trước&#xa;(check_availability / gợi ý phân loại phiếu)" style="rounded=1;whiteSpace=wrap;html=1;fillColor=#dae8fc;strokeColor=#6c8ebf;" vertex="1" parent="1">
          <mxGeometry x="420" y="465" width="260" height="55" as="geometry" />
        </mxCell>
        <mxCell id="dec_confirm" value="Người dùng đã&#xa;xác nhận chưa?" style="rhombus;whiteSpace=wrap;html=1;fillColor=#fff2cc;strokeColor=#d6b656;" vertex="1" parent="1">
          <mxGeometry x="470" y="555" width="160" height="70" as="geometry" />
        </mxCell>
        <mxCell id="act_ask_conf" value="Tóm tắt thông tin &amp; Yêu cầu xác nhận&#xa;(Human-in-the-loop)" style="rounded=1;whiteSpace=wrap;html=1;fillColor=#ffe6cc;strokeColor=#d79b00;" vertex="1" parent="1">
          <mxGeometry x="810" y="560" width="250" height="60" as="geometry" />
        </mxCell>
        <mxCell id="act_write" value="Gọi Tool Ghi CSDL + Kiểm tra quyền &amp; Transaction&#xa;(create_booking / cancel_booking / create_ticket)" style="rounded=1;whiteSpace=wrap;html=1;fillColor=#d5e8d4;strokeColor=#82b366;fontStyle=1;" vertex="1" parent="1">
          <mxGeometry x="400" y="660" width="300" height="55" as="geometry" />
        </mxCell>
        <mxCell id="act_end" value="Lưu ConversationLog &amp; Trả lời người dùng" style="ellipse;whiteSpace=wrap;html=1;fillColor=#f8cecc;strokeColor=#b85450;fontStyle=1;" vertex="1" parent="1">
          <mxGeometry x="415" y="750" width="270" height="50" as="geometry" />
        </mxCell>
        <mxCell id="ae1" style="endArrow=block;html=1;" edge="1" parent="1" source="act_start" target="act_ctx"><mxGeometry relative="1" as="geometry" /></mxCell>
        <mxCell id="ae2" style="endArrow=block;html=1;" edge="1" parent="1" source="act_ctx" target="act_intent"><mxGeometry relative="1" as="geometry" /></mxCell>
        <mxCell id="ae3" style="endArrow=block;html=1;" edge="1" parent="1" source="act_intent" target="dec_type"><mxGeometry relative="1" as="geometry" /></mxCell>
        <mxCell id="ae4" value="Tra cứu SQL" style="endArrow=block;html=1;" edge="1" parent="1" source="dec_type" target="act_sql_read"><mxGeometry relative="1" as="geometry" /></mxCell>
        <mxCell id="ae5" value="Hỏi nội quy (RAG)" style="endArrow=block;html=1;" edge="1" parent="1" source="dec_type" target="act_rag"><mxGeometry relative="1" as="geometry" /></mxCell>
        <mxCell id="ae6" value="Đặt/Hủy/Tạo phiếu" style="endArrow=block;html=1;" edge="1" parent="1" source="dec_type" target="dec_params"><mxGeometry relative="1" as="geometry" /></mxCell>
        <mxCell id="ae7" value="Thiếu" style="endArrow=block;html=1;" edge="1" parent="1" source="dec_params" target="act_ask_more"><mxGeometry relative="1" as="geometry" /></mxCell>
        <mxCell id="ae8" value="Đủ" style="endArrow=block;html=1;" edge="1" parent="1" source="dec_params" target="act_precheck"><mxGeometry relative="1" as="geometry" /></mxCell>
        <mxCell id="ae9" style="endArrow=block;html=1;" edge="1" parent="1" source="act_precheck" target="dec_confirm"><mxGeometry relative="1" as="geometry" /></mxCell>
        <mxCell id="ae10" value="Chưa" style="endArrow=block;html=1;" edge="1" parent="1" source="dec_confirm" target="act_ask_conf"><mxGeometry relative="1" as="geometry" /></mxCell>
        <mxCell id="ae11" value="Đã xác nhận" style="endArrow=block;html=1;" edge="1" parent="1" source="dec_confirm" target="act_write"><mxGeometry relative="1" as="geometry" /></mxCell>
        <mxCell id="ae12" style="endArrow=block;html=1;" edge="1" parent="1" source="act_write" target="act_end"><mxGeometry relative="1" as="geometry" /></mxCell>
        <mxCell id="ae13" style="endArrow=block;html=1;" edge="1" parent="1" source="act_sql_read" target="act_end"><mxGeometry relative="1" as="geometry" /></mxCell>
        <mxCell id="ae14" style="endArrow=block;html=1;" edge="1" parent="1" source="act_rag" target="act_end"><mxGeometry relative="1" as="geometry" /></mxCell>
        <mxCell id="ae15" style="endArrow=block;html=1;" edge="1" parent="1" source="act_ask_more" target="act_end"><mxGeometry relative="1" as="geometry" /></mxCell>
        <mxCell id="ae16" style="endArrow=block;html=1;" edge="1" parent="1" source="act_ask_conf" target="act_end"><mxGeometry relative="1" as="geometry" /></mxCell>
      </root>
    </mxGraphModel>
  </diagram>
</mxfile>
```

---

## 5. Sơ đồ Trạng thái (State Machine Diagrams — Booking & Ticket)

```xml
<mxfile host="app.diagrams.net" agent="Antigravity" version="24.0.0">
  <diagram id="state-diagrams" name="6. State Machine Diagrams">
    <mxGraphModel dx="1422" dy="794" grid="1" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" pageScale="1" pageWidth="1400" pageHeight="500" math="0" shadow="0">
      <root>
        <mxCell id="0" />
        <mxCell id="1" parent="0" />
        <mxCell id="st_box1" value="Sơ đồ Trạng thái Lịch đặt tiện ích (Booking State Machine)" style="swimlane;whiteSpace=wrap;html=1;startSize=28;fillColor=#d5e8d4;strokeColor=#82b366;fontStyle=1;" vertex="1" parent="1">
          <mxGeometry x="40" y="30" width="1280" height="170" as="geometry" />
        </mxCell>
        <mxCell id="bs_init" value="" style="ellipse;fillColor=#000000;strokeColor=#000000;" vertex="1" parent="st_box1">
          <mxGeometry x="30" y="75" width="30" height="30" as="geometry" />
        </mxCell>
        <mxCell id="bs_pend" value="PendingConfirmation&#xa;(Chờ cư dân xác nhận)" style="rounded=1;whiteSpace=wrap;html=1;arcSize=30;fillColor=#fff2cc;strokeColor=#d6b656;fontStyle=1;" vertex="1" parent="st_box1">
          <mxGeometry x="150" y="65" width="180" height="50" as="geometry" />
        </mxCell>
        <mxCell id="bs_conf" value="Confirmed&#xa;(Đã đặt thành công)" style="rounded=1;whiteSpace=wrap;html=1;arcSize=30;fillColor=#d5e8d4;strokeColor=#82b366;fontStyle=1;" vertex="1" parent="st_box1">
          <mxGeometry x="470" y="65" width="180" height="50" as="geometry" />
        </mxCell>
        <mxCell id="bs_comp" value="Completed&#xa;(Đã hoàn thành sử dụng)" style="rounded=1;whiteSpace=wrap;html=1;arcSize=30;fillColor=#dae8fc;strokeColor=#6c8ebf;fontStyle=1;" vertex="1" parent="st_box1">
          <mxGeometry x="810" y="35" width="190" height="45" as="geometry" />
        </mxCell>
        <mxCell id="bs_canc" value="Cancelled&#xa;(Đã hủy lịch)" style="rounded=1;whiteSpace=wrap;html=1;arcSize=30;fillColor=#f8cecc;strokeColor=#b85450;fontStyle=1;" vertex="1" parent="st_box1">
          <mxGeometry x="810" y="105" width="190" height="45" as="geometry" />
        </mxCell>
        <mxCell id="bs_end" value="" style="ellipse;fillColor=#000000;strokeColor=#000000;strokeWidth=3;" vertex="1" parent="st_box1">
          <mxGeometry x="1150" y="75" width="30" height="30" as="geometry" />
        </mxCell>
        <mxCell id="bse1" value="check_availability OK" style="endArrow=block;html=1;" edge="1" parent="st_box1" source="bs_init" target="bs_pend"><mxGeometry relative="1" as="geometry" /></mxCell>
        <mxCell id="bse2" value="create_booking" style="endArrow=block;html=1;" edge="1" parent="st_box1" source="bs_pend" target="bs_conf"><mxGeometry relative="1" as="geometry" /></mxCell>
        <mxCell id="bse3" value="Qua giờ sử dụng" style="endArrow=block;html=1;" edge="1" parent="st_box1" source="bs_conf" target="bs_comp"><mxGeometry relative="1" as="geometry" /></mxCell>
        <mxCell id="bse4" value="cancel_booking" style="endArrow=block;html=1;" edge="1" parent="st_box1" source="bs_conf" target="bs_canc"><mxGeometry relative="1" as="geometry" /></mxCell>
        <mxCell id="bse5" style="endArrow=block;html=1;" edge="1" parent="st_box1" source="bs_comp" target="bs_end"><mxGeometry relative="1" as="geometry" /></mxCell>
        <mxCell id="bse6" style="endArrow=block;html=1;" edge="1" parent="st_box1" source="bs_canc" target="bs_end"><mxGeometry relative="1" as="geometry" /></mxCell>
        <mxCell id="st_box2" value="Sơ đồ Trạng thái Phiếu Bảo trì / Phản ánh (Ticket State Machine)" style="swimlane;whiteSpace=wrap;html=1;startSize=28;fillColor=#fff2cc;strokeColor=#d6b656;fontStyle=1;" vertex="1" parent="1">
          <mxGeometry x="40" y="230" width="1280" height="150" as="geometry" />
        </mxCell>
        <mxCell id="ts_init" value="" style="ellipse;fillColor=#000000;strokeColor=#000000;" vertex="1" parent="st_box2">
          <mxGeometry x="25" y="65" width="30" height="30" as="geometry" />
        </mxCell>
        <mxCell id="ts_new" value="New&#xa;(Mới tạo)" style="rounded=1;whiteSpace=wrap;html=1;arcSize=30;fillColor=#fff2cc;strokeColor=#d6b656;fontStyle=1;" vertex="1" parent="st_box2">
          <mxGeometry x="120" y="55" width="140" height="50" as="geometry" />
        </mxCell>
        <mxCell id="ts_rec" value="Received&#xa;(Đã tiếp nhận)" style="rounded=1;whiteSpace=wrap;html=1;arcSize=30;fillColor=#dae8fc;strokeColor=#6c8ebf;fontStyle=1;" vertex="1" parent="st_box2">
          <mxGeometry x="340" y="55" width="150" height="50" as="geometry" />
        </mxCell>
        <mxCell id="ts_prog" value="InProgress&#xa;(Đang xử lý - Đã gán KTV)" style="rounded=1;whiteSpace=wrap;html=1;arcSize=30;fillColor=#ffe6cc;strokeColor=#d79b00;fontStyle=1;" vertex="1" parent="st_box2">
          <mxGeometry x="580" y="55" width="180" height="50" as="geometry" />
        </mxCell>
        <mxCell id="ts_done" value="Completed&#xa;(Hoàn thành)" style="rounded=1;whiteSpace=wrap;html=1;arcSize=30;fillColor=#d5e8d4;strokeColor=#82b366;fontStyle=1;" vertex="1" parent="st_box2">
          <mxGeometry x="850" y="55" width="150" height="50" as="geometry" />
        </mxCell>
        <mxCell id="ts_close" value="Closed&#xa;(Đã đóng)" style="rounded=1;whiteSpace=wrap;html=1;arcSize=30;fillColor=#f5f5f5;strokeColor=#666666;fontStyle=1;" vertex="1" parent="st_box2">
          <mxGeometry x="1080" y="55" width="140" height="50" as="geometry" />
        </mxCell>
        <mxCell id="tse1" value="create_ticket" style="endArrow=block;html=1;" edge="1" parent="st_box2" source="ts_init" target="ts_new"><mxGeometry relative="1" as="geometry" /></mxCell>
        <mxCell id="tse2" value="BQL tiếp nhận" style="endArrow=block;html=1;" edge="1" parent="st_box2" source="ts_new" target="ts_rec"><mxGeometry relative="1" as="geometry" /></mxCell>
        <mxCell id="tse3" value="assign_ticket" style="endArrow=block;html=1;" edge="1" parent="st_box2" source="ts_rec" target="ts_prog"><mxGeometry relative="1" as="geometry" /></mxCell>
        <mxCell id="tse4" value="KTV sửa xong" style="endArrow=block;html=1;" edge="1" parent="st_box2" source="ts_prog" target="ts_done"><mxGeometry relative="1" as="geometry" /></mxCell>
        <mxCell id="tse5" value="Nghiệm thu" style="endArrow=block;html=1;" edge="1" parent="st_box2" source="ts_done" target="ts_close"><mxGeometry relative="1" as="geometry" /></mxCell>
      </root>
    </mxGraphModel>
  </diagram>
</mxfile>
```
