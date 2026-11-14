import React, { useEffect, useState } from "react";
import {
  Wrench,
  Filter,
  RefreshCw,
  UserCheck,
  CheckCircle2,
  MapPin,
  History,
  Send,
} from "lucide-react";
import { apiFetch } from "../../api/client";

const ALLOWED_TRANSITIONS: Record<string, string[]> = {
  new: ["acknowledged", "in_progress", "closed"],
  acknowledged: ["in_progress", "done", "closed"],
  in_progress: ["done", "closed"],
  done: ["closed", "in_progress"],
  closed: [],
};

export const TicketsManagePage: React.FC = () => {
  const [tickets, setTickets] = useState<any[]>([]);
  const [technicians, setTechnicians] = useState<any[]>([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [loading, setLoading] = useState(true);

  const [selectedTicket, setSelectedTicket] = useState<any | null>(null);
  const [selectedTechId, setSelectedTechId] = useState<number>(1);
  const [assignNote, setAssignNote] = useState("");

  const [nextStatus, setNextStatus] = useState("");
  const [nextPriority, setNextPriority] = useState("");
  const [nextCategory, setNextCategory] = useState("");
  const [updateNote, setUpdateNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter) params.set("status", statusFilter);
      if (categoryFilter) params.set("category", categoryFilter);
      const [tkList, techList] = await Promise.all([
        apiFetch<any[]>(`/api/tickets?${params.toString()}`),
        apiFetch<any[]>("/api/technicians"),
      ]);
      setTickets(tkList);
      setTechnicians(techList);
      if (selectedTicket) {
        const refreshed = tkList.find((t) => t.ticket_code === selectedTicket.ticket_code);
        if (refreshed) {
          selectTicketForEdit(refreshed, techList);
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [statusFilter, categoryFilter]);

  const selectTicketForEdit = (tk: any, techList = technicians) => {
    setSelectedTicket(tk);
    const allowed = ALLOWED_TRANSITIONS[tk.status] || [];
    setNextStatus(allowed[0] || "");
    setNextPriority(tk.priority);
    setNextCategory(tk.category);
    setUpdateNote("");
    setAssignNote("");
    if (techList.length > 0) {
      setSelectedTechId(techList[0].id);
    }
  };

  const handleAssignTechnician = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket) return;
    setSubmitting(true);
    try {
      await apiFetch(`/api/tickets/${selectedTicket.ticket_code}/assign`, {
        method: "POST",
        body: JSON.stringify({
          technician_id: Number(selectedTechId),
          note: assignNote || undefined,
        }),
      });
      await loadData();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket) return;
    setSubmitting(true);
    try {
      await apiFetch(`/api/tickets/${selectedTicket.ticket_code}`, {
        method: "PATCH",
        body: JSON.stringify({
          status: nextStatus || undefined,
          priority: nextPriority || undefined,
          category: nextCategory || undefined,
          note: updateNote || undefined,
        }),
      });
      await loadData();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const priorityBadge = (p: string) => {
    switch (p) {
      case "urgent":
        return "bg-rose-100 text-rose-800 border-rose-200";
      case "high":
        return "bg-amber-100 text-amber-800 border-amber-200";
      case "medium":
        return "bg-blue-100 text-blue-800 border-blue-200";
      default:
        return "bg-slate-100 text-slate-700 border-slate-200";
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Wrench className="w-5 h-5 text-indigo-600" />
            Quản lý & Điều phối Phiếu phản ánh / Bảo trì (UC-08)
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Phân công kỹ thuật viên và cập nhật trạng thái xử lý theo luồng chuẩn: new → acknowledged → in_progress → done → closed.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <Filter className="w-4 h-4 text-slate-400" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white"
          >
            <option value="">Tất cả trạng thái</option>
            <option value="new">New (Mới tiếp nhận)</option>
            <option value="acknowledged">Acknowledged (Đã xác nhận)</option>
            <option value="in_progress">In Progress (Đang xử lý)</option>
            <option value="done">Done (Hoàn thành)</option>
            <option value="closed">Closed (Đã đóng)</option>
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white"
          >
            <option value="">Tất cả nhóm vấn đề</option>
            <option value="maintenance">Maintenance (Bảo trì kỹ thuật)</option>
            <option value="complaint">Complaint (Khiếu nại)</option>
            <option value="feedback">Feedback (Góp ý)</option>
            <option value="inquiry">Inquiry (Thắc mắc)</option>
          </select>

          <button
            onClick={loadData}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Làm mới
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left List */}
        <div className="lg:col-span-7 space-y-3">
          {loading ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
              Đang tải danh sách phiếu...
            </div>
          ) : tickets.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
              Không có phiếu nào khớp bộ lọc.
            </div>
          ) : (
            tickets.map((tk) => {
              const active = selectedTicket?.ticket_code === tk.ticket_code;
              return (
                <div
                  key={tk.id}
                  onClick={() => selectTicketForEdit(tk)}
                  className={`rounded-2xl border p-4 cursor-pointer transition ${
                    active
                      ? "bg-indigo-50/60 border-indigo-500 shadow-sm"
                      : "bg-white border-slate-200 hover:border-indigo-300"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-xs text-indigo-700 bg-indigo-100 px-2 py-0.5 rounded">
                        {tk.ticket_code}
                      </span>
                      <span
                        className={`text-[11px] font-bold px-2 py-0.5 rounded-full border uppercase ${priorityBadge(
                          tk.priority
                        )}`}
                      >
                        {tk.priority}
                      </span>
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 uppercase">
                        {tk.category}
                      </span>
                    </div>
                    <span className="text-xs font-bold text-indigo-900 bg-indigo-50 border border-indigo-200 px-2.5 py-0.5 rounded-full">
                      {tk.status_label} ({tk.status})
                    </span>
                  </div>

                  <p className="text-sm font-medium text-slate-900 mt-2">{tk.description}</p>

                  <div className="flex flex-wrap items-center justify-between gap-2 mt-2.5 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      {tk.location} ({tk.apartment_code || "Cư dân"})
                    </span>
                    <span>
                      KTV:{" "}
                      <strong className="text-slate-700">
                        {tk.assigned_technician || "Chưa phân công"}
                      </strong>
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Right Detail & Actions Panel */}
        <div className="lg:col-span-5">
          {!selectedTicket ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500 sticky top-24">
              Chọn một phiếu bên trái để phân công kỹ thuật viên hoặc cập nhật tiến độ xử lý.
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-5 sticky top-24">
              <div className="border-b border-slate-100 pb-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-sm text-indigo-700">
                    {selectedTicket.ticket_code}
                  </span>
                  <span className="text-xs text-slate-500">
                    Căn hộ: <strong>{selectedTicket.apartment_code}</strong> ({selectedTicket.resident_name})
                  </span>
                </div>
                <p className="text-sm font-semibold text-slate-900 mt-1.5">
                  {selectedTicket.description}
                </p>
                <p className="text-xs text-slate-500 mt-1">Vị trí: {selectedTicket.location}</p>
              </div>

              {/* Form 1: Assign Technician */}
              <form onSubmit={handleAssignTechnician} className="space-y-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                <h4 className="text-xs font-bold text-slate-800 uppercase flex items-center gap-1.5">
                  <UserCheck className="w-4 h-4 text-indigo-600" />
                  1. Phân công Kỹ thuật viên
                </h4>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Chọn kỹ thuật viên phụ trách
                  </label>
                  <select
                    value={selectedTechId}
                    onChange={(e) => setSelectedTechId(Number(e.target.value))}
                    className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs bg-white"
                  >
                    {technicians.map((tech) => (
                      <option key={tech.id} value={tech.id}>
                        #{tech.id} - {tech.full_name} ({tech.specialty})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <input
                    type="text"
                    value={assignNote}
                    onChange={(e) => setAssignNote(e.target.value)}
                    placeholder="Chỉ đạo cho kỹ thuật viên (tùy chọn)..."
                    className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs bg-white"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting || selectedTicket.status === "closed"}
                  className="w-full py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
                >
                  Giao phiếu cho Kỹ thuật viên
                </button>
              </form>

              {/* Form 2: Update Status / Priority */}
              <form onSubmit={handleUpdateTicket} className="space-y-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                <h4 className="text-xs font-bold text-slate-800 uppercase flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  2. Cập nhật Trạng thái & Phân loại
                </h4>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Chuyển trạng thái
                    </label>
                    <select
                      value={nextStatus}
                      onChange={(e) => setNextStatus(e.target.value)}
                      className="w-full border border-slate-200 rounded-lg px-2 py-1.5 text-xs bg-white"
                    >
                      <option value="">(Giữ nguyên: {selectedTicket.status})</option>
                      {(ALLOWED_TRANSITIONS[selectedTicket.status] || []).map((st) => (
                        <option key={st} value={st}>
                          → {st}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Mức ưu tiên
                    </label>
                    <select
                      value={nextPriority}
                      onChange={(e) => setNextPriority(e.target.value)}
                      className="w-full border border-slate-200 rounded-lg px-2 py-1.5 text-xs bg-white"
                    >
                      <option value="low">low</option>
                      <option value="medium">medium</option>
                      <option value="high">high</option>
                      <option value="urgent">urgent</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Nhóm
                    </label>
                    <select
                      value={nextCategory}
                      onChange={(e) => setNextCategory(e.target.value)}
                      className="w-full border border-slate-200 rounded-lg px-2 py-1.5 text-xs bg-white"
                    >
                      <option value="maintenance">maintenance</option>
                      <option value="complaint">complaint</option>
                      <option value="feedback">feedback</option>
                      <option value="inquiry">inquiry</option>
                    </select>
                  </div>
                </div>
                <input
                  type="text"
                  value={updateNote}
                  onChange={(e) => setUpdateNote(e.target.value)}
                  placeholder="Ghi chú biên bản nghiệm thu / xử lý..."
                  className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs bg-white"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  Lưu cập nhật phiếu
                </button>
              </form>

              {/* Status History */}
              <div>
                <h4 className="text-xs font-bold text-slate-700 uppercase flex items-center gap-1.5 mb-2">
                  <History className="w-3.5 h-3.5 text-slate-500" />
                  Lịch sử xử lý ({selectedTicket.history?.length || 0})
                </h4>
                <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                  {(selectedTicket.history || []).map((h: any, idx: number) => (
                    <div key={idx} className="text-xs bg-slate-50 border border-slate-100 rounded-lg p-2">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-indigo-700">
                          {h.from_status ? `${h.from_status} → ${h.to_status}` : h.to_status}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {new Date(h.changed_at).toLocaleString("vi-VN")}
                        </span>
                      </div>
                      {h.note && <div className="text-slate-600 mt-0.5">{h.note}</div>}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

