import React from "react";
import {
  CheckCircle2,
  XCircle,
  ShieldAlert,
  Calendar,
  Clock,
  MapPin,
  Users,
  Banknote,
  Tag,
  AlertTriangle,
  FileText,
  Loader2,
  Building2,
} from "lucide-react";
import { PendingAction } from "../api/client";

interface ConfirmCardProps {
  pending: PendingAction;
  loading: boolean;
  onConfirm: (approved: boolean) => void;
}

const SUMMARY_LABELS_VI: Record<string, string> = {
  resource_code: "Mã sân / khu vực",
  resource_name: "Tài nguyên đặt chỗ",
  amenity_name: "Loại tiện ích",
  code: "Mã đặt chỗ",
  date: "Ngày sử dụng",
  start_time: "Giờ bắt đầu",
  end_time: "Giờ kết thúc",
  duration_min: "Thời lượng (phút)",
  participants: "Số người tham gia",
  apartment_code: "Mã căn hộ",
  resident_name: "Cư dân đăng ký",
  total_fee_vnd: "Phí dự kiến (VNĐ)",
  fee_note: "Biểu phí áp dụng",
  category: "Hạng mục kỹ thuật",
  category_label_vi: "Phân loại AI",
  priority: "Mức độ ưu tiên",
  priority_label_vi: "Ưu tiên xử lý",
  location: "Vị trí cụ thể",
  description: "Mô tả chi tiết",
};

function formatVnd(val: any): string {
  if (val === undefined || val === null || val === "") return "Miễn phí (0đ)";
  const num = Number(val);
  if (Number.isNaN(num)) return String(val);
  if (num === 0) return "Miễn phí cho cư dân (0đ)";
  return `${num.toLocaleString("vi-VN")} ₫`;
}

