import React, { useEffect, useMemo, useState } from "react";
import {
  Calendar,
  Clock,
  XCircle,
  RefreshCw,
  Users,
  Banknote,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Building2,
} from "lucide-react";
import { apiFetch } from "../../api/client";
import { getAmenityVisual } from "../../assets/amenities";

type BookingFilterTab = "all" | "confirmed" | "cancelled";

function parseMinutes(hhmm?: string): number {
  if (!hhmm) return 0;
  const [h, m] = hhmm.split(":").map((n) => parseInt(n, 10) || 0);
  return h * 60 + m;
}

function computeBookingFee(b: any): { label: string; isFree: boolean; detail: string } {
  if (typeof b.total_fee_vnd === "number") {
    if (b.total_fee_vnd === 0) {
      return { label: "Miễn phí (0đ)", isFree: true, detail: "Khung giờ miễn phí cư dân" };
    }
    return {
      label: `${b.total_fee_vnd.toLocaleString("vi-VN")} VNĐ`,
      isFree: false,
      detail: "Biểu phí tiện ích nội khu",
    };
  }

  const name = `${b.amenity_name || ""} ${b.resource_name || ""} ${b.resource_code || ""}`.toLowerCase();
  const startMin = parseMinutes(b.start_time);
  const endMin = parseMinutes(b.end_time);
  const hours = Math.max(1, (endMin - startMin) / 60);

  if (name.includes("bbq") || name.includes("nướng")) {
    return {
      label: "200.000 VNĐ",
      isFree: false,
      detail: "Phí vệ sinh & phụ thu chòi BBQ (Ca 4h)",
    };
  }

  // Daytime before 17:30 is free for courts
  if (startMin < 17 * 60 + 30) {
    return {
      label: "Miễn phí (0đ)",
      isFree: true,
      detail: "Khung giờ ban ngày (06:00–17:30)",
    };
  }

  let ratePerHour = 30000;
  if (name.includes("tennis")) {
    ratePerHour = 50000;
  } else if (name.includes("bóng rổ") || name.includes("pickleball") || name.includes("bas") || name.includes("pic")) {
    ratePerHour = 40000;
  }

  const total = Math.round(ratePerHour * hours);
  return {
    label: `${total.toLocaleString("vi-VN")} VNĐ`,
    isFree: false,
    detail: `Phụ thu đèn buổi tối (${ratePerHour.toLocaleString("vi-VN")}đ/giờ)`,
  };
}

