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
} from "lucide-react";
import { apiFetch } from "../../api/client";

export const DashboardPage: React.FC = () => {
  const today = new Date().toISOString().slice(0, 10);
  const defaultFrom = new Date(Date.now() - 14 * 86400000).toISOString().slice(0, 10);
  const defaultTo = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);

  const [fromDate, setFromDate] = useState(defaultFrom);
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

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-indigo-600" />
            Dashboard Vận Hành Khu Đô Thị (Grounded SQL)
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Tổng hợp số liệu trực tiếp từ CSDL SQLite — không qua suy diễn tự do của LLM (Đáp ứng FR-12 & NFR-01).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-slate-500 font-medium">Từ:</span>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs"
            />
          </div>
          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-slate-500 font-medium">Đến:</span>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs"
            />
          </div>
          <button
            onClick={loadStats}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-medium text-slate-700 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Làm mới
          </button>
        </div>
      </div>

      {loading || !stats ? (
        <div className="text-center py-12 text-sm text-slate-500">Đang tải dữ liệu thống kê...</div>
      ) : (
        <>
          {/* KPI Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 uppercase">Tổng lượt đặt chỗ</span>
                <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <Calendar className="w-4 h-4" />
                </div>
              </div>
              <div className="text-2xl font-bold text-slate-900 mt-2">{stats.bookings.total}</div>
              <div className="text-xs text-slate-500 mt-1">
                Xác nhận: <strong className="text-emerald-600">{stats.bookings.confirmed}</strong> · Đã hủy:{" "}
                <strong className="text-rose-600">{stats.bookings.cancelled}</strong>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 uppercase">Tỷ lệ hủy lịch</span>
                <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
                  <AlertTriangle className="w-4 h-4" />
                </div>
              </div>
              <div className="text-2xl font-bold text-slate-900 mt-2">
                {stats.bookings.cancellation_rate_percent}%
              </div>
              <div className="text-xs text-slate-500 mt-1">
                Quy định R-05: Hủy trước giờ bắt đầu tối thiểu 2 giờ
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 uppercase">Tổng phiếu phản ánh</span>
                <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center">
                  <Wrench className="w-4 h-4" />
                </div>
              </div>
              <div className="text-2xl font-bold text-slate-900 mt-2">{stats.tickets.total}</div>
              <div className="text-xs text-slate-500 mt-1">
                Đang tồn đọng: <strong className="text-amber-600">{stats.tickets.pending}</strong> · Khẩn cấp:{" "}
                <strong className="text-rose-600">{stats.tickets.by_priority?.urgent || 0}</strong>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 uppercase">Tỷ lệ xử lý xong</span>
                <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
              </div>
              <div className="text-2xl font-bold text-emerald-700 mt-2">
                {stats.tickets.resolution_rate_percent}%
              </div>
              <div className="text-xs text-slate-500 mt-1">
                Hoàn thành: <strong>{stats.tickets.resolved}</strong>/{stats.tickets.total} phiếu
              </div>
            </div>
          </div>

          {/* Detailed Breakdown Tables */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Bookings by Amenity */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold text-slate-900">Phân bố lượt đặt theo tiện ích</h3>
                <Link
                  to="/manager/bookings"
                  className="text-xs font-semibold text-indigo-600 hover:underline inline-flex items-center gap-1"
                >
                  Quản lý lịch đặt <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2 font-semibold">Tiện ích</th>
                      <th className="py-2 font-semibold text-right">Tổng</th>
                      <th className="py-2 font-semibold text-right">Confirmed</th>
                      <th className="py-2 font-semibold text-right">Cancelled</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {stats.bookings.by_amenity.map((row: any) => (
                      <tr key={row.amenity_name} className="hover:bg-slate-50">
                        <td className="py-2.5 font-medium text-slate-800">{row.amenity_name}</td>
                        <td className="py-2.5 text-right font-bold text-slate-900">{row.total}</td>
                        <td className="py-2.5 text-right text-emerald-700 font-semibold">{row.confirmed}</td>
                        <td className="py-2.5 text-right text-rose-600">{row.cancelled}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Tickets Breakdown */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">Phân bố phiếu phản ánh & điểm nóng</h3>
                <Link
                  to="/manager/tickets"
                  className="text-xs font-semibold text-indigo-600 hover:underline inline-flex items-center gap-1"
                >
                  Xử lý phiếu <ArrowRight className="w-3 h-3" />
                </Link>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {Object.entries(stats.tickets.by_category || {}).map(([cat, cnt]) => (
                  <div key={cat} className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                    <div className="text-[11px] font-semibold uppercase text-slate-500">{cat}</div>
                    <div className="text-lg font-bold text-slate-900 mt-0.5">{String(cnt)}</div>
                  </div>
                ))}
              </div>

              <div>
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-rose-500" />
                  Khu vực / vị trí phát sinh nhiều phản ánh nhất
                </h4>
                <div className="space-y-1.5">
                  {(stats.tickets.top_locations || []).map((loc: any, idx: number) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between bg-slate-50 px-3 py-2 rounded-lg text-xs"
                    >
                      <span className="text-slate-700 font-medium">{loc.location}</span>
                      <span className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 font-bold">
                        {loc.ticket_count} phiếu
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Call to action for Grounded Report */}
          <div className="bg-indigo-900 text-white rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-bold flex items-center gap-2">
                <FileText className="w-4 h-4 text-amber-300" />
                Kết xuất báo cáo vận hành định kỳ (UC-09)
              </h3>
              <p className="text-xs text-indigo-200 mt-1">
                Tạo bản nháp báo cáo Markdown từ bộ số liệu SQL trên, hỗ trợ Ban Quản lý chỉnh sửa và phê duyệt lưu trữ.
              </p>
            </div>
            <Link
              to="/manager/reports"
              className="px-4 py-2 rounded-xl bg-white text-indigo-900 hover:bg-indigo-50 text-xs font-bold transition shadow-sm"
            >
              Mở trình tạo báo cáo
            </Link>
          </div>
        </>
      )}
    </div>
  );
};

