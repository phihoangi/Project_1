import { apiRequest, getStoredToken } from './client'

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '')

// Cache tệp gốc trong phiên để mở đối chiếu các điều khoản cùng tài liệu tức thì
const _rawFileCache = new Map()

export function askRegulationsApi(question) {
  return apiRequest('/api/ai/ask', {
    method: 'POST',
    body: { question },
  })
}

export function reloadRegulationsApi() {
  return apiRequest('/api/manager/regulations/reload', {
    method: 'POST',
  })
}

export function getRegulationClauseApi(code) {
  return apiRequest(`/api/ai/regulations/clause/${encodeURIComponent(code)}`)
}

export async function fetchRawRegulationArrayBufferApi(filename) {
  if (_rawFileCache.has(filename)) {
    return _rawFileCache.get(filename).slice(0)
  }
  const token = getStoredToken()
  const res = await fetch(`${API_BASE}/api/ai/regulations/raw/${encodeURIComponent(filename)}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  })
  if (!res.ok) {
    throw new Error('Không thể tải nội dung tệp tài liệu gốc.')
  }
  const buffer = await res.arrayBuffer()
  _rawFileCache.set(filename, buffer)
  return buffer.slice(0)
}

export async function openRawRegulationFileApi(filename) {
  const buffer = await fetchRawRegulationArrayBufferApi(filename)
  const isPdf = filename.toLowerCase().endsWith('.pdf')
  const mime = isPdf
    ? 'application/pdf'
    : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  const blob = new Blob([buffer], { type: mime })
  const blobUrl = URL.createObjectURL(blob)

  if (isPdf) {
    window.open(blobUrl, '_blank', 'noopener,noreferrer')
  } else {
    const a = document.createElement('a')
    a.href = blobUrl
    a.download = filename
    document.body.appendChild(a)
    a.click()
    a.remove()
  }
  setTimeout(() => URL.revokeObjectURL(blobUrl), 60000)
}
