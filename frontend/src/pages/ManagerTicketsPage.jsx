import { useCallback, useEffect, useMemo, useState } from 'react'

import {
  formatDateTimeVn,
  getTicketDetailApi,
  listManagerTicketsApi,
  TICKET_CATEGORY_LABELS,
  TICKET_PRIORITY_META,
  TICKET_STATUS_META,
  updateTicketStatusApi,
} from '../api/tickets'
import TicketCard from '../components/TicketCard'
import { useToast } from '../context/ToastContext'

const ZONES = ['all', 'Sapphire 1', 'Sapphire 2', 'Ngọc Trai', 'The Zenpark', 'The Pavilion']

const QUICK_NOTES = [
  'Đã tiếp nhận và phân công tổ kỹ thuật xuống kiểm tra.',
  'Đang chờ vật tư thay thế, dự kiến hoàn thành trong ngày.',
  'Đã khắc phục hoàn tất, mời cư dân kiểm tra lại.',
]

export default function ManagerTicketsPage() {
  const toast = useToast()

  const [statusFilter, setStatusFilter] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [zoneFilter, setZoneFilter] = useState('all')
  const [keyword, setKeyword] = useState('')
  const [debouncedKeyword, setDebouncedKeyword] = useState('')

  const [summary, setSummary] = useState({ new: 0, in_progress: 0, done: 0, cancelled: 0 })
  const [tickets, setTickets] = useState([])
  const [loading, setLoading] = useState(true)

  const [selectedId, setSelectedId] = useState(null)
  const [detail, setDetail] = useState(null)
  const [loadingDetail, setLoadingDetail] = useState(false)
  const [lightboxUrl, setLightboxUrl] = useState(null)

  const [editPriority, setEditPriority] = useState('normal')
  const [managerNote, setManagerNote] = useState('')
  const [updating, setUpdating] = useState(false)

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedKeyword(keyword), 300)
    return () => window.clearTimeout(timer)
  }, [keyword])

  const loadList = useCallback(async () => {
    setLoading(true)
    try {
      const data = await listManagerTicketsApi({
        status: statusFilter,
        category: categoryFilter,
        zone: zoneFilter,
        keyword: debouncedKeyword,
      })
      setSummary(data.summary || { new: 0, in_progress: 0, done: 0, cancelled: 0 })
      const items = data.items || []
      setTickets(items)
      setSelectedId((prev) => (prev && items.some((i) => i.id === prev) ? prev : items[0]?.id || null))
    } catch (err) {
      toast.error(err?.message || 'Không thể tải danh sách phiếu phản ánh.')
    } finally {
      setLoading(false)
    }
  }, [categoryFilter, debouncedKeyword, statusFilter, toast, zoneFilter])

  useEffect(() => {
    loadList()
  }, [loadList])

  const loadDetail = useCallback(async (id) => {
    if (!id) {
      setDetail(null)
      return
    }
    setLoadingDetail(true)
    try {
      const data = await getTicketDetailApi(id)
      setDetail(data)
      setEditPriority(data.priority)
      setManagerNote(data.manager_note || '')
    } catch {
      setDetail(null)
    } finally {
      setLoadingDetail(false)
    }
  }, [])

  useEffect(() => {
    loadDetail(selectedId)
  }, [loadDetail, selectedId])

  // Ghim phiếu urgent/high chưa xử lý xong lên đầu danh sách
  const sortedTickets = useMemo(() => {
    const prioOrder = { urgent: 0, high: 1, normal: 2, low: 3 }
    return [...tickets].sort((a, b) => {
      const aActive = a.status === 'new' || a.status === 'in_progress' ? 0 : 1
      const bActive = b.status === 'new' || b.status === 'in_progress' ? 0 : 1
      if (aActive !== bActive) return aActive - bActive
      if (aActive === 0) {
        const pDiff = (prioOrder[a.priority] ?? 9) - (prioOrder[b.priority] ?? 9)
        if (pDiff !== 0) return pDiff
      }
      return b.id - a.id
    })
  }, [tickets])

  const handleTransition = async (nextStatus) => {
    if (!detail) return
    setUpdating(true)
    try {
      const updated = await updateTicketStatusApi(detail.id, {
        status: nextStatus,
        priority: editPriority,
        manager_note: managerNote.trim() || null,
      })
      toast.success(
        nextStatus === 'in_progress'
          ? `Đã tiếp nhận xử lý phiếu #${updated.id}.`
          : `Đã đánh dấu hoàn thành phiếu #${updated.id}.`
      )
      setDetail(updated)
      await loadList()
    } catch (err) {
      toast.warning(err?.message || 'Cập nhật trạng thái thất bại.')
      if (err?.status === 409) {
        await loadList()
        await loadDetail(detail.id)
      }
    } finally {
      setUpdating(false)
    }
  }

  const kpiCards = [
    { id: 'new', label: 'Mới tạo', count: summary.new, cls: 'kpi-warn' },
    { id: 'in_progress', label: 'Đang xử lý', count: summary.in_progress, cls: 'kpi-info' },
    { id: 'done', label: 'Hoàn thành', count: summary.done, cls: 'kpi-ok' },
    { id: 'cancelled', label: 'Đã hủy', count: summary.cancelled, cls: 'kpi-neutral' },
  ]

  return (
    <section>
      <div className="page-header">
        <h1 className="page-title">Bảng điều phối phiếu phản ánh</h1>
        {statusFilter !== 'all' && (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setStatusFilter('all')}
          >
            Xem tất cả trạng thái
          </button>
        )}
      </div>

      <div className="kpi-grid">
        {kpiCards.map((k) => (
          <button
            key={k.id}
            type="button"
            className={`kpi-card ${k.cls} ${statusFilter === k.id ? 'active' : ''}`}
            onClick={() => setStatusFilter((prev) => (prev === k.id ? 'all' : k.id))}
          >
            <div className="kpi-head">
              <span className="kpi-label">{k.label}</span>
              <span className="kpi-dot" aria-hidden="true" />
            </div>
            <strong className="kpi-count tabular-nums">{k.count}</strong>
          </button>
        ))}
      </div>

      <div className="filter-bar">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          <select
            className="form-input"
            style={{ width: 'auto', padding: '7px 12px', fontSize: '13px' }}
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Lọc theo nhóm sự cố"
          >
            <option value="all">Tất cả nhóm sự cố</option>
            {Object.entries(TICKET_CATEGORY_LABELS).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>

          <select
            className="form-input"
            style={{ width: 'auto', padding: '7px 12px', fontSize: '13px' }}
            value={zoneFilter}
            onChange={(e) => setZoneFilter(e.target.value)}
            aria-label="Lọc theo phân khu"
          >
            {ZONES.map((z) => (
              <option key={z} value={z}>
                {z === 'all' ? 'Tất cả phân khu' : z}
              </option>
            ))}
          </select>
        </div>

        <input
          type="search"
          className="form-input filter-search"
          placeholder="Tìm mã căn hộ, tiêu đề, vị trí..."
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
        />
      </div>

      <div className="master-detail">
        <div className="master-list">
          {loading ? (
            Array.from({ length: 4 }).map((_, i) => <div key={i} className="card-skeleton" />)
          ) : sortedTickets.length === 0 ? (
            <div className="card empty-box">Không có phiếu phản ánh nào khớp bộ lọc.</div>
          ) : (
            sortedTickets.map((t) => (
              <TicketCard
                key={t.id}
                ticket={t}
                showResident
                active={selectedId === t.id}
                onClick={() => setSelectedId(t.id)}
              />
            ))
          )}
        </div>

        <div className="detail-pane card">
          {loadingDetail ? (
            <div className="empty-box">Đang tải chi tiết phiếu...</div>
          ) : !detail ? (
            <div className="empty-box">Chọn một phiếu bên trái để tiếp nhận hoặc cập nhật xử lý.</div>
          ) : (
            <div className="ticket-detail">
              <div className="ticket-detail-head">
                <div>
                  <h2 className="timeline-title">
                    #{detail.id} · {detail.title}
                  </h2>
                  <p className="timeline-meta tabular-nums">
                    Cư dân: <strong>{detail.resident_name}</strong> · Căn hộ {detail.apartment_code}{' '}
                    ({detail.zone}) · {detail.location} · {formatDateTimeVn(detail.created_at)}
                  </p>
                </div>
                <span className={`status-badge ${TICKET_STATUS_META[detail.status]?.cls}`}>
                  {TICKET_STATUS_META[detail.status]?.label}
                </span>
              </div>

              <div className="detail-section">
                <div className="detail-label" style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                  <span>
                    Nhóm: <strong>{TICKET_CATEGORY_LABELS[detail.category]}</strong>
                  </span>
                  <span>·</span>
                  <span>Ưu tiên hiện tại:</span>
                  <span className={`priority-badge ${TICKET_PRIORITY_META[detail.priority]?.cls || 'prio-normal'}`}>
                    <span className="priority-dot" />
                    {TICKET_PRIORITY_META[detail.priority]?.label || detail.priority}
                  </span>
                </div>
                <p className="detail-desc">{detail.description}</p>
              </div>

              {detail.attachments?.length > 0 && (
                <div className="detail-section">
                  <div className="detail-label">Tệp minh chứng ({detail.attachments.length})</div>
                  <div className="media-grid">
                    {detail.attachments.map((att) =>
                      att.file_type === 'image' ? (
                        <button
                          key={att.id}
                          type="button"
                          className="media-thumb"
                          onClick={() => setLightboxUrl(att.url)}
                        >
                          <img src={att.url} alt={att.file_name} />
                        </button>
                      ) : (
                        <video key={att.id} className="media-video" controls src={att.url} />
                      )
                    )}
                  </div>
                </div>
              )}

              {detail.status === 'new' || detail.status === 'in_progress' ? (
                <div className="manager-action-panel">
                  <div className="form-group">
                    <span className="form-label" id="m-prio-label">
                      Điều chỉnh mức độ ưu tiên
                    </span>
                    <div className="priority-picker" role="radiogroup" aria-labelledby="m-prio-label">
                      {Object.entries(TICKET_PRIORITY_META).map(([k, m]) => (
                        <button
                          key={k}
                          type="button"
                          role="radio"
                          aria-checked={editPriority === k}
                          disabled={updating}
                          className={`priority-option ${m.cls} ${editPriority === k ? 'active' : ''}`}
                          onClick={() => setEditPriority(k)}
                        >
                          <span className="priority-dot" />
                          <span>{m.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="form-group">
                    <label htmlFor="m-note" className="form-label">
                      Ghi chú xử lý của Ban Quản Lý
                    </label>
                    <div className="chip-group" style={{ marginBottom: '6px' }}>
                      {QUICK_NOTES.map((qn) => (
                        <button
                          key={qn}
                          type="button"
                          className="suggestion-chip"
                          onClick={() => setManagerNote(qn)}
                          disabled={updating}
                        >
                          {qn}
                        </button>
                      ))}
                    </div>
                    <textarea
                      id="m-note"
                      rows={3}
                      maxLength={1000}
                      className="form-input"
                      placeholder="Nhập ghi chú phản hồi cho cư dân..."
                      value={managerNote}
                      onChange={(e) => setManagerNote(e.target.value)}
                      disabled={updating}
                    />
                  </div>

                  <div>
                    {detail.status === 'new' ? (
                      <button
                        type="button"
                        className="btn btn-primary"
                        disabled={updating}
                        onClick={() => handleTransition('in_progress')}
                      >
                        {updating ? 'Đang cập nhật...' : 'Tiếp nhận xử lý →'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-primary"
                        style={{ background: 'var(--ok-border)' }}
                        disabled={updating}
                        onClick={() => handleTransition('done')}
                      >
                        {updating ? 'Đang cập nhật...' : '✓ Hoàn thành xử lý'}
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="alert-box alert-info" style={{ marginTop: '14px' }}>
                  <span>
                    Phiếu đã ở trạng thái kết thúc ({TICKET_STATUS_META[detail.status]?.label}).
                    {detail.manager_note && ` Ghi chú BQL: "${detail.manager_note}"`}
                    {detail.cancel_reason && ` Lý do hủy: "${detail.cancel_reason}"`}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {lightboxUrl && (
        <div className="modal-backdrop" onClick={() => setLightboxUrl(null)}>
          <img src={lightboxUrl} alt="Xem ảnh minh chứng" className="lightbox-img" />
        </div>
      )}
    </section>
  )
}
