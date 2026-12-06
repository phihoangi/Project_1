import { createContext, useCallback, useContext, useEffect, useState } from 'react'

const RouterContext = createContext(null)

export function RouterProvider({ children }) {
  const [location, setLocation] = useState(() => ({
    pathname: window.location.pathname || '/',
    search: window.location.search || '',
    state: window.history.state?.usr ?? null,
  }))

  useEffect(() => {
    const handlePopState = (event) => {
      setLocation({
        pathname: window.location.pathname || '/',
        search: window.location.search || '',
        state: event.state?.usr ?? null,
      })
    }
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  const navigate = useCallback((to, options = {}) => {
    const { replace = false, state = null } = options
    const url = new URL(to, window.location.origin)
    const nextPath = url.pathname + url.search
    if (replace) {
      window.history.replaceState({ usr: state }, '', nextPath)
    } else {
      window.history.pushState({ usr: state }, '', nextPath)
    }
    setLocation({
      pathname: url.pathname,
      search: url.search,
      state,
    })
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [])

  return (
    <RouterContext.Provider value={{ ...location, navigate }}>
      {children}
    </RouterContext.Provider>
  )
}

export function useRouter() {
  const ctx = useContext(RouterContext)
  if (!ctx) {
    throw new Error('useRouter phải được dùng bên trong RouterProvider')
  }
  return ctx
}

export function Link({ to, state, replace, className, onClick, children, ...rest }) {
  const { navigate } = useRouter()

  const handleClick = (e) => {
    if (onClick) onClick(e)
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return
    }
    e.preventDefault()
    navigate(to, { replace, state })
  }

  return (
    <a href={to} className={className} onClick={handleClick} {...rest}>
      {children}
    </a>
  )
}
