import { useEffect, useRef, useState } from 'react'

import { EyeIcon, EyeOffIcon, OceanParkLogo } from '../components/Icons'
import { useAuth } from '../context/AuthContext'

const DEMO_ACCOUNTS = [
  {
    label: 'Cư dân đa căn hộ',
    sub: 'S2.03 & NT05',
    username: 'cudan.s203',
    password: 'Password123!',
  },
  {
    label: 'Cư dân S1.01',
    sub: 'Sapphire 1',
    username: 'cudan.s101',
    password: 'Password123!',
  },
  {
    label: 'Ban Quản Lý',
    sub: 'Điều phối BQL',
    username: 'bql.admin',
    password: 'Admin123!',
  },
]

export default function LoginPage() {
  const { login } = useAuth()
  const usernameRef = useRef(null)

  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    usernameRef.current?.focus()
  }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    const trimmedUser = username.trim()
    if (!trimmedUser || !password) {
      setErrorMessage('Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu.')
      return
    }

    setSubmitting(true)
    setErrorMessage('')
    try {
      await login(trimmedUser, password)
    } catch (err) {
      setErrorMessage(err?.message || 'Đăng nhập thất bại, vui lòng thử lại.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleQuickFill = (acc) => {
    setUsername(acc.username)
    setPassword(acc.password)
    setErrorMessage('')
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-header">
          <div className="login-logo">
            <OceanParkLogo size={56} />
          </div>
          <h1 className="login-title">Cổng Cư Dân Ocean Park 1</h1>
        </div>

        {errorMessage && (
          <div className="alert-box alert-error" role="alert">
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label htmlFor="login-username" className="form-label">
              Tên đăng nhập
            </label>
            <input
              ref={usernameRef}
              id="login-username"
              type="text"
              className="form-input"
              placeholder="Ví dụ: cudan.s203"
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              disabled={submitting}
            />
          </div>

          <div className="form-group">
            <label htmlFor="login-password" className="form-label">
              Mật khẩu
            </label>
            <div className="input-wrap">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                className="form-input input-with-action"
                placeholder="Nhập mật khẩu"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={submitting}
              />
              <button
                type="button"
                className="input-eye-btn"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
              >
                {showPassword ? <EyeOffIcon size={18} /> : <EyeIcon size={18} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', padding: '11px 16px', marginTop: '4px' }}
            disabled={submitting}
          >
            {submitting ? 'Đang xác thực...' : 'Đăng nhập'}
          </button>
        </form>

        <div className="demo-section">
          <p className="demo-title">Điền nhanh tài khoản dùng thử</p>
          <div className="demo-chips">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.username}
                type="button"
                className="demo-chip"
                onClick={() => handleQuickFill(acc)}
                disabled={submitting}
              >
                {acc.label}
                <span className="demo-chip-sub">{acc.sub}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