export const MyBookingsPage: React.FC = () => {
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeFilter, setActiveFilter] = useState<BookingFilterTab>("all");
  const [confirmingCode, setConfirmingCode] = useState<string | null>(null);
  const [cancellingCode, setCancellingCode] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const loadBookings = () => {
    setLoading(true);
    apiFetch<any[]>("/api/bookings/me")
      .then((data) => setBookings(data))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadBookings();
  }, []);

  const counts = useMemo(() => {
    const confirmed = bookings.filter((b) => b.status === "confirmed").length;
    const cancelled = bookings.filter((b) => b.status === "cancelled").length;
    return {
      all: bookings.length,
      confirmed,
      cancelled,
    };
  }, [bookings]);

  const filteredBookings = useMemo(() => {
    if (activeFilter === "confirmed") {
      return bookings.filter((b) => b.status === "confirmed");
    }
    if (activeFilter === "cancelled") {
      return bookings.filter((b) => b.status === "cancelled");
    }
    return bookings;
  }, [bookings, activeFilter]);

  const executeCancel = async (code: string, resourceName: string) => {
    setCancellingCode(code);
    setFeedback(null);
    try {
      const res = await apiFetch(`/api/bookings/${code}/cancel`, {
        method: "POST",
      });
      setFeedback({
        ok: true,
        text: res.message || `Đã hủy thành công lịch đặt ${code} (${resourceName}).`,
      });
      setConfirmingCode(null);
      loadBookings();
    } catch (e: any) {
      setFeedback({
        ok: false,
        text: e.message || "Không thể hủy lịch đặt này.",
      });
    } finally {
      setCancellingCode(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header & Summary Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-[11px] font-semibold mb-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              Quản lý lịch đặt cá nhân • Rule R-08
            </div>
            <h2 className="text-xl font-bold text-slate-900 tracking-tight">
              Lịch đặt tiện ích của tôi (UC-04)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Theo dõi các khung giờ sân thể thao, chòi nướng BBQ đã đặt và chủ động hủy lịch trước giờ bắt đầu
            </p>
          </div>

          <button
            type="button"
            onClick={loadBookings}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200/80 text-xs font-semibold text-slate-700 transition cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            Làm mới danh sách
          </button>
        </div>

        {/* Filter Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: "all", label: "Tất cả", count: counts.all },
                {
                  id: "confirmed",
                  label: "Sắp tới / Đã xác nhận",
                  count: counts.confirmed,
                },
                { id: "cancelled", label: "Đã hủy", count: counts.cancelled },
              ] as const
            ).map((tab) => {
              const active = activeFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveFilter(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                    active
                      ? "bg-slate-900 text-white shadow-2xs"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200/70 hover:text-slate-900"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                      active
                        ? "bg-white/20 text-white"
                        : "bg-white text-slate-600"
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="text-[11px] text-slate-500">
            Hiển thị <strong>{filteredBookings.length}</strong> lịch đặt
          </div>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`p-4 rounded-xl border text-xs font-medium flex items-center justify-between gap-3 ${
            feedback.ok
              ? "bg-emerald-50 border-emerald-200 text-emerald-900"
              : "bg-rose-50 border-rose-200 text-rose-900"
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.ok ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-[11px] font-semibold underline cursor-pointer"
          >
            Đóng
          </button>
        </div>
      )}

      {/* Booking Cards List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredBookings.map((b) => {
          const visual = getAmenityVisual(b.amenity_name || b.resource_name);
          const feeInfo = computeBookingFee(b);
          const isConfirmed = b.status === "confirmed";
          const isUpcoming = new Date(b.start_at) > new Date();
          const canCancel = isConfirmed && isUpcoming;
          const isConfirmingThis = confirmingCode === b.code;

          return (
            <div
              key={b.id}
              className={`bg-white rounded-2xl border overflow-hidden shadow-xs transition flex flex-col justify-between ${
                isConfirmed
                  ? "border-slate-200/90 hover:border-sky-300"
                  : "border-slate-200/60 opacity-80"
              }`}
            >
              <div>
                {/* Top Card Section with Illustration Thumbnail */}
                <div className="flex flex-col sm:flex-row">
                  <div className="sm:w-44 h-36 sm:h-auto relative shrink-0 bg-slate-900 overflow-hidden">
                    <img
                      src={visual.image}
                      alt={b.amenity_name || b.resource_name}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent" />
                    <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-md bg-slate-900/85 text-white font-mono font-bold text-[11px] border border-white/15 backdrop-blur-xs">
                      {b.code}
                    </span>
                    <span className="absolute bottom-2 left-2.5 text-[10px] font-semibold text-slate-200">
                      {visual.badge}
                    </span>
                  </div>

                  {/* Booking Main Info */}
                  <div className="p-4 flex-1 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[11px] font-semibold text-sky-700 uppercase tracking-wide">
                          {b.amenity_name || "Tiện ích nội khu"}
                        </span>
                        <h3 className="font-bold text-sm text-slate-900 leading-snug">
                          {b.resource_name}
                        </h3>
                      </div>

                      <span
                        className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          isConfirmed
                            ? "bg-emerald-100 text-emerald-800 border border-emerald-200"
                            : "bg-slate-100 text-slate-600 border border-slate-200"
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            isConfirmed ? "bg-emerald-600" : "bg-slate-400"
                          }`}
                        />
                        {isConfirmed ? "Đã xác nhận" : "Đã hủy"}
                      </span>
                    </div>

                    {/* Date & Time Pill */}
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 font-semibold">
                        <Calendar className="w-3.5 h-3.5 text-sky-600" />
                        {b.date}
                      </span>
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200/70 font-bold">
                        <Clock className="w-3.5 h-3.5 text-emerald-600" />
                        {b.start_time} – {b.end_time}
                      </span>
                    </div>

                    {/* Participants, Apartment & Fee */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-slate-600">
                      <div className="flex items-center gap-3">
                        <span className="inline-flex items-center gap-1">
                          <Users className="w-3.5 h-3.5 text-slate-400" />
                          <strong>{b.participants}</strong> người
                        </span>
                        {b.apartment_code && (
                          <span className="inline-flex items-center gap-1">
                            <Building2 className="w-3.5 h-3.5 text-slate-400" />
                            Căn hộ <strong>{b.apartment_code}</strong>
                          </span>
                        )}
                      </div>

                      <span
                        title={feeInfo.detail}
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold ${
                          feeInfo.isFree
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-amber-50 text-amber-800"
                        }`}
                      >
                        <Banknote className="w-3.5 h-3.5" />
                        {feeInfo.label}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Card Footer Actions */}
              <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                <span className="text-[11px] text-slate-500">
                  {b.status === "cancelled"
                    ? "Lịch đặt đã được hủy"
                    : isUpcoming
                    ? "Sắp diễn ra • Có thể hủy trước giờ bắt đầu"
                    : "Đã qua thời gian bắt đầu"}
                </span>

                {canCancel && !isConfirmingThis && (
                  <button
                    type="button"
                    onClick={() => setConfirmingCode(b.code)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 font-semibold transition cursor-pointer shadow-2xs"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    Hủy lịch đặt
                  </button>
                )}

                {canCancel && isConfirmingThis && (
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] font-semibold text-rose-700 mr-1">
                      Xác nhận hủy {b.code}?
                    </span>
                    <button
                      type="button"
                      disabled={cancellingCode === b.code}
                      onClick={() => executeCancel(b.code, b.resource_name)}
                      className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold cursor-pointer"
                    >
                      {cancellingCode === b.code ? "Đang hủy..." : "Đồng ý hủy"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmingCode(null)}
                      className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 text-[11px] font-semibold cursor-pointer"
                    >
                      Giữ lại
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {!loading && filteredBookings.length === 0 && (
          <div className="col-span-full bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-2">
            <Calendar className="w-8 h-8 text-slate-300 mx-auto" />
            <div className="text-sm font-bold text-slate-700">
              Không có lịch đặt tiện ích nào trong mục này
            </div>
            <p className="text-xs text-slate-500">
              Bạn có thể đặt sân thể thao hoặc chòi nướng BBQ qua tab "Tiện ích & Lịch trống" hoặc trò chuyện trực tiếp với AI Agent.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
