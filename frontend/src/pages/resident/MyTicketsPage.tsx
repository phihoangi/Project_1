import React, { useEffect, useMemo, useState } from "react";
import {
  PlusCircle,
  Sparkles,
  RefreshCw,
  MapPin,
  Wrench,
  CheckCircle2,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  UserCheck,
  Clock,
  Lightbulb,
  Droplets,
  Volume2,
  Trash2,
} from "lucide-react";
import { apiFetch } from "../../api/client";

const QUICK_ISSUE_TEMPLATES = [
  {
    id: "lighting",
    label: "Đèn chiếu sáng hỏng",
    icon: Lightbulb,
    location: "Sân bóng rổ 1 gần tòa S2.03",
    description:
      "2 đèn pha chiếu sáng tại sân bóng rổ bị cháy không sáng vào buổi tối, gây khó khăn cho cư dân tập luyện.",
  },
  {
    id: "water_leak",
    label: "Rò rỉ nước",
    icon: Droplets,
    location: "Bếp nướng BBQ 03 Công viên San Hô",
    description:
      "Vòi nước bồn rửa tại chòi nướng bị rò rỉ nước mạnh không khóa chặt được, gây lãng phí nước và trơn trượt.",
  },
  {
    id: "noise",
    label: "Tiếng ồn sau 22h",
    icon: Volume2,
    location: "Tầng 15 tòa R1.02",
    description:
      "Căn hộ tầng trên mở loa karaoke gây tiếng ồn lớn sau 22h30 đêm, ảnh hưởng đến sinh hoạt của các hộ xung quanh.",
  },
  {
    id: "cleaning",
    label: "Vệ sinh khu vực chung",
    icon: Trash2,
    location: "Bếp nướng BBQ 01 Hồ Ngọc Trai",
    description:
      "Khu vực chung quanh chòi nướng còn nhiều rác sinh hoạt và than nướng chưa được thu dọn sạch sẽ.",
  },
];

const WORKFLOW_STEPS = [
  { key: "new", label: "Mới tạo" },
  { key: "acknowledged", label: "Đã tiếp nhận" },
  { key: "in_progress", label: "Đang xử lý" },
  { key: "done", label: "Hoàn thành" },
  { key: "closed", label: "Đã đóng" },
];

const SPECIALTY_LABELS_VI: Record<string, string> = {
  electric: "Kỹ thuật Điện & Chiếu sáng",
  plumbing: "Kỹ thuật Cấp thoát nước",
  cleaning: "Vệ sinh môi trường",
  security: "An ninh & Trật tự nội khu",
  landscape: "Cảnh quan & Thiết bị ngoài trời",
};

function getPriorityStyle(priority?: string): string {
  switch (priority) {
    case "urgent":
      return "bg-rose-100 text-rose-800 border-rose-200";
    case "high":
      return "bg-amber-100 text-amber-800 border-amber-200";
    case "medium":
      return "bg-sky-100 text-sky-800 border-sky-200";
    default:
      return "bg-slate-100 text-slate-700 border-slate-200";
  }
}

function getCategoryStyle(category?: string): string {
  switch (category) {
    case "maintenance":
      return "bg-indigo-50 text-indigo-700 border-indigo-200";
    case "security":
      return "bg-rose-50 text-rose-700 border-rose-200";
    case "cleaning":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    default:
      return "bg-purple-50 text-purple-700 border-purple-200";
  }
}

