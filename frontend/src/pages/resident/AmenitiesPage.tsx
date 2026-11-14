import React, { useEffect, useMemo, useState } from "react";
import {
  Calendar,
  Clock,
  CheckCircle,
  AlertTriangle,
  Search,
  Users,
  ShieldCheck,
  MapPin,
  Banknote,
  Timer,
  Lock,
  Sparkles,
  Info,
  Check,
} from "lucide-react";
import { apiFetch, getStoredUser } from "../../api/client";
import { getAmenityVisual } from "../../assets/amenities";

type CategoryTab = "all" | "court" | "bbq" | "pool" | "gym";

const CATEGORY_TABS: Array<{ id: CategoryTab; label: string; countKey?: string }> = [
  { id: "all", label: "Tất cả" },
  { id: "court", label: "Thể thao" },
  { id: "bbq", label: "Vườn BBQ" },
  { id: "pool", label: "Bể bơi" },
  { id: "gym", label: "Gym & Công viên" },
];

function matchesCategoryTab(amenityCategory: string | undefined, tab: CategoryTab): boolean {
  if (tab === "all") return true;
  const c = (amenityCategory || "").toLowerCase();
  if (tab === "court") return c === "court" || c === "sports";
  return c === tab;
}

function getCategoryLabelVi(category?: string): string {
  const c = (category || "").toLowerCase();
  if (c === "court" || c === "sports") return "Thể thao";
  if (c === "bbq") return "Vườn BBQ";
  if (c === "pool") return "Bể bơi";
  if (c === "gym") return "Gym & Công viên";
  return "Tiện ích";
}

function getShortFeeBadge(am: any): { text: string; isFree: boolean } {
  const code = (am.code || "").toLowerCase();
  const note = (am.fee_note || "").toLowerCase();
  if (code === "gym" || note.includes("miễn phí 100%")) {
    return { text: "Miễn phí 100%", isFree: true };
  }
  if (code === "bbq") {
    return { text: "200.000đ / ca 4h", isFree: false };
  }
  if (code === "tennis") {
    return { text: "Miễn phí ngày • 50.000đ/h tối", isFree: false };
  }
  if (code === "basketball" || code === "pickleball") {
    return { text: "Miễn phí ngày • 40.000đ/h tối", isFree: false };
  }
  if (code === "badminton" || code === "volleyball") {
    return { text: "Miễn phí ngày • 30.000đ/h tối", isFree: false };
  }
  if (code.includes("pool_indoor")) {
    return { text: "30.000đ / lượt cư dân", isFree: false };
  }
  if (code.includes("pool")) {
    return { text: "Miễn phí cư dân nội khu", isFree: true };
  }
  if (note.includes("miễn phí")) {
    return { text: "Miễn phí", isFree: true };
  }
  return { text: "Theo biểu phí BQL", isFree: false };
}

function parseMinutes(hhmm: string): number {
  const [h, m] = (hhmm || "06:00").split(":").map((n) => parseInt(n, 10) || 0);
  return h * 60 + m;
}

