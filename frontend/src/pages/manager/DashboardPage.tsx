import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  BarChart3,
  Calendar,
  Wrench,
  AlertTriangle,
  CheckCircle2,
  MapPin,
  RefreshCw,
  ArrowRight,
  FileText,
  Sparkles,
  TrendingUp,
  ShieldAlert,
  Layers,
  Flame,
  Database,
} from "lucide-react";
import { apiFetch } from "../../api/client";
import { getAmenityVisual } from "../../assets/amenities";

const CATEGORY_META: Record<string, { label: string; color: string; bar: string; bg: string }> = {
  maintenance: {
    label: "Bảo trì kỹ thuật",
    color: "text-indigo-700",
    bar: "bg-indigo-600",
    bg: "bg-indigo-50 border-indigo-200",
  },
  cleaning: {
    label: "Vệ sinh môi trường",
    color: "text-emerald-700",
    bar: "bg-emerald-500",
    bg: "bg-emerald-50 border-emerald-200",
  },
  security: {
    label: "An ninh & Trật tự",
    color: "text-amber-700",
    bar: "bg-amber-500",
    bg: "bg-amber-50 border-amber-200",
  },
  feedback: {
    label: "Góp ý dịch vụ",
    color: "text-sky-700",
    bar: "bg-sky-500",
    bg: "bg-sky-50 border-sky-200",
  },
};

const PRIORITY_META: Record<string, { label: string; badge: string; bar: string }> = {
  urgent: {
    label: "Khẩn cấp (Urgent)",
    badge: "bg-rose-100 text-rose-800 border-rose-200",
    bar: "bg-rose-600",
  },
  high: {
    label: "Cao (High)",
    badge: "bg-amber-100 text-amber-800 border-amber-200",
    bar: "bg-amber-500",
  },
  medium: {
    label: "Trung bình (Medium)",
    badge: "bg-sky-100 text-sky-800 border-sky-200",
    bar: "bg-sky-500",
  },
  low: {
    label: "Thấp (Low)",
    badge: "bg-slate-100 text-slate-700 border-slate-200",
    bar: "bg-slate-400",
  },
};