export const MyTicketsPage: React.FC = () => {
  const [tickets, setTickets] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [preview, setPreview] = useState<any | null>(null);
  const [classifying, setClassifying] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitBanner, setSubmitBanner] = useState<{
    ok: boolean;
    text: string;
    code?: string;
  } | null>(null);

  const [expandedTicketIds, setExpandedTicketIds] = useState<Record<number, boolean>>({});
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "completed">("all");

  const loadTickets = () => {
    setLoading(true);
    apiFetch<any[]>("/api/tickets/me")
      .then((data) => {
        setTickets(data);
        if (data.length > 0) {
          setExpandedTicketIds((prev) => ({ ...prev, [data[0].id]: true }));
        }
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadTickets();
  }, []);

  const runClassify = async (descText: string, locText: string) => {
    if (!descText.trim() || descText.trim().length < 4) {
      setPreview(null);
      return;
    }
    setClassifying(true);
    try {
      const res = await apiFetch(
        `/api/tickets/classify?description=${encodeURIComponent(
          descText
        )}&location=${encodeURIComponent(locText)}`,
        { method: "POST" }
      );
      setPreview(res);
    } catch {
      // ignore classify preview errors
    } finally {
      setClassifying(false);
    }
  };

  // Debounced live AI classification preview as the resident types
  useEffect(() => {
    if (!description.trim() || description.trim().length < 5) {
      setPreview(null);
      return;
    }
    const timer = window.setTimeout(() => {
      runClassify(description, location);
    }, 320);
    return () => window.clearTimeout(timer);
  }, [description, location]);

  const handleApplyTemplate = (tpl: (typeof QUICK_ISSUE_TEMPLATES)[number]) => {
    setLocation(tpl.location);
    setDescription(tpl.description);
    setSubmitBanner(null);
    runClassify(tpl.description, tpl.location);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmitBanner(null);
    try {
      const res = await apiFetch("/api/tickets", {
        method: "POST",
        body: JSON.stringify({
          description,
          location,
          category: preview?.category,
          priority: preview?.priority,
        }),
      });
      setSubmitBanner({
        ok: true,
        text:
          res.message ||
          "Đã gửi phiếu yêu cầu bảo trì / phản ánh thành công tới Ban Quản lý!",
        code: res.ticket?.code,
      });
      setDescription("");
      setLocation("");
      setPreview(null);
      loadTickets();
    } catch (err: any) {
      setSubmitBanner({
        ok: false,
        text: err.message || "Không thể tạo phiếu yêu cầu. Vui lòng kiểm tra lại.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const toggleExpand = (id: number) => {
    setExpandedTicketIds((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const filteredTickets = useMemo(() => {
    if (statusFilter === "active") {
      return tickets.filter((t) =>
        ["new", "acknowledged", "in_progress"].includes(t.status)
      );
    }
    if (statusFilter === "completed") {
      return tickets.filter((t) => ["done", "closed"].includes(t.status));
    }
    return tickets;
  }, [tickets, statusFilter]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Column: Guided Create Ticket Form with Quick Templates & Live AI Preview */}
      <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-4 lg:sticky lg:top-20">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-[11px] font-semibold mb-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            Phân loại tự động FR-09 • UC-05
          </div>
          <h3 className="font-bold text-lg text-slate-900 flex items-center gap-2">
            <PlusCircle className="w-5 h-5 text-indigo-600 shrink-0" />
            Gửi yêu cầu bảo trì / phản ánh
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Chọn mẫu sự cố nhanh hoặc nhập mô tả để AI tự động đề xuất nhóm kỹ thuật và mức độ ưu tiên
          </p>
        </div>

        {/* Quick Issue Templates */}
        <div className="space-y-1.5">
          <div className="text-[11px] font-bold text-slate-600 uppercase tracking-wider">
            Mẫu phản ánh nhanh (Chạm để điền):
          </div>
          <div className="grid grid-cols-2 gap-2">
            {QUICK_ISSUE_TEMPLATES.map((tpl) => {
              const Icon = tpl.icon;
              const isSelected =
                location === tpl.location && description === tpl.description;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => handleApplyTemplate(tpl)}
                  className={`flex items-center gap-2 p-2.5 rounded-xl border text-left text-xs font-semibold transition cursor-pointer ${
                    isSelected
                      ? "bg-indigo-600 text-white border-indigo-600 shadow-2xs"
                      : "bg-slate-50 hover:bg-indigo-50/70 text-slate-700 border-slate-200 hover:border-indigo-300"
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isSelected ? "text-white" : "text-indigo-600"
                    }`}
                  />
                  <span className="truncate">{tpl.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {submitBanner && (
          <div
            className={`p-3.5 rounded-xl border text-xs font-medium flex items-start gap-2 ${
              submitBanner.ok
                ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                : "bg-rose-50 border-rose-200 text-rose-900"
            }`}
          >
            {submitBanner.ok ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            )}
            <div className="flex-1">
              <span>{submitBanner.text}</span>
              {submitBanner.code && (
                <span className="ml-1.5 px-2 py-0.5 rounded bg-emerald-600 text-white font-mono text-[10px] font-bold">
                  {submitBanner.code}
                </span>
              )}
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Vị trí cụ thể (Tòa nhà, sân thể thao, chòi BBQ...)
            </label>
            <div className="relative">
              <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="VD: Sân bóng rổ 1 gần tòa S2.03"
                className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2.5 focus:border-indigo-500 focus:outline-none text-slate-900"
                required
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Mô tả chi tiết sự cố / kiến nghị
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              onBlur={() => runClassify(description, location)}
              placeholder="VD: 2 đèn pha chiếu sáng sân bóng rổ bị cháy không sáng vào buổi tối..."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 focus:border-indigo-500 focus:outline-none text-slate-900 leading-relaxed"
              required
            />
          </div>

          {/* Live AI Classification Preview Card */}
          <div className="rounded-xl border border-indigo-200/80 bg-gradient-to-br from-indigo-50/80 via-white to-sky-50/60 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 font-bold text-indigo-950">
                <Sparkles className="w-4 h-4 text-indigo-600" />
                <span>AI Phân loại & Đề xuất điều phối (Live Preview)</span>
              </div>
              <button
                type="button"
                onClick={() => runClassify(description, location)}
                className="text-[11px] font-semibold text-indigo-700 hover:underline cursor-pointer"
              >
                {classifying ? "Đang phân tích..." : "Phân tích lại"}
              </button>
            </div>

            {preview ? (
              <div className="grid grid-cols-3 gap-2 pt-1">
                <div className="bg-white p-2.5 rounded-lg border border-slate-200/80">
                  <div className="text-[10px] text-slate-500 font-medium">
                    Nhóm sự cố
                  </div>
                  <div className="font-bold text-slate-900 uppercase mt-0.5">
                    {preview.category_label_vi}
                  </div>
                  <div className="text-[10px] font-mono text-slate-400">
                    {preview.category}
                  </div>
                </div>

                <div className="bg-white p-2.5 rounded-lg border border-slate-200/80">
                  <div className="text-[10px] text-slate-500 font-medium">
                    Mức độ ưu tiên
                  </div>
                  <div className="mt-0.5">
                    <span
                      className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${getPriorityStyle(
                        preview.priority
                      )}`}
                    >
                      {preview.priority_label_vi}
                    </span>
                  </div>
                  <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                    {preview.priority}
                  </div>
                </div>

                <div className="bg-white p-2.5 rounded-lg border border-slate-200/80">
                  <div className="text-[10px] text-slate-500 font-medium">
                    Bộ phận KTV
                  </div>
                  <div className="font-bold text-indigo-700 text-[11px] leading-snug mt-0.5">
                    {SPECIALTY_LABELS_VI[preview.specialty] || preview.specialty}
                  </div>
                  <div className="text-[10px] font-mono text-slate-400">
                    {preview.specialty}
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-[11px] text-slate-500 italic">
                Nhập mô tả sự cố hoặc chọn một mẫu phía trên để xem kết quả phân loại tự động từ `/api/tickets/classify`.
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-bold shadow-xs transition cursor-pointer flex items-center justify-center gap-2"
          >
            <PlusCircle className="w-4 h-4" />
            <span>{submitting ? "Đang khởi tạo phiếu..." : "Xác nhận gửi phiếu yêu cầu"}</span>
          </button>
        </form>
      </div>

      {/* Right Column: Resident Ticket List with Status Progress Stepper & Expandable History */}
      <div className="lg:col-span-7 space-y-4">
        <div className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-5 shadow-xs flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-bold text-base text-slate-900">
              Danh sách phiếu phản ánh & Tiến độ xử lý (UC-06)
            </h3>
            <p className="text-xs text-slate-500">
              Theo dõi 5 bước quy trình xử lý của Ban Quản lý và kỹ thuật viên phụ trách
            </p>
          </div>

          <div className="flex items-center gap-2">
            {(
              [
                { id: "all", label: `Tất cả (${tickets.length})` },
                { id: "active", label: "Đang xử lý" },
                { id: "completed", label: "Đã hoàn thành" },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setStatusFilter(f.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                  statusFilter === f.id
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200/80"
                }`}
              >
                {f.label}
              </button>
            ))}

            <button
              type="button"
              onClick={loadTickets}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              Làm mới
            </button>
          </div>
        </div>

        <div className="space-y-3.5">
          {filteredTickets.map((t) => {
            const currentStepIdx = Math.max(
              0,
              WORKFLOW_STEPS.findIndex((s) => s.key === t.status)
            );
            const isExpanded = !!expandedTicketIds[t.id];

            return (
              <div
                key={t.id}
                className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-5 shadow-xs space-y-3.5 text-xs transition hover:border-indigo-200"
              >
                {/* Header Row: Code, Category, Priority, Status Badge */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-1 rounded-lg bg-slate-900 text-white font-mono font-bold text-xs">
                      {t.code}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-md font-bold uppercase text-[10px] border ${getCategoryStyle(
                        t.category
                      )}`}
                    >
                      {t.category_label_vi}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-md font-bold uppercase text-[10px] border ${getPriorityStyle(
                        t.priority
                      )}`}
                    >
                      Ưu tiên: {t.priority_label_vi}
                    </span>
                  </div>

                  <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-900 font-bold text-[11px] uppercase tracking-wide">
                    {t.status_label_vi}
                  </span>
                </div>

                {/* Location & Description */}
                <div className="space-y-1">
                  <div className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-indigo-600 shrink-0" />
                    <span>{t.location}</span>
                  </div>
                  <p className="text-slate-600 leading-relaxed pl-5">
                    {t.description}
                  </p>
                </div>

                {/* 5-Step Status Progress Stepper (new -> acknowledged -> in_progress -> done -> closed) */}
                <div className="pt-2 pb-1">
                  <div className="grid grid-cols-5 gap-1.5">
                    {WORKFLOW_STEPS.map((step, idx) => {
                      const reached = idx <= currentStepIdx;
                      const isCurrent = idx === currentStepIdx;
                      return (
                        <div key={step.key} className="space-y-1">
                          <div
                            className={`h-1.5 rounded-full transition-all ${
                              reached
                                ? isCurrent
                                  ? "bg-indigo-600"
                                  : "bg-emerald-500"
                                : "bg-slate-200"
                            }`}
                          />
                          <div
                            className={`text-[10px] font-semibold truncate ${
                              isCurrent
                                ? "text-indigo-700 font-bold"
                                : reached
                                ? "text-emerald-700"
                                : "text-slate-400"
                            }`}
                          >
                            {idx + 1}. {step.label}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Assigned Technician & History Toggle Bar */}
                <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  {t.assigned_technician ? (
                    <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-indigo-50/80 border border-indigo-200/60 text-indigo-900">
                      <UserCheck className="w-4 h-4 text-indigo-600 shrink-0" />
                      <span>
                        KTV phụ trách:{" "}
                        <strong>{t.assigned_technician.full_name}</strong> (
                        {SPECIALTY_LABELS_VI[t.assigned_technician.specialty] ||
                          t.assigned_technician.specialty}
                        )
                      </span>
                    </div>
                  ) : (
                    <div className="inline-flex items-center gap-1.5 text-slate-400 italic">
                      <Wrench className="w-3.5 h-3.5" />
                      <span>Đang chờ Ban Quản lý phân công kỹ thuật viên</span>
                    </div>
                  )}

                  {t.history && t.history.length > 0 && (
                    <button
                      type="button"
                      onClick={() => toggleExpand(t.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200/70 text-slate-700 font-semibold text-[11px] cursor-pointer"
                    >
                      <Clock className="w-3.5 h-3.5 text-slate-500" />
                      <span>Lịch sử xử lý ({t.history.length})</span>
                      {isExpanded ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                    </button>
                  )}
                </div>

                {/* Expandable Timeline History */}
                {isExpanded && t.history && t.history.length > 0 && (
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                    <div className="text-[11px] font-bold text-slate-700">
                      Nhật ký cập nhật trạng thái:
                    </div>
                    <div className="space-y-2 relative before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                      {t.history.map((h: any, idx: number) => (
                        <div
                          key={idx}
                          className="relative pl-6 flex flex-wrap items-center justify-between gap-2 text-[11px]"
                        >
                          <span className="w-2.5 h-2.5 rounded-full bg-indigo-600 border-2 border-white absolute left-1 top-1 shadow-2xs" />
                          <div>
                            <span className="font-bold text-slate-900 uppercase">
                              {h.to_status_label_vi}
                            </span>
                            {h.note && (
                              <span className="text-slate-600 ml-1.5">
                                — {h.note}
                              </span>
                            )}
                          </div>
                          {h.changed_at && (
                            <span className="text-[10px] text-slate-400 font-mono">
                              {String(h.changed_at).slice(0, 16).replace("T", " ")}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {!loading && filteredTickets.length === 0 && (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-2">
              <Wrench className="w-8 h-8 text-slate-300 mx-auto" />
              <div className="text-sm font-bold text-slate-700">
                Chưa có phiếu phản ánh / bảo trì nào
              </div>
              <p className="text-xs text-slate-500">
                Sử dụng biểu mẫu bên trái để gửi yêu cầu bảo trì kỹ thuật, vệ sinh hoặc góp ý dịch vụ.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
