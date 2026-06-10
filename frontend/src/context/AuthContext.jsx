// frontend/src/context/AuthContext.jsx
import { createContext, useContext, useState, useEffect } from 'react'
import { authApi } from '../utils/api'
import { trackEvent } from '../utils/analytics'

const AuthContext = createContext(null)

function decodeToken(token) {
  try {
    const payload = JSON.parse(atob(token.split('.')[1]))
    return payload
  } catch {
    return null
  }
}

function isTokenExpired(token) {
  const payload = decodeToken(token)
  if (!payload?.exp) return true
  // exp is in seconds, Date.now() is in milliseconds
  return payload.exp * 1000 < Date.now()
}

function cacheUser(user) {
  if (user) {
    localStorage.setItem('user', JSON.stringify(user))
  } else {
    localStorage.removeItem('user')
  }
}

export function AuthProvider({ children }) {
  const [user,    setUser]    = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token      = localStorage.getItem('token')
    const cachedUser = localStorage.getItem('user')

    // No token at all — not logged in
    if (!token) {
      setLoading(false)
      return
    }

    // Token is expired locally — clear everything, go to login
    if (isTokenExpired(token)) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      setLoading(false)
      return
    }


    if (cachedUser) {
      try {
        setUser(JSON.parse(cachedUser))
        setLoading(false)
      } catch {
        // Corrupted cache — fall through to network call
      }
    }

   
    
    authApi.me()
      .then(res => {
        setUser(res.data.user)
        cacheUser(res.data.user)   // update cache with latest data
        setLoading(false)
      })
      .catch(err => {
        if (err.response?.status === 401) {
          // Real 401 — token rejected by server, force logout
          localStorage.removeItem('token')
          localStorage.removeItem('user')
          setUser(null)
        }
        // Network error / timeout — keep the cached user logged in
        // They'll get a fresh fetch next time they make any API call
        setLoading(false)
      })
  }, [])

  const login = async (email, password) => {
    const res = await authApi.login({ email, password })
    localStorage.setItem('token', res.data.token)
    cacheUser(res.data.user)
    setUser(res.data.user)
    trackEvent('login', { method: 'email' })
    return res.data.user
  }

  const register = async (name, email, password) => {
    const res = await authApi.register({ name, email, password })
    localStorage.setItem('token', res.data.token)
    cacheUser(res.data.user)
    setUser(res.data.user)
    trackEvent('sign_up', { method: 'email' })
    return res.data.user
  }

  const logout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    setUser(null)
  }

  const updateUser = (updated) => {
    setUser(updated)
    cacheUser(updated)   // keep cache in sync when profile is updated
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)