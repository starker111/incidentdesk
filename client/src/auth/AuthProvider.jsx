import { useEffect, useMemo, useRef, useState } from 'react'
import api from '../api/http'
import { AuthContext } from './authContext'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const authVersion = useRef(0)

  useEffect(() => {
    let active = true
    const requestVersion = authVersion.current
    api.get('/auth/me')
      .then(({ data }) => { if (active && authVersion.current === requestVersion) setUser(data.user) })
      .catch(() => { if (active && authVersion.current === requestVersion) setUser(null) })
      .finally(() => { if (active && authVersion.current === requestVersion) setLoading(false) })
    return () => { active = false }
  }, [])

  async function login(credentials) {
    const { data } = await api.post('/auth/login', credentials)
    authVersion.current += 1
    setUser(data.user)
    setLoading(false)
    return data.user
  }

  async function register(details) {
    const { data } = await api.post('/auth/register', details)
    return data.user
  }

  async function logout() {
    try {
      await api.post('/auth/logout')
    } finally {
      authVersion.current += 1
      setUser(null)
      setLoading(false)
    }
  }

  const value = useMemo(() => ({ user, loading, login, register, logout }), [user, loading])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