export const DashboardPage: React.FC = () => {
  const computeFrom = (daysAgo: number) =>
    new Date(Date.now() - daysAgo * 86400000).toISOString().slice(0, 10);
  const defaultTo = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);

  const [activePreset, setActivePreset] = useState<number | null>(14);
  const [fromDate, setFromDate] = useState(computeFrom(14));
  const [toDate, setToDate] = useState(defaultTo);
  const [stats, setStats] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  const loadStats = async () => {
    setLoading(true);
    try {
      const data = await apiFetch(`/api/reports/stats?from=${fromDate}&to=${toDate}`);
      setStats(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStats();
  }, [fromDate, toDate]);

  const handlePreset = (days: number) => {
    setActivePreset(days);
    setFromDate(computeFrom(days));
    setToDate(defaultTo);
  };

  const maxAmenityTotal = Math.max(
    1,
    ...(stats?.bookings?.by_amenity?.map((r: any) => Number(r.total) || 0) || [1])
  );

  const totalBookings = Number(stats?.bookings?.total || 0);
  const confirmedBookings = Number(stats?.bookings?.confirmed || 0);
  const cancelledBookings = Number(stats?.bookings?.cancelled || 0);
  const cancelRate = Number(stats?.bookings?.cancellation_rate_percent || 0);
  const confirmRate = totalBookings > 0 ? Math.round((confirmedBookings / totalBookings) * 100) : 0;

  const totalTickets = Number(stats?.tickets?.total || 0);
  const resolvedTickets = Number(stats?.tickets?.resolved || 0);
  const pendingTickets = Number(stats?.tickets?.pending || 0);
  const resolutionRate = Number(stats?.tickets?.resolution_rate_percent || 0);
  const urgentTickets = Number(stats?.tickets?.by_priority?.urgent || 0);
  const highTickets = Number(stats?.tickets?.by_priority?.high || 0);

  return (
    <div className="space-y-6">
      {/* Executive Header & Date-Range Controls */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-sm">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-[11px] font-semibold">
              <Database className="w-3 h-3" />
              Grounded SQL Analytics · Vinhomes Ocean Park 1
            </div>
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-indigo-600" />
              Trung tâm Điều hành & Thống kê Khu Đô Thị
            </h2>
            <p className="text-xs text-slate-500">
              Số liệu truy vấn trực tiếp từ CSDL SQLite — minh bạch, chính xác 100%, không qua suy diễn tự do của LLM (FR-12 & NFR-01).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Quick Date-Range Presets */}
            <div className="inline-flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200/80">
              {[
                { days: 7, label: "7 ngày qua" },
                { days: 14, label: "14 ngày qua" },
                { days: 30, label: "30 ngày qua" },
              ].map((preset) => {
                const isActive = activePreset === preset.days;
                return (
                  <button
                    key={preset.days}
                    type="button"
                    onClick={() => handlePreset(preset.days)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                      isActive
                        ? "bg-white text-indigo-700 shadow-sm border border-slate-200/70"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            {/* Custom Date Pickers */}
            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1 text-xs">
              <span className="text-slate-500 font-medium">Từ</span>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => {
                  setActivePreset(null);
                  setFromDate(e.target.value);
                }}
                className="bg-transparent font-medium text-slate-800 focus:outline-none text-xs"
              />
              <span className="text-slate-300">→</span>
              <span className="text-slate-500 font-medium">Đến</span>
              <input
                type="date"
                value={toDate}
                onChange={(e) => {
                  setActivePreset(null);
                  setToDate(e.target.value);
                }}
                className="bg-transparent font-medium text-slate-800 focus:outline-none text-xs"
              />
            </div>

            <button
              onClick={loadStats}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-xs font-semibold text-indigo-700 transition cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              Làm mới
            </button>
          </div>
        </div>
      </div>

      {loading || !stats ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-3">
          <RefreshCw className="w-6 h-6 text-indigo-600 animate-spin mx-auto" />
          <div className="text-sm font-medium text-slate-600">
            Đang tổng hợp số liệu vận hành từ CSDL SQLite...
          </div>
        </div>
      ) : (
        <>
          {/* 4 High-Impact KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* KPI 1: Total Bookings */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                    Tổng lượt đặt tiện ích
                  </span>
                  <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100 flex items-center justify-center">
                    <Calendar className="w-4 h-4" />
                  </div>
                </div>
                <div className="mt-3 flex items-baseline gap-2.5">
                  <span className="text-3xl font-extrabold text-slate-900">{totalBookings}</span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <TrendingUp className="w-3 h-3" />
                    {confirmRate}% hiệu lực
                  </span>
                </div>
              </div>

              <div className="mt-4 space-y-2">
                <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden flex">
                  <div
                    className="bg-indigo-600 h-full transition-all duration-500"
                    style={{ width: `${confirmRate}%` }}
                  />
                  <div
                    className="bg-rose-400 h-full transition-all duration-500"
                    style={{ width: `${100 - confirmRate}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>
                    Xác nhận: <strong className="text-emerald-700">{confirmedBookings}</strong>
                  </span>
                  <span>
                    Đã hủy: <strong className="text-rose-600">{cancelledBookings}</strong>
                  </span>
                </div>
              </div>
            </div>

            {/* KPI 2: Cancellation Rate */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                    Tỷ lệ hủy lịch đặt
                  </span>
                  <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 border border-amber-100 flex items-center justify-center">
                    <AlertTriangle className="w-4 h-4" />
                  </div>
                </div>
                <div className="mt-3 flex items-baseline gap-2.5">
                  <span className="text-3xl font-extrabold text-slate-900">{cancelRate}%</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${
                      cancelRate <= 20
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                        : "bg-amber-50 text-amber-800 border-amber-200"
                    }`}
                  >
                    {cancelRate <= 20 ? "Mức ổn định" : "Cần theo dõi"}
                  </span>
                </div>
              </div>

              <div className="mt-4 space-y-2">
                <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      cancelRate <= 20 ? "bg-amber-500" : "bg-rose-500"
                    }`}
                    style={{ width: `${Math.min(100, cancelRate)}%` }}
                  />
                </div>
                <div className="text-[11px] text-slate-500">
                  Quy định R-05: Hủy trước giờ bắt đầu tối thiểu 02 giờ
                </div>
              </div>
            </div>

            {/* KPI 3: Total Maintenance / Feedback Tickets */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                    Tổng phiếu phản ánh
                  </span>
                  <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 border border-purple-100 flex items-center justify-center">
                    <Wrench className="w-4 h-4" />
                  </div>
                </div>
                <div className="mt-3 flex items-baseline gap-2.5">
                  <span className="text-3xl font-extrabold text-slate-900">{totalTickets}</span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                    <ShieldAlert className="w-3 h-3" />
                    {urgentTickets + highTickets} ưu tiên cao
                  </span>
                </div>
              </div>

              <div className="mt-4 space-y-2">
                <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden flex">
                  <div
                    className="bg-amber-500 h-full transition-all duration-500"
                    style={{
                      width: `${totalTickets > 0 ? Math.round((pendingTickets / totalTickets) * 100) : 0}%`,
                    }}
                  />
                  <div
                    className="bg-emerald-500 h-full transition-all duration-500"
                    style={{
                      width: `${totalTickets > 0 ? Math.round((resolvedTickets / totalTickets) * 100) : 0}%`,
                    }}
                  />
                </div>
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>
                    Tồn đọng: <strong className="text-amber-700">{pendingTickets}</strong>
                  </span>
                  <span>
                    Khẩn cấp: <strong className="text-rose-600">{urgentTickets}</strong>
                  </span>
                </div>
              </div>
            </div>

            {/* KPI 4: Ticket Resolution Rate */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                    Tỷ lệ xử lý hoàn tất
                  </span>
                  <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100 flex items-center justify-center">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                </div>
                <div className="mt-3 flex items-baseline gap-2.5">
                  <span className="text-3xl font-extrabold text-emerald-700">{resolutionRate}%</span>
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    {resolvedTickets}/{totalTickets} phiếu
                  </span>
                </div>
              </div>

              <div className="mt-4 space-y-2">
                <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="bg-emerald-600 h-full rounded-full transition-all duration-500"
                    style={{ width: `${Math.min(100, resolutionRate)}%` }}
                  />
                </div>
                <div className="text-[11px] text-slate-500">
                  Tính trên các phiếu ở trạng thái <strong className="text-slate-700">Done</strong> &{" "}
                  <strong className="text-slate-700">Closed</strong>
                </div>
              </div>
            </div>
          </div>

          {/* Main Breakdown Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left: Bookings by Amenity with SVG Thumbnail Illustrations */}
            <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-100">
                  <div>
                    <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                      <Layers className="w-4 h-4 text-indigo-600" />
                      Phân bố lượt đặt theo tiện ích
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Xếp hạng nhu cầu sử dụng các cụm sân thể thao, bể bơi & vườn nướng BBQ
                    </p>
                  </div>
                  <Link
                    to="/manager/bookings"
                    className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 bg-indigo-50 hover:bg-indigo-100 px-3 py-1.5 rounded-xl transition inline-flex items-center gap-1"
                  >
                    Quản lý lịch đặt <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                {!stats.bookings?.by_amenity || stats.bookings.by_amenity.length === 0 ? (
                  <div className="py-12 text-center text-xs text-slate-500">
                    Không có dữ liệu đặt chỗ trong khoảng thời gian này.
                  </div>
                ) : (
                  <div className="space-y-3.5">
                    {stats.bookings.by_amenity.map((row: any) => {
                      const visual = getAmenityVisual(row.amenity_name);
                      const pctOfMax = Math.round(((Number(row.total) || 0) / maxAmenityTotal) * 100);
                      const confirmedPct =
                        row.total > 0 ? Math.round((row.confirmed / row.total) * 100) : 0;

                      return (
                        <div
                          key={row.amenity_name}
                          className="p-3 rounded-2xl border border-slate-200/80 hover:border-indigo-200 bg-slate-50/60 hover:bg-white transition flex flex-col sm:flex-row sm:items-center gap-3.5"
                        >
                          {/* Amenity Visual Thumbnail */}
                          <div className="relative w-full sm:w-28 h-16 rounded-xl overflow-hidden shrink-0 border border-slate-200/70 shadow-xs">
                            <img
                              src={visual.image}
                              alt={row.amenity_name}
                              className="w-full h-full object-cover"
                            />
                            <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded text-[9px] font-bold bg-slate-900/75 text-white backdrop-blur-xs">
                              {visual.badge}
                            </span>
                          </div>

                          {/* Utilization Bar & Metrics */}
                          <div className="flex-1 min-w-0 space-y-2">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <div className="text-xs font-bold text-slate-900 truncate">
                                  {row.amenity_name}
                                </div>
                                <div className="text-[11px] text-slate-500 truncate">
                                  {visual.tagline}
                                </div>
                              </div>
                              <div className="flex items-center gap-2 shrink-0 text-xs">
                                <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold">
                                  {row.confirmed} xác nhận
                                </span>
                                {row.cancelled > 0 && (
                                  <span className="px-2 py-0.5 rounded-md bg-rose-50 text-rose-600 border border-rose-200 font-semibold">
                                    {row.cancelled} hủy
                                  </span>
                                )}
                                <span className="font-extrabold text-slate-900 bg-white border border-slate-200 px-2.5 py-0.5 rounded-md">
                                  Tổng: {row.total}
                                </span>
                              </div>
                            </div>

                            {/* Horizontal Bar */}
                            <div className="flex items-center gap-2">
                              <div className="flex-1 h-2 rounded-full bg-slate-200/80 overflow-hidden">
                                <div
                                  className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-sky-500 transition-all duration-500"
                                  style={{ width: `${pctOfMax}%` }}
                                />
                              </div>
                              <span className="text-[11px] font-semibold text-slate-500 w-16 text-right">
                                {confirmedPct}% dùng
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                <span>Tổng hợp từ bảng `bookings`, `resources` và `amenities`</span>
                <span className="font-semibold text-slate-700">
                  Kỳ thống kê: {stats.period?.start_date} → {stats.period?.end_date}
                </span>
              </div>
            </div>

            {/* Right: Tickets Distribution & Incident Hotspots */}
            <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-5 flex flex-col justify-between">
              <div className="space-y-5">
                <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                  <div>
                    <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                      <Flame className="w-4 h-4 text-rose-500" />
                      Phân bố phiếu phản ánh & Điểm nóng sự cố
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Phân tích theo nhóm nghiệp vụ, mức độ ưu tiên & vị trí phát sinh
                    </p>
                  </div>
                  <Link
                    to="/manager/tickets"
                    className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 bg-indigo-50 hover:bg-indigo-100 px-3 py-1.5 rounded-xl transition inline-flex items-center gap-1 shrink-0"
                  >
                    Điều phối phiếu <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                {/* Category Distribution Bars */}
                <div>
                  <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2.5">
                    Phân bố theo nhóm vấn đề
                  </h4>
                  <div className="space-y-2.5">
                    {Object.entries(stats.tickets?.by_category || {}).map(([cat, cnt]) => {
                      const count = Number(cnt) || 0;
                      const pct = totalTickets > 0 ? Math.round((count / totalTickets) * 100) : 0;
                      const meta = CATEGORY_META[cat] || {
                        label: cat,
                        color: "text-slate-700",
                        bar: "bg-slate-600",
                        bg: "bg-slate-50 border-slate-200",
                      };

                      return (
                        <div key={cat} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className={`font-semibold ${meta.color}`}>
                              {meta.label}{" "}
                              <span className="text-[11px] font-normal text-slate-400">({cat})</span>
                            </span>
                            <span className="font-bold text-slate-800">
                              {count} phiếu <span className="text-slate-400 font-normal">({pct}%)</span>
                            </span>
                          </div>
                          <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${meta.bar} transition-all duration-500`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Priority Breakdown Pills */}
                <div>
                  <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2.5">
                    Cơ cấu theo mức độ ưu tiên
                  </h4>
                  <div className="grid grid-cols-2 gap-2">
                    {["urgent", "high", "medium", "low"].map((pri) => {
                      const count = Number(stats.tickets?.by_priority?.[pri] || 0);
                      const pct = totalTickets > 0 ? Math.round((count / totalTickets) * 100) : 0;
                      const meta = PRIORITY_META[pri];
                      return (
                        <div
                          key={pri}
                          className="p-2.5 rounded-xl border border-slate-200 bg-slate-50/70 flex flex-col justify-between gap-1.5"
                        >
                          <div className="flex items-center justify-between">
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full border uppercase ${meta.badge}`}
                            >
                              {pri}
                            </span>
                            <span className="text-sm font-extrabold text-slate-900">{count}</span>
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-slate-200 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${meta.bar}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Ranked Hotspot Locations */}
                <div>
                  <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-rose-500" />
                    Xếp hạng điểm nóng phát sinh sự cố
                  </h4>
                  <div className="space-y-2">
                    {(stats.tickets?.top_locations || []).length === 0 ? (
                      <div className="text-xs text-slate-400 italic py-2">
                        Chưa ghi nhận điểm nóng sự cố.
                      </div>
                    ) : (
                      (stats.tickets?.top_locations || []).map((loc: any, idx: number) => {
                        const maxLoc = Math.max(
                          1,
                          ...(stats.tickets?.top_locations || []).map((l: any) => l.ticket_count || 1)
                        );
                        const barW = Math.round(((loc.ticket_count || 0) / maxLoc) * 100);
                        return (
                          <div
                            key={idx}
                            className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5"
                          >
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <div className="flex items-center gap-2 min-w-0">
                                <span
                                  className={`w-5 h-5 rounded-full text-[11px] font-bold flex items-center justify-center shrink-0 ${
                                    idx === 0
                                      ? "bg-rose-600 text-white"
                                      : idx === 1
                                      ? "bg-amber-500 text-white"
                                      : "bg-slate-200 text-slate-700"
                                  }`}
                                >
                                  {idx + 1}
                                </span>
                                <span className="text-slate-800 font-semibold truncate">
                                  {loc.location}
                                </span>
                              </div>
                              <span className="px-2 py-0.5 rounded-full bg-rose-50 border border-rose-200 text-rose-700 font-bold shrink-0">
                                {loc.ticket_count} phiếu
                              </span>
                            </div>
                            <div className="w-full h-1.5 rounded-full bg-slate-200/70 overflow-hidden">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-rose-500 to-amber-500"
                                style={{ width: `${barW}%` }}
                              />
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Executive Call to Action for Grounded Report Studio */}
          <div className="bg-gradient-to-r from-indigo-950 via-indigo-900 to-slate-900 text-white rounded-2xl p-6 shadow-md flex flex-wrap items-center justify-between gap-4 border border-indigo-800/50">
            <div className="space-y-1 max-w-2xl">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-300">
                <Sparkles className="w-3.5 h-3.5" />
                Grounded Report Studio (UC-09)
              </div>
              <h3 className="text-base font-bold flex items-center gap-2">
                <FileText className="w-4 h-4 text-sky-300" />
                Khởi tạo & Phê duyệt Báo cáo Vận hành Định kỳ từ Dữ liệu SQL
              </h3>
              <p className="text-xs text-indigo-200 leading-relaxed">
                Hệ thống tự động đóng băng bản chụp số liệu SQL (Grounded JSON Snapshot) và tổng hợp bản nháp Markdown để Trưởng Ban Quản lý rà soát, hiệu chỉnh và ký duyệt lưu trữ.
              </p>
            </div>
            <Link
              to="/manager/reports"
              className="px-5 py-2.5 rounded-xl bg-white text-indigo-950 hover:bg-indigo-50 text-xs font-bold transition shadow-sm inline-flex items-center gap-2"
            >
              Mở Grounded Report Studio
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </>
      )}
    </div>
  );
};
