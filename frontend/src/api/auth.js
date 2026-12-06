import { apiRequest } from './client'

export function loginApi(username, password) {
  return apiRequest('/api/auth/login', {
    method: 'POST',
    body: { username, password },
    auth: false,
    skipUnauthorizedEvent: true,
  })
}

export function getMeApi() {
  return apiRequest('/api/auth/me', {
    method: 'GET',
    auth: true,
  })
}

export function logoutApi() {
  return apiRequest('/api/auth/logout', {
    method: 'POST',
    auth: true,
    skipUnauthorizedEvent: true,
  })
}
