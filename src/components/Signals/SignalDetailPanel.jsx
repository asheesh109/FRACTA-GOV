import React from 'react'
import { X, ExternalLink, Globe, Clock, Users, TrendingUp, AlertTriangle, CheckCircle, Archive } from 'lucide-react'
import { SeverityBadge, StatusBadge } from '../UI/Badge'
import { useApp } from '../../context/AppContext'
import { useToast } from '../../context/ToastContext'

const SignalDetailPanel = ({ signal, onClose }) => {
  const { updateSignalStatus } = useApp()
  const toast = useToast()

  if (!signal) return null

  const handleStatusChange = (status) => {
    updateSignalStatus(signal.id, status)
    toast.success(`Signal marked as ${status}`)
  }

  const formatReach = (n) => {
    if (!n) return '—'
    if (n >= 1000000) return `${(n / 1000000).toFixed(2)}M`
    if (n >= 1000) return `${(n / 1000).toFixed(1)}K`
    return n?.toString() || '—'
  }

  return (
    <div className="w-80 flex-shrink-0 border-l border-border bg-surface flex flex-col h-full animate-slide-in overflow-hidden">
      {/* Header */}
      <div className="flex items-start justify-between px-5 py-4 border-b border-border">
        <div>
          <h3 className="text-sm font-semibold text-text-primary">Signal Detail</h3>
          <p className="text-xxs text-text-muted font-mono mt-0.5">{signal.id}</p>
        </div>
        <button onClick={onClose} className="btn-icon -mr-1 -mt-0.5">
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Scrollable content */}
      <div className="flex-1 overflow-y-auto p-5 space-y-5">
        {/* Title + badges */}
        <div>
          <div className="flex items-start gap-2 mb-3">
            <div className={`w-1 mt-1.5 self-stretch rounded-full flex-shrink-0 ${
              signal.severity === 'Critical' ? 'bg-accent-red' :
              signal.severity === 'High' ? 'bg-accent-yellow' :
              signal.severity === 'Medium' ? 'bg-accent' : 'bg-text-muted'
            }`} />
            <p className="text-sm font-medium text-text-primary leading-snug">{signal.title}</p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <SeverityBadge severity={signal.severity} />
            <StatusBadge status={signal.status} />
          </div>
        </div>

        {/* Metadata grid */}
        <div className="grid grid-cols-2 gap-3">
          {[
            { label: 'Source', value: signal.source, icon: Globe },
            { label: 'Category', value: signal.category, icon: AlertTriangle },
            { label: 'Reach', value: formatReach(signal.reach), icon: Users },
            { label: 'Engagement', value: formatReach(signal.engagement), icon: TrendingUp },
          ].map(item => {
            const Icon = item.icon
            return (
              <div key={item.label} className="bg-bg/50 border border-border/50 rounded-lg p-3">
                <div className="flex items-center gap-1.5 mb-1">
                  <Icon className="w-3 h-3 text-text-muted" />
                  <span className="text-xxs text-text-muted uppercase tracking-wider">{item.label}</span>
                </div>
                <span className="text-xs font-medium text-text-primary">{item.value || '—'}</span>
              </div>
            )
          })}
        </div>

        {/* Timestamps */}
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Clock className="w-3.5 h-3.5 text-text-muted" />
            <span className="text-xs text-text-muted">Detected:</span>
            <span className="text-xs text-text-secondary ml-auto">
              {new Date(signal.created_at).toLocaleString()}
            </span>
          </div>
        </div>

        {/* Risk assessment */}
        <div className="bg-bg/50 border border-border/50 rounded-lg p-4">
          <p className="text-xxs text-text-muted uppercase tracking-widest mb-2">Risk Assessment</p>
          <div className="space-y-2">
            {[
              { label: 'Virality Risk', value: signal.severity === 'Critical' ? 92 : signal.severity === 'High' ? 73 : 45 },
              { label: 'Credibility Score', value: Math.floor(Math.random() * 40) + 60 },
              { label: 'Network Spread', value: signal.severity === 'Critical' ? 88 : 55 },
            ].map(item => (
              <div key={item.label}>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xxs text-text-secondary">{item.label}</span>
                  <span className="text-xxs font-medium text-text-primary">{item.value}%</span>
                </div>
                <div className="w-full h-1.5 bg-border rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      item.value > 75 ? 'bg-accent-red' :
                      item.value > 50 ? 'bg-accent-yellow' : 'bg-accent-green'
                    }`}
                    style={{ width: `${item.value}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* AI Summary */}
        <div className="bg-primary/5 border border-primary/20 rounded-lg p-4">
          <p className="text-xxs text-primary uppercase tracking-widest mb-2">AI Analysis</p>
          <p className="text-xs text-text-secondary leading-relaxed">
            This signal exhibits characteristics consistent with coordinated inauthentic behavior.
            Cross-platform amplification patterns detected. Recommend immediate review by senior analyst.
          </p>
        </div>
      </div>

      {/* Actions footer */}
      <div className="border-t border-border p-4 space-y-2">
        <p className="text-xxs text-text-muted uppercase tracking-widest mb-2">Update Status</p>
        <div className="grid grid-cols-3 gap-2">
          <button
            onClick={() => handleStatusChange('Reviewing')}
            className="flex flex-col items-center gap-1 p-2 rounded-lg border border-border hover:border-accent/40 hover:bg-accent/5 transition-all text-accent"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span className="text-xxs">Review</span>
          </button>
          <button
            onClick={() => handleStatusChange('Resolved')}
            className="flex flex-col items-center gap-1 p-2 rounded-lg border border-border hover:border-accent-green/40 hover:bg-accent-green/5 transition-all text-accent-green"
          >
            <CheckCircle className="w-3.5 h-3.5" />
            <span className="text-xxs">Resolve</span>
          </button>
          <button
            onClick={() => handleStatusChange('Archived')}
            className="flex flex-col items-center gap-1 p-2 rounded-lg border border-border hover:border-text-muted/40 hover:bg-white/5 transition-all text-text-muted"
          >
            <Archive className="w-3.5 h-3.5" />
            <span className="text-xxs">Archive</span>
          </button>
        </div>
      </div>
    </div>
  )
}

export default SignalDetailPanel
