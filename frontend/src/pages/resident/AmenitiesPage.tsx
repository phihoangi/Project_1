import React, { useEffect, useState } from "react";
import { Calendar, Clock, CheckCircle, AlertTriangle } from "lucide-react";
import { apiFetch } from "../../api/client";

export const AmenitiesPage: React.FC = () => {
  const [amenities, setAmenities] = useState<any[]>([]);
  const [selectedAmenityId, setSelectedAmenityId] = useState<number | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().slice(0, 10);
  });
  const [availability, setAvailability] = useState<any | null>(null);
  const [bookingMsg, setBookingMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    apiFetch<any[]>("/api/amenities").then((data) => {
      setAmenities(data);
      if (data.length > 0) setSelectedAmenityId(data[0].id);
    });
  }, []);

  useEffect(() => {
    if (!selectedAmenityId) return;
    setLoading(true);
    apiFetch(`/api/amenities/${selectedAmenityId}/availability?date=${selectedDate}`)
      .then((res) => setAvailability(res))
      .catch(() => setAvailability(null))
      .finally(() => setLoading(false));
  }, [selectedAmenityId, selectedDate]);

  const handleQuickBook = async (resourceId: number, resourceName: string, slotLabel: string) => {
    const startTime = slotLabel.slice(0, 5);
    const isBbq = slotLabel.includes("Ca");
    const durationMin = isBbq ? 240 : 60;
    if (
      !window.confirm(
        `Xác nhận đặt ${resourceName} vào ngày ${selectedDate} lúc ${startTime} (${durationMin} phút)?`
      )
    ) {
      return;
    }
    setBookingMsg(null);
    try {
      const res = await apiFetch("/api/bookings", {
        method: "POST",
        body: JSON.stringify({
          resource_id: resourceId,
          date: selectedDate,
          start_time: startTime,
          duration_min: durationMin,
          participants: isBbq ? 4 : 2,
        }),
      });
      setBookingMsg({ ok: true, text: res.message });
      const updated = await apiFetch(
        `/api/amenities/${selectedAmenityId}/availability?date=${selectedDate}`
      );
      setAvailability(updated);
    } catch (e: any) {
      setBookingMsg({ ok: false, text: e.message });
    }
  };

  const selectedAmenity = amenities.find((a) => a.id === selectedAmenityId);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Danh mục Tiện ích & Lưới lịch trống (UC-02, UC-03)
          </h2>
          <p className="text-xs text-slate-500">
            Tra cứu giờ mở cửa, biểu phí mô phỏng và đặt nhanh khung giờ trống
          </p>
        </div>

        <div className="flex items-center gap-2 bg-white px-3 py-2 rounded-xl border border-slate-200 shadow-sm">
          <Calendar className="w-4 h-4 text-indigo-600" />
          <span className="text-xs font-semibold text-slate-700">Ngày kiểm tra:</span>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="text-xs font-semibold text-slate-900 focus:outline-none"
          />
        </div>
      </div>

      {bookingMsg && (
        <div
          className={`p-4 rounded-xl border text-xs font-medium flex items-center gap-2 ${
            bookingMsg.ok
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-800"
          }`}
        >
          {bookingMsg.ok ? (
            <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
          )}
          <span>{bookingMsg.text}</span>
        </div>
      )}

      {/* Amenity Tabs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {amenities.map((am) => {
          const active = am.id === selectedAmenityId;
          return (
            <button
              key={am.id}
              onClick={() => {
                setSelectedAmenityId(am.id);
                setBookingMsg(null);
              }}
              className={`text-left p-4 rounded-2xl border transition cursor-pointer ${
                active
                  ? "bg-indigo-600 text-white border-indigo-600 shadow-md"
                  : "bg-white text-slate-800 border-slate-200 hover:border-indigo-300"
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="font-bold text-sm">{am.name}</span>
                <span
                  className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                    active
                      ? "bg-indigo-500 text-white"
                      : am.requires_booking
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-slate-100 text-slate-700"
                  }`}
                >
                  {am.requires_booking ? "Đặt lịch" : "Mở tự do"}
                </span>
              </div>
              <div
                className={`text-xs flex items-center gap-1 mb-1.5 ${
                  active ? "text-indigo-100" : "text-slate-500"
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                <span>
                  {am.open_time} – {am.close_time}
                </span>
              </div>
              <p
                className={`text-[11px] line-clamp-2 ${
                  active ? "text-indigo-100" : "text-slate-600"
                }`}
              >
                {am.fee_note}
              </p>
            </button>
          );
        })}
      </div>

      {/* Selected Amenity Details & Slot Grid */}
      {selectedAmenity && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
          <div className="border-b border-slate-100 pb-3">
            <h3 className="font-bold text-base text-slate-900">
              {selectedAmenity.name} — Quy tắc & Khung giờ trống ({selectedDate})
            </h3>
            <p className="text-xs text-slate-600 mt-1">{selectedAmenity.rules}</p>
          </div>

          {loading ? (
            <div className="text-xs text-slate-500 py-6">Đang tải lịch trống...</div>
          ) : availability && availability.requires_booking === false ? (
            <div className="p-4 rounded-xl bg-sky-50 border border-sky-200 text-xs text-sky-900">
              {availability.message}
            </div>
          ) : (
            <div className="space-y-4">
              {availability?.resources?.map((r: any) => (
                <div
                  key={r.resource_id}
                  className="p-4 rounded-xl bg-slate-50 border border-slate-200"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <div>
                      <span className="font-bold text-sm text-slate-900">
                        {r.resource_name}
                      </span>
                      <span className="text-xs text-slate-500 ml-2">
                        ({r.location} • Sức chứa tối đa {r.capacity} người)
                      </span>
                    </div>
                    {!r.zone_allowed && (
                      <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 font-semibold">
                        Đặc quyền phân khu: {(r.allowed_zones || []).join(", ")}
                      </span>
                    )}
                  </div>

                  {r.zone_allowed ? (
                    <div className="flex flex-wrap gap-2">
                      {r.free_slots?.map((slot: string) => (
                        <button
                          key={slot}
                          onClick={() =>
                            handleQuickBook(r.resource_id, r.resource_name, slot)
                          }
                          className="px-3 py-1.5 rounded-lg bg-white hover:bg-emerald-600 hover:text-white border border-emerald-300 text-emerald-800 text-xs font-semibold transition cursor-pointer shadow-2xs"
                        >
                          + {slot}
                        </button>
                      ))}
                      {(!r.free_slots || r.free_slots.length === 0) && (
                        <span className="text-xs text-rose-600">
                          Đã kín toàn bộ khung giờ trong ngày này.
                        </span>
                      )}
                    </div>
                  ) : (
                    <div className="text-xs text-slate-500 italic">
                      Tài khoản hiện tại không thuộc phân khu được phép đặt tài nguyên khép kín này.
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