function formatMinutes(totalMin: number): string {
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

interface SlotItem {
  label: string;
  startTime: string;
  timeRange: string;
  subLabel?: string;
  isFree: boolean;
}

function buildResourceSlots(
  amenity: any,
  availability: any,
  resource: any,
  durationMin: number
): SlotItem[] {
  const freeSet = new Set<string>(resource.free_slots || []);
  const freeStartSet = new Set<string>(
    (resource.free_slots || []).map((s: string) => s.slice(0, 5))
  );

  const shifts = availability?.shifts || amenity?.shifts;
  if ((availability?.slot_mode === "shift" || amenity?.slot_mode === "shift") && Array.isArray(shifts) && shifts.length > 0) {
    return shifts.map((sh: any) => {
      const timeRange = `${sh.start}-${sh.end}`;
      const fullLabel = `${timeRange} (${sh.name || "Ca"})`;
      const isFree = freeSet.has(fullLabel) || freeStartSet.has(sh.start);
      return {
        label: fullLabel,
        startTime: sh.start,
        timeRange,
        subLabel: sh.name || "Ca cố định 4h",
        isFree,
      };
    });
  }

  const openMin = parseMinutes(availability?.open_time || amenity?.open_time || "06:00");
  const closeMin = parseMinutes(availability?.close_time || amenity?.close_time || "22:00");
  const dur = durationMin || 60;
  const items: SlotItem[] = [];

  for (let cur = openMin; cur + dur <= closeMin; cur += 60) {
    const startStr = formatMinutes(cur);
    const endStr = formatMinutes(cur + dur);
    const rangeStr = `${startStr}-${endStr}`;
    const isFree = freeSet.has(rangeStr) || freeStartSet.has(startStr);
    const isEvening = cur >= 17 * 60 + 30;
    items.push({
      label: rangeStr,
      startTime: startStr,
      timeRange: rangeStr,
      subLabel: isEvening ? "Khung giờ tối (Bật đèn)" : "Khung giờ ban ngày",
      isFree,
    });
  }

  return items;
}

export const AmenitiesPage: React.FC = () => {
  const currentUser = getStoredUser();
  const [amenities, setAmenities] = useState<any[]>([]);
  const [activeCategory, setActiveCategory] = useState<CategoryTab>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedAmenityId, setSelectedAmenityId] = useState<number | null>(null);

  const [selectedDate, setSelectedDate] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().slice(0, 10);
  });
  const [selectedDuration, setSelectedDuration] = useState<number>(60);
  const [participants, setParticipants] = useState<number>(2);

  const [availability, setAvailability] = useState<any | null>(null);
  const [bookingMsg, setBookingMsg] = useState<{
    ok: boolean;
    text: string;
    code?: string;
    alternatives?: any;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [bookingSlotKey, setBookingSlotKey] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<any[]>("/api/amenities").then((data) => {
      setAmenities(data);
      if (data.length > 0) {
        setSelectedAmenityId(data[0].id);
      }
    });
  }, []);

  const selectedAmenity = useMemo(
    () => amenities.find((a) => a.id === selectedAmenityId) || null,
    [amenities, selectedAmenityId]
  );

  // Sync default participants & duration when switching between BBQ and Courts
  useEffect(() => {
    if (!selectedAmenity) return;
    if (selectedAmenity.slot_mode === "shift" || selectedAmenity.code === "bbq") {
      setParticipants((prev) => (prev < 4 || prev > 8 ? 5 : prev));
    } else {
      setParticipants((prev) => (prev > 4 ? 2 : prev));
    }
  }, [selectedAmenity]);

  const effectiveDuration =
    selectedAmenity?.slot_mode === "shift" ? 240 : selectedDuration;

  const fetchAvailability = (amenityId: number, dateStr: string, dur: number) => {
    setLoading(true);
    apiFetch(
      `/api/amenities/${amenityId}/availability?date=${encodeURIComponent(
        dateStr
      )}&duration_min=${dur}`
    )
      .then((res) => setAvailability(res))
      .catch(() => setAvailability(null))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (!selectedAmenityId) return;
    fetchAvailability(selectedAmenityId, selectedDate, effectiveDuration);
  }, [selectedAmenityId, selectedDate, effectiveDuration]);

  const filteredAmenities = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return amenities.filter((am) => {
      if (!matchesCategoryTab(am.category, activeCategory)) return false;
      if (!q) return true;
      const hay = `${am.name} ${am.code} ${am.fee_note} ${am.rules} ${(
        am.resources || []
      )
        .map((r: any) => `${r.name} ${r.location_detail}`)
        .join(" ")}`.toLowerCase();
      return hay.includes(q);
    });
  }, [amenities, activeCategory, searchQuery]);

  const dateQuickPills = useMemo(() => {
    const labels = ["Hôm nay", "Ngày mai", "+2 ngày", "+3 ngày"];
    return labels.map((label, offset) => {
      const d = new Date();
      d.setDate(d.getDate() + offset);
      const iso = d.toISOString().slice(0, 10);
      return { label, iso };
    });
  }, []);

  const handleQuickBook = async (
    resourceId: number,
    resourceName: string,
    resourceCapacity: number,
    slot: SlotItem
  ) => {
    const isBbq =
      selectedAmenity?.slot_mode === "shift" ||
      selectedAmenity?.code === "bbq" ||
      slot.label.includes("Ca");
    const durationMin = isBbq ? 240 : selectedDuration;
    const safeParticipants = Math.max(
      1,
      Math.min(participants || (isBbq ? 4 : 2), resourceCapacity || 8)
    );

    const slotKey = `${resourceId}-${slot.startTime}`;
    setBookingSlotKey(slotKey);
    setBookingMsg(null);

    try {
      const res = await apiFetch("/api/bookings", {
        method: "POST",
        body: JSON.stringify({
          resource_id: resourceId,
          date: selectedDate,
          start_time: slot.startTime,
          duration_min: durationMin,
          participants: safeParticipants,
        }),
      });
      setBookingMsg({
        ok: true,
        text:
          res.message ||
          `Đặt thành công ${resourceName} (${slot.timeRange} ngày ${selectedDate})`,
        code: res.booking?.code,
      });
      if (selectedAmenityId) {
        fetchAvailability(selectedAmenityId, selectedDate, effectiveDuration);
      }
    } catch (e: any) {
      setBookingMsg({
        ok: false,
        text: e.message || "Không thể hoàn tất đặt lịch. Vui lòng kiểm tra lại quy định.",
      });
    } finally {
      setBookingSlotKey(null);
    }
  };

  const selectedVisual = selectedAmenity
    ? getAmenityVisual(selectedAmenity.code || selectedAmenity.name, selectedAmenity.category)
    : null;

  return (
    <div className="space-y-6">
      {/* Top Header & Filter Controls */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-sky-50 border border-sky-200 text-sky-700 text-[11px] font-semibold mb-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              Vinhomes Ocean Park 1 • Hệ sinh thái tiện ích nội khu
            </div>
            <h2 className="text-xl font-bold text-slate-900 tracking-tight">
              Danh mục Tiện ích & Đặt lịch Trực tuyến (UC-02, UC-03)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Tra cứu giờ mở cửa, biểu phí, quy định phân khu và chạm 1-click vào ô màu xanh để đặt khung giờ trống
            </p>
          </div>

          {/* Search Input */}
          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm sân cầu lông, tennis, BBQ, bể bơi..."
              className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white text-xs text-slate-800 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none transition"
            />
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-1.5">
            {CATEGORY_TABS.map((tab) => {
              const active = activeCategory === tab.id;
              const count = amenities.filter((a) =>
                matchesCategoryTab(a.category, tab.id)
              ).length;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveCategory(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                    active
                      ? "bg-slate-900 text-white shadow-xs"
                      : "bg-slate-100/80 text-slate-600 hover:bg-slate-200/70 hover:text-slate-900"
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
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {currentUser && (
            <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>
                Căn hộ đang chọn:{" "}
                <strong className="text-slate-800">
                  {currentUser.apartment_code || "Quản lý"}
                </strong>{" "}
                ({currentUser.zone || "Toàn khu"})
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Amenity Visual Service Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredAmenities.map((am) => {
          const active = am.id === selectedAmenityId;
          const visual = getAmenityVisual(am.code || am.name, am.category);
          const feeBadge = getShortFeeBadge(am);
          const hasRestrictedZone = (am.resources || []).some(
            (r: any) => r.allowed_zones && r.allowed_zones.length > 0
          );

          return (
            <div
              key={am.id}
              onClick={() => {
                setSelectedAmenityId(am.id);
                setBookingMsg(null);
              }}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  setSelectedAmenityId(am.id);
                  setBookingMsg(null);
                }
              }}
              className={`group rounded-2xl overflow-hidden border text-left transition-all duration-200 cursor-pointer flex flex-col bg-white ${
                active
                  ? "border-sky-600 ring-2 ring-sky-500/25 shadow-md -translate-y-0.5"
                  : "border-slate-200/90 hover:border-sky-300 hover:shadow-sm"
              }`}
            >
              {/* Illustration Image Header */}
              <div className="relative overflow-hidden bg-slate-900">
                <img
                  src={visual.image}
                  alt={am.name}
                  className="w-full h-36 object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/15 to-transparent" />

                {/* Top Badges */}
                <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-1.5">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wide uppercase bg-slate-900/75 text-white backdrop-blur-xs border border-white/15">
                    {getCategoryLabelVi(am.category)}
                  </span>

                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold backdrop-blur-xs border ${
                      am.requires_booking
                        ? "bg-emerald-500/90 text-white border-emerald-300/40"
                        : "bg-sky-500/90 text-white border-sky-300/40"
                    }`}
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                    {am.requires_booking ? "Cần đặt lịch" : "Mở cửa tự do"}
                  </span>
                </div>

                {/* Bottom Overlay Title */}
                <div className="absolute bottom-2.5 left-3 right-3 flex items-end justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-sm text-white leading-snug drop-shadow-xs">
                      {am.name}
                    </h3>
                    <p className="text-[11px] text-slate-200/90 line-clamp-1">
                      {visual.tagline}
                    </p>
                  </div>
                  {active && (
                    <span className="shrink-0 w-6 h-6 rounded-full bg-sky-500 text-white flex items-center justify-center shadow">
                      <Check className="w-3.5 h-3.5" />
                    </span>
                  )}
                </div>
              </div>

              {/* Card Body Details */}
              <div className="p-3.5 flex-1 flex flex-col justify-between space-y-3">
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div className="flex items-center gap-1.5 text-slate-600 bg-slate-50 px-2.5 py-1.5 rounded-lg border border-slate-100">
                    <Clock className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                    <span className="font-semibold text-slate-800">
                      {am.open_time} – {am.close_time}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 text-slate-600 bg-slate-50 px-2.5 py-1.5 rounded-lg border border-slate-100">
                    <Timer className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                    <span className="font-medium truncate">
                      {!am.requires_booking
                        ? "Tự do trong ngày"
                        : am.slot_mode === "shift"
                        ? "Ca 4 giờ (240p)"
                        : `Tối đa ${am.max_duration_min} phút`}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1 border-t border-slate-100">
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold ${
                      feeBadge.isFree
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200/70"
                        : "bg-amber-50 text-amber-800 border border-amber-200/70"
                    }`}
                  >
                    <Banknote className="w-3.5 h-3.5 shrink-0" />
                    {feeBadge.text}
                  </span>

                  <div className="flex items-center gap-1">
                    {hasRestrictedZone && (
                      <span
                        title="Có tài nguyên giới hạn phân khu Ngọc Trai"
                        className="px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 border border-purple-200 text-[10px] font-semibold"
                      >
                        Khu riêng
                      </span>
                    )}
                    <span className="text-[11px] font-semibold text-slate-500">
                      {(am.resources || []).length} điểm
                    </span>
                  </div>
                </div>
              </div>
            </div>
          );
        })}

        {filteredAmenities.length === 0 && (
          <div className="col-span-full bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs text-slate-500">
            Không tìm thấy tiện ích nào khớp với từ khóa "{searchQuery}".
          </div>
        )}
      </div>

      {/* Selected Amenity Hero Banner, Rules & Interactive Availability Grid */}
      {selectedAmenity && selectedVisual && (
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
          {/* Detailed Hero Banner */}
          <div className="relative bg-slate-900 text-white overflow-hidden">
            <div className="grid grid-cols-1 lg:grid-cols-12">
              <div className="lg:col-span-5 relative min-h-[200px]">
                <img
                  src={selectedVisual.image}
                  alt={selectedAmenity.name}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-slate-900/30 to-slate-900 hidden lg:block" />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/30 to-transparent lg:hidden" />
                <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                  <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-900/80 border border-white/20 backdrop-blur-xs">
                    {selectedVisual.badge}
                  </span>
                  <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-sky-500/90 text-white">
                    Mã: {selectedAmenity.code.toUpperCase()}
                  </span>
                </div>
              </div>

              <div className="lg:col-span-7 p-5 lg:p-6 flex flex-col justify-between space-y-4">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-xl font-bold tracking-tight text-white">
                      {selectedAmenity.name}
                    </h3>
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-bold ${
                        selectedAmenity.requires_booking
                          ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/30"
                          : "bg-sky-500/20 text-sky-300 border border-sky-400/30"
                      }`}
                    >
                      {selectedAmenity.requires_booking
                        ? "Yêu cầu đặt lịch trước (R-01..R-08)"
                        : "Phục vụ tự do • Không cần đặt chỗ (R-09)"}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 mt-1">
                    {selectedVisual.tagline}
                  </p>
                </div>

                {/* Metadata Highlights */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                  <div className="bg-white/5 border border-white/10 rounded-xl p-3">
                    <div className="text-[11px] text-slate-400 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-sky-400" />
                      Giờ mở cửa (R-02)
                    </div>
                    <div className="font-bold text-white mt-0.5">
                      {selectedAmenity.open_time} – {selectedAmenity.close_time}
                    </div>
                  </div>

                  <div className="bg-white/5 border border-white/10 rounded-xl p-3">
                    <div className="text-[11px] text-slate-400 flex items-center gap-1">
                      <Timer className="w-3.5 h-3.5 text-amber-400" />
                      Khung thời lượng (R-03/R-04)
                    </div>
                    <div className="font-bold text-white mt-0.5">
                      {!selectedAmenity.requires_booking
                        ? "Mở cửa tự do"
                        : selectedAmenity.slot_mode === "shift"
                        ? "2 Ca cố định (240 phút/ca)"
                        : `${selectedAmenity.min_duration_min} – ${selectedAmenity.max_duration_min} phút`}
                    </div>
                  </div>

                  <div className="bg-white/5 border border-white/10 rounded-xl p-3">
                    <div className="text-[11px] text-slate-400 flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-emerald-400" />
                      Giới hạn đặt trước (R-05/R-06)
                    </div>
                    <div className="font-bold text-white mt-0.5">
                      {!selectedAmenity.requires_booking
                        ? "Quét thẻ Cư dân tại cổng"
                        : `Trước ${selectedAmenity.advance_days_min}–${selectedAmenity.advance_days_max} ngày • Tối đa ${selectedAmenity.max_per_day_per_apartment} lượt/ngày`}
                    </div>
                  </div>
                </div>

                {/* Rules Summary Box */}
                <div className="bg-white/8 border border-white/15 rounded-xl p-3.5 text-xs space-y-1.5">
                  <div className="flex items-center gap-1.5 font-semibold text-sky-300">
                    <Info className="w-4 h-4 shrink-0" />
                    <span>Biểu phí & Nội quy vận hành (R-01 .. R-09):</span>
                  </div>
                  <p className="text-slate-200 leading-relaxed">
                    <strong>Biểu phí:</strong> {selectedAmenity.fee_note}
                  </p>
                  <p className="text-slate-300 leading-relaxed">
                    <strong>Quy định:</strong> {selectedAmenity.rules}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Booking Parameters Toolbar (Date, Duration, Participants) */}
          {selectedAmenity.requires_booking && (
            <div className="p-4 sm:p-5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
              {/* Date Picker + Quick Pills */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-2 bg-white px-3.5 py-2 rounded-xl border border-slate-200 shadow-2xs">
                  <Calendar className="w-4 h-4 text-sky-600" />
                  <span className="text-xs font-semibold text-slate-700">
                    Ngày đặt:
                  </span>
                  <input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="text-xs font-bold text-slate-900 focus:outline-none cursor-pointer"
                  />
                </div>

                <div className="flex items-center gap-1">
                  {dateQuickPills.map((p) => (
                    <button
                      key={p.iso}
                      type="button"
                      onClick={() => setSelectedDate(p.iso)}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
                        selectedDate === p.iso
                          ? "bg-sky-600 text-white shadow-2xs"
                          : "bg-white text-slate-600 border border-slate-200 hover:border-sky-300"
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Duration Selector & Participants Input */}
              <div className="flex flex-wrap items-center gap-3">
                {/* Duration */}
                <div className="flex items-center gap-1.5 bg-white px-3 py-1.5 rounded-xl border border-slate-200">
                  <Timer className="w-4 h-4 text-indigo-600" />
                  <span className="text-xs font-semibold text-slate-700 mr-1">
                    Thời lượng:
                  </span>
                  {selectedAmenity.slot_mode === "shift" ? (
                    <span className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-800 text-xs font-bold">
                      240 phút (Ca 4 giờ)
                    </span>
                  ) : (
                    [60, 90, 120].map((dur) => (
                      <button
                        key={dur}
                        type="button"
                        onClick={() => setSelectedDuration(dur)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                          selectedDuration === dur
                            ? "bg-indigo-600 text-white"
                            : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                        }`}
                      >
                        {dur}p
                      </button>
                    ))
                  )}
                </div>

                {/* Participants */}
                <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-xl border border-slate-200">
                  <Users className="w-4 h-4 text-emerald-600" />
                  <span className="text-xs font-semibold text-slate-700">
                    Số người:
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        setParticipants((p) => Math.max(1, p - 1))
                      }
                      className="w-6 h-6 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs cursor-pointer"
                    >
                      -
                    </button>
                    <input
                      type="number"
                      min={1}
                      max={12}
                      value={participants}
                      onChange={(e) =>
                        setParticipants(
                          Math.max(1, Math.min(12, parseInt(e.target.value, 10) || 1))
                        )
                      }
                      className="w-10 text-center text-xs font-bold text-slate-900 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setParticipants((p) => Math.min(12, p + 1))
                      }
                      className="w-6 h-6 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Feedback Banner after 1-click booking */}
          {bookingMsg && (
            <div
              className={`mx-5 mt-5 p-4 rounded-xl border text-xs font-medium flex items-start justify-between gap-3 ${
                bookingMsg.ok
                  ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                  : "bg-rose-50 border-rose-200 text-rose-900"
              }`}
            >
              <div className="flex items-center gap-2.5">
                {bookingMsg.ok ? (
                  <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                )}
                <div>
                  <span className="font-semibold">{bookingMsg.text}</span>
                  {bookingMsg.code && (
                    <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded bg-emerald-600 text-white font-mono text-[11px] font-bold">
                      {bookingMsg.code}
                    </span>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setBookingMsg(null)}
                className="text-[11px] font-semibold underline opacity-75 hover:opacity-100 cursor-pointer"
              >
                Đóng
              </button>
            </div>
          )}

          {/* Availability Grid Content */}
          <div className="p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="font-bold text-sm text-slate-900">
                  Lưới tài nguyên & Khung giờ ({selectedDate})
                </h4>
                <p className="text-xs text-slate-500">
                  Nhấn trực tiếp vào khung giờ màu xanh để đặt chỗ 1-click với{" "}
                  <strong>{participants} người</strong> (
                  {selectedAmenity.slot_mode === "shift"
                    ? "Ca 4 giờ"
                    : `${effectiveDuration} phút`}
                  )
                </p>
              </div>

              {/* Legend */}
              {selectedAmenity.requires_booking && (
                <div className="flex items-center gap-3 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                    <span className="w-3 h-3 rounded bg-emerald-500 inline-block" />
                    Còn trống (Chạm để đặt)
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                    <span className="w-3 h-3 rounded bg-rose-400 inline-block" />
                    Đã kín
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                    <span className="w-3 h-3 rounded bg-amber-400 inline-block" />
                    Giới hạn phân khu
                  </span>
                </div>
              )}
            </div>

            {loading ? (
              <div className="py-10 text-center text-xs text-slate-500 animate-pulse">
                Đang đồng bộ lưới lịch trống từ cơ sở dữ liệu...
              </div>
            ) : availability && availability.requires_booking === false ? (
              <div className="p-5 rounded-2xl bg-sky-50/80 border border-sky-200 text-xs text-sky-950 space-y-3">
                <div className="flex items-center gap-2 font-bold text-sm text-sky-900">
                  <Sparkles className="w-4 h-4 text-sky-600" />
                  <span>Tiện ích mở cửa tự do cho cư dân (Rule R-09)</span>
                </div>
                <p className="leading-relaxed">{availability.message}</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  {(selectedAmenity.resources || []).map((r: any) => (
                    <div
                      key={r.id}
                      className="bg-white p-3.5 rounded-xl border border-sky-200/80 flex items-center justify-between gap-2"
                    >
                      <div>
                        <div className="font-bold text-slate-900">{r.name}</div>
                        <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                          <MapPin className="w-3 h-3 text-sky-600" />
                          {r.location_detail}
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[11px]">
                        Sức chứa {r.capacity} người
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {availability?.resources?.map((r: any) => {
                  const slots = buildResourceSlots(
                    selectedAmenity,
                    availability,
                    r,
                    effectiveDuration
                  );
                  const freeCount = r.free_slots ? r.free_slots.length : 0;

                  return (
                    <div
                      key={r.resource_id}
                      className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/90 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-2 py-0.5 rounded-md bg-slate-900 text-white font-mono text-[11px] font-bold">
                            {r.resource_code}
                          </span>
                          <span className="font-bold text-sm text-slate-900">
                            {r.resource_name}
                          </span>
                          <span className="text-xs text-slate-500 flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-slate-400" />
                            {r.location}
                          </span>
                          <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-200/70 text-slate-700 font-medium">
                            Tối đa {r.capacity} người
                          </span>
                        </div>

                        {r.zone_allowed ? (
                          <span
                            className={`text-[11px] px-2.5 py-0.5 rounded-full font-bold ${
                              freeCount > 0
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-rose-100 text-rose-800"
                            }`}
                          >
                            {freeCount > 0
                              ? `Còn ${freeCount} khung giờ trống`
                              : "Đã kín lịch"}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] px-3 py-1 rounded-full bg-amber-100 text-amber-900 font-bold border border-amber-300">
                            <Lock className="w-3 h-3" />
                            Đặc quyền phân khu:{" "}
                            {(r.allowed_zones || []).join(", ").toUpperCase()} (R-07)
                          </span>
                        )}
                      </div>

                      {r.zone_allowed ? (
                        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-2">
                          {slots.map((slot) => {
                            const slotKey = `${r.resource_id}-${slot.startTime}`;
                            const isBookingThis = bookingSlotKey === slotKey;

                            if (slot.isFree) {
                              return (
                                <button
                                  key={slot.label}
                                  type="button"
                                  disabled={isBookingThis}
                                  onClick={() =>
                                    handleQuickBook(
                                      r.resource_id,
                                      r.resource_name,
                                      r.capacity,
                                      slot
                                    )
                                  }
                                  className="group/slot flex flex-col items-center justify-center p-2.5 rounded-xl bg-white hover:bg-emerald-600 border border-emerald-300 hover:border-emerald-600 text-emerald-900 hover:text-white transition shadow-2xs cursor-pointer"
                                >
                                  <span className="font-bold text-xs tracking-tight">
                                    {slot.timeRange}
                                  </span>
                                  <span className="text-[10px] font-semibold text-emerald-600 group-hover/slot:text-emerald-100 mt-0.5">
                                    {isBookingThis ? "Đang đặt..." : "Còn trống • Đặt"}
                                  </span>
                                </button>
                              );
                            }

                            return (
                              <div
                                key={slot.label}
                                title={`Khung giờ ${slot.timeRange} tại ${r.resource_name} đã có cư dân đặt`}
                                className="flex flex-col items-center justify-center p-2.5 rounded-xl bg-rose-50/80 border border-rose-200 text-rose-800 opacity-85 select-none cursor-not-allowed"
                              >
                                <span className="font-bold text-xs line-through decoration-rose-400">
                                  {slot.timeRange}
                                </span>
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-600 mt-0.5">
                                  <Lock className="w-2.5 h-2.5" />
                                  Đã kín
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200/80 text-xs text-amber-900 flex items-center gap-2">
                          <Lock className="w-4 h-4 text-amber-600 shrink-0" />
                          <span>
                            Tài khoản hiện tại không thuộc phân khu{" "}
                            <strong>{(r.allowed_zones || []).join(", ")}</strong> nên
                            không thể đặt tài nguyên nội khu khép kín này (Rule R-07).
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
