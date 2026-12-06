import { useCallback, useEffect, useMemo, useState } from 'react'

import { cancelBookingApi, listMyBookingsApi } from '../api/bookings'
import { Link } from '../context/RouterContext'
import { useToast } from '../context/ToastContext'
import { formatDateVn, formatTimeRange, formatVnd } from '../utils/format'

const TABS = [
  { id: 'active', label: 'Sắp tới / Đang dùng' },
  { id: 'completed', label: 'Đã hoàn thành' },
  { id: 'cancelled', label: 'Đã hủy' },
  { id: 'all', label: 'Tất cả' },
]

const STATUS_META = {
  confirmed: { label: 'Đã xác nhận', cls: 'badge-info' },
  in_use: { label: 'Đang sử dụng', cls: 'badge-teal' },
  completed: { label: 'Đã hoàn thành', cls: 'badge-neutral' },
  cancelled: { label: 'Đã hủy', cls: 'badge-danger' },
}

export default function MyBookingsPage({ embedded = false, onGoBook }) {
  const toast = useToast()

  const [tab, setTab] = useState('active')
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [confirmCancelId, setConfirmCancelId] = useState(null)
  const [cancellingId, setCancellingId] = useState(null)

  const loadBookings = useCallback(async () => {
    setLoading(true)
    try {
      const data = await listMyBookingsApi()
      setBookings(data.items || [])
    } catch (err) {
      toast.error(err?.message || 'Không thể tải danh sách lịch đặt.')
    } finally {
      setLoading(false)
    }
  }, [toast])

  useEffect(() => {
    loadBookings()
  }, [loadBookings])

  const filtered = useMemo(() => {
    const list = bookings.filter((b) => {
      if (tab === 'active') return b.display_status === 'confirmed' || b.display_status === 'in_use'
      if (tab === 'completed') return b.display_status === 'completed'
      if (tab === 'cancelled') return b.display_status === 'cancelled'
      return true
    })
    const order = { in_use: 0, confirmed: 1, completed: 2, cancelled: 3 }
    return [...list].sort((a, b) => {
      const diff = (order[a.display_status] ?? 9) - (order[b.display_status] ?? 9)
      if (diff !== 0) return diff
      return a.start_at.localeCompare(b.start_at)
    })
  }, [bookings, tab])

  const handleCancel = async (booking) => {
    setCancellingId(booking.id)
    try {
      await cancelBookingApi(booking.id)
      toast.success(`Đã hủy lịch đặt ${booking.amenity_name}.`)
      setConfirmCancelId(null)
      await loadBookings()
    } catch (err) {
      toast.error(err?.message || 'Không thể hủy lịch đặt.')
    } finally {
      setCancellingId(null)
    }
  }

  return (
    <section>
      {!embedded && (
        <div className="page-header">
          <h1 className="page-title">Lịch đặt tiện ích của tôi</h1>
          <Link to="/amenities" className="btn btn-primary">
            + Đặt tiện ích mới
          </Link>
        </div>
      )}

      <div className="chip-group" style={{ marginBottom: '16px' }} role="tablist">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            className={`chip-btn ${tab === t.id ? 'active' : ''}`}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="bookings-grid">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="card-skeleton" style={{ height: '120px' }} />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="card empty-box">
          <p style={{ marginTop: 0, marginBottom: '14px' }}>
            Chưa có lịch đặt nào trong mục này.
          </p>
          {onGoBook ? (
            <button type="button" className="btn btn-primary" onClick={onGoBook}>
              Đặt tiện ích ngay
            </button>
          ) : (
            <Link to="/amenities" className="btn btn-primary">
              Đặt tiện ích ngay
            </Link>
          )}
        </div>
      ) : (
        <div className="bookings-grid">
          {filtered.map((b) => {
            const meta = STATUS_META[b.display_status] || STATUS_META.confirmed
            const isConfirming = confirmCancelId === b.id
            const isBusy = cancellingId === b.id

            return (
              <article key={b.id} className="card booking-card">
                <div className="booking-card-head">
                  <div>
                    <h3 className="booking-title">{b.amenity_name}</h3>
                    <div className="booking-meta tabular-nums">
                      <span>Căn hộ {b.apartment_code}</span>
                      <span>·</span>
                      <span>Ngày {formatDateVn(b.booking_date)}</span>
                      <span>·</span>
                      <strong>{formatTimeRange(b.start_at, b.end_at)}</strong>
                    </div>
                  </div>
                  <span className={`status-badge ${meta.cls}`}>
                    {b.display_status === 'in_use' && <span className="pulse-dot" />}
                    {meta.label}
                  </span>
                </div>

                <div className="booking-card-body">
                  <div className="booking-details tabular-nums">
                    <span>Số khách: {b.guest_count}</span>
                    <span>·</span>
                    <span>Phí: {formatVnd(b.fee_amount)}</span>
                    {b.note && (
                      <>
                        <span>·</span>
                        <span>Ghi chú: {b.note}</span>
                      </>
                    )}
                  </div>

                  {b.display_status === 'confirmed' && (
                    <div className="booking-actions">
                      {!isConfirming ? (
                        <button
                          type="button"
                          className="btn btn-secondary"
                          style={{ color: 'var(--danger-text)', borderColor: 'var(--danger-border)' }}
                          onClick={() => setConfirmCancelId(b.id)}
                        >
                          Hủy đặt lịch
                        </button>
                      ) : (
                        <div className="confirm-inline">
                          <span style={{ fontSize: '12px', color: 'var(--warn-text)' }}>
                            Chắc chắn hủy?
                          </span>
                          <button
                            type="button"
                            className="btn btn-danger"
                            disabled={isBusy}
                            onClick={() => handleCancel(b)}
                          >
                            {isBusy ? 'Đang hủy...' : 'Xác nhận hủy'}
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost"
                            disabled={isBusy}
                            onClick={() => setConfirmCancelId(null)}
                          >
                            Giữ lại
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}
