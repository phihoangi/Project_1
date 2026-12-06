import { apiRequest } from './client'

export const TICKET_CATEGORY_LABELS = {
  electric: 'Điện',
  water: 'Nước',
  elevator: 'Thang máy',
  sanitation: 'Vệ sinh',
  security: 'An ninh',
  other: 'Khác',
}

export const TICKET_STATUS_META = {
  new: { label: 'Mới tạo', cls: 'badge-warn' },
  in_progress: { label: 'Đang xử lý', cls: 'badge-info' },
  done: { label: 'Hoàn thành', cls: 'badge-ok' },
  cancelled: { label: 'Đã hủy', cls: 'badge-neutral' },
}

export const TICKET_PRIORITY_META = {
  low: { label: 'Thấp', cls: 'prio-low' },
  normal: { label: 'Bình thường', cls: 'prio-normal' },
  high: { label: 'Cao', cls: 'prio-high' },
  urgent: { label: 'Khẩn cấp', cls: 'prio-urgent' },
}

export function formatFileSize(bytes) {
  if (!bytes) return '0 B'
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export function formatDateTimeVn(isoStr) {
  if (!isoStr) return ''
  const [datePart, timePart = ''] = isoStr.split('T')
  const [y, m, d] = datePart.split('-')
  return `${timePart.slice(0, 5)} · ${d}/${m}/${y}`
}

export function createTicketApi(formData) {
  return apiRequest('/api/tickets', {
    method: 'POST',
    body: formData,
  })
}

export function listMyTicketsApi({ status } = {}) {
  const params = new URLSearchParams()
  if (status && status !== 'all') params.set('status', status)
  const qs = params.toString()
  return apiRequest(`/api/tickets/me${qs ? `?${qs}` : ''}`)
}

export function getTicketDetailApi(ticketId) {
  return apiRequest(`/api/tickets/${ticketId}`)
}

export function cancelMyTicketApi(ticketId, cancelReason) {
  return apiRequest(`/api/tickets/${ticketId}/cancel`, {
    method: 'PATCH',
    body: { cancel_reason: cancelReason?.trim() || null },
  })
}

export function listManagerTicketsApi({ status, category, zone, keyword } = {}) {
  const params = new URLSearchParams()
  if (status && status !== 'all') params.set('status', status)
  if (category && category !== 'all') params.set('category', category)
  if (zone && zone !== 'all') params.set('zone', zone)
  if (keyword && keyword.trim()) params.set('keyword', keyword.trim())
  const qs = params.toString()
  return apiRequest(`/api/manager/tickets${qs ? `?${qs}` : ''}`)
}

export function updateTicketStatusApi(ticketId, payload) {
  return apiRequest(`/api/manager/tickets/${ticketId}/status`, {
    method: 'PATCH',
    body: payload,
  })
}
