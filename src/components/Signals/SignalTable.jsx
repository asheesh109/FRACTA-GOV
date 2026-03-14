import React, { useState, useMemo } from 'react'
import {
  ChevronUp, ChevronDown, ChevronsUpDown, MoreHorizontal,
  Eye, Archive, AlertOctagon, CheckCircle, Clock
} from 'lucide-react'
import { SeverityBadge, StatusBadge } from '../UI/Badge'
import { useApp } from '../../context/AppContext'
import { useToast } from '../../context/ToastContext'
import { SkeletonRow } from '../UI/Skeleton'

const timeAgo = (iso) => {
  const diff = Date.now() - new Date(iso).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'Just now'
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  return `${Math.floor(hrs / 24)}d ago`
}

const formatReach = (n) => {
  if (!n) return '—'
  if (n >= 1000000) return `${(n / 1000000).toFixed(1)}M`
  if (n >= 1000) return `${(n / 1000).toFixed(0)}K`
  return n.toString()
}

const SortIcon = ({ field, sortField, sortDir }) => {
  if (sortField !== field) return <ChevronsUpDown className="w-3 h-3 text-text-muted" />
  return sortDir === 'asc'
    ? <ChevronUp className="w-3 h-3 text-primary" />
    : <ChevronDown className="w-3 h-3 text-primary" />
}

const SignalRowMenu = ({ signal, onClose }) => {
  const { updateSignalStatus } = useApp()
  const toast = useToast()

  const actions = [
    { label: 'Mark as Reviewing', icon: Eye, status: 'Reviewing', color: 'text-accent' },
    { label: 'Escalate', icon: AlertOctagon, status: 'Escalated', color: 'text-accent-red' },
    { label: 'Mark Resolved', icon: CheckCircle, status: 'Resolved', color: 'text-accent-green' },
    { label: 'Archive', icon: Archive, status: 'Archived', color: 'text-text-muted' },
  ]

  return (
    <div className="absolute right-0 top-full mt-1 w-48 bg-surface border border-border rounded-xl shadow-modal z-30 overflow-hidden animate-fade-in">
      {actions.map(action => {
        const Icon = action.icon
        return (
          <button
            key={action.status}
            onClick={() => {
              updateSignalStatus(signal.id, action.status)
              toast.success(`Signal ${action.status.toLowerCase()}`, 'Status updated')
              onClose()
            }}
            className={`w-full flex items-center gap-2.5 px-4 py-2.5 text-xs font-medium hover:bg-white/5 transition-colors text-left ${action.color}`}
          >
            <Icon className="w-3.5 h-3.5" />
            {action.label}
          </button>
        )
      })}
    </div>
  )
}

const SignalTable = ({ signals, loading = false, onSelectSignal }) => {
  const [sortField, setSortField] = useState('created_at')
  const [sortDir, setSortDir] = useState('desc')
  const [openMenu, setOpenMenu] = useState(null)

  const handleSort = (field) => {
    if (sortField === field) {
      setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    } else {
      setSortField(field)
      setSortDir('desc')
    }
  }

  const sorted = useMemo(() => {
    if (!signals) return []
    return [...signals].sort((a, b) => {
      let av = a[sortField], bv = b[sortField]
      if (sortField === 'created_at') {
        av = new Date(av).getTime()
        bv = new Date(bv).getTime()
      }
      if (sortField === 'reach' || sortField === 'engagement') {
        av = av || 0
        bv = bv || 0
      }
      if (av < bv) return sortDir === 'asc' ? -1 : 1
      if (av > bv) return sortDir === 'asc' ? 1 : -1
      return 0
    })
  }, [signals, sortField, sortDir])

  const columns = [
    { field: 'title', label: 'Signal', sortable: true },
    { field: 'source', label: 'Source', sortable: true },
    { field: 'category', label: 'Category', sortable: true },
    { field: 'severity', label: 'Severity', sortable: true },
    { field: 'reach', label: 'Reach', sortable: true },
    { field: 'status', label: 'Status', sortable: true },
    { field: 'created_at', label: 'Detected', sortable: true },
    { field: 'actions', label: '', sortable: false },
  ]

  return (
    <div className="overflow-x-auto">
      <table className="data-table">
        <thead>
          <tr>
            {columns.map(col => (
              <th
                key={col.field}
                onClick={() => col.sortable && handleSort(col.field)}
                className={col.sortable ? 'cursor-pointer hover:text-text-secondary transition-colors select-none' : ''}
              >
                <div className="flex items-center gap-1.5">
                  {col.label}
                  {col.sortable && (
                    <SortIcon field={col.field} sortField={sortField} sortDir={sortDir} />
                  )}
                </div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {loading ? (
            [...Array(6)].map((_, i) => <SkeletonRow key={i} cols={8} />)
          ) : sorted.length === 0 ? (
            <tr>
              <td colSpan={8} className="text-center py-12 text-text-muted text-sm">
                No signals match your filters
              </td>
            </tr>
          ) : (
            sorted.map(signal => (
              <tr
                key={signal.id}
                onClick={() => onSelectSignal?.(signal)}
                className="group"
              >
                <td className="max-w-[240px]">
                  <div className="flex items-start gap-2">
                    <div className={`w-1 h-full min-h-[14px] rounded-full flex-shrink-0 mt-0.5 ${
                      signal.severity === 'Critical' ? 'bg-accent-red' :
                      signal.severity === 'High' ? 'bg-accent-yellow' :
                      signal.severity === 'Medium' ? 'bg-accent' : 'bg-text-muted'
                    }`} />
                    <span className="text-text-primary text-xs font-medium leading-snug line-clamp-2 group-hover:text-white transition-colors">
                      {signal.title}
                    </span>
                  </div>
                </td>
                <td>
                  <span className="text-xs text-text-secondary">{signal.source}</span>
                </td>
                <td>
                  <span className="text-xs text-text-secondary">{signal.category}</span>
                </td>
                <td>
                  <SeverityBadge severity={signal.severity} />
                </td>
                <td>
                  <span className="text-xs font-mono text-text-secondary">{formatReach(signal.reach)}</span>
                </td>
                <td>
                  <StatusBadge status={signal.status} />
                </td>
                <td>
                  <div className="flex items-center gap-1 text-xxs text-text-muted">
                    <Clock className="w-3 h-3" />
                    {timeAgo(signal.created_at)}
                  </div>
                </td>
                <td onClick={e => e.stopPropagation()}>
                  <div className="relative">
                    <button
                      onClick={() => setOpenMenu(openMenu === signal.id ? null : signal.id)}
                      className="btn-icon opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <MoreHorizontal className="w-4 h-4" />
                    </button>
                    {openMenu === signal.id && (
                      <>
                        <div className="fixed inset-0 z-20" onClick={() => setOpenMenu(null)} />
                        <SignalRowMenu signal={signal} onClose={() => setOpenMenu(null)} />
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  )
}

export default SignalTable
