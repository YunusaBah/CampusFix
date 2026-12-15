import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import api from '../services/api.js'

const AuthContext = createContext(null)
const TOKEN_KEY = 'campusfix_access_token'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  // Derive the initial loading state from persisted authentication instead of
  // setting state synchronously inside the session-restoration effect.
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem(TOKEN_KEY)))

  const clearSession = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY)
    setUser(null)
  }, [])

  useEffect(() => {
    let active = true
    const token = localStorage.getItem(TOKEN_KEY)

    if (!token) return () => { active = false }

    api.get('/auth/me')
      .then(({ data }) => { if (active) setUser(data.data.user) })
      .catch(() => { if (active) clearSession() })
      .finally(() => { if (active) setLoading(false) })

    return () => { active = false }
  }, [clearSession])

  useEffect(() => {
    const handleUnauthorized = () => clearSession()
    window.addEventListener('campusfix:unauthorized', handleUnauthorized)
    return () => window.removeEventListener('campusfix:unauthorized', handleUnauthorized)
  }, [clearSession])

  const acceptSession = useCallback((payload) => {
    localStorage.setItem(TOKEN_KEY, payload.accessToken)
    setUser(payload.user)
  }, [])

  const login = useCallback(async (credentials) => {
    const { data } = await api.post('/auth/login', credentials, { skipAuthRedirect: true })
    acceptSession(data.data)
    return data.data.user
  }, [acceptSession])

  const register = useCallback(async (details) => {
    const { data } = await api.post('/auth/register', details, { skipAuthRedirect: true })
    acceptSession(data.data)
    return data.data.user
  }, [acceptSession])

  const logout = useCallback(() => clearSession(), [clearSession])
  const value = useMemo(() => ({ user, loading, login, register, logout }), [user, loading, login, register, logout])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// This module intentionally exports the provider and its matching hook together.
// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within AuthProvider')
  return context
}
