import { createContext, useCallback, useContext, useEffect, useState } from 'react'

import { getMeApi, loginApi, logoutApi } from '../api/auth'
import { getStoredToken, setStoredToken } from '../api/client'
import { useRouter } from './RouterContext'
import { useToast } from './ToastContext'

const AuthContext = createContext(null)
const APT_STORAGE_KEY = 'rp_selected_apartment_id'

function pickInitialApartment(apartments = []) {
  if (!apartments.length) return null
  try {
    const savedId = Number(localStorage.getItem(APT_STORAGE_KEY))
    if (savedId) {
      const found = apartments.find((a) => a.apartment_id === savedId)
      if (found) return found
    }
  } catch {
    // ignore storage errors
  }
  return apartments.find((a) => a.is_default) || apartments[0]
}

export function AuthProvider({ children }) {
  const { navigate } = useRouter()
  const toast = useToast()

  const [user, setUser] = useState(null)
  const [apartments, setApartments] = useState([])
  const [currentApartment, setCurrentApartment] = useState(null)
  const [loading, setLoading] = useState(true)

  const clearSession = useCallback(() => {
    setStoredToken('')
    setUser(null)
    setApartments([])
    setCurrentApartment(null)
  }, [])

  const applyProfile = useCallback((profileUser, profileApartments = []) => {
    setUser(profileUser)
    setApartments(profileApartments)
    const selected = pickInitialApartment(profileApartments)
    setCurrentApartment(selected)
    if (selected) {
      try {
        localStorage.setItem(APT_STORAGE_KEY, String(selected.apartment_id))
      } catch {
        // ignore
      }
    }
  }, [])

  // Khởi tạo phiên từ token đã lưu
  useEffect(() => {
    let active = true
    const init = async () => {
      const token = getStoredToken()
      if (!token) {
        if (active) setLoading(false)
        return
      }
      try {
        const data = await getMeApi()
        if (active) {
          applyProfile(data.user, data.apartments || [])
        }
      } catch {
        if (active) clearSession()
      } finally {
        if (active) setLoading(false)
      }
    }
    init()
    return () => {
      active = false
    }
  }, [applyProfile, clearSession])

  // Lắng nghe sự kiện 401 toàn cục để tự động đưa về /login
  useEffect(() => {
    const handleUnauthorized = () => {
      clearSession()
      toast.warning('Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.')
      navigate('/login', { replace: true })
    }
    window.addEventListener('auth:unauthorized', handleUnauthorized)
    return () => window.removeEventListener('auth:unauthorized', handleUnauthorized)
  }, [clearSession, navigate, toast])

  const login = useCallback(
    async (username, password) => {
      const data = await loginApi(username, password)
      setStoredToken(data.access_token)
      const list = data.apartments || []
      applyProfile(data.user, list)
      toast.success(`Xin chào, ${data.user.full_name}!`)
      const target = data.user.role === 'manager' ? '/manager/tickets' : '/amenities'
      navigate(target, { replace: true })
      return data
    },
    [applyProfile, navigate, toast]
  )

  const logout = useCallback(async () => {
    try {
      await logoutApi()
    } catch {
      // Bỏ qua lỗi mạng khi đăng xuất cục bộ
    } finally {
      clearSession()
      toast.info('Bạn đã đăng xuất khỏi hệ thống.')
      navigate('/login', { replace: true })
    }
  }, [clearSession, navigate, toast])

  const selectApartment = useCallback(
    (apartmentId) => {
      const found = apartments.find((a) => a.apartment_id === Number(apartmentId))
      if (!found || found.apartment_id === currentApartment?.apartment_id) return
      setCurrentApartment(found)
      try {
        localStorage.setItem(APT_STORAGE_KEY, String(found.apartment_id))
      } catch {
        // ignore
      }
      toast.info(`Đã chuyển sang căn hộ ${found.apartment_code} (Phân khu ${found.zone})`)
    },
    [apartments, currentApartment, toast]
  )

  return (
    <AuthContext.Provider
      value={{
        user,
        apartments,
        currentApartment,
        isAuthenticated: Boolean(user),
        loading,
        login,
        logout,
        selectApartment,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth phải được dùng bên trong AuthProvider')
  }
  return ctx
}
