import React, { useEffect, useState } from "react";
import {
  FileText,
  Sparkles,
  Save,
  CheckCircle2,
  Database,
  PlusCircle,
} from "lucide-react";
import { apiFetch } from "../../api/client";

export const ReportsPage: React.FC = () => {
  const defaultFrom = new Date(Date.now() - 14 * 86400000).toISOString().slice(0, 10);
  const defaultTo = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);

  const [startDate, setStartDate] = useState(defaultFrom);
  const [endDate, setEndDate] = useState(defaultTo);
  const [reports, setReports] = useState<any[]>([]);
  const [selectedReport, setSelectedReport] = useState<any | null>(null);
  const [markdownText, setMarkdownText] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const loadReports = async () => {
    setLoading(true);
    try {
      const list = await apiFetch<any[]>("/api/reports");
      setReports(list);
      if (list.length > 0 && !selectedReport) {
        setSelectedReport(list[0]);
        setMarkdownText(list[0].final_markdown || list[0].draft_markdown || "");
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReports();
  }, []);

  const handleGenerateDraft = async () => {
    setBusy(true);
    setStatusMsg(null);
    try {
      const created = await apiFetch("/api/reports/draft", {
        method: "POST",
        body: JSON.stringify({
          start_date: startDate,
          end_date: endDate,
          use_ai: true,
        }),
      });
      setReports((prev) => [created, ...prev]);
      setSelectedReport(created);
      setMarkdownText(created.final_markdown || created.draft_markdown || "");
      setStatusMsg(`Đã khởi tạo báo cáo nháp #${created.id} từ dữ liệu SQL.`);
    } catch (e: any) {
      alert(e.message);
    } finally {
      setBusy(false);
    }
  };

  const handleSaveEdit = async () => {
    if (!selectedReport) return;
    setBusy(true);
    setStatusMsg(null);
    try {
      const updated = await apiFetch(`/api/reports/${selectedReport.id}`, {
        method: "PUT",
        body: JSON.stringify({ final_markdown: markdownText }),
      });
      setSelectedReport(updated);
      setReports((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      setStatusMsg("Đã lưu nội dung chỉnh sửa báo cáo.");
    } catch (e: any) {
      alert(e.message);
    } finally {
      setBusy(false);
    }
  };

  const handleApproveReport = async () => {
    if (!selectedReport) return;
    setBusy(true);
    setStatusMsg(null);
    try {
      // Save current text first, then approve
      await apiFetch(`/api/reports/${selectedReport.id}`, {
        method: "PUT",
        body: JSON.stringify({ final_markdown: markdownText }),
      });
      const approved = await apiFetch(`/api/reports/${selectedReport.id}/approve`, {
        method: "POST",
      });
      setSelectedReport(approved);
      setReports((prev) => prev.map((r) => (r.id === approved.id ? approved : r)));
      setStatusMsg(`Báo cáo #${approved.id} đã được phê duyệt chính thức (approved).`);
    } catch (e: any) {
      alert(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Draft Generator */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <FileText className="w-5 h-5 text-indigo-600" />
            Báo cáo Vận hành Định kỳ — Grounded SQL + AI Draft (UC-09)
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Quy trình 2 bước: (1) Truy vấn số liệu thống kê chính xác từ SQLite → (2) Sinh bản nháp Markdown để Quản lý rà soát, chỉnh sửa và phê duyệt.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="flex items-center gap-1">
            <span className="text-slate-500 font-medium">Kỳ báo cáo:</span>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="border border-slate-200 rounded-lg px-2.5 py-1.5"
            />
            <span>→</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="border border-slate-200 rounded-lg px-2.5 py-1.5"
            />
          </div>
          <button
            onClick={handleGenerateDraft}
            disabled={busy}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-semibold shadow-sm cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            Tạo báo cáo nháp mới
          </button>
        </div>
      </div>

      {statusMsg && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl p-3 text-xs font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          {statusMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Saved Reports List */}
        <div className="lg:col-span-4 space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 px-1">
            Danh sách báo cáo đã tạo ({reports.length})
          </h3>
          {loading ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center text-xs text-slate-500">
              Đang tải...
            </div>
          ) : reports.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center text-xs text-slate-500">
              Chưa có báo cáo nào. Hãy nhấn "Tạo báo cáo nháp mới" ở góc trên.
            </div>
          ) : (
            reports.map((rep) => {
              const active = selectedReport?.id === rep.id;
              return (
                <div
                  key={rep.id}
                  onClick={() => {
                    setSelectedReport(rep);
                    setMarkdownText(rep.final_markdown || rep.draft_markdown || "");
                    setStatusMsg(null);
                  }}
                  className={`rounded-2xl border p-4 cursor-pointer transition ${
                    active
                      ? "bg-indigo-50/70 border-indigo-500 shadow-sm"
                      : "bg-white border-slate-200 hover:border-indigo-300"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-slate-900">
                      Báo cáo #{rep.id}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        rep.status === "approved"
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {rep.status}
                    </span>
                  </div>
                  <div className="text-xs text-slate-600 mt-1">
                    Kỳ: <strong>{rep.period_start}</strong> → <strong>{rep.period_end}</strong>
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1">
                    Tạo lúc: {rep.created_at ? new Date(rep.created_at).toLocaleString("vi-VN") : ""}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Editor & Grounded SQL JSON Inspector */}
        <div className="lg:col-span-8 space-y-5">
          {!selectedReport ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
              Chọn hoặc khởi tạo một báo cáo để xem số liệu SQL đối chiếu và biên tập nội dung Markdown.
            </div>
          ) : (
            <>
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-slate-900">
                        Biên tập Báo cáo #{selectedReport.id} ({selectedReport.period_start} → {selectedReport.period_end})
                      </h3>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          selectedReport.status === "approved"
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {selectedReport.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Ban Quản lý có thể chỉnh sửa nhận xét trước khi phê duyệt chính thức (FR-13).
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleSaveEdit}
                      disabled={busy}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
                    >
                      <Save className="w-3.5 h-3.5" />
                      Lưu nháp
                    </button>
                    <button
                      onClick={handleApproveReport}
                      disabled={busy || selectedReport.status === "approved"}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {selectedReport.status === "approved" ? "Đã phê duyệt" : "Phê duyệt báo cáo"}
                    </button>
                  </div>
                </div>

                <textarea
                  value={markdownText}
                  onChange={(e) => setMarkdownText(e.target.value)}
                  rows={18}
                  className="w-full font-mono text-xs border border-slate-200 rounded-xl p-4 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 leading-relaxed"
                />
              </div>

              {/* Grounded SQL JSON Reference */}
              <div className="bg-slate-900 text-slate-100 rounded-2xl p-5 shadow-sm">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                    <Database className="w-4 h-4" />
                    Dữ liệu nguồn từ SQLite (Grounded SQL Snapshot)
                  </h4>
                  <span className="text-[11px] text-slate-400 flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-amber-400" />
                    Đảm bảo 100% số liệu khớp CSDL (NFR-01)
                  </span>
                </div>
                <pre className="text-[11px] font-mono text-slate-300 overflow-x-auto max-h-64 bg-slate-950 p-3.5 rounded-xl border border-slate-800">
                  {JSON.stringify(selectedReport.stats_json, null, 2)}
                </pre>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

