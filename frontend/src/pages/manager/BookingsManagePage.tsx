import React, { useEffect, useState } from "react";
import { Calendar, Filter, RefreshCw, XCircle } from "lucide-react";
import { apiFetch } from "../../api/client";

export const BookingsManagePage: React.FC = () => {
  const [bookings, setBookings] = useState<any[]>([]);
  const [amenities, setAmenities] = useState<any[]>([]);
  const [dateFilter, setDateFilter] = useState("");
  const [amenityFilter, setAmenityFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);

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
    try {
      await apiFetch(`/api/bookings/${bookingCode}/cancel`, { method: "POST" });
      await loadData();
    } catch (e: any) {
      alert(e.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Calendar className="w-5 h-5 text-indigo-600" />
            Quản lý Lịch đặt Tiện ích Toàn Khu (UC-07)
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Tra cứu lịch đặt của tất cả căn hộ, lọc theo ngày, tiện ích hoặc trạng thái.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <Filter className="w-4 h-4 text-slate-400" />
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="border border-slate-200 rounded-lg px-2.5 py-1.5"
          />
          <select
            value={amenityFilter}
            onChange={(e) => setAmenityFilter(e.target.value)}
            className="border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white"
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
            className="border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white"
          >
            <option value="">Mọi trạng thái</option>
            <option value="confirmed">Confirmed (Đã xác nhận)</option>
            <option value="cancelled">Cancelled (Đã hủy)</option>
          </select>
          {(dateFilter || amenityFilter || statusFilter) && (
            <button
              onClick={() => {
                setDateFilter("");
                setAmenityFilter("");
                setStatusFilter("");
              }}
              className="text-indigo-600 hover:underline font-medium px-2 cursor-pointer"
            >
              Xóa lọc
            </button>
          )}
          <button
            onClick={loadData}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Làm mới
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500">Đang tải danh sách lịch đặt...</div>
        ) : bookings.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">Không có lịch đặt nào khớp bộ lọc.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <th className="py-3 px-4 font-semibold">Mã đặt chỗ</th>
                  <th className="py-3 px-4 font-semibold">Căn hộ / Cư dân</th>
                  <th className="py-3 px-4 font-semibold">Tiện ích & Tài nguyên</th>
                  <th className="py-3 px-4 font-semibold">Ngày & Khung giờ</th>
                  <th className="py-3 px-4 font-semibold text-right">Chi phí</th>
                  <th className="py-3 px-4 font-semibold text-center">Trạng thái</th>
                  <th className="py-3 px-4 font-semibold text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bookings.map((bk) => (
                  <tr key={bk.id} className="hover:bg-slate-50/80">
                    <td className="py-3 px-4 font-mono font-bold text-indigo-700">{bk.booking_code}</td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{bk.apartment_code || "BQL"}</div>
                      <div className="text-slate-500">{bk.resident_name}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-800">{bk.amenity_name}</div>
                      <div className="text-slate-500">
                        {bk.resource_name} ({bk.resource_code}) · {bk.participants} người
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-800">{bk.date}</div>
                      <div className="text-slate-500">
                        {bk.start_time} - {bk.end_time}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right font-semibold text-slate-800">
                      {bk.total_fee_vnd > 0 ? `${bk.total_fee_vnd.toLocaleString("vi-VN")}đ` : "Miễn phí"}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase ${
                          bk.status === "confirmed"
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-slate-200 text-slate-600"
                        }`}
                      >
                        {bk.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      {bk.status === "confirmed" && (
                        <button
                          onClick={() => handleManagerCancel(bk.booking_code)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 font-semibold cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          Hủy
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

