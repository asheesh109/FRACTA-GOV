import React from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, Clock } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { SeverityBadge, StatusBadge } from '../UI/Badge'

const timeAgo = (iso) => {
  const diff = Date.now() - new Date(iso).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'Just now'
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  return `${Math.floor(hrs / 24)}d ago`
}

const RecentSignals = () => {
  const { signals } = useApp()
  const navigate = useNavigate()
  const recent = signals.slice(0, 6)

  return (
    <div className="card">
      <div className="flex items-center justify-between px-5 py-4 border-b border-border">
        <div>
          <h3 className="text-sm font-semibold text-text-primary">Recent Signals</h3>
          <p className="text-xs text-text-muted mt-0.5">Latest detected threats</p>
        </div>
        <button
          onClick={() => navigate('/signals')}
          className="btn-ghost text-xs flex items-center gap-1.5"
        >
          View all
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="divide-y divide-border/40">
        {recent.map((signal) => (
          <div
            key={signal.id}
            onClick={() => navigate('/signals')}
            className="flex items-start gap-3 px-5 py-3.5 hover:bg-white/[0.02] transition-colors cursor-pointer group"
          >
            {/* Severity indicator */}
            <div className={`w-1 h-full min-h-[36px] rounded-full flex-shrink-0 mt-0.5 ${
              signal.severity === 'Critical' ? 'bg-accent-red' :
              signal.severity === 'High' ? 'bg-accent-yellow' :
              signal.severity === 'Medium' ? 'bg-accent' : 'bg-text-muted'
            }`} />

            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2">
                <p className="text-xs font-medium text-text-primary leading-snug group-hover:text-white transition-colors truncate">
                  {signal.title}
                </p>
                <div className="flex items-center gap-1 text-xxs text-text-muted flex-shrink-0">
                  <Clock className="w-3 h-3" />
                  {timeAgo(signal.created_at)}
                </div>
              </div>
              <div className="flex items-center gap-2 mt-1.5">
                <span className="text-xxs text-text-muted">{signal.source}</span>
                <span className="text-text-muted/40">·</span>
                <SeverityBadge severity={signal.severity} />
                <StatusBadge status={signal.status} />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default RecentSignals
