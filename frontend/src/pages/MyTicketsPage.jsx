import { useCallback, useEffect, useState } from 'react'

import {
  cancelMyTicketApi,
  createTicketApi,
  formatDateTimeVn,
  formatFileSize,
  getTicketDetailApi,
  listMyTicketsApi,
  TICKET_CATEGORY_LABELS,
  TICKET_PRIORITY_META,
  TICKET_STATUS_META,
} from '../api/tickets'
import TicketCard from '../components/TicketCard'
import { useAuth } from '../context/AuthContext'
import { useRouter } from '../context/RouterContext'
import { useToast } from '../context/ToastContext'

const STATUS_TABS = [
  { id: 'all', label: 'Tất cả' },
  { id: 'new', label: 'Mới tạo' },
  { id: 'in_progress', label: 'Đang xử lý' },
  { id: 'done', label: 'Hoàn thành' },
  { id: 'cancelled', label: 'Đã hủy' },
]

const LOCATION_CHIPS = ['Trong căn hộ', 'Hành lang tầng', 'Sảnh thang máy', 'Hầm gửi xe']
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const ALLOWED_VIDEO_TYPES = ['video/mp4', 'video/webm']
const MAX_IMAGE_BYTES = 5 * 1024 * 1024
const MAX_VIDEO_BYTES = 20 * 1024 * 1024

function validateAttachment(file) {
  if (ALLOWED_IMAGE_TYPES.includes(file.type)) {
    if (file.size > MAX_IMAGE_BYTES) return 'Ảnh vượt quá giới hạn 5MB'
    return null
  }
  if (ALLOWED_VIDEO_TYPES.includes(file.type)) {
    if (file.size > MAX_VIDEO_BYTES) return 'Video vượt quá giới hạn 20MB'
    return null
  }
  return 'Định dạng không hỗ trợ (chỉ JPG/PNG/WEBP hoặc MP4/WEBM)'
}

