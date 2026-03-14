import React, { useState, useMemo } from 'react'
import { Search, Download, X, RefreshCw, AlertCircle } from 'lucide-react'
import { useApp } from '../context/AppContext'
import SignalTable from '../components/Signals/SignalTable'
import SignalDetailPanel from '../components/Signals/SignalDetailPanel'
import LiveFeedTicker from '../components/Signals/LiveFeedTicker'
import useDebounce from '../hooks/useDebounce'

const SEVERITIES = ['All', 'Critical', 'High', 'Medium', 'Low']
// DB maps to these UI statuses via normaliseClaim:
// PENDING→Active  APPROVED→Resolved  REJECTED→Archived  OVERRIDDEN→Reviewing
const STATUSES = ['All', 'Active', 'Reviewing', 'Escalated', 'Resolved', 'Archived']

const FilterChip = ({ label, active, onClick }) => (
  <button
    onClick={onClick}
    className={`px-3 py-1 rounded-full text-xs font-medium transition-all duration-150 flex-shrink-0 whitespace-nowrap ${
      active
        ? 'bg-primary text-white border border-primary shadow-glow'
        : 'bg-surface-2 text-text-secondary border border-border hover:border-border-light hover:text-text-primary'
    }`}
  >
    {label}
  </button>
)

const SignalsPage = () => {
  const { signals, loading, fetchError, realtimeConnected, refreshSignals } = useApp()
  const [search, setSearch]   = useState('')
  const debouncedSearch       = useDebounce(search, 250)
  const [severity, setSeverity] = useState('All')
  const [status,   setStatus]   = useState('All')
  const [category, setCategory] = useState('All')
  const [selectedSignal, setSelectedSignal] = useState(null)
  const [refreshing, setRefreshing] = useState(false)

  // ── Derive unique categories dynamically from real data ──────────────────
  // This ensures the filter chips always match what's actually in the DB
  // (ml_category can be any string the backend sets)
  const availableCategories = useMemo(() => {
    const cats = new Set()
    signals.forEach(s => { if (s.category) cats.add(s.category) })
    return ['All', ...Array.from(cats).sort()]
  }, [signals])

  // ── Filter logic ─────────────────────────────────────────────────────────
  const filtered = useMemo(() => {
    return signals.filter(s => {
      const q = debouncedSearch.toLowerCase()
      const matchSearch = !q ||
        s.title?.toLowerCase().includes(q)    ||
        s.source?.toLowerCase().includes(q)   ||
        s.category?.toLowerCase().includes(q) ||
        s.raw_text?.toLowerCase().includes(q) ||
        s.extracted_claim?.toLowerCase().includes(q)
      const matchSeverity = severity === 'All' || s.severity === severity
      const matchStatus   = status   === 'All' || s.status   === status
      const matchCategory = category === 'All' || s.category === category
      return matchSearch && matchSeverity && matchStatus && matchCategory
    })
  }, [signals, debouncedSearch, severity, status, category])

  const hasFilters = search || severity !== 'All' || status !== 'All' || category !== 'All'

  const clearFilters = () => {
    setSearch('')
    setSeverity('All')
    setStatus('All')
    setCategory('All')
  }

  const handleRefresh = async () => {
    setRefreshing(true)
    await refreshSignals()
    setRefreshing(false)
  }

  const handleExport = () => {
    const csv = [
      ['ID', 'Title', 'Source', 'Category', 'Severity', 'Status', 'Risk Score', 'Verdict', 'Language', 'Detected At'],
      ...filtered.map(s => [
        s.id,
        s.title,
        s.source,
        s.category,
        s.severity,
        s.status,
        s.risk_score ? (s.risk_score <= 1 ? Math.round(s.risk_score * 100) : Math.round(s.risk_score)) + '%' : '',
        s.verdict || '',
        s.language || '',
        s.created_at,
      ])
    ].map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\n')

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url  = URL.createObjectURL(blob)
    const a    = document.createElement('a')
    a.href     = url
    a.download = `fracta-claims-${Date.now()}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="flex h-full">
      {/* Main panel */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">

        {/* Live ticker */}
        <LiveFeedTicker />

        {/* Header */}
        <div className="px-6 pt-5 pb-4 border-b border-border flex-shrink-0">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-bold text-text-primary flex items-center gap-2">
                Claims Feed
                {realtimeConnected && (
                  <span className="flex items-center gap-1.5 text-xxs font-medium text-accent-green px-2 py-0.5 bg-accent-green/10 border border-accent-green/20 rounded-full">
                    <span className="w-1.5 h-1.5 bg-accent-green rounded-full animate-pulse" />
                    Live
                  </span>
                )}
              </h2>
              <p className="text-xs text-text-muted mt-0.5">
                {loading ? 'Loading...' : `${filtered.length} of ${signals.length} claims`}
              </p>
            </div>

            <div className="flex items-center gap-2">
              {hasFilters && (
                <button onClick={clearFilters} className="btn-ghost text-xs flex items-center gap-1.5 text-accent-red">
                  <X className="w-3.5 h-3.5" />
                  Clear filters
                </button>
              )}
              <button
                onClick={handleRefresh}
                disabled={refreshing || loading}
                className="btn-secondary text-xs flex items-center gap-1.5"
                title="Refresh from server"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                Refresh
              </button>
              <button onClick={handleExport} disabled={filtered.length === 0} className="btn-secondary text-xs flex items-center gap-1.5">
                <Download className="w-3.5 h-3.5" />
                Export CSV
              </button>
            </div>
          </div>

          {/* Error banner */}
          {fetchError && (
            <div className="flex items-start gap-2.5 p-3 mb-3 bg-accent-red/10 border border-accent-red/20 rounded-lg">
              <AlertCircle className="w-4 h-4 text-accent-red flex-shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0">
                <p className="text-xs text-accent-red font-medium">Failed to load claims</p>
                <p className="text-xxs text-accent-red/70 mt-0.5">{fetchError}</p>
              </div>
              <button onClick={handleRefresh} className="text-xxs text-accent-red underline flex-shrink-0">Retry</button>
            </div>
          )}

          {/* Search */}
          <div className="relative mb-3">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search by title, source, category, or raw text..."
              className="input pl-9 h-9"
            />
            {search && (
              <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary">
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Filter chips */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide pb-0.5">
              <span className="text-xxs text-text-muted uppercase tracking-wider flex-shrink-0 w-16">Severity</span>
              {SEVERITIES.map(s => (
                <FilterChip key={s} label={s} active={severity === s} onClick={() => setSeverity(s)} />
              ))}
            </div>
            <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide pb-0.5">
              <span className="text-xxs text-text-muted uppercase tracking-wider flex-shrink-0 w-16">Status</span>
              {STATUSES.map(s => (
                <FilterChip key={s} label={s} active={status === s} onClick={() => setStatus(s)} />
              ))}
            </div>
            {/* Categories are dynamic — derived from actual ml_category values in DB */}
            {availableCategories.length > 1 && (
              <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide pb-0.5">
                <span className="text-xxs text-text-muted uppercase tracking-wider flex-shrink-0 w-16">Category</span>
                {availableCategories.map(c => (
                  <FilterChip key={c} label={c} active={category === c} onClick={() => setCategory(c)} />
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Table */}
        <div className="flex-1 overflow-y-auto">
          <SignalTable
            signals={filtered}
            loading={loading}
            onSelectSignal={(s) => setSelectedSignal(selectedSignal?.id === s.id ? null : s)}
          />
        </div>
      </div>

      {/* Detail side panel */}
      {selectedSignal && (
        <SignalDetailPanel
          signal={selectedSignal}
          onClose={() => setSelectedSignal(null)}
        />
      )}
    </div>
  )
}

export default SignalsPage