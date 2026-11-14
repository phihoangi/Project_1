import React, { useEffect, useMemo, useState } from "react";
import {
  Wrench,
  Filter,
  RefreshCw,
  UserCheck,
  CheckCircle2,
  MapPin,
  History,
  Send,
  AlertTriangle,
  Clock,
  Sparkles,
  Building2,
  Search,
  Check,
  ShieldAlert,
} from "lucide-react";
import { apiFetch } from "../../api/client";

const ALLOWED_TRANSITIONS: Record<string, string[]> = {
  new: ["acknowledged", "in_progress", "closed"],
  acknowledged: ["in_progress", "done", "closed"],
  in_progress: ["done", "closed"],
  done: ["closed", "in_progress"],
  closed: ["in_progress"],
};

const WORKFLOW_STEPS = [
  { key: "new", label: "New", vi: "Mới tạo" },
  { key: "acknowledged", label: "Acknowledged", vi: "Đã tiếp nhận" },
  { key: "in_progress", label: "In Progress", vi: "Đang xử lý" },
  { key: "done", label: "Done", vi: "Hoàn thành" },
  { key: "closed", label: "Closed", vi: "Đã đóng" },
];

const STATUS_STYLE: Record<string, { badge: string; dot: string; labelVi: string }> = {
  new: {
    badge: "bg-sky-50 text-sky-700 border-sky-200",
    dot: "bg-sky-500",
    labelVi: "Mới tiếp nhận",
  },
  acknowledged: {
    badge: "bg-indigo-50 text-indigo-700 border-indigo-200",
    dot: "bg-indigo-500",
    labelVi: "Đã xác nhận",
  },
  in_progress: {
    badge: "bg-amber-50 text-amber-800 border-amber-200",
    dot: "bg-amber-500",
    labelVi: "Đang xử lý",
  },
  done: {
    badge: "bg-emerald-50 text-emerald-700 border-emerald-200",
    dot: "bg-emerald-500",
    labelVi: "Hoàn thành",
  },
  closed: {
    badge: "bg-slate-100 text-slate-600 border-slate-200",
    dot: "bg-slate-400",
    labelVi: "Đã đóng",
  },
};

const PRIORITY_STYLE: Record<string, { badge: string; labelVi: string }> = {
  urgent: {
    badge: "bg-rose-100 text-rose-800 border-rose-200",
    labelVi: "Khẩn cấp",
  },
  high: {
    badge: "bg-amber-100 text-amber-800 border-amber-200",
    labelVi: "Cao",
  },
  medium: {
    badge: "bg-sky-100 text-sky-800 border-sky-200",
    labelVi: "Trung bình",
  },
  low: {
    badge: "bg-slate-100 text-slate-700 border-slate-200",
    labelVi: "Thấp",
  },
};

const CATEGORY_STYLE: Record<string, { badge: string; labelVi: string }> = {
  maintenance: {
    badge: "bg-indigo-50 text-indigo-700 border-indigo-200",
    labelVi: "Bảo trì kỹ thuật",
  },
  cleaning: {
    badge: "bg-emerald-50 text-emerald-700 border-emerald-200",
    labelVi: "Vệ sinh",
  },
  security: {
    badge: "bg-amber-50 text-amber-800 border-amber-200",
    labelVi: "An ninh",
  },
  feedback: {
    badge: "bg-purple-50 text-purple-700 border-purple-200",
    labelVi: "Góp ý",
  },
};

const getTicketCode = (tk: any): string => tk?.code || tk?.ticket_code || "";

const getTechnicianInfo = (tk: any): { name: string; specialty?: string; id?: number } | null => {
  const raw = tk?.assigned_technician;
  if (!raw) return null;
  if (typeof raw === "string") return { name: raw };
  if (typeof raw === "object" && raw.full_name) {
    return { name: raw.full_name, specialty: raw.specialty, id: raw.id };
  }
  return null;
};