export const ConfirmCard: React.FC<ConfirmCardProps> = ({
  pending,
  loading,
  onConfirm,
}) => {
  const s = pending.summary || {};

  const isCancel = pending.action_type === "cancel_booking";
  const isTicket = pending.action_type === "create_ticket";
  const isBooking = pending.action_type === "create_booking";

  return (
    <div className="mt-3.5 rounded-2xl border border-amber-300/90 bg-gradient-to-br from-amber-50/95 via-white to-orange-50/70 p-4 shadow-md text-slate-800">
      {/* Header Banner */}
      <div className="flex items-start justify-between gap-2 pb-3 mb-3 border-b border-amber-200/80">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center text-amber-700 shrink-0">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-bold text-slate-900 text-xs sm:text-sm">
                {pending.title || "Xác nhận thao tác hệ thống"}
              </span>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-100 text-amber-800 border border-amber-300/70">
                Human-in-the-loop
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Hệ thống tạm dừng trước khi ghi dữ liệu vào CSDL — Vui lòng kiểm tra kỹ thông tin:
            </p>
          </div>
        </div>
      </div>

      {/* Summary Details Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs bg-white/95 rounded-xl p-3.5 border border-amber-200/70 shadow-2xs mb-3.5">
        {isBooking && (
          <>
            <div className="flex items-start gap-2">
              <Building2 className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
              <div>
                <div className="text-[11px] text-slate-400 font-medium">
                  {SUMMARY_LABELS_VI.amenity_name} & {SUMMARY_LABELS_VI.resource_code}
                </div>
                <div className="font-bold text-slate-900">
                  {s.resource_name || s.resource_code || "Sân tiện ích"}
                  {s.amenity_name ? ` (${s.amenity_name})` : ""}
                </div>
              </div>
            </div>

            <div className="flex items-start gap-2">
              <Calendar className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
              <div>
                <div className="text-[11px] text-slate-400 font-medium">
                  {SUMMARY_LABELS_VI.date}
                </div>
                <div className="font-bold text-slate-900">{s.date}</div>
              </div>
            </div>

            <div className="flex items-start gap-2">
              <Clock className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <div className="text-[11px] text-slate-400 font-medium">
                  Khung giờ ({SUMMARY_LABELS_VI.start_time} – {SUMMARY_LABELS_VI.end_time})
                </div>
                <div className="font-bold text-emerald-700">
                  {s.start_time} – {s.end_time}
                  {s.duration_min ? ` (${s.duration_min} phút)` : ""}
                </div>
              </div>
            </div>

            <div className="flex items-start gap-2">
              <Users className="w-4 h-4 text-purple-600 shrink-0 mt-0.5" />
              <div>
                <div className="text-[11px] text-slate-400 font-medium">
                  Căn hộ & {SUMMARY_LABELS_VI.participants}
                </div>
                <div className="font-bold text-slate-900">
                  {s.apartment_code ? `Căn ${s.apartment_code} • ` : ""}
                  {s.participants ?? 2} người
                </div>
              </div>
            </div>

            {s.location && (
              <div className="flex items-start gap-2 sm:col-span-2">
                <MapPin className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                <div>
                  <div className="text-[11px] text-slate-400 font-medium">
                    {SUMMARY_LABELS_VI.location}
                  </div>
                  <div className="font-semibold text-slate-800">{s.location}</div>
                </div>
              </div>
            )}

            {(s.total_fee_vnd !== undefined || s.fee_note) && (
              <div className="flex items-start gap-2 sm:col-span-2 pt-2 border-t border-slate-100">
                <Banknote className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <div className="text-[11px] text-slate-400 font-medium">
                    {SUMMARY_LABELS_VI.total_fee_vnd}
                  </div>
                  <div className="font-semibold text-amber-800">
                    {s.total_fee_vnd !== undefined
                      ? formatVnd(s.total_fee_vnd)
                      : s.fee_note}
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {isCancel && (
          <>
            <div className="flex items-start gap-2">
              <Tag className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <div className="text-[11px] text-slate-400 font-medium">
                  {SUMMARY_LABELS_VI.code}
                </div>
                <div className="font-mono font-bold text-rose-700 text-sm">
                  {s.code}
                </div>
              </div>
            </div>

            <div className="flex items-start gap-2">
              <Building2 className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
              <div>
                <div className="text-[11px] text-slate-400 font-medium">
                  {SUMMARY_LABELS_VI.resource_name}
                </div>
                <div className="font-bold text-slate-900">
                  {s.resource_name || s.resource_code}
                  {s.amenity_name ? ` (${s.amenity_name})` : ""}
                </div>
              </div>
            </div>

            <div className="flex items-start gap-2 sm:col-span-2">
              <Clock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <div className="text-[11px] text-slate-400 font-medium">
                  Thời gian lịch đặt sẽ hủy
                </div>
                <div className="font-bold text-slate-900">
                  {s.start_time} – {s.end_time} • Ngày {s.date}
                </div>
              </div>
            </div>
          </>
        )}

        {isTicket && (
          <>
            <div className="flex items-start gap-2">
              <Tag className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
              <div>
                <div className="text-[11px] text-slate-400 font-medium">
                  {SUMMARY_LABELS_VI.category}
                </div>
                <div className="font-bold text-indigo-700 uppercase">
                  {s.category_label_vi || s.category}
                  {s.category_label_vi && s.category ? ` (${s.category})` : ""}
                </div>
              </div>
            </div>

            <div className="flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <div className="text-[11px] text-slate-400 font-medium">
                  {SUMMARY_LABELS_VI.priority}
                </div>
                <div className="font-bold text-amber-700 uppercase">
                  {s.priority_label_vi || s.priority}
                  {s.priority_label_vi && s.priority ? ` (${s.priority})` : ""}
                </div>
              </div>
            </div>

            <div className="flex items-start gap-2 sm:col-span-2">
              <MapPin className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
              <div>
                <div className="text-[11px] text-slate-400 font-medium">
                  {SUMMARY_LABELS_VI.location}
                </div>
                <div className="font-bold text-slate-900">{s.location}</div>
              </div>
            </div>

            {s.description && (
              <div className="flex items-start gap-2 sm:col-span-2 pt-2 border-t border-slate-100">
                <FileText className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                <div>
                  <div className="text-[11px] text-slate-400 font-medium">
                    {SUMMARY_LABELS_VI.description}
                  </div>
                  <div className="text-slate-700 leading-relaxed">
                    {s.description}
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {!isBooking && !isCancel && !isTicket && (
          <>
            {Object.entries(s).map(([key, val]) => {
              if (val === undefined || val === null || val === "") return null;
              const label = SUMMARY_LABELS_VI[key] || key;
              const formatted =
                key === "total_fee_vnd" ? formatVnd(val) : String(val);
              return (
                <div key={key} className="flex flex-col">
                  <span className="text-[11px] text-slate-400 font-medium">
                    {label}
                  </span>
                  <strong className="text-slate-900">{formatted}</strong>
                </div>
              );
            })}
          </>
        )}
      </div>

      {/* Action Buttons */}
      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          disabled={loading}
          onClick={() => onConfirm(true)}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 px-4 py-2.5 text-xs font-bold text-white shadow-sm shadow-emerald-600/20 transition disabled:opacity-50 cursor-pointer"
        >
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <CheckCircle2 className="w-4 h-4" />
          )}
          <span>{loading ? "Đang xử lý..." : "Xác nhận thực hiện"}</span>
        </button>

        <button
          type="button"
          disabled={loading}
          onClick={() => onConfirm(false)}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white hover:bg-rose-50 border border-slate-300 hover:border-rose-300 px-4 py-2.5 text-xs font-bold text-slate-700 hover:text-rose-700 transition disabled:opacity-50 cursor-pointer"
        >
          <XCircle className="w-4 h-4 text-rose-500" />
          <span>Hủy thao tác</span>
        </button>
      </div>
    </div>
  );
};
