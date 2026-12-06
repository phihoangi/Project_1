import { apiRequest } from './client'

export function listAmenitiesApi({ zone, category, keyword } = {}) {
  const params = new URLSearchParams()
  if (zone) params.set('zone', zone)
  if (category && category !== 'all') params.set('category', category)
  if (keyword && keyword.trim()) params.set('keyword', keyword.trim())
  const qs = params.toString()
  return apiRequest(`/api/amenities${qs ? `?${qs}` : ''}`)
}

export function getAmenitySlotsApi(amenityId, dateStr) {
  const params = new URLSearchParams({ date: dateStr })
  return apiRequest(`/api/amenities/${amenityId}/slots?${params.toString()}`)
}
