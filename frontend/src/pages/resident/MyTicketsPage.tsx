import React, { useEffect, useState } from "react";
import { PlusCircle, Sparkles, RefreshCw } from "lucide-react";
import { apiFetch } from "../../api/client";

export const MyTicketsPage: React.FC = () => {
  const [tickets, setTickets] = useState<any[]>([]);
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [preview, setPreview] = useState<any | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const loadTickets = () => {
    apiFetch<any[]>("/api/tickets/me").then(setTickets);
  };

  useEffect(() => {
    loadTickets();
  }, []);

  const handlePreviewClassify = async () => {
    if (!description.trim()) return;
    const res = await apiFetch(
      `/api/tickets/classify?description=${encodeURIComponent(
        description
      )}&location=${encodeURIComponent(location)}`,
      { method: "POST" }
    );
    setPreview(res);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await apiFetch("/api/tickets", {
        method: "POST",
        body: JSON.stringify({
          description,
          location,
          category: preview?.category,
          priority: preview?.priority,
        }),
      });
      setDescription("");
      setLocation("");
      setPreview(null);
      loadTickets();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left: Create Ticket Form with AI Suggestion */}
      <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm h-fit">
        <h3 className="font-bold text-base text-slate-900 mb-1 flex items-center gap-2">
          <PlusCircle className="w-4 h-4 text-indigo-600" />
          Gửi phiếu bảo trì / phản ánh mới (UC-05)
        </h3>
        <p className="text-xs text-slate-500 mb-4">
          Hệ thống tự động gợi ý phân loại và mức độ ưu tiên trước khi gửi Ban Quản lý
        </p>

        <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Vị trí cụ thể (Tòa, sân thể thao, chòi BBQ...)
            </label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="VD: Sân bóng rổ 1 gần tòa S2.03"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-indigo-500 focus:outline-none"
              required
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Mô tả chi tiết sự cố / phản ánh
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              onBlur={handlePreviewClassify}
              placeholder="VD: 2 đèn pha chiếu sáng sân bóng rổ bị cháy không sáng vào buổi tối"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-indigo-500 focus:outline-none"
              required
            />
          </div>

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={handlePreviewClassify}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 font-semibold hover:bg-indigo-100 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              AI Gợi ý phân loại
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold shadow cursor-pointer"
            >
              {submitting ? "Đang gửi..." : "Xác nhận gửi phiếu"}
            </button>
          </div>

          {preview && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-slate-700 space-y-1">
              <div className="font-semibold text-amber-900">
                Gợi ý từ AI Agent (FR-09):
              </div>
              <div>
                • Nhóm sự cố:{" "}
                <strong className="uppercase">{preview.category_label_vi}</strong> (
                <code>{preview.category}</code>)
              </div>
              <div>
                • Mức độ ưu tiên:{" "}
                <strong className="uppercase">{preview.priority_label_vi}</strong> (
                <code>{preview.priority}</code>)
              </div>
              <div>
                • Chuyên môn KTV đề xuất: <code>{preview.specialty}</code>
              </div>
            </div>
          )}
        </form>
      </div>

      {/* Right: Ticket List & Timeline */}
      <div className="lg:col-span-7 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-base text-slate-900">
            Danh sách phiếu yêu cầu của tôi (UC-06)
          </h3>
          <button
            onClick={loadTickets}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Làm mới
          </button>
        </div>

        {tickets.map((t) => (
          <div
            key={t.id}
            className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-2 text-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-sm text-indigo-700">
                  {t.code}
                </span>
                <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold uppercase text-[10px]">
                  {t.category_label_vi}
                </span>
                <span
                  className={`px-2 py-0.5 rounded font-semibold uppercase text-[10px] ${
                    t.priority === "urgent"
                      ? "bg-rose-100 text-rose-800"
                      : t.priority === "high"
                      ? "bg-amber-100 text-amber-800"
                      : "bg-sky-100 text-sky-800"
                  }`}
                >
                  Ưu tiên: {t.priority_label_vi}
                </span>
              </div>

              <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[11px]">
                {t.status_label_vi}
              </span>
            </div>

            <div className="font-semibold text-slate-900">
              Vị trí: {t.location}
            </div>
            <div className="text-slate-600">{t.description}</div>

            {t.assigned_technician && (
              <div className="text-[11px] text-indigo-700 bg-indigo-50/70 px-2.5 py-1 rounded-lg">
                Kỹ thuật viên phụ trách:{" "}
                <strong>{t.assigned_technician.full_name}</strong> (
                {t.assigned_technician.specialty})
              </div>
            )}

            {t.history && t.history.length > 0 && (
              <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-2 text-[11px] text-slate-500">
                {t.history.map((h: any, idx: number) => (
                  <span
                    key={idx}
                    className="bg-slate-50 border border-slate-200 px-2 py-0.5 rounded"
                  >
                    → <strong>{h.to_status_label_vi}</strong>:{" "}
                    {h.note}
                  </span>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

