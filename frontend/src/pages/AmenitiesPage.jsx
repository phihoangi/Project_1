import { useCallback, useEffect, useState } from 'react'

import { getAmenitySlotsApi, listAmenitiesApi } from '../api/amenities'
import BookingModal from '../components/BookingModal'
import DayTimeline from '../components/DayTimeline'
import { useAuth } from '../context/AuthContext'
import { useRouter } from '../context/RouterContext'
import { CATEGORY_LABELS, formatVnd, getNext7Days } from '../utils/format'
import MyBookingsPage from './MyBookingsPage'

const CATEGORIES = ['all', 'sports', 'bbq', 'pool', 'gym', 'lake']

export default function AmenitiesPage({ initialTab = 'explore' }) {
  const { user, currentApartment } = useAuth()
  const { navigate } = useRouter()

  const [activeTab, setActiveTab] = useState(initialTab)
  useEffect(() => {
    setActiveTab(initialTab)
  }, [initialTab])

  const [category, setCategory] = useState('all')
  const [keyword, setKeyword] = useState('')
  const [debouncedKeyword, setDebouncedKeyword] = useState('')

  const [amenities, setAmenities] = useState([])
  const [loadingList, setLoadingList] = useState(true)
  const [selectedAmenity, setSelectedAmenity] = useState(null)

  const [selectedDate, setSelectedDate] = useState(() => getNext7Days()[0].iso)
  const [slotsData, setSlotsData] = useState(null)
  const [loadingSlots, setLoadingSlots] = useState(false)
  const [modalSlot, setModalSlot] = useState(null)

  // Debounce tìm kiếm 300ms
  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedKeyword(keyword), 300)
    return () => window.clearTimeout(timer)
  }, [keyword])

  // Tải danh sách tiện ích theo phân khu của căn hộ hiện tại
  useEffect(() => {
    let active = true
    const load = async () => {
      setLoadingList(true)
      try {
        const zoneParam = user?.role === 'resident' ? currentApartment?.zone : undefined
        const data = await listAmenitiesApi({
          zone: zoneParam,
          category,
          keyword: debouncedKeyword,
        })
        if (!active) return
        const items = data.items || []
        setAmenities(items)
        setSelectedAmenity((prev) => {
          if (prev && items.some((item) => item.id === prev.id)) {
            return items.find((item) => item.id === prev.id)
          }
          return items[0] || null
        })
      } catch {
        if (active) {
          setAmenities([])
          setSelectedAmenity(null)
        }
      } finally {
        if (active) setLoadingList(false)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [category, currentApartment?.zone, debouncedKeyword, user?.role])

  const fetchSlots = useCallback(async () => {
    if (!selectedAmenity || !selectedAmenity.requires_booking) {
      setSlotsData(null)
      return null
    }
    setLoadingSlots(true)
    try {
      const data = await getAmenitySlotsApi(selectedAmenity.id, selectedDate)
      setSlotsData(data)
      return data
    } catch {
      setSlotsData(null)
      return null
    } finally {
      setLoadingSlots(false)
    }
  }, [selectedAmenity, selectedDate])

  useEffect(() => {
    fetchSlots()
  }, [fetchSlots])

  const canBook = user?.role === 'resident' && Boolean(currentApartment)

  return (
    <section>
      <div className="page-header">
        <h1 className="page-title">
          {activeTab === 'bookings' ? 'Lịch đặt tiện ích của tôi' : 'Tra cứu & Đặt tiện ích'}
        </h1>

        {user?.role === 'resident' && (
          <div className="segmented-tabs" role="tablist" aria-label="Chuyển mục Tiện ích và Lịch đặt">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'explore'}
              className={`segmented-tab ${activeTab === 'explore' ? 'active' : ''}`}
              onClick={() => {
                setActiveTab('explore')
                navigate('/amenities', { replace: true })
              }}
            >
              Đặt tiện ích
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'bookings'}
              className={`segmented-tab ${activeTab === 'bookings' ? 'active' : ''}`}
              onClick={() => {
                setActiveTab('bookings')
                navigate('/my-bookings', { replace: true })
              }}
            >
              Lịch đặt của tôi
            </button>
          </div>
        )}
      </div>

      {activeTab === 'bookings' && user?.role === 'resident' ? (
        <MyBookingsPage
          embedded
          onGoBook={() => {
            setActiveTab('explore')
            navigate('/amenities', { replace: true })
          }}
        />
      ) : (
        <>
          <div className="filter-bar">
        <div className="chip-group" role="group" aria-label="Lọc theo nhóm tiện ích">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`chip-btn ${category === cat ? 'active' : ''}`}
              onClick={() => setCategory(cat)}
            >
              {CATEGORY_LABELS[cat]}
            </button>
          ))}
        </div>

        <input
          type="search"
          className="form-input filter-search"
          placeholder="Tìm sân cầu lông, BBQ, bể bơi..."
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
        />
      </div>

      <div className="master-detail">
        <div className="master-list">
          {loadingList ? (
            Array.from({ length: 4 }).map((_, i) => <div key={i} className="card-skeleton" />)
          ) : amenities.length === 0 ? (
            <div className="card empty-box">
              <p style={{ marginTop: 0 }}>Không tìm thấy tiện ích phù hợp bộ lọc.</p>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setCategory('all')
                  setKeyword('')
                }}
              >
                Xóa bộ lọc
              </button>
            </div>
          ) : (
            amenities.map((item) => {
              const active = selectedAmenity?.id === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`amenity-card ${active ? 'active' : ''}`}
                  onClick={() => setSelectedAmenity(item)}
                >
                  <div className="amenity-card-top">
                    <span className="amenity-name">{item.name}</span>
                    <span className="status-badge badge-neutral">
                      {CATEGORY_LABELS[item.category] || item.category}
                    </span>
                  </div>
                  <div className="amenity-card-meta tabular-nums">
                    <span>{item.zone === 'ALL' ? 'Toàn khu' : item.zone}</span>
                    <span>·</span>
                    <span>
                      {item.open_time}–{item.close_time}
                    </span>
                    <span>·</span>
                    <span>
                      {item.flat_fee > 0
                        ? `${formatVnd(item.flat_fee)}/lượt`
                        : item.evening_fee_per_hour > 0
                          ? `Tối ${formatVnd(item.evening_fee_per_hour)}/h`
                          : 'Miễn phí'}
                    </span>
                  </div>
                  {!item.requires_booking && (
                    <span className="status-badge badge-warn" style={{ marginTop: '6px' }}>
                      Mở tự do
                    </span>
                  )}
                </button>
              )
            })
          )}
        </div>

        <div className="detail-pane card">
          {selectedAmenity ? (
            <DayTimeline
              amenity={selectedAmenity}
              selectedDate={selectedDate}
              onSelectDate={setSelectedDate}
              slotsData={slotsData}
              loading={loadingSlots}
              canBook={canBook}
              onSelectSlot={(slot) => setModalSlot(slot)}
            />
          ) : (
            <div className="empty-box">Chọn một tiện ích bên trái để xem khung giờ trống.</div>
          )}
        </div>
      </div>

      {modalSlot && selectedAmenity && (
        <BookingModal
          amenity={selectedAmenity}
          apartment={currentApartment}
          bookingDate={selectedDate}
          initialSlot={modalSlot}
          slots={slotsData?.slots || []}
          onClose={() => setModalSlot(null)}
          onRefreshSlots={fetchSlots}
          onSuccess={() => {
            setModalSlot(null)
            setActiveTab('bookings')
            navigate('/my-bookings')
          }}
        />
      )}
        </>
      )}
    </section>
  )
}
