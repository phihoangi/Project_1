import { getNext7Days } from '../utils/format'

export default function DayTimeline({
  amenity,
  selectedDate,
  onSelectDate,
  slotsData,
  loading,
  canBook,
  onSelectSlot,
}) {
  const days = getNext7Days()

  return (
    <div className="timeline-panel">
      <div className="timeline-header">
        <div>
          <h2 className="timeline-title">{amenity.name}</h2>
          <p className="timeline-meta tabular-nums">
            Giờ mở cửa: {amenity.open_time} – {amenity.close_time} · Tối đa {amenity.max_guests}{' '}
            người · {amenity.zone === 'ALL' ? 'Toàn khu đô thị' : `Phân khu ${amenity.zone}`}
          </p>
        </div>
        {!amenity.requires_booking && (
          <span className="status-badge badge-warn">Mở tự do — Không cần đặt chỗ</span>
        )}
      </div>

      {amenity.description && <p className="timeline-desc">{amenity.description}</p>}

      {!amenity.requires_booking ? (
        <div className="alert-box alert-info" style={{ marginBottom: 0 }}>
          <span>
            Tiện ích này mở cửa tự do cho cư dân có thẻ cư dân hợp lệ trong khung giờ{' '}
            <strong className="tabular-nums">
              {amenity.open_time} – {amenity.close_time}
            </strong>
            , không cần đặt lịch trước.
          </span>
        </div>
      ) : (
        <>
          <div className="day-strip" role="tablist" aria-label="Chọn ngày xem lịch trống">
            {days.map((d) => {
              const active = d.iso === selectedDate
              return (
                <button
                  key={d.iso}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  className={`day-chip ${active ? 'active' : ''}`}
                  onClick={() => onSelectDate(d.iso)}
                >
                  <span className="day-chip-label">{d.label}</span>
                  <span className="day-chip-date tabular-nums">{d.shortDate}</span>
                </button>
              )
            })}
          </div>

          <div className="slot-legend" aria-label="Chú thích trạng thái khung giờ">
            <span className="legend-item">
              <span className="legend-swatch swatch-available" /> Còn trống (bấm để đặt)
            </span>
            <span className="legend-item">
              <span className="legend-swatch swatch-booked" /> Đã có người đặt
            </span>
            <span className="legend-item">
              <span className="legend-swatch swatch-past" /> Đã qua giờ
            </span>
          </div>

          {loading ? (
            <div className="slot-grid">
              {Array.from({ length: 12 }).map((_, i) => (
                <div key={i} className="slot-skeleton" />
              ))}
            </div>
          ) : !slotsData?.slots?.length ? (
            <div className="empty-box">Không có khung giờ nào cho ngày đã chọn.</div>
          ) : (
            <div className="slot-grid">
              {slotsData.slots.map((slot) => {
                const isAvailable = slot.status === 'available'
                const isBooked = slot.status === 'booked'
                const isPast = slot.status === 'past'
                const clickable = isAvailable && canBook

                return (
                  <button
                    key={slot.start_time}
                    type="button"
                    className={`slot-cell slot-${slot.status}`}
                    disabled={!clickable}
                    onClick={() => clickable && onSelectSlot(slot)}
                    title={
                      isBooked
                        ? 'Đã có cư dân đặt khung giờ này'
                        : isPast
                          ? 'Khung giờ đã qua'
                          : !canBook
                            ? 'Chỉ tài khoản Cư dân có căn hộ mới đặt lịch'
                            : `Đặt bắt đầu lúc ${slot.start_time}`
                    }
                  >
                    <span className="slot-time tabular-nums">
                      {slot.start_time} – {slot.end_time}
                    </span>
                    <span className="slot-state">
                      {isAvailable && (canBook ? '✓ Trống' : 'Trống')}
                      {isBooked && '🔒 Đã đặt'}
                      {isPast && 'Đã qua'}
                    </span>
                  </button>
                )
              })}
            </div>
          )}
        </>
      )}
    </div>
  )
}