export const TicketsManagePage: React.FC = () => {
  const [allTickets, setAllTickets] = useState<any[]>([]);
  const [technicians, setTechnicians] = useState<any[]>([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);

  const [selectedTicket, setSelectedTicket] = useState<any | null>(null);
  const [selectedTechId, setSelectedTechId] = useState<number>(1);
  const [assignNote, setAssignNote] = useState("");

  const [nextStatus, setNextStatus] = useState("");
  const [nextPriority, setNextPriority] = useState("");
  const [nextCategory, setNextCategory] = useState("");
  const [updateNote, setUpdateNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);

  const selectTicketForEdit = (tk: any, techList = technicians) => {
    setSelectedTicket(tk);
    const allowed = ALLOWED_TRANSITIONS[tk.status] || [];
    setNextStatus(allowed[0] || "");
    setNextPriority(tk.priority || "medium");
    setNextCategory(tk.category || "maintenance");
    setUpdateNote("");
    setAssignNote("");
    const currentTech = getTechnicianInfo(tk);
    if (currentTech?.id) {
      setSelectedTechId(currentTech.id);
    } else if (techList.length > 0) {
      setSelectedTechId(techList[0].id);
    }
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const [tkList, techList] = await Promise.all([
        apiFetch<any[]>("/api/tickets"),
        apiFetch<any[]>("/api/technicians"),
      ]);
      setAllTickets(tkList);
      setTechnicians(techList);

      if (selectedTicket) {
        const currentCode = getTicketCode(selectedTicket);
        const refreshed = tkList.find((t) => getTicketCode(t) === currentCode);
        if (refreshed) {
          selectTicketForEdit(refreshed, techList);
        }
      } else if (tkList.length > 0) {
        selectTicketForEdit(tkList[0], techList);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = {
      all: allTickets.length,
      new: 0,
      acknowledged: 0,
      in_progress: 0,
      done: 0,
      closed: 0,
    };
    for (const tk of allTickets) {
      if (counts[tk.status] !== undefined) {
        counts[tk.status] += 1;
      }
    }
    return counts;
  }, [allTickets]);

  const filteredTickets = useMemo(() => {
    return allTickets.filter((tk) => {
      if (statusFilter && tk.status !== statusFilter) return false;
      if (categoryFilter && tk.category !== categoryFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const code = getTicketCode(tk).toLowerCase();
        const desc = String(tk.description || "").toLowerCase();
        const loc = String(tk.location || "").toLowerCase();
        const apt = String(tk.apartment_code || "").toLowerCase();
        const resName = String(tk.resident_name || "").toLowerCase();
        return (
          code.includes(q) ||
          desc.includes(q) ||
          loc.includes(q) ||
          apt.includes(q) ||
          resName.includes(q)
        );
      }
      return true;
    });
  }, [allTickets, statusFilter, categoryFilter, searchQuery]);

  const handleAssignTechnician = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket) return;
    const tCode = getTicketCode(selectedTicket);
    setSubmitting(true);
    setFeedbackBanner(null);
    try {
      const res = await apiFetch<any>(`/api/tickets/${tCode}/assign`, {
        method: "POST",
        body: JSON.stringify({
          technician_id: Number(selectedTechId),
          note: assignNote || undefined,
        }),
      });
      setFeedbackBanner(res?.message || `Đã phân công kỹ thuật viên cho phiếu ${tCode}.`);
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
    const tCode = getTicketCode(selectedTicket);
    setSubmitting(true);
    setFeedbackBanner(null);
    try {
      const res = await apiFetch<any>(`/api/tickets/${tCode}`, {
        method: "PATCH",
        body: JSON.stringify({
          status: nextStatus || undefined,
          priority: nextPriority || undefined,
          category: nextCategory || undefined,
          note: updateNote || undefined,
        }),
      });
      setFeedbackBanner(res?.message || `Đã cập nhật trạng thái phiếu ${tCode}.`);
      await loadData();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const currentStepIndex = selectedTicket
    ? WORKFLOW_STEPS.findIndex((s) => s.key === selectedTicket.status)
    : -1;

  return (
    <div className="space-y-6">
      {/* Top Header & Quick Status Filter Pills */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-[11px] font-semibold mb-1">
              <Sparkles className="w-3 h-3" />
              Điều phối Kỹ thuật & CSKH · UC-08
            </div>
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <Wrench className="w-5 h-5 text-indigo-600" />
              Quản lý & Điều phối Phiếu phản ánh / Bảo trì
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Phân công kỹ thuật viên chuyên trách và kiểm soát luồng trạng thái chuẩn:{" "}
              <span className="font-mono font-semibold text-slate-700">
                new → acknowledged → in_progress → done → closed
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="relative min-w-[200px]">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm mã TK, vị trí, mô tả..."
                className="w-full border border-slate-200 rounded-xl pl-8 pr-3 py-1.5 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              />
            </div>

            <div className="inline-flex items-center gap-1.5">
              <Filter className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="border border-slate-200 rounded-xl px-3 py-1.5 bg-slate-50 focus:bg-white font-medium text-slate-700"
              >
                <option value="">Tất cả nhóm vấn đề</option>
                <option value="maintenance">Bảo trì kỹ thuật (maintenance)</option>
                <option value="cleaning">Vệ sinh môi trường (cleaning)</option>
                <option value="security">An ninh & Trật tự (security)</option>
                <option value="feedback">Góp ý dịch vụ (feedback)</option>
              </select>
            </div>

            <button
              type="button"
              onClick={loadData}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-semibold transition cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              Làm mới
            </button>
          </div>
        </div>

        {/* Quick Status Filter Pills with Counts */}
        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2">
          {[
            { key: "", label: "Tất cả", count: statusCounts.all },
            { key: "new", label: "New", count: statusCounts.new },
            { key: "acknowledged", label: "Acknowledged", count: statusCounts.acknowledged },
            { key: "in_progress", label: "In Progress", count: statusCounts.in_progress },
            { key: "done", label: "Done", count: statusCounts.done },
            { key: "closed", label: "Closed", count: statusCounts.closed },
          ].map((pill) => {
            const active = statusFilter === pill.key;
            return (
              <button
                key={pill.label}
                type="button"
                onClick={() => setStatusFilter(pill.key)}
                className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                  active
                    ? "bg-indigo-600 text-white border-indigo-600 shadow-xs"
                    : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                }`}
              >
                <span>{pill.label}</span>
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[11px] font-bold ${
                    active ? "bg-white/20 text-white" : "bg-slate-200/80 text-slate-700"
                  }`}
                >
                  {pill.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {feedbackBanner && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl px-4 py-3 text-xs font-semibold flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{feedbackBanner}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedbackBanner(null)}
            className="text-emerald-700 hover:underline text-[11px] cursor-pointer"
          >
            Đóng
          </button>
        </div>
      )}

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Scannable Ticket Cards */}
        <div className="lg:col-span-7 space-y-3">
          {loading ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-2">
              <RefreshCw className="w-6 h-6 text-indigo-600 animate-spin mx-auto" />
              <div className="text-sm text-slate-500 font-medium">
                Đang tải danh sách phiếu phản ánh & bảo trì...
              </div>
            </div>
          ) : filteredTickets.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-2">
              <Wrench className="w-8 h-8 text-slate-300 mx-auto" />
              <div className="text-sm font-semibold text-slate-700">
                Không có phiếu phản ánh nào khớp bộ lọc
              </div>
              <p className="text-xs text-slate-500">
                Hãy chọn tab "Tất cả" hoặc xóa từ khóa tìm kiếm để xem toàn bộ phiếu.
              </p>
            </div>
          ) : (
            filteredTickets.map((tk) => {
              const code = getTicketCode(tk);
              const active = getTicketCode(selectedTicket) === code;
              const stMeta = STATUS_STYLE[tk.status] || STATUS_STYLE.new;
              const priMeta = PRIORITY_STYLE[tk.priority] || PRIORITY_STYLE.medium;
              const catMeta = CATEGORY_STYLE[tk.category] || {
                badge: "bg-slate-100 text-slate-700 border-slate-200",
                labelVi: tk.category,
              };
              const tech = getTechnicianInfo(tk);

              return (
                <div
                  key={tk.id || code}
                  onClick={() => selectTicketForEdit(tk)}
                  className={`rounded-2xl border p-4 cursor-pointer transition-all ${
                    active
                      ? "bg-indigo-50/50 border-indigo-500 ring-2 ring-indigo-500/15 shadow-sm"
                      : "bg-white border-slate-200 hover:border-indigo-300 hover:shadow-xs"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-bold text-xs text-indigo-700 bg-indigo-100/80 border border-indigo-200 px-2.5 py-0.5 rounded-lg">
                        {code}
                      </span>
                      <span
                        className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border uppercase inline-flex items-center gap-1 ${priMeta.badge}`}
                      >
                        {(tk.priority === "urgent" || tk.priority === "high") && (
                          <AlertTriangle className="w-3 h-3" />
                        )}
                        {priMeta.labelVi} ({tk.priority})
                      </span>
                      <span
                        className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${catMeta.badge}`}
                      >
                        {catMeta.labelVi}
                      </span>
                    </div>

                    <span
                      className={`text-xs font-bold px-2.5 py-0.5 rounded-full border inline-flex items-center gap-1.5 ${stMeta.badge}`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${stMeta.dot}`} />
                      {tk.status_label_vi || stMeta.labelVi} ({tk.status})
                    </span>
                  </div>

                  <p className="text-sm font-semibold text-slate-900 mt-2.5 leading-snug">
                    {tk.description}
                  </p>

                  <div className="flex flex-wrap items-center justify-between gap-3 mt-3 pt-2.5 border-t border-slate-100 text-xs text-slate-500">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="inline-flex items-center gap-1 text-slate-700 font-medium">
                        <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                        {tk.location}
                      </span>
                      <span className="inline-flex items-center gap-1 text-slate-500">
                        <Building2 className="w-3.5 h-3.5 text-slate-400" />
                        {tk.apartment_code || "Khu chung"} · {tk.resident_name || "Cư dân"}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      {tech ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold">
                          <UserCheck className="w-3 h-3" />
                          {tech.name}
                          {tech.specialty ? ` (${tech.specialty})` : ""}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-amber-50 text-amber-700 border border-amber-200 font-semibold">
                          <Clock className="w-3 h-3" />
                          Chưa phân công KTV
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Right Column: Sticky "Bảng Điều Phối & Xử Lý Phiếu" */}
        <div className="lg:col-span-5 lg:sticky lg:top-20">
          {!selectedTicket ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-2 shadow-sm">
              <Wrench className="w-8 h-8 text-slate-300 mx-auto" />
              <div className="text-sm font-bold text-slate-700">
                Bảng Điều Phối & Xử Lý Phiếu
              </div>
              <p className="text-xs text-slate-500">
                Chọn một phiếu phản ánh ở danh sách bên trái để phân công kỹ thuật viên hoặc cập nhật tiến độ xử lý.
              </p>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              {/* Panel Header */}
              <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-extrabold text-xs bg-white/15 border border-white/20 px-2.5 py-0.5 rounded-lg text-amber-300">
                      {getTicketCode(selectedTicket)}
                    </span>
                    <span className="text-xs font-bold uppercase tracking-wider text-indigo-200">
                      Bảng Điều Phối & Xử Lý Phiếu
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-300">
                    Căn hộ:{" "}
                    <strong className="text-white">
                      {selectedTicket.apartment_code || "N/A"}
                    </strong>
                  </span>
                </div>
                <p className="text-sm font-semibold text-white mt-2 leading-snug">
                  {selectedTicket.description}
                </p>
                <div className="flex flex-wrap items-center justify-between gap-2 mt-2 text-[11px] text-indigo-200">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-rose-400" />
                    {selectedTicket.location}
                  </span>
                  <span>Cư dân: {selectedTicket.resident_name}</span>
                </div>
              </div>

              <div className="p-5 space-y-5">
                {/* Visual Workflow Stepper (new -> acknowledged -> in_progress -> done -> closed) */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Tiến độ quy trình xử lý
                    </span>
                    <span className="text-[11px] font-semibold text-indigo-600">
                      Bước {Math.max(1, currentStepIndex + 1)}/{WORKFLOW_STEPS.length}
                    </span>
                  </div>
                  <div className="grid grid-cols-5 gap-1.5">
                    {WORKFLOW_STEPS.map((step, idx) => {
                      const isDone = idx < currentStepIndex;
                      const isCurrent = idx === currentStepIndex;
                      return (
                        <div
                          key={step.key}
                          className={`rounded-xl p-2 border text-center transition ${
                            isCurrent
                              ? "bg-indigo-600 text-white border-indigo-600 shadow-xs"
                              : isDone
                              ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                              : "bg-slate-50 text-slate-400 border-slate-200"
                          }`}
                        >
                          <div className="flex items-center justify-center mb-1">
                            {isDone ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <span className="text-[10px] font-extrabold">{idx + 1}</span>
                            )}
                          </div>
                          <div className="text-[10px] font-bold truncate">{step.label}</div>
                          <div
                            className={`text-[9px] truncate ${
                              isCurrent ? "text-indigo-100" : " opacity-80"
                            }`}
                          >
                            {step.vi}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Form 1: Technician Assignment */}
                <form
                  onSubmit={handleAssignTechnician}
                  className="space-y-3 bg-slate-50/80 p-4 rounded-2xl border border-slate-200/90"
                >
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-slate-800 uppercase flex items-center gap-1.5">
                      <UserCheck className="w-4 h-4 text-indigo-600" />
                      1. Phân công Kỹ thuật viên
                    </h4>
                    {getTechnicianInfo(selectedTicket) && (
                      <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                        Đang giao: {getTechnicianInfo(selectedTicket)?.name}
                      </span>
                    )}
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Chọn kỹ thuật viên chuyên trách
                    </label>
                    <select
                      value={selectedTechId}
                      onChange={(e) => setSelectedTechId(Number(e.target.value))}
                      className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs bg-white font-medium text-slate-800"
                    >
                      {technicians.map((tech) => (
                        <option key={tech.id} value={tech.id}>
                          #{tech.id} — {tech.full_name} (Chuyên môn: {tech.specialty})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <input
                      type="text"
                      value={assignNote}
                      onChange={(e) => setAssignNote(e.target.value)}
                      placeholder="Ghi chú chỉ đạo kỹ thuật viên (tùy chọn)..."
                      className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs bg-white"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting || selectedTicket.status === "closed"}
                    className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-bold transition shadow-xs cursor-pointer"
                  >
                    Giao phiếu cho Kỹ thuật viên
                  </button>
                </form>

                {/* Form 2: Status & Priority Update */}
                <form
                  onSubmit={handleUpdateTicket}
                  className="space-y-3 bg-slate-50/80 p-4 rounded-2xl border border-slate-200/90"
                >
                  <h4 className="text-xs font-bold text-slate-800 uppercase flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    2. Cập nhật Trạng thái & Mức độ Ưu tiên
                  </h4>

                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Chuyển trạng thái
                      </label>
                      <select
                        value={nextStatus}
                        onChange={(e) => setNextStatus(e.target.value)}
                        className="w-full border border-slate-200 rounded-xl px-2.5 py-2 text-xs bg-white font-semibold text-slate-800"
                      >
                        <option value="">Giữ ({selectedTicket.status})</option>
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
                        className="w-full border border-slate-200 rounded-xl px-2.5 py-2 text-xs bg-white font-semibold text-slate-800"
                      >
                        <option value="low">low (Thấp)</option>
                        <option value="medium">medium (TB)</option>
                        <option value="high">high (Cao)</option>
                        <option value="urgent">urgent (Khẩn)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Nhóm nghiệp vụ
                      </label>
                      <select
                        value={nextCategory}
                        onChange={(e) => setNextCategory(e.target.value)}
                        className="w-full border border-slate-200 rounded-xl px-2.5 py-2 text-xs bg-white font-semibold text-slate-800"
                      >
                        <option value="maintenance">maintenance</option>
                        <option value="cleaning">cleaning</option>
                        <option value="security">security</option>
                        <option value="feedback">feedback</option>
                      </select>
                    </div>
                  </div>

                  {selectedTicket.suggested_priority && (
                    <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
                      <ShieldAlert className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      Gợi ý tự động của AI:{" "}
                      <strong className="text-slate-700">
                        {selectedTicket.suggested_category} / {selectedTicket.suggested_priority}
                      </strong>
                    </div>
                  )}

                  <input
                    type="text"
                    value={updateNote}
                    onChange={(e) => setUpdateNote(e.target.value)}
                    placeholder="Ghi chú nghiệm thu / biên bản xử lý sự cố..."
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs bg-white"
                  />

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition shadow-xs cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    Lưu cập nhật phiếu
                  </button>
                </form>

                {/* Timeline History */}
                <div>
                  <h4 className="text-xs font-bold text-slate-700 uppercase flex items-center gap-1.5 mb-2.5">
                    <History className="w-3.5 h-3.5 text-indigo-600" />
                    Lịch sử luân chuyển & xử lý ({selectedTicket.history?.length || 0})
                  </h4>
                  <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                    {(selectedTicket.history || []).map((h: any, idx: number) => (
                      <div
                        key={idx}
                        className="relative pl-4 border-l-2 border-indigo-200 text-xs bg-slate-50/70 rounded-r-xl p-2.5 border border-slate-100"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono font-bold text-[11px] text-indigo-700">
                            {h.from_status ? `${h.from_status} → ${h.to_status}` : `Khởi tạo (${h.to_status})`}
                          </span>
                          <span className="text-[10px] text-slate-400">
                            {h.changed_at ? new Date(h.changed_at).toLocaleString("vi-VN") : ""}
                          </span>
                        </div>
                        {h.note && <div className="text-slate-600 mt-1 leading-relaxed">{h.note}</div>}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
