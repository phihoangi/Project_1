import { useEffect, useRef, useState } from 'react'

import { useAuth } from '../context/AuthContext'
import { Link, useRouter } from '../context/RouterContext'
import ApartmentSwitcher from './ApartmentSwitcher'
import {
  BotIcon,
  BuildingIcon,
  ChevronDownIcon,
  LogOutIcon,
  OceanParkLogo,
  SparklesIcon,
  TicketIcon,
} from './Icons'

const RESIDENT_NAV = [
  { to: '/amenities', matchPaths: ['/amenities', '/my-bookings'], label: 'Tiện ích', icon: SparklesIcon },
  { to: '/my-tickets', matchPaths: ['/my-tickets'], label: 'Phản ánh', icon: TicketIcon },
  { to: '/regulations-chat', matchPaths: ['/regulations-chat'], label: 'Hỏi nội quy', icon: BotIcon },
]

const MANAGER_NAV = [
  { to: '/manager/tickets', matchPaths: ['/manager/tickets'], label: 'Quản lý phiếu', icon: TicketIcon },
  { to: '/amenities', matchPaths: ['/amenities'], label: 'Tiện ích', icon: SparklesIcon },
  { to: '/regulations-chat', matchPaths: ['/regulations-chat'], label: 'Hỏi nội quy', icon: BotIcon },
]

export default function Navbar() {
  const { user, logout } = useAuth()
  const { pathname } = useRouter()
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef(null)

  useEffect(() => {
    const handleOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false)
      }
    }
    const handleEsc = (e) => {
      if (e.key === 'Escape') setMenuOpen(false)
    }
    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('keydown', handleEsc)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('keydown', handleEsc)
    }
  }, [])

  if (!user) return null

  const items = user.role === 'manager' ? MANAGER_NAV : RESIDENT_NAV
  const homePath = user.role === 'manager' ? '/manager/tickets' : '/amenities'

  return (
    <>
      <header className="navbar">
        <div className="navbar-inner">
          <div className="navbar-left">
            <Link
              to={homePath}
              className="brand-mark"
              title="Ocean Park 1 — Cổng Cư Dân"
              aria-label="Ocean Park 1 — Cổng Cư Dân"
            >
              <OceanParkLogo size={36} />
            </Link>

            <nav className="nav-links" aria-label="Điều hướng chính">
              {items.map((item) => {
                const Icon = item.icon
                const isActive = item.matchPaths.includes(pathname)
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`nav-link ${isActive ? 'active' : ''}`}
                  >
                    <Icon size={16} />
                    <span>{item.label}</span>
                  </Link>
                )
              })}
            </nav>
          </div>

          <div className="navbar-right">
            <div className="account-menu" ref={menuRef}>
              <button
                type="button"
                className="account-pill"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-expanded={menuOpen}
                aria-haspopup="menu"
              >
                <span className="account-avatar">
                  <BuildingIcon size={15} />
                </span>
                <span className="account-name">{user.full_name}</span>
                <span className={`role-badge ${user.role}`}>
                  {user.role === 'manager' ? 'BQL' : 'Cư dân'}
                </span>
                <ChevronDownIcon size={14} />
              </button>

              {menuOpen && (
                <div className="account-dropdown" role="menu">
                  <div className="account-dropdown-user">
                    <div style={{ fontWeight: 600, fontSize: '13px' }}>{user.full_name}</div>
                    {user.email && (
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{user.email}</div>
                    )}
                  </div>

                  {user.role === 'resident' && (
                    <ApartmentSwitcher variant="menu" onSelect={() => setMenuOpen(false)} />
                  )}

                  <button
                    type="button"
                    role="menuitem"
                    className="account-logout-btn"
                    onClick={() => {
                      setMenuOpen(false)
                      logout()
                    }}
                  >
                    <LogOutIcon size={15} />
                    <span>Đăng xuất</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      <nav className="mobile-bottom-nav" aria-label="Điều hướng di động">
        {items.map((item) => {
          const Icon = item.icon
          const isActive = item.matchPaths.includes(pathname)
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`mobile-nav-item ${isActive ? 'active' : ''}`}
            >
              <Icon size={20} />
              <span>{item.label}</span>
            </Link>
          )
        })}
      </nav>
    </>
  )
}
