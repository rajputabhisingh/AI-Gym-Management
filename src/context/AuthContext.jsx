import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import client from '../api/client'

const AuthContext = createContext(null)
const STORAGE_KEY = 'gym_auth'

export function AuthProvider({ children }) {
  const [profile, setProfile] = useState(null)
  const [token, setToken] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      try {
        const parsed = JSON.parse(raw)
        setToken(parsed.access_token)
        setProfile(parsed.profile)
      } catch {
        localStorage.removeItem(STORAGE_KEY)
      }
    }
    setLoading(false)
  }, [])

  const login = useCallback(async (email, password) => {
    const res = await client.post('/auth/login', { email, password })
    const { access_token, refresh_token, profile } = res.data
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ access_token, refresh_token, profile }))
    setToken(access_token)
    setProfile(profile)
    return profile
  }, [])

  const signup = useCallback(async ({ full_name, email, phone, password, role }) => {
    const res = await client.post('/auth/signup', { full_name, email, phone, password, role })
    return res.data
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY)
    setToken(null)
    setProfile(null)
  }, [])

  return (
    <AuthContext.Provider value={{ profile, token, loading, login, signup, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}

export function dashboardPathForRole(role) {
  if (role === 'owner') return '/owner'
  if (role === 'trainer') return '/trainer'
  return '/employee'
}
