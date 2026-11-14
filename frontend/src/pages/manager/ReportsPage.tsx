import React, { useEffect, useState } from "react";
import {
  FileText,
  Sparkles,
  Save,
  CheckCircle2,
  Database,
  PlusCircle,
  Eye,
  Code2,
  Edit3,
  Clock,
  ShieldCheck,
  Calendar,
} from "lucide-react";
import { apiFetch } from "../../api/client";

type WorkspaceTab = "preview" | "editor" | "json";

const renderInlineFormatting = (text: string): React.ReactNode[] => {
  const tokens = text.split(/(\*\*.*?\*\*|`.*?`)/g);
  return tokens.map((tok, i) => {
    if (tok.startsWith("**") && tok.endsWith("**")) {
      return (
        <strong key={i} className="font-bold text-slate-900">
          {tok.slice(2, -2)}
        </strong>
      );
    }
    if (tok.startsWith("`") && tok.endsWith("`")) {
      return (
        <code
          key={i}
          className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-100"
        >
          {tok.slice(1, -1)}
        </code>
      );
    }
    return <span key={i}>{tok}</span>;
  });
};

const FormattedMarkdownPreview: React.FC<{ markdown: string }> = ({ markdown }) => {
  const lines = markdown.split("\n");
  const elements: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i].trimEnd();

    // Skip empty lines
    if (!line.trim()) {
      i++;
      continue;
    }

    // Horizontal rule
    if (/^---+$/.test(line.trim())) {
      elements.push(<hr key={`hr-${i}`} className="my-5 border-slate-200" />);
      i++;
      continue;
    }

    // Markdown table block
    if (line.trim().startsWith("|") && line.trim().endsWith("|")) {
      const tableLines: string[] = [];
      while (
        i < lines.length &&
        lines[i].trim().startsWith("|") &&
        lines[i].trim().endsWith("|")
      ) {
        tableLines.push(lines[i].trim());
        i++;
      }
      if (tableLines.length >= 2) {
        const parseRow = (r: string) =>
          r
            .slice(1, -1)
            .split("|")
            .map((c) => c.trim());
        const headers = parseRow(tableLines[0]);
        const bodyRows = tableLines
          .slice(1)
          .filter((r) => !/^[\s|:-]+$/.test(r))
          .map(parseRow);

        elements.push(
          <div
            key={`tbl-${i}`}
            className="my-4 overflow-x-auto rounded-xl border border-slate-200 shadow-2xs"
          >
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  {headers.map((h, idx) => (
                    <th key={idx} className="py-2.5 px-3.5 font-bold">
                      {renderInlineFormatting(h)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {bodyRows.map((row, rIdx) => (
                  <tr key={rIdx} className="hover:bg-slate-50/70">
                    {row.map((cell, cIdx) => (
                      <td key={cIdx} className="py-2.5 px-3.5 text-slate-700">
                        {renderInlineFormatting(cell)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
        continue;
      }
    }

    // Headings
    if (line.startsWith("# ")) {
      elements.push(
        <h1
          key={`h1-${i}`}
          className="text-lg font-extrabold text-slate-900 tracking-tight mb-2 pb-2 border-b border-slate-200"
        >
          {renderInlineFormatting(line.slice(2))}
        </h1>
      );
      i++;
      continue;
    }
    if (line.startsWith("## ")) {
      elements.push(
        <h2
          key={`h2-${i}`}
          className="text-sm font-bold text-indigo-950 uppercase tracking-wider mt-5 mb-2 flex items-center gap-2"
        >
          <span className="w-1.5 h-4 rounded-full bg-indigo-600 inline-block" />
          {renderInlineFormatting(line.slice(3))}
        </h2>
      );
      i++;
      continue;
    }
    if (line.startsWith("### ")) {
      elements.push(
        <h3 key={`h3-${i}`} className="text-xs font-bold text-slate-800 mt-3.5 mb-1.5">
          {renderInlineFormatting(line.slice(4))}
        </h3>
      );
      i++;
      continue;
    }

    // Unordered list item
    if (line.trim().startsWith("- ")) {
      elements.push(
        <div key={`li-${i}`} className="flex items-start gap-2 text-xs text-slate-700 py-0.5 pl-2">
          <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 mt-1.5 shrink-0" />
          <div className="leading-relaxed">{renderInlineFormatting(line.trim().slice(2))}</div>
        </div>
      );
      i++;
      continue;
    }

    // Ordered list item
    const orderedMatch = line.trim().match(/^(\d+)\.\s+(.*)$/);
    if (orderedMatch) {
      elements.push(
        <div
          key={`oli-${i}`}
          className="flex items-start gap-2.5 text-xs text-slate-700 py-1 pl-1"
        >
          <span className="w-5 h-5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 font-bold text-[11px] flex items-center justify-center shrink-0">
            {orderedMatch[1]}
          </span>
          <div className="leading-relaxed pt-0.5">{renderInlineFormatting(orderedMatch[2])}</div>
        </div>
      );
      i++;
      continue;
    }

    // Standard paragraph
    elements.push(
      <p key={`p-${i}`} className="text-xs text-slate-700 leading-relaxed my-1.5">
        {renderInlineFormatting(line)}
      </p>
    );
    i++;
  }

  return <div className="space-y-1">{elements}</div>;
};

export const ReportsPage: React.FC = () => {
  const defaultFrom = new Date(Date.now() - 14 * 86400000).toISOString().slice(0, 10);
  const defaultTo = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);

  const [startDate, setStartDate] = useState(defaultFrom);
  const [endDate, setEndDate] = useState(defaultTo);
  const [useAiDraft, setUseAiDraft] = useState(true);
  const [reports, setReports] = useState<any[]>([]);
  const [selectedReport, setSelectedReport] = useState<any | null>(null);
  const [markdownText, setMarkdownText] = useState("");
  const [activeTab, setActiveTab] = useState<WorkspaceTab>("preview");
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
      const created = await apiFetch<any>("/api/reports/draft", {
        method: "POST",
        body: JSON.stringify({
          start_date: startDate,
          end_date: endDate,
          use_ai: useAiDraft,
        }),
      });
      setReports((prev) => [created, ...prev]);
      setSelectedReport(created);
      setMarkdownText(created.final_markdown || created.draft_markdown || "");
      setActiveTab("preview");
      setStatusMsg(
        `Đã khởi tạo báo cáo nháp #${created.id} từ dữ liệu nguồn SQLite (${created.period_start} → ${created.period_end}).`
      );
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
      const updated = await apiFetch<any>(`/api/reports/${selectedReport.id}`, {
        method: "PUT",
        body: JSON.stringify({ final_markdown: markdownText }),
      });
      setSelectedReport(updated);
      setReports((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      setStatusMsg(`Đã lưu bản chỉnh sửa báo cáo #${updated.id}.`);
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
      await apiFetch(`/api/reports/${selectedReport.id}`, {
        method: "PUT",
        body: JSON.stringify({ final_markdown: markdownText }),
      });
      const approved = await apiFetch<any>(`/api/reports/${selectedReport.id}/approve`, {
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

  const snapStats = selectedReport?.stats_json;

  return (
    <div className="space-y-6">
      {/* Top 2-Step Grounded Report Studio Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-[11px] font-semibold">
              <Sparkles className="w-3 h-3" />
              Grounded Report Studio · Quy trình 2 bước (UC-09)
            </div>
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <FileText className="w-5 h-5 text-indigo-600" />
              Báo cáo Vận hành Định kỳ — Grounded SQL + AI Draft
            </h2>
            <p className="text-xs text-slate-500">
              Bước 1: Truy vấn và đóng băng số liệu từ SQLite (Grounded JSON) → Bước 2: Sinh bản nháp Markdown để Ban Quản lý hiệu chỉnh & phê duyệt lưu trữ.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 text-xs bg-slate-50 p-2.5 rounded-2xl border border-slate-200/80">
            <div className="flex items-center gap-1.5 px-2">
              <Calendar className="w-3.5 h-3.5 text-indigo-600" />
              <span className="text-slate-500 font-semibold">Kỳ báo cáo:</span>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="border border-slate-200 bg-white rounded-lg px-2.5 py-1.5 font-medium text-slate-800"
              />
              <span className="text-slate-400">→</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="border border-slate-200 bg-white rounded-lg px-2.5 py-1.5 font-medium text-slate-800"
              />
            </div>

            <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 font-medium cursor-pointer select-none">
              <input
                type="checkbox"
                checked={useAiDraft}
                onChange={(e) => setUseAiDraft(e.target.checked)}
                className="rounded text-indigo-600 focus:ring-indigo-500"
              />
              <span>Kết hợp AI diễn giải</span>
            </label>

            <button
              type="button"
              onClick={handleGenerateDraft}
              disabled={busy}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold shadow-xs transition cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              {busy ? "Đang tổng hợp..." : "Tạo báo cáo nháp mới"}
            </button>
          </div>
        </div>
      </div>

      {statusMsg && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl px-4 py-3 text-xs font-semibold flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{statusMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setStatusMsg(null)}
            className="text-emerald-700 hover:underline text-[11px] cursor-pointer"
          >
            Đóng
          </button>
        </div>
      )}

      {/* Main Studio Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Sidebar: Saved Reports List */}
        <div className="lg:col-span-4 space-y-3">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Lưu trữ báo cáo ({reports.length})
            </h3>
            <span className="text-[11px] text-slate-400">Mới nhất lên đầu</span>
          </div>

          {loading ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs text-slate-500">
              Đang tải danh sách báo cáo...
            </div>
          ) : reports.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-2">
              <FileText className="w-7 h-7 text-slate-300 mx-auto" />
              <div className="text-xs font-semibold text-slate-700">Chưa có báo cáo nào</div>
              <p className="text-[11px] text-slate-500">
                Chọn kỳ thống kê trên thanh công cụ và nhấn "Tạo báo cáo nháp mới".
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {reports.map((rep) => {
                const active = selectedReport?.id === rep.id;
                const isApproved = rep.status === "approved";
                const bTotal = rep.stats_json?.bookings?.total ?? 0;
                const tTotal = rep.stats_json?.tickets?.total ?? 0;

                return (
                  <div
                    key={rep.id}
                    onClick={() => {
                      setSelectedReport(rep);
                      setMarkdownText(rep.final_markdown || rep.draft_markdown || "");
                      setStatusMsg(null);
                    }}
                    className={`rounded-2xl border p-4 cursor-pointer transition-all ${
                      active
                        ? "bg-indigo-50/60 border-indigo-500 ring-2 ring-indigo-500/15 shadow-sm"
                        : "bg-white border-slate-200 hover:border-indigo-300"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-xs text-slate-900 flex items-center gap-1.5">
                        <FileText className="w-3.5 h-3.5 text-indigo-600" />
                        Báo cáo vận hành #{rep.id}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border inline-flex items-center gap-1 ${
                          isApproved
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-amber-50 text-amber-800 border-amber-200"
                        }`}
                      >
                        {isApproved ? (
                          <>
                            <ShieldCheck className="w-3 h-3" />
                            Approved
                          </>
                        ) : (
                          <>
                            <Clock className="w-3 h-3" />
                            Draft
                          </>
                        )}
                      </span>
                    </div>

                    <div className="text-xs text-slate-700 font-medium mt-2">
                      Kỳ: <strong>{rep.period_start}</strong> → <strong>{rep.period_end}</strong>
                    </div>

                    <div className="flex items-center justify-between mt-2.5 pt-2 border-t border-slate-100 text-[11px] text-slate-500">
                      <span>
                        {bTotal} lượt đặt · {tTotal} phiếu
                      </span>
                      <span>
                        {rep.created_at
                          ? new Date(rep.created_at).toLocaleDateString("vi-VN")
                          : ""}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Main Workspace */}
        <div className="lg:col-span-8">
          {!selectedReport ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-2 shadow-sm">
              <FileText className="w-8 h-8 text-slate-300 mx-auto" />
              <div className="text-sm font-bold text-slate-700">
                Chưa chọn báo cáo vận hành
              </div>
              <p className="text-xs text-slate-500">
                Chọn một báo cáo ở cột bên trái hoặc khởi tạo báo cáo nháp mới để bắt đầu rà soát.
              </p>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              {/* Studio Action Header & Mode Switcher Tabs */}
              <div className="p-5 border-b border-slate-200 bg-slate-50/60 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-extrabold text-slate-900">
                        Báo cáo Vận hành #{selectedReport.id}
                      </h3>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                          selectedReport.status === "approved"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-amber-50 text-amber-800 border-amber-200"
                        }`}
                      >
                        {selectedReport.status === "approved"
                          ? "Đã phê duyệt (Approved)"
                          : "Bản nháp (Draft)"}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Kỳ thống kê: <strong>{selectedReport.period_start}</strong> đến{" "}
                      <strong>{selectedReport.period_end}</strong> · Đảm bảo đối chiếu 100% CSDL (FR-13, NFR-01)
                    </p>
                  </div>

                  {/* Save & Approve Buttons */}
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleSaveEdit}
                      disabled={busy}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 transition cursor-pointer disabled:opacity-50"
                    >
                      <Save className="w-3.5 h-3.5 text-indigo-600" />
                      Lưu chỉnh sửa
                    </button>
                    <button
                      type="button"
                      onClick={handleApproveReport}
                      disabled={busy || selectedReport.status === "approved"}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold shadow-xs transition cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {selectedReport.status === "approved"
                        ? "Đã phê duyệt chính thức"
                        : "Phê duyệt báo cáo"}
                    </button>
                  </div>
                </div>

                {/* 3 Mode Tabs */}
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setActiveTab("preview")}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                      activeTab === "preview"
                        ? "bg-indigo-600 text-white shadow-xs"
                        : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Chế độ Xem trước (Formatted Preview)
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab("editor")}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                      activeTab === "editor"
                        ? "bg-indigo-600 text-white shadow-xs"
                        : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Chế độ Biên tập Markdown (Editor)
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab("json")}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                      activeTab === "json"
                        ? "bg-indigo-600 text-white shadow-xs"
                        : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    <Code2 className="w-3.5 h-3.5" />
                    Dữ liệu nguồn SQL (Grounded JSON)
                  </button>
                </div>
              </div>

              {/* Quick Grounded SQL Strip */}
              {snapStats && (
                <div className="grid grid-cols-2 sm:grid-cols-4 divide-x divide-slate-100 border-b border-slate-200 bg-white text-xs">
                  <div className="p-3 text-center">
                    <div className="text-[10px] font-bold uppercase text-slate-400">
                      Lượt đặt tiện ích
                    </div>
                    <div className="text-base font-extrabold text-slate-900 mt-0.5">
                      {snapStats.bookings?.total ?? 0}
                    </div>
                  </div>
                  <div className="p-3 text-center">
                    <div className="text-[10px] font-bold uppercase text-slate-400">
                      Tỷ lệ hủy lịch
                    </div>
                    <div className="text-base font-extrabold text-amber-600 mt-0.5">
                      {snapStats.bookings?.cancellation_rate_percent ?? 0}%
                    </div>
                  </div>
                  <div className="p-3 text-center">
                    <div className="text-[10px] font-bold uppercase text-slate-400">
                      Phiếu phản ánh
                    </div>
                    <div className="text-base font-extrabold text-indigo-700 mt-0.5">
                      {snapStats.tickets?.total ?? 0}
                    </div>
                  </div>
                  <div className="p-3 text-center">
                    <div className="text-[10px] font-bold uppercase text-slate-400">
                      Tỷ lệ hoàn thành
                    </div>
                    <div className="text-base font-extrabold text-emerald-700 mt-0.5">
                      {snapStats.tickets?.resolution_rate_percent ?? 0}%
                    </div>
                  </div>
                </div>
              )}

              {/* Tab Content Area */}
              <div className="p-6">
                {activeTab === "preview" && (
                  <div className="bg-slate-50/50 border border-slate-200/80 rounded-2xl p-6">
                    <FormattedMarkdownPreview markdown={markdownText} />
                  </div>
                )}

                {activeTab === "editor" && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span>
                        Chỉnh sửa trực tiếp văn bản Markdown. Nhấn <strong>Lưu chỉnh sửa</strong> hoặc chuyển sang tab <strong>Xem trước</strong> để kiểm tra bố cục.
                      </span>
                      <span className="font-mono text-[11px] text-slate-400">
                        {markdownText.length} ký tự
                      </span>
                    </div>
                    <textarea
                      value={markdownText}
                      onChange={(e) => setMarkdownText(e.target.value)}
                      rows={20}
                      className="w-full font-mono text-xs border border-slate-200 rounded-2xl p-4 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 leading-relaxed text-slate-800"
                    />
                  </div>
                )}

                {activeTab === "json" && (
                  <div className="bg-slate-900 text-slate-100 rounded-2xl p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                        <Database className="w-4 h-4" />
                        Bản chụp dữ liệu nguồn từ SQLite (Grounded SQL Snapshot)
                      </h4>
                      <span className="text-[11px] text-slate-400 flex items-center gap-1">
                        <Sparkles className="w-3 h-3 text-amber-400" />
                        Chống ảo giác số liệu 100% (NFR-01)
                      </span>
                    </div>
                    <pre className="text-[11px] font-mono text-emerald-300 overflow-x-auto max-h-[440px] bg-slate-950 p-4 rounded-xl border border-slate-800 leading-relaxed">
                      {JSON.stringify(selectedReport.stats_json, null, 2)}
                    </pre>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
