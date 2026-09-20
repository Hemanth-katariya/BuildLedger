// frontend/src/context/AuthContext.jsx
import { createContext, useContext, useState, useEffect, useRef } from 'react'
import { authApi } from '../utils/api'
import { trackEvent } from '../utils/analytics'

const AuthContext = createContext(null)

// ── Token helpers ─────────────────────────────────────────────────────────────

function decodeToken(token) {
  try {
    return JSON.parse(atob(token.split('.')[1]))
  } catch {
    return null
  }
}

function isTokenExpired(token) {
  const payload = decodeToken(token)
  if (!payload?.exp) return true
  return payload.exp * 1000 < Date.now()
}

/**
 * Returns milliseconds until the token expires.
 * Returns 0 if already expired.
 */
function msUntilExpiry(token) {
  const payload = decodeToken(token)
  if (!payload?.exp) return 0
  return Math.max(0, payload.exp * 1000 - Date.now())
}

function cacheUser(user) {
  if (user) localStorage.setItem('user', JSON.stringify(user))
  else       localStorage.removeItem('user')
}

// ── Provider ─────────────────────────────────────────────────────────────────

export function AuthProvider({ children }) {
  const [user,    setUser]    = useState(null)
  const [loading, setLoading] = useState(true)
  const refreshTimerRef = useRef(null)

  // Schedules a silent token refresh 5 minutes before expiry.
  // Called whenever a fresh token is stored.
  const scheduleRefresh = (token) => {
    if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current)

    const remaining = msUntilExpiry(token)
    // Refresh 5 minutes before expiry, but not sooner than 10 seconds from now
    const delay = Math.max(10_000, remaining - 5 * 60 * 1000)

    refreshTimerRef.current = setTimeout(async () => {
      try {
        const res = await authApi.refreshToken()
        const newToken = res.data.token
        localStorage.setItem('token', newToken)
        scheduleRefresh(newToken)   // reschedule for the new token
      } catch {
        // If refresh fails (e.g. network down), just let the token expire naturally
      }
    }, delay)
  }

  // ── Startup: restore session from localStorage ────────────────────────────
  useEffect(() => {
    const token      = localStorage.getItem('token')
    const cachedUser = localStorage.getItem('user')

    // No token — not logged in
    if (!token) {
      setLoading(false)
      return
    }

    // Token is already expired — clear and send to login
    if (isTokenExpired(token)) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      setLoading(false)
      return
    }

    // Restore from cache immediately so UI doesn't flash a loading spinner
    if (cachedUser) {
      try {
        setUser(JSON.parse(cachedUser))
        setLoading(false)
      } catch {
        // Corrupted cache — fall through to network call
      }
    }

    // Validate token with server and get latest user data
    authApi.me()
      .then(res => {
        setUser(res.data.user)
        cacheUser(res.data.user)
        setLoading(false)
        scheduleRefresh(token)    // start the auto-refresh cycle
      })
      .catch(err => {
        if (err.response?.status === 401) {
          // Server rejected the token — force logout
          localStorage.removeItem('token')
          localStorage.removeItem('user')
          setUser(null)
        }
        // Network error / Render cold start — keep cached user, they'll retry
        setLoading(false)
      })

    return () => {
      if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current)
    }
  }, [])  // eslint-disable-line react-hooks/exhaustive-deps

  // ── Auth actions ──────────────────────────────────────────────────────────

  const login = async (email, password) => {
    const res = await authApi.login({ email, password })
    const { token, user: loggedInUser } = res.data
    localStorage.setItem('token', token)
    cacheUser(loggedInUser)
    setUser(loggedInUser)
    scheduleRefresh(token)    // start auto-refresh cycle on login
    trackEvent('login', { method: 'email' })
    return loggedInUser
  }

  const register = async (name, email, password) => {
    const res = await authApi.register({ name, email, password })
    const { token, user: newUser } = res.data
    localStorage.setItem('token', token)
    cacheUser(newUser)
    setUser(newUser)
    scheduleRefresh(token)    // start auto-refresh cycle on register
    trackEvent('sign_up', { method: 'email' })
    return newUser
  }

  const loginWithGoogle = async (credential) => {
    const res = await authApi.google(credential)
    const { token, user: googleUser } = res.data
    localStorage.setItem('token', token)
    cacheUser(googleUser)
    setUser(googleUser)
    scheduleRefresh(token)
    trackEvent('login', { method: 'google' })
    return googleUser
  }

  const logout = () => {
    if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current)
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    setUser(null)
  }

  const updateUser = (updated) => {
    setUser(updated)
    cacheUser(updated)
  }

  const deleteAccount = async () => {
    await authApi.deleteAccount()
    logout()
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, loginWithGoogle, logout, updateUser, deleteAccount }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)