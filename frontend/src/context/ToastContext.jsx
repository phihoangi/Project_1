import { createContext, useCallback, useContext, useState } from 'react'

const ToastContext = createContext(null)

let _toastSeq = 0

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((item) => item.id !== id))
  }, [])

  const pushToast = useCallback(
    (type, message, durationMs = 3500) => {
      const id = ++_toastSeq
      setToasts((prev) => [...prev, { id, type, message }])
      if (durationMs > 0) {
        window.setTimeout(() => {
          setToasts((prev) => prev.filter((item) => item.id !== id))
        }, durationMs)
      }
      return id
    },
    []
  )

  const toast = {
    info: (msg, ms = 3500) => pushToast('info', msg, ms),
    success: (msg, ms = 3500) => pushToast('success', msg, ms),
    warning: (msg, ms = 4500) => pushToast('warning', msg, ms),
    error: (msg, ms = 5000) => pushToast('error', msg, ms),
    dismiss,
  }

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="toast-stack" role="region" aria-label="Thông báo hệ thống" aria-live="polite">
        {toasts.map((item) => (
          <div key={item.id} className={`toast-item toast-${item.type}`}>
            <span className="toast-dot" aria-hidden="true" />
            <span className="toast-text">{item.message}</span>
            <button
              type="button"
              className="toast-close"
              onClick={() => dismiss(item.id)}
              aria-label="Đóng thông báo"
            >
              ×
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) {
    throw new Error('useToast phải được dùng bên trong ToastProvider')
  }
  return ctx
}
