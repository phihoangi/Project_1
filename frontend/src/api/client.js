/**
 * HTTP Client thống nhất cho Frontend React SPA.
 * - Tự động đính kèm JWT Bearer Token từ localStorage.
 * - Chuẩn hóa lỗi Backend `{"error": {"code", "message", "details"}}` thành `ApiError`.
 * - Phát sự kiện `auth:unauthorized` khi nhận HTTP 401 ở các endpoint cần đăng nhập.
 */

export const TOKEN_STORAGE_KEY = 'rp_access_token'
const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '')

export class ApiError extends Error {
  constructor(status, code, message, details = {}) {
    super(message || 'Đã xảy ra lỗi không xác định.')
    this.name = 'ApiError'
    this.status = status
    this.code = code || `HTTP_${status}`
    this.details = details
  }
}

export function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY) || ''
  } catch {
    return ''
  }
}

export function setStoredToken(token) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token)
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY)
    }
  } catch {
    // Bỏ qua lỗi quota / private mode
  }
}

export async function apiRequest(path, options = {}) {
  const {
    method = 'GET',
    body,
    headers = {},
    auth = true,
    skipUnauthorizedEvent = false,
  } = options

  const finalHeaders = { ...headers }
  let payload = body

  if (body !== undefined && !(body instanceof FormData)) {
    finalHeaders['Content-Type'] = 'application/json'
    payload = JSON.stringify(body)
  }

  if (auth) {
    const token = getStoredToken()
    if (token) {
      finalHeaders.Authorization = `Bearer ${token}`
    }
  }

  let response
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers: finalHeaders,
      body: payload,
    })
  } catch {
    throw new ApiError(
      0,
      'NETWORK_ERROR',
      'Không thể kết nối máy chủ. Vui lòng kiểm tra Backend (uvicorn) đã chạy chưa.'
    )
  }

  let data = null
  const contentType = response.headers.get('content-type') || ''
  if (contentType.includes('application/json')) {
    try {
      data = await response.json()
    } catch {
      data = null
    }
  }

  if (!response.ok) {
    const errObj = data?.error || {}
    const apiErr = new ApiError(
      response.status,
      errObj.code || `HTTP_${response.status}`,
      errObj.message || data?.detail || `Yêu cầu thất bại (HTTP ${response.status}).`,
      errObj.details || {}
    )

    if (response.status === 401 && !skipUnauthorizedEvent) {
      window.dispatchEvent(new CustomEvent('auth:unauthorized', { detail: apiErr }))
    }
    throw apiErr
  }

  return data
}
