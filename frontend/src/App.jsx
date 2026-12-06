import { useEffect } from 'react'

import ChatWidget from './components/ChatWidget'
import Navbar from './components/Navbar'
import { AuthProvider, useAuth } from './context/AuthContext'
import { RouterProvider, useRouter } from './context/RouterContext'
import { ToastProvider } from './context/ToastContext'
import AmenitiesPage from './pages/AmenitiesPage'
import LoginPage from './pages/LoginPage'
import ManagerTicketsPage from './pages/ManagerTicketsPage'
import MyTicketsPage from './pages/MyTicketsPage'
import RegulationsChatPage from './pages/RegulationsChatPage'

function AppRoutes() {
  const { user, isAuthenticated, loading } = useAuth()
  const { pathname, navigate } = useRouter()

  const defaultPath = user?.role === 'manager' ? '/manager/tickets' : '/amenities'

  useEffect(() => {
    if (loading) return

    if (!isAuthenticated && pathname !== '/login') {
      navigate('/login', { replace: true })
      return
    }
    if (isAuthenticated && (pathname === '/' || pathname === '/login')) {
      navigate(defaultPath, { replace: true })
      return
    }
    if (isAuthenticated && pathname === '/manager/tickets' && user?.role !== 'manager') {
      navigate('/amenities', { replace: true })
      return
    }
    if (
      isAuthenticated &&
      (pathname === '/my-bookings' || pathname === '/my-tickets') &&
      user?.role !== 'resident'
    ) {
      navigate('/manager/tickets', { replace: true })
    }
  }, [defaultPath, isAuthenticated, loading, navigate, pathname, user?.role])

  if (loading) {
    return <div className="skeleton-screen">Đang tải phiên đăng nhập...</div>
  }

  if (!isAuthenticated) {
    return <LoginPage />
  }

  let content = null
  if (pathname === '/amenities') {
    content = <AmenitiesPage initialTab="explore" />
  } else if (pathname === '/my-bookings') {
    content = <AmenitiesPage initialTab="bookings" />
  } else if (pathname === '/regulations-chat') {
    content = <RegulationsChatPage />
  } else if (pathname === '/my-tickets') {
    content = <MyTicketsPage />
  } else if (pathname === '/manager/tickets') {
    content = <ManagerTicketsPage />
  } else {
    content = (
      <div className="card empty-box">
        Không tìm thấy trang <strong>{pathname}</strong>. Vui lòng chọn mục trên thanh điều hướng.
      </div>
    )
  }

  return (
    <div className="app-shell">
      <Navbar />
      <main className="app-main">{content}</main>
      <ChatWidget />
    </div>
  )
}

export default function App() {
  return (
    <RouterProvider>
      <ToastProvider>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </ToastProvider>
    </RouterProvider>
  )
}
