import React, { useState } from 'react'
import { Shield, Eye, EyeOff, Lock, Mail, ArrowRight, AlertCircle, Zap } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

const LoginPage = () => {
  const { signIn, demoSignIn, loading, error, clearError } = useAuth()
  const toast = useToast()
  const [email, setEmail]             = useState('')
  const [password, setPassword]       = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting]   = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!email || !password) return
    setSubmitting(true)
    clearError()
    const result = await signIn(email, password)
    if (result.success) {
      toast.success('Welcome back!', 'Authenticated successfully')
    } else {
      toast.error(result.error || 'Authentication failed', 'Sign in failed')
    }
    setSubmitting(false)
  }

  const handleDemo = async () => {
    setSubmitting(true)
    clearError()
    await demoSignIn()
    toast.success('Demo mode active', 'Signed in as Admin')
    setSubmitting(false)
  }

  return (
    <div className="min-h-screen bg-bg grid-bg flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background glows */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-64 h-64 bg-primary/5 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-accent/3 rounded-full blur-3xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-primary/2 rounded-full blur-3xl" />
      </div>

      <div className="relative w-full max-w-sm animate-slide-up">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 bg-primary/10 border border-primary/30 rounded-2xl mb-4 shadow-glow">
            <Shield className="w-7 h-7 text-primary" />
          </div>
          <h1 className="text-2xl font-bold text-text-primary tracking-tight">FRACTA</h1>
          <p className="text-text-muted text-sm mt-1">Misinformation Intelligence Platform</p>
        </div>

        {/* Card */}
        <div className="card p-6 shadow-modal">
          <div className="mb-6">
            <h2 className="text-base font-semibold text-text-primary">Sign in</h2>
            <p className="text-xs text-text-muted mt-1">Enter your credentials to access the dashboard</p>
          </div>

          {/* Error */}
          {error && (
            <div className="flex items-start gap-2.5 p-3 mb-4 bg-accent-red/10 border border-accent-red/20 rounded-lg animate-slide-up">
              <AlertCircle className="w-4 h-4 text-accent-red flex-shrink-0 mt-0.5" />
              <p className="text-xs text-accent-red">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Email */}
            <div>
              <label className="input-label" htmlFor="email">Email address</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted pointer-events-none" />
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  className="input pl-9"
                  placeholder="admin@fracta.io"
                  autoComplete="email"
                  required
                  disabled={submitting}
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="input-label" htmlFor="password">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted pointer-events-none" />
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className="input pl-9 pr-10"
                  placeholder="••••••••"
                  autoComplete="current-password"
                  required
                  disabled={submitting}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-secondary transition-colors"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || !email || !password}
              className="btn-primary w-full h-10 mt-2"
            >
              {submitting ? (
                <>
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Authenticating…
                </>
              ) : (
                <>Sign in <ArrowRight className="w-4 h-4" /></>
              )}
            </button>
          </form>

          {/* Divider */}
          <div className="relative my-5">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-border" />
            </div>
            <div className="relative flex justify-center">
              <span className="px-3 bg-surface text-xxs text-text-muted uppercase tracking-widest">
                Or continue with demo
              </span>
            </div>
          </div>

          {/* Single demo button */}
          <button
            onClick={handleDemo}
            disabled={submitting}
            className="w-full btn-secondary flex items-center justify-center gap-2.5 py-3 hover:border-primary/40"
          >
            <Zap className="w-4 h-4 text-primary" />
            <div className="text-left">
              <div className="text-xs font-medium text-text-primary">Admin Demo</div>
              <div className="text-xxs text-text-muted">Explore with full access — no account needed</div>
            </div>
          </button>
        </div>

        <p className="text-center text-xxs text-text-muted mt-4">
          For official credentials call{' '}
          <a
            href="tel:+919653387634"
            className="text-primary hover:text-primary-light transition-colors font-medium"
          >
            +91 96533 87634
          </a>
        </p>

        <p className="text-center text-xxs text-text-muted mt-2">
          Fracta Intelligence Platform v1.0 — Restricted Access
        </p>
      </div>
    </div>
  )
}

export default LoginPage