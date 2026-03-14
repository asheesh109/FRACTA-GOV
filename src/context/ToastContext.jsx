import React, { createContext, useContext, useState, useCallback, useRef } from 'react'
import { CheckCircle, XCircle, AlertTriangle, Info, X } from 'lucide-react'

const ToastContext = createContext(null)

const TOAST_ICONS = {
  success: CheckCircle,
  error: XCircle,
  warning: AlertTriangle,
  info: Info,
}

const TOAST_STYLES = {
  success: 'border-accent-green/30 bg-accent-green/10',
  error: 'border-accent-red/30 bg-accent-red/10',
  warning: 'border-accent-yellow/30 bg-accent-yellow/10',
  info: 'border-primary/30 bg-primary/10',
}

const TOAST_ICON_COLORS = {
  success: 'text-accent-green',
  error: 'text-accent-red',
  warning: 'text-accent-yellow',
  info: 'text-primary',
}

let toastId = 0

const ToastItem = ({ toast, onRemove }) => {
  const Icon = TOAST_ICONS[toast.type] || Info

  return (
    <div
      className={`flex items-start gap-3 px-4 py-3 rounded-xl border shadow-modal
        bg-surface ${TOAST_STYLES[toast.type]} animate-slide-up
        min-w-[280px] max-w-[400px] transition-all duration-300`}
      role="alert"
      aria-live="polite"
    >
      <Icon className={`w-4 h-4 mt-0.5 flex-shrink-0 ${TOAST_ICON_COLORS[toast.type]}`} />
      <div className="flex-1 min-w-0">
        {toast.title && (
          <p className="text-sm font-semibold text-text-primary mb-0.5">{toast.title}</p>
        )}
        <p className="text-xs text-text-secondary leading-relaxed">{toast.message}</p>
      </div>
      <button
        onClick={() => onRemove(toast.id)}
        className="flex-shrink-0 text-text-muted hover:text-text-primary transition-colors p-0.5 rounded"
        aria-label="Dismiss notification"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  )
}

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([])
  const timers = useRef({})

  const removeToast = useCallback((id) => {
    setToasts(prev => prev.filter(t => t.id !== id))
    if (timers.current[id]) {
      clearTimeout(timers.current[id])
      delete timers.current[id]
    }
  }, [])

  const addToast = useCallback(({ type = 'info', title, message, duration = 4000 }) => {
    const id = ++toastId
    setToasts(prev => [...prev.slice(-4), { id, type, title, message }])

    if (duration > 0) {
      timers.current[id] = setTimeout(() => removeToast(id), duration)
    }

    return id
  }, [removeToast])

  const toast = {
    success: (message, title) => addToast({ type: 'success', title, message }),
    error: (message, title) => addToast({ type: 'error', title, message, duration: 6000 }),
    warning: (message, title) => addToast({ type: 'warning', title, message }),
    info: (message, title) => addToast({ type: 'info', title, message }),
  }

  return (
    <ToastContext.Provider value={toast}>
      {children}
      {/* Toast container */}
      <div
        className="fixed bottom-5 right-5 z-[9999] flex flex-col gap-2 pointer-events-none"
        aria-label="Notifications"
      >
        {toasts.map(t => (
          <div key={t.id} className="pointer-events-auto">
            <ToastItem toast={t} onRemove={removeToast} />
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export const useToast = () => {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used within ToastProvider')
  return ctx
}