export default function MyTicketsPage() {
  const { currentApartment } = useAuth()
  const { state: routeState } = useRouter()
  const toast = useToast()

  const [statusFilter, setStatusFilter] = useState('all')
  const [tickets, setTickets] = useState([])
  const [loading, setLoading] = useState(true)

  const [selectedId, setSelectedId] = useState(null)
  const [detail, setDetail] = useState(null)
  const [loadingDetail, setLoadingDetail] = useState(false)
  const [lightboxUrl, setLightboxUrl] = useState(null)

  // Hủy phiếu (UC-08)
  const [showCancelForm, setShowCancelForm] = useState(false)
  const [cancelReason, setCancelReason] = useState('')
  const [cancelling, setCancelling] = useState(false)

  // Modal tạo phiếu mới (UC-06)
  const prefill = routeState?.prefillQuestion || ''
  const [showCreate, setShowCreate] = useState(Boolean(prefill))
  const [title, setTitle] = useState(prefill ? `Hỏi đáp / Hỗ trợ: ${prefill.slice(0, 120)}` : '')
  const [category, setCategory] = useState('other')
  const [priority, setPriority] = useState('normal')
  const [location, setLocation] = useState('Trong căn hộ')
  const [description, setDescription] = useState(prefill)
  const [files, setFiles] = useState([])
  const [createError, setCreateError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const loadList = useCallback(async () => {
    setLoading(true)
    try {
      const data = await listMyTicketsApi({ status: statusFilter })
      const items = data.items || []
      setTickets(items)
      setSelectedId((prev) => (prev && items.some((i) => i.id === prev) ? prev : items[0]?.id || null))
    } catch (err) {
      toast.error(err?.message || 'Không thể tải danh sách phiếu phản ánh.')
    } finally {
      setLoading(false)
    }
  }, [statusFilter, toast])

  useEffect(() => {
    loadList()
  }, [loadList])

  const loadDetail = useCallback(async (id) => {
    if (!id) {
      setDetail(null)
      return
    }
    setLoadingDetail(true)
    setShowCancelForm(false)
    setCancelReason('')
    try {
      const data = await getTicketDetailApi(id)
      setDetail(data)
    } catch {
      setDetail(null)
    } finally {
      setLoadingDetail(false)
    }
  }, [])

  useEffect(() => {
    loadDetail(selectedId)
  }, [loadDetail, selectedId])

  const handleAddFiles = (fileList) => {
    const incoming = Array.from(fileList || []).map((file) => ({
      id: `${file.name}-${file.size}-${Math.random().toString(36).slice(2, 7)}`,
      file,
      error: validateAttachment(file),
    }))
    setFiles((prev) => [...prev, ...incoming].slice(0, 12))
  }

  const handleCreateSubmit = async (e) => {
    e.preventDefault()
    if (!currentApartment) {
      setCreateError('Tài khoản chưa gắn căn hộ hợp lệ để gửi phản ánh.')
      return
    }
    if (title.trim().length < 5) {
      setCreateError('Tiêu đề phải có ít nhất 5 ký tự.')
      return
    }
    if (!location.trim() || !description.trim()) {
      setCreateError('Vui lòng nhập đầy đủ vị trí và mô tả chi tiết.')
      return
    }
    if (files.length > 10) {
      setCreateError('Tối đa chỉ được đính kèm 10 tệp.')
      return
    }
    if (files.some((f) => f.error)) {
      setCreateError('Vui lòng gỡ các tệp báo lỗi trước khi gửi.')
      return
    }

    setSubmitting(true)
    setCreateError('')
    try {
      const fd = new FormData()
      fd.append('apartment_id', String(currentApartment.apartment_id))
      fd.append('title', title.trim())
      fd.append('category', category)
      fd.append('location', location.trim())
      fd.append('description', description.trim())
      fd.append('priority', priority)
      files.forEach((item) => fd.append('files', item.file))

      const created = await createTicketApi(fd)
      toast.success(`Đã gửi phiếu phản ánh #${created.id} thành công!`)
      setShowCreate(false)
      setTitle('')
      setDescription('')
      setFiles([])
      setStatusFilter('all')
      await loadList()
      setSelectedId(created.id)
    } catch (err) {
      setCreateError(err?.message || 'Gửi phiếu thất bại, vui lòng thử lại.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleCancelTicket = async () => {
    if (!detail) return
    setCancelling(true)
    try {
      await cancelMyTicketApi(detail.id, cancelReason)
      toast.success(`Đã hủy phiếu phản ánh #${detail.id}.`)
      setShowCancelForm(false)
      await loadList()
      await loadDetail(detail.id)
    } catch (err) {
      toast.warning(err?.message || 'Không thể hủy phiếu phản ánh.')
      if (err?.status === 409) {
        await loadList()
        await loadDetail(detail.id)
      }
    } finally {
      setCancelling(false)
    }
  }

  return (
    <section>
      <div className="page-header">
        <h1 className="page-title">Phiếu phản ánh của tôi</h1>
        <button type="button" className="btn btn-primary" onClick={() => setShowCreate(true)}>
          + Gửi phản ánh mới
        </button>
      </div>

      <div className="chip-group" style={{ marginBottom: '16px' }} role="tablist">
        {STATUS_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={statusFilter === t.id}
            className={`chip-btn ${statusFilter === t.id ? 'active' : ''}`}
            onClick={() => setStatusFilter(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="master-detail">
        <div className="master-list">
          {loading ? (
            Array.from({ length: 3 }).map((_, i) => <div key={i} className="card-skeleton" />)
          ) : tickets.length === 0 ? (
            <div className="card empty-box">
              <p style={{ marginTop: 0 }}>Bạn chưa có phiếu phản ánh nào trong mục này.</p>
              <button type="button" className="btn btn-primary" onClick={() => setShowCreate(true)}>
                Gửi phản ánh ngay
              </button>
            </div>
          ) : (
            tickets.map((t) => (
              <TicketCard
                key={t.id}
                ticket={t}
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
            <div className="empty-box">Chọn một phiếu bên trái để xem tiến độ & tệp đính kèm.</div>
          ) : (
            <div className="ticket-detail">
              <div className="ticket-detail-head">
                <div>
                  <h2 className="timeline-title">
                    #{detail.id} · {detail.title}
                  </h2>
                  <p className="timeline-meta tabular-nums">
                    Căn hộ {detail.apartment_code} ({detail.zone}) · {detail.location} · Gửi lúc{' '}
                    {formatDateTimeVn(detail.created_at)}
                  </p>
                </div>
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  <span className={`status-badge ${TICKET_PRIORITY_META[detail.priority]?.cls}`}>
                    Ưu tiên: {TICKET_PRIORITY_META[detail.priority]?.label}
                  </span>
                  <span className={`status-badge ${TICKET_STATUS_META[detail.status]?.cls}`}>
                    {TICKET_STATUS_META[detail.status]?.label}
                  </span>
                </div>
              </div>

              {detail.status !== 'cancelled' ? (
                <div className="stepper" aria-label="Tiến độ xử lý phiếu">
                  {['new', 'in_progress', 'done'].map((step, idx) => {
                    const order = { new: 0, in_progress: 1, done: 2 }
                    const active = order[detail.status] >= idx
                    return (
                      <div key={step} className={`step-item ${active ? 'done' : ''}`}>
                        <span className="step-circle">{idx + 1}</span>
                        <span>{TICKET_STATUS_META[step].label}</span>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <div className="alert-box alert-info" style={{ marginTop: '12px' }}>
                  <span>
                    Phiếu đã được hủy.
                    {detail.cancel_reason && ` Lý do: "${detail.cancel_reason}"`}
                  </span>
                </div>
              )}

              <div className="detail-section">
                <div className="detail-label" style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                  <span>
                    Nhóm sự cố: <strong>{TICKET_CATEGORY_LABELS[detail.category]}</strong>
                  </span>
                  <span>·</span>
                  <span>Mức độ:</span>
                  <span className={`priority-badge ${TICKET_PRIORITY_META[detail.priority]?.cls || 'prio-normal'}`}>
                    <span className="priority-dot" />
                    {TICKET_PRIORITY_META[detail.priority]?.label || detail.priority}
                  </span>
                </div>
                <p className="detail-desc">{detail.description}</p>
              </div>

              {detail.manager_note && (
                <div className="manager-note-box">
                  <strong>Phản hồi từ Ban Quản Lý:</strong>
                  <p style={{ margin: '4px 0 0' }}>{detail.manager_note}</p>
                </div>
              )}

              {detail.attachments?.length > 0 && (
                <div className="detail-section">
                  <div className="detail-label">
                    Tệp đính kèm ({detail.attachments.length})
                  </div>
                  <div className="media-grid">
                    {detail.attachments.map((att) =>
                      att.file_type === 'image' ? (
                        <button
                          key={att.id}
                          type="button"
                          className="media-thumb"
                          onClick={() => setLightboxUrl(att.url)}
                          title={att.file_name}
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

              {detail.status === 'new' && (
                <div className="detail-actions">
                  {!showCancelForm ? (
                    <button
                      type="button"
                      className="btn btn-secondary"
                      style={{ color: 'var(--danger-text)', borderColor: 'var(--danger-border)' }}
                      onClick={() => setShowCancelForm(true)}
                    >
                      Hủy phiếu phản ánh
                    </button>
                  ) : (
                    <div className="cancel-box">
                      <label htmlFor="ticket-cancel-reason" className="form-label">
                        Lý do hủy (tùy chọn, tối đa 250 ký tự)
                      </label>
                      <input
                        id="ticket-cancel-reason"
                        type="text"
                        maxLength={250}
                        className="form-input"
                        placeholder="Ví dụ: Đã tự khắc phục / Gửi nhầm vị trí"
                        value={cancelReason}
                        onChange={(e) => setCancelReason(e.target.value)}
                      />
                      <div style={{ display: 'flex', gap: '8px', marginTop: '10px' }}>
                        <button
                          type="button"
                          className="btn btn-danger"
                          disabled={cancelling}
                          onClick={handleCancelTicket}
                        >
                          {cancelling ? 'Đang hủy...' : 'Xác nhận hủy phiếu'}
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost"
                          disabled={cancelling}
                          onClick={() => setShowCancelForm(false)}
                        >
                          Đóng
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Modal tạo phiếu mới */}
      {showCreate && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-ticket-title"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !submitting) setShowCreate(false)
          }}
        >
          <div className="modal-card" style={{ maxWidth: '560px' }}>
            <div className="modal-header">
              <div>
                <h3 id="create-ticket-title" className="modal-title">
                  Gửi phiếu phản ánh mới
                </h3>
                <p className="modal-sub">
                  Căn hộ: {currentApartment?.apartment_code} ({currentApartment?.zone})
                </p>
              </div>
              <button
                type="button"
                className="btn btn-ghost"
                disabled={submitting}
                onClick={() => setShowCreate(false)}
              >
                ✕
              </button>
            </div>

            {createError && (
              <div className="alert-box alert-error" role="alert">
                <span>{createError}</span>
              </div>
            )}

            <form onSubmit={handleCreateSubmit}>
              <div className="form-group">
                <label htmlFor="t-title" className="form-label">
                  Tiêu đề phản ánh *
                </label>
                <input
                  id="t-title"
                  type="text"
                  maxLength={150}
                  className="form-input"
                  placeholder="Ví dụ: Đèn hành lang tầng 12 nhấp nháy"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  disabled={submitting}
                />
              </div>

              <div className="form-row-2">
                <div className="form-group">
                  <label htmlFor="t-cat" className="form-label">
                    Nhóm sự cố
                  </label>
                  <select
                    id="t-cat"
                    className="form-input"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    disabled={submitting}
                  >
                    {Object.entries(TICKET_CATEGORY_LABELS).map(([k, label]) => (
                      <option key={k} value={k}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <span className="form-label" id="t-prio-label">
                    Mức độ ưu tiên
                  </span>
                  <div className="priority-picker" role="radiogroup" aria-labelledby="t-prio-label">
                    {Object.entries(TICKET_PRIORITY_META).map(([k, m]) => (
                      <button
                        key={k}
                        type="button"
                        role="radio"
                        aria-checked={priority === k}
                        disabled={submitting}
                        className={`priority-option ${m.cls} ${priority === k ? 'active' : ''}`}
                        onClick={() => setPriority(k)}
                      >
                        <span className="priority-dot" />
                        <span>{m.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="t-loc" className="form-label">
                  Vị trí cụ thể *
                </label>
                <div className="chip-group" style={{ marginBottom: '6px' }}>
                  {LOCATION_CHIPS.map((loc) => (
                    <button
                      key={loc}
                      type="button"
                      className={`suggestion-chip ${location === loc ? 'active' : ''}`}
                      onClick={() => setLocation(loc)}
                    >
                      {loc}
                    </button>
                  ))}
                </div>
                <input
                  id="t-loc"
                  type="text"
                  className="form-input"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  disabled={submitting}
                />
              </div>

              <div className="form-group">
                <label htmlFor="t-desc" className="form-label">
                  Mô tả chi tiết *
                </label>
                <textarea
                  id="t-desc"
                  rows={3}
                  className="form-input"
                  placeholder="Mô tả rõ tình trạng để tổ kỹ thuật xử lý nhanh nhất..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  disabled={submitting}
                />
              </div>

              <div className="form-group">
                <label className="form-label">
                  Đính kèm ảnh/video ({files.length}/10 tệp — Ảnh ≤ 5MB, Video ≤ 20MB)
                </label>
                <label className="dropzone">
                  <input
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp,video/mp4,video/webm"
                    style={{ display: 'none' }}
                    onChange={(e) => {
                      handleAddFiles(e.target.files)
                      e.target.value = ''
                    }}
                    disabled={submitting}
                  />
                  <span>Bấm để chọn ảnh hoặc video minh chứng (0–10 tệp)</span>
                </label>

                {files.length > 0 && (
                  <ul className="file-list">
                    {files.map((item) => (
                      <li key={item.id} className={`file-item ${item.error ? 'file-error' : ''}`}>
                        <div>
                          <div className="file-name">{item.file.name}</div>
                          <div className="file-meta tabular-nums">
                            {formatFileSize(item.file.size)}
                            {item.error && ` · ${item.error}`}
                          </div>
                        </div>
                        <button
                          type="button"
                          className="btn btn-ghost"
                          onClick={() => setFiles((prev) => prev.filter((f) => f.id !== item.id))}
                        >
                          ✕
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={submitting}
                  onClick={() => setShowCreate(false)}
                >
                  Đóng
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Đang gửi phiếu...' : 'Gửi phiếu phản ánh'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {lightboxUrl && (
        <div className="modal-backdrop" onClick={() => setLightboxUrl(null)}>
          <img src={lightboxUrl} alt="Xem ảnh đính kèm" className="lightbox-img" />
        </div>
      )}
    </section>
  )
}
