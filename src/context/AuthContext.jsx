import React, { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { loginUser, clearSession, getStoredUser } from '../lib/api'

const AuthContext = createContext(null)

export const AuthProvider = ({ children }) => {
  const [user, setUser]     = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError]   = useState(null)

  // Restore session on page reload
  useEffect(() => {
    const saved = getStoredUser()
    if (saved) setUser(saved)
    setLoading(false)
  }, [])

  // ── Real login — hits FastAPI backend ──────────────────────
  const signIn = useCallback(async (email, password) => {
    setError(null)
    setLoading(true)
    try {
      const u = await loginUser(email, password)
      setUser(u)
      return { success: true }
    } catch (err) {
      const message = err.message || 'Authentication failed'
      setError(message)
      return { success: false, error: message }
    } finally {
      setLoading(false)
    }
  }, [])

  // ── Demo login — single Admin role only ────────────────────
  const demoSignIn = useCallback(async () => {
    const demoUser = {
      id:     'demo-admin-001',
      email:  'admin@fracta.io',
      name:   'Admin',
      role:   'admin',
      isDemo: true,
    }
    sessionStorage.setItem('fracta_user', JSON.stringify(demoUser))
    setUser(demoUser)
    return { success: true }
  }, [])

  const signOut = useCallback(() => {
    clearSession()
    setUser(null)
  }, [])

  const clearError = useCallback(() => setError(null), [])

  const value = {
    user,
    loading,
    error,
    isAuthenticated: !!user,
    isDemo:    !!user?.isDemo,
    isAdmin:   true,   // single role — everyone logged in is admin
    userName:  user?.name  || user?.email?.split('@')[0] || 'Admin',
    userEmail: user?.email || '',
    userRole:  'Admin',
    signIn,
    demoSignIn,
    signOut,
    clearError,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}