/**
 * Tiện ích định dạng ngày giờ, tiền tệ VNĐ và tính phí đặt tiện ích mốc 17:30.
 */

export const CATEGORY_LABELS = {
  all: 'Tất cả',
  sports: 'Thể thao',
  bbq: 'Vườn BBQ',
  pool: 'Bể bơi',
  gym: 'Gym',
  lake: 'Biển hồ / Kayak',
}

export function formatVnd(amount) {
  if (!amount) return 'Miễn phí'
  return `${Number(amount).toLocaleString('vi-VN')} đ`
}

export function toMinutes(hhmm) {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}

export function fromMinutes(totalMin) {
  const h = Math.floor(totalMin / 60)
  const m = totalMin % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

/**
 * Tách phí ban ngày (< 17:30) và buổi tối (>= 17:30) đúng công thức `BookingService.calculate_fee`.
 */
export function estimateBookingFee(amenity, startTime, endTime) {
  if (!amenity || !startTime || !endTime) {
    return { total: 0, dayMinutes: 0, eveningMinutes: 0, isFlat: false }
  }
  if (amenity.flat_fee > 0) {
    return {
      total: amenity.flat_fee,
      dayMinutes: 0,
      eveningMinutes: 0,
      isFlat: true,
    }
  }
  const startMin = toMinutes(startTime)
  const endMin = toMinutes(endTime)
  const cutoff = 17 * 60 + 30 // 17:30

  const dayMinutes = Math.max(0, Math.min(endMin, cutoff) - startMin)
  const eveningMinutes = Math.max(0, endMin - Math.max(startMin, cutoff))
  const total = Math.round(
    (dayMinutes / 60) * amenity.day_fee_per_hour +
      (eveningMinutes / 60) * amenity.evening_fee_per_hour
  )
  return { total, dayMinutes, eveningMinutes, isFlat: false }
}

/**
 * Tạo danh sách 7 ngày kế tiếp (Hôm nay, Ngày mai, T3 08/12...) theo giờ địa phương.
 */
export function getNext7Days() {
  const weekdays = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']
  const list = []
  const now = new Date()
  for (let i = 0; i < 7; i += 1) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i)
    const yyyy = d.getFullYear()
    const mm = String(d.getMonth() + 1).padStart(2, '0')
    const dd = String(d.getDate()).padStart(2, '0')
    const iso = `${yyyy}-${mm}-${dd}`
    const label = i === 0 ? 'Hôm nay' : i === 1 ? 'Ngày mai' : weekdays[d.getDay()]
    list.push({
      iso,
      label,
      shortDate: `${dd}/${mm}`,
    })
  }
  return list
}

export function formatTimeRange(startAt, endAt) {
  const s = (startAt || '').slice(11, 16)
  const e = (endAt || '').slice(11, 16)
  return `${s} – ${e}`
}

export function formatDateVn(isoDate) {
  if (!isoDate) return ''
  const [y, m, d] = isoDate.slice(0, 10).split('-')
  return `${d}/${m}/${y}`
}
