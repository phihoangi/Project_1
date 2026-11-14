import React, { useEffect, useMemo, useState } from "react";
import {
  Calendar,
  Filter,
  RefreshCw,
  XCircle,
  CheckCircle2,
  Clock,
  Users,
  Building2,
  Search,
  Sparkles,
} from "lucide-react";
import { apiFetch } from "../../api/client";
import { getAmenityVisual } from "../../assets/amenities";

export const BookingsManagePage: React.FC = () => {
  const [bookings, setBookings] = useState<any[]>([]);
  const [amenities, setAmenities] = useState<any[]>([]);
  const [dateFilter, setDateFilter] = useState("");
  const [amenityFilter, setAmenityFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [cancellingCode, setCancellingCode] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (dateFilter) params.set("date", dateFilter);
      if (amenityFilter) params.set("amenity_id", amenityFilter);
      if (statusFilter) params.set("status", statusFilter);
      const [bkList, amList] = await Promise.all([
        apiFetch<any[]>(`/api/bookings?${params.toString()}`),
        apiFetch<any[]>("/api/amenities"),
      ]);
      setBookings(bkList);
      setAmenities(amList);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [dateFilter, amenityFilter, statusFilter]);

  const handleManagerCancel = async (bookingCode: string) => {
    if (!window.confirm(`Ban Quản lý xác nhận hủy lịch đặt ${bookingCode}?`)) return;
    setCancellingCode(bookingCode);
    try {
      await apiFetch(`/api/bookings/${bookingCode}/cancel`, { method: "POST" });
      await loadData();
    } catch (e: any) {
      alert(e.message);
    } finally {
      setCancellingCode(null);
    }
  };

  const filteredBookings = useMemo(() => {
    if (!searchQuery.trim()) return bookings;
    const q = searchQuery.trim().toLowerCase();
    return bookings.filter((bk) => {
      const code = String(bk.code || bk.booking_code || "").toLowerCase();
      const apt = String(bk.apartment_code || "").toLowerCase();
      const resName = String(bk.resident_name || "").toLowerCase();
      const amName = String(bk.amenity_name || "").toLowerCase();
      const rCode = String(bk.resource_code || "").toLowerCase();
      return (
        code.includes(q) ||
        apt.includes(q) ||
        resName.includes(q) ||
        amName.includes(q) ||
        rCode.includes(q)
      );
    });
  }, [bookings, searchQuery]);

  const summary = useMemo(() => {
    const total = filteredBookings.length;
    const confirmed = filteredBookings.filter((b) => b.status === "confirmed").length;
    const cancelled = filteredBookings.filter((b) => b.status === "cancelled").length;
    return { total, confirmed, cancelled };
  }, [filteredBookings]);

  const formatBookingFee = (bk: any) => {
    if (typeof bk.total_fee_vnd === "number") {
      return bk.total_fee_vnd > 0
        ? `${bk.total_fee_vnd.toLocaleString("vi-VN")}đ`
        : "Miễn phí";
    }
    const nameLower = String(bk.amenity_name || "").toLowerCase();
    const resLower = String(bk.resource_code || "").toLowerCase();
    if (nameLower.includes("bbq") || nameLower.includes("nướng") || resLower.includes("bbq")) {
      return "200.000đ";
    }
    return "Miễn phí";
  };

  return (
    <div className="space-y-6">
      {/* Top Executive Header & Summary Stat Pills */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-[11px] font-semibold mb-1">
              <Sparkles className="w-3 h-3" />
              Quản trị Tiện ích Tập trung · UC-07
            </div>
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-indigo-600" />
              Quản lý Lịch đặt Tiện ích Toàn Khu Đô Thị
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Tra cứu, kiểm soát xung đột khung giờ và điều phối lịch đặt sân thể thao, vườn nướng BBQ của toàn bộ các phân khu.
            </p>
          </div>

          {/* Summary Stat Pills */}
          <div className="grid grid-cols-3 gap-2.5 sm:flex sm:items-center">
            <button
              type="button"
              onClick={() => setStatusFilter("")}
              className={`px-4 py-2.5 rounded-xl border text-left transition cursor-pointer flex items-center gap-3 ${
                statusFilter === ""
                  ? "bg-indigo-50/80 border-indigo-300 ring-1 ring-indigo-200"
                  : "bg-slate-50 border-slate-200 hover:bg-slate-100"
              }`}
            >
              <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0">
                <Calendar className="w-4 h-4" />
              </div>
              <div>
                <div className="text-[11px] font-semibold text-slate-500 uppercase">Tổng số lịch</div>
                <div className="text-base font-extrabold text-slate-900">{summary.total}</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setStatusFilter(statusFilter === "confirmed" ? "" : "confirmed")}
              className={`px-4 py-2.5 rounded-xl border text-left transition cursor-pointer flex items-center gap-3 ${
                statusFilter === "confirmed"
                  ? "bg-emerald-50 border-emerald-400 ring-1 ring-emerald-200"
                  : "bg-slate-50 border-slate-200 hover:bg-slate-100"
              }`}
            >
              <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-4 h-4" />
              </div>
              <div>
                <div className="text-[11px] font-semibold text-slate-500 uppercase">Đang xác nhận</div>
                <div className="text-base font-extrabold text-emerald-700">{summary.confirmed}</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setStatusFilter(statusFilter === "cancelled" ? "" : "cancelled")}
              className={`px-4 py-2.5 rounded-xl border text-left transition cursor-pointer flex items-center gap-3 ${
                statusFilter === "cancelled"
                  ? "bg-rose-50 border-rose-400 ring-1 ring-rose-200"
                  : "bg-slate-50 border-slate-200 hover:bg-slate-100"
              }`}
            >
              <div className="w-8 h-8 rounded-lg bg-rose-500 text-white flex items-center justify-center shrink-0">
                <XCircle className="w-4 h-4" />
              </div>
              <div>
                <div className="text-[11px] font-semibold text-slate-500 uppercase">Đã hủy</div>
                <div className="text-base font-extrabold text-rose-600">{summary.cancelled}</div>
              </div>
            </button>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-2.5 flex-1">
            <div className="inline-flex items-center gap-1.5 text-slate-500 font-semibold">
              <Filter className="w-3.5 h-3.5 text-indigo-600" />
              Bộ lọc:
            </div>

            {/* Search input */}
            <div className="relative min-w-[200px] flex-1 max-w-xs">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm mã BK, căn hộ, cư dân, sân..."
                className="w-full border border-slate-200 rounded-xl pl-8 pr-3 py-1.5 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              />
            </div>

            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="border border-slate-200 rounded-xl px-3 py-1.5 bg-slate-50 focus:bg-white text-slate-700 font-medium"
            />

            <select
              value={amenityFilter}
              onChange={(e) => setAmenityFilter(e.target.value)}
              className="border border-slate-200 rounded-xl px-3 py-1.5 bg-slate-50 focus:bg-white text-slate-700 font-medium"
            >
              <option value="">Tất cả tiện ích</option>
              {amenities.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="border border-slate-200 rounded-xl px-3 py-1.5 bg-slate-50 focus:bg-white text-slate-700 font-medium"
            >
              <option value="">Mọi trạng thái</option>
              <option value="confirmed">Confirmed (Đang xác nhận)</option>
              <option value="cancelled">Cancelled (Đã hủy)</option>
            </select>

            {(dateFilter || amenityFilter || statusFilter || searchQuery) && (
              <button
                type="button"
                onClick={() => {
                  setDateFilter("");
                  setAmenityFilter("");
                  setStatusFilter("");
                  setSearchQuery("");
                }}
                className="text-indigo-600 hover:text-indigo-800 font-semibold px-2 py-1 rounded-lg hover:bg-indigo-50 transition cursor-pointer"
              >
                Xóa bộ lọc
              </button>
            )}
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

      {/* Bookings Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center space-y-2">
            <RefreshCw className="w-6 h-6 text-indigo-600 animate-spin mx-auto" />
            <div className="text-sm text-slate-500 font-medium">
              Đang tải danh sách lịch đặt tiện ích toàn khu...
            </div>
          </div>
        ) : filteredBookings.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <Calendar className="w-8 h-8 text-slate-300 mx-auto" />
            <div className="text-sm font-semibold text-slate-700">
              Không tìm thấy lịch đặt nào khớp bộ lọc
            </div>
            <p className="text-xs text-slate-500">
              Thử thay đổi ngày, loại tiện ích hoặc từ khóa tìm kiếm để xem toàn bộ danh sách.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/90 border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[11px]">
                  <th className="py-3.5 px-4 font-bold">Tiện ích & Tài nguyên</th>
                  <th className="py-3.5 px-4 font-bold">Mã đặt chỗ</th>
                  <th className="py-3.5 px-4 font-bold">Căn hộ / Cư dân</th>
                  <th className="py-3.5 px-4 font-bold">Ngày & Khung giờ</th>
                  <th className="py-3.5 px-4 font-bold text-right">Phí dịch vụ</th>
                  <th className="py-3.5 px-4 font-bold text-center">Trạng thái</th>
                  <th className="py-3.5 px-4 font-bold text-right">Thao tác BQL</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredBookings.map((bk) => {
                  const bookingCode = bk.code || bk.booking_code;
                  const visual = getAmenityVisual(bk.amenity_name || bk.resource_code);
                  const feeLabel = formatBookingFee(bk);
                  const isPaid = feeLabel !== "Miễn phí";

                  return (
                    <tr key={bk.id} className="hover:bg-slate-50/80 transition">
                      {/* Amenity Thumbnail + Resource */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-16 h-11 rounded-xl overflow-hidden border border-slate-200 shrink-0 shadow-2xs relative">
                            <img
                              src={visual.image}
                              alt={bk.amenity_name}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="font-bold text-slate-900 truncate">
                              {bk.amenity_name}
                            </div>
                            <div className="text-slate-500 flex items-center gap-1.5 mt-0.5">
                              <span className="font-mono text-[11px] font-semibold text-indigo-700 bg-indigo-50 px-1.5 py-0.2 rounded">
                                {bk.resource_code}
                              </span>
                              <span className="truncate">{bk.resource_name}</span>
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Booking Code */}
                      <td className="py-3 px-4">
                        <span className="font-mono font-bold text-xs text-indigo-700 bg-indigo-50 border border-indigo-200/80 px-2.5 py-1 rounded-lg inline-block">
                          {bookingCode}
                        </span>
                      </td>

                      {/* Apartment & Resident */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-1.5 font-bold text-slate-900">
                          <Building2 className="w-3.5 h-3.5 text-slate-400" />
                          <span>{bk.apartment_code || "BQL"}</span>
                        </div>
                        <div className="text-slate-500 mt-0.5 flex items-center gap-2">
                          <span>{bk.resident_name}</span>
                          <span className="inline-flex items-center gap-0.5 text-[11px] text-slate-400">
                            · <Users className="w-3 h-3" /> {bk.participants} người
                          </span>
                        </div>
                      </td>

                      {/* Date & Time Slot */}
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900 flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-indigo-500" />
                          {bk.date}
                        </div>
                        <div className="text-slate-500 mt-0.5 inline-flex items-center gap-1 font-medium">
                          <Clock className="w-3 h-3 text-slate-400" />
                          {bk.start_time} – {bk.end_time}
                        </div>
                      </td>

                      {/* Fee */}
                      <td className="py-3 px-4 text-right">
                        <span
                          className={`inline-block px-2.5 py-1 rounded-lg font-bold ${
                            isPaid
                              ? "bg-amber-50 text-amber-800 border border-amber-200"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {feeLabel}
                        </span>
                      </td>

                      {/* Status Badge */}
                      <td className="py-3 px-4 text-center">
                        {bk.status === "confirmed" ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <CheckCircle2 className="w-3 h-3" />
                            Đang xác nhận
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-100 text-slate-600 border border-slate-200">
                            <XCircle className="w-3 h-3 text-slate-400" />
                            Đã hủy
                          </span>
                        )}
                      </td>

                      {/* Action */}
                      <td className="py-3 px-4 text-right">
                        {bk.status === "confirmed" ? (
                          <button
                            type="button"
                            disabled={cancellingCode === bookingCode}
                            onClick={() => handleManagerCancel(bookingCode)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-rose-200 bg-rose-50/50 text-rose-600 hover:bg-rose-600 hover:text-white hover:border-rose-600 font-semibold transition cursor-pointer disabled:opacity-50"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            {cancellingCode === bookingCode ? "Đang hủy..." : "Hủy lịch"}
                          </button>
                        ) : (
                          <span className="text-[11px] text-slate-400 italic">Đã hủy</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
