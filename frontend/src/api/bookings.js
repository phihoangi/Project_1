import { apiRequest } from './client'

export function createBookingApi(payload) {
  return apiRequest('/api/bookings', {
    method: 'POST',
    body: payload,
  })
}

export function listMyBookingsApi({ status, apartmentId } = {}) {
  const params = new URLSearchParams()
  if (status) params.set('status', status)
  if (apartmentId) params.set('apartment_id', String(apartmentId))
  const qs = params.toString()
  return apiRequest(`/api/bookings/me${qs ? `?${qs}` : ''}`)
}

export function cancelBookingApi(bookingId) {
  return apiRequest(`/api/bookings/${bookingId}/cancel`, {
    method: 'PATCH',
  })
}
