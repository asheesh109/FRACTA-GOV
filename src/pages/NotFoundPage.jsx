import React from 'react'
import { useNavigate } from 'react-router-dom'
import { Shield, ArrowLeft, Home } from 'lucide-react'

const NotFoundPage = () => {
  const navigate = useNavigate()
  return (
    <div className="min-h-screen bg-bg grid-bg flex items-center justify-center p-4">
      <div className="text-center space-y-6 animate-slide-up">
        <div className="inline-flex items-center justify-center w-20 h-20 bg-surface border border-border rounded-2xl mb-2">
          <Shield className="w-10 h-10 text-text-muted" />
        </div>
        <div>
          <h1 className="text-6xl font-bold text-gradient mb-3">404</h1>
          <h2 className="text-xl font-semibold text-text-primary">Page not found</h2>
          <p className="text-sm text-text-muted mt-2 max-w-xs mx-auto">
            This page doesn't exist or you don't have permission to access it.
          </p>
        </div>
        <div className="flex items-center justify-center gap-3">
          <button onClick={() => navigate(-1)} className="btn-secondary text-sm">
            <ArrowLeft className="w-4 h-4" /> Go back
          </button>
          <button onClick={() => navigate('/dashboard')} className="btn-primary text-sm">
            <Home className="w-4 h-4" /> Dashboard
          </button>
        </div>
      </div>
    </div>
  )
}

export default NotFoundPage
