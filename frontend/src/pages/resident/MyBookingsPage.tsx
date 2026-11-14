import React, { useEffect, useState } from "react";
import { Calendar, XCircle, RefreshCw } from "lucide-react";
import { apiFetch } from "../../api/client";

export const MyBookingsPage: React.FC = () => {
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const loadBookings = () => {
    setLoading(true);
    apiFetch<any[]>("/api/bookings/me")
      .then(setBookings)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadBookings();
  }, []);

  const handleCancel = async (code: string, name: string) => {
    if (!window.confirm(`Bạn có chắc chắn muốn hủy lịch đặt ${code} (${name}) không?`)) {
      return;
    }
    try {
      await apiFetch(`/api/bookings/${code}/cancel`, { method: "POST" });
      loadBookings();
    } catch (e: any) {
      alert(e.message);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Lịch đặt tiện ích của tôi (UC-04)
          </h2>
          <p className="text-xs text-slate-500">
            Xem danh sách lịch đặt cá nhân và hủy lịch trước giờ bắt đầu
          </p>
        </div>
        <button
          onClick={loadBookings}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Làm mới
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <th className="py-3 px-4 font-semibold">Mã đặt chỗ</th>
                <th className="py-3 px-4 font-semibold">Tiện ích / Sân / Bếp</th>
                <th className="py-3 px-4 font-semibold">Ngày</th>
                <th className="py-3 px-4 font-semibold">Khung giờ</th>
                <th className="py-3 px-4 font-semibold">Số người</th>
                <th className="py-3 px-4 font-semibold">Trạng thái</th>
                <th className="py-3 px-4 font-semibold text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {bookings.map((b) => (
                <tr key={b.id} className="hover:bg-slate-50/80">
                  <td className="py-3 px-4 font-mono font-bold text-indigo-700">
                    {b.code}
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-semibold text-slate-900">
                      {b.resource_name}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {b.amenity_name}
                    </div>
                  </td>
                  <td className="py-3 px-4 font-medium">{b.date}</td>
                  <td className="py-3 px-4 font-medium text-emerald-700">
                    {b.start_time} – {b.end_time}
                  </td>
                  <td className="py-3 px-4">{b.participants} người</td>
                  <td className="py-3 px-4">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                        b.status === "confirmed"
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-slate-200 text-slate-600"
                      }`}
                    >
                      {b.status === "confirmed" ? "Đã xác nhận" : "Đã hủy"}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    {b.status === "confirmed" &&
                      new Date(b.start_at) > new Date() && (
                        <button
                          onClick={() => handleCancel(b.code, b.resource_name)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          Hủy lịch
                        </button>
                      )}
                  </td>
                </tr>
              ))}
              {!loading && bookings.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    Bạn chưa có lịch đặt tiện ích nào.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

