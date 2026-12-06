import { useEffect, useMemo, useState } from 'react'

import { createBookingApi } from '../api/bookings'
import { useToast } from '../context/ToastContext'
import {
  estimateBookingFee,
  formatDateVn,
  formatVnd,
  fromMinutes,
  toMinutes,
} from '../utils/format'

function computeValidDurations(amenity, startTime, slots = []) {
  const step = amenity.slot_step_min || 30
  const startMin = toMinutes(startTime)
  const closeMin = toMinutes(amenity.close_time)

  // Tìm mốc kết thúc tối đa không đụng vào bất kỳ ô booked/past nào
  let maxContiguousEnd = startMin
  for (const s of slots) {
    const sStart = toMinutes(s.start_time)
    const sEnd = toMinutes(s.end_time)
    if (sStart < startMin) continue
    if (sStart === maxContiguousEnd && s.status === 'available') {
      maxContiguousEnd = sEnd
    } else {
      break
    }
  }

  const limitEnd = Math.min(closeMin, maxContiguousEnd)
  const options = []
  for (let dur = amenity.min_duration_min; dur <= amenity.max_duration_min; dur += step) {
    if (startMin + dur <= limitEnd) {
      options.push(dur)
    }
  }
  return options
}

export default function BookingModal({
  amenity,
  apartment,
  bookingDate,
  initialSlot,
  slots,
  onClose,
  onRefreshSlots,
  onSuccess,
}) {
  const toast = useToast()

  const [startTime, setStartTime] = useState(initialSlot.start_time)
  const validDurations = useMemo(
    () => computeValidDurations(amenity, startTime, slots),
    [amenity, startTime, slots]
  )
  const [durationMin, setDurationMin] = useState(
    () => validDurations[0] || amenity.min_duration_min
  )
  const [guestCount, setGuestCount] = useState(1)
  const [note, setNote] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [suggestedSlot, setSuggestedSlot] = useState(null)

  // Đồng bộ duration hợp lệ khi đổi startTime
  useEffect(() => {
    if (validDurations.length > 0 && !validDurations.includes(durationMin)) {
      setDurationMin(validDurations[0])
    }
  }, [durationMin, validDurations])

  // Đóng bằng Esc & khóa cuộn nền
  useEffect(() => {
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e) => {
      if (e.key === 'Escape' && !submitting) onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prevOverflow
      document.removeEventListener('keydown', onKey)
    }
  }, [onClose, submitting])

  const endTime = fromMinutes(toMinutes(startTime) + durationMin)
  const fee = estimateBookingFee(amenity, startTime, endTime)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!apartment) {
      setErrorMsg('Tài khoản chưa gắn căn hộ hợp lệ để đặt tiện ích.')
      return
    }
    setSubmitting(true)
    setErrorMsg('')
    setSuggestedSlot(null)

    try {
      const booking = await createBookingApi({
        amenity_id: amenity.id,
        apartment_id: apartment.apartment_id,
        booking_date: bookingDate,
        start_time: startTime,
        end_time: endTime,
        guest_count: Number(guestCount),
        note: note.trim() || null,
      })
      toast.success(
        `Đặt thành công ${amenity.name} (${startTime}–${endTime} ngày ${formatDateVn(bookingDate)})!`
      )
      onSuccess(booking)
    } catch (err) {
      setErrorMsg(err?.message || 'Không thể đặt tiện ích, vui lòng thử lại.')
      if (err?.status === 409 && onRefreshSlots) {
        const refreshed = await onRefreshSlots()
        const refreshedSlots = refreshed?.slots || []
        const curMin = toMinutes(startTime)
        const nextAvail = refreshedSlots.find(
          (s) => s.status === 'available' && toMinutes(s.start_time) > curMin
        )
        if (nextAvail) {
          setSuggestedSlot(nextAvail)
        }
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose()
      }}
    >
      <div className="modal-card">
        <div className="modal-header">
          <div>
            <h3 id="booking-modal-title" className="modal-title">
              Xác nhận đặt tiện ích
            </h3>
            <p className="modal-sub">
              {amenity.name} · Ngày {formatDateVn(bookingDate)}
            </p>
          </div>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={onClose}
            disabled={submitting}
            aria-label="Đóng hộp thoại"
          >
            ✕
          </button>
        </div>

        {errorMsg && (
          <div className="alert-box alert-error" role="alert">
            <div style={{ flex: 1 }}>
              <div>{errorMsg}</div>
              {suggestedSlot && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ marginTop: '8px', padding: '5px 10px', fontSize: '12px' }}
                  onClick={() => {
                    setStartTime(suggestedSlot.start_time)
                    setErrorMsg('')
                    setSuggestedSlot(null)
                  }}
                >
                  Đổi nhanh sang khung giờ trống {suggestedSlot.start_time}
                </button>
              )}
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="modal-info-row">
            <span>Căn hộ đặt</span>
            <strong className="tabular-nums">
              {apartment?.apartment_code} ({apartment?.zone})
            </strong>
          </div>

          <div className="modal-info-row">
            <span>Khung giờ dự kiến</span>
            <strong className="tabular-nums">
              {startTime} – {endTime} ({durationMin} phút)
            </strong>
          </div>

          <div className="form-group" style={{ marginTop: '14px' }}>
            <label className="form-label">Chọn thời lượng sử dụng</label>
            <div className="duration-chips">
              {validDurations.length === 0 ? (
                <span style={{ fontSize: '13px', color: 'var(--danger-text)' }}>
                  Khung giờ này không đủ thời lượng tối thiểu ({amenity.min_duration_min} phút).
                </span>
              ) : (
                validDurations.map((dur) => (
                  <button
                    key={dur}
                    type="button"
                    className={`chip-btn ${durationMin === dur ? 'active' : ''}`}
                    onClick={() => setDurationMin(dur)}
                    disabled={submitting}
                  >
                    {dur} phút
                  </button>
                ))
              )}
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="booking-guests" className="form-label">
              Số lượng người tham gia (tối đa {amenity.max_guests})
            </label>
            <input
              id="booking-guests"
              type="number"
              min={1}
              max={amenity.max_guests}
              className="form-input tabular-nums"
              value={guestCount}
              onChange={(e) => setGuestCount(e.target.value)}
              disabled={submitting}
            />
          </div>

          <div className="form-group">
            <label htmlFor="booking-note" className="form-label">
              Ghi chú (tùy chọn)
            </label>
            <input
              id="booking-note"
              type="text"
              maxLength={255}
              className="form-input"
              placeholder="Ví dụ: Đánh cầu lông cùng gia đình"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              disabled={submitting}
            />
          </div>

          <div className="fee-box">
            <div className="fee-row">
              <span>Chi tiết biểu phí</span>
              {fee.isFlat ? (
                <span>Phí trọn gói theo lượt</span>
              ) : (
                <span className="tabular-nums" style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                  {fee.dayMinutes > 0 && `Ban ngày (<17:30): ${fee.dayMinutes}p`}
                  {fee.dayMinutes > 0 && fee.eveningMinutes > 0 && ' · '}
                  {fee.eveningMinutes > 0 && `Buổi tối (≥17:30): ${fee.eveningMinutes}p`}
                </span>
              )}
            </div>
            <div className="fee-total">
              <span>Tổng phí tạm tính</span>
              <strong className="tabular-nums">{formatVnd(fee.total)}</strong>
            </div>
          </div>

          <div className="modal-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onClose}
              disabled={submitting}
            >
              Hủy
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting || validDurations.length === 0}
            >
              {submitting ? 'Đang đặt lịch...' : 'Xác nhận đặt lịch'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
