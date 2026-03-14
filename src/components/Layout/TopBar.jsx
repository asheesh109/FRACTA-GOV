import React, { useState, useRef, useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Search, Bell, ChevronDown, Plus, Zap, X, Clock } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useApp } from '../../context/AppContext'

const PAGE_TITLES = {
  '/dashboard': { title: 'Overview', subtitle: 'Intelligence dashboard' },
  '/signals': { title: 'Signals', subtitle: 'Live threat monitoring' },
  '/agents': { title: 'Agents', subtitle: 'Automated intelligence agents' },
  '/agents/builder': { title: 'Agent Builder', subtitle: 'Visual workflow canvas' },
  '/reports': { title: 'Reports', subtitle: 'Intelligence reporting' },
  '/settings': { title: 'Settings', subtitle: 'System configuration' },
}

const SearchModal = ({ isOpen, onClose }) => {
  const [query, setQuery] = useState('')
  const inputRef = useRef(null)
  const navigate = useNavigate()
  const { signals, agents } = useApp()

  useEffect(() => {
    if (isOpen && inputRef.current) {
      setTimeout(() => inputRef.current?.focus(), 50)
    }
  }, [isOpen])

  const results = query.length > 1 ? [
    ...signals.filter(s =>
      s.title?.toLowerCase().includes(query.toLowerCase()) ||
      s.source?.toLowerCase().includes(query.toLowerCase()) ||
      s.category?.toLowerCase().includes(query.toLowerCase())
    ).slice(0, 3).map(s => ({ type: 'signal', item: s })),
    ...agents.filter(a =>
      a.name?.toLowerCase().includes(query.toLowerCase()) ||
      a.description?.toLowerCase().includes(query.toLowerCase())
    ).slice(0, 3).map(a => ({ type: 'agent', item: a })),
  ] : []

  const quickLinks = [
    { label: 'View all signals', path: '/signals' },
    { label: 'Manage agents', path: '/agents' },
    { label: 'Create new agent', path: '/agents/builder' },
    { label: 'Generate report', path: '/reports' },
  ]

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center pt-20">
      <div className="absolute inset-0 bg-bg/80 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-xl bg-surface border border-border rounded-2xl shadow-modal animate-slide-up overflow-hidden">
        {/* Search input */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-border">
          <Search className="w-4 h-4 text-text-muted flex-shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search signals, agents, reports..."
            className="flex-1 bg-transparent text-text-primary placeholder-text-muted text-sm outline-none"
          />
          {query && (
            <button onClick={() => setQuery('')} className="text-text-muted hover:text-text-primary">
              <X className="w-4 h-4" />
            </button>
          )}
          <kbd className="px-1.5 py-0.5 text-xxs font-mono text-text-muted border border-border rounded">ESC</kbd>
        </div>

        {/* Results or quick links */}
        <div className="max-h-80 overflow-y-auto p-2">
          {results.length > 0 ? (
            <div className="space-y-1">
              {results.map(({ type, item }) => (
                <button
                  key={item.id}
                  onClick={() => { navigate(type === 'signal' ? '/signals' : '/agents'); onClose() }}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-white/5 text-left transition-colors"
                >
                  <span className={`badge ${type === 'signal' ? 'badge-blue' : 'badge-primary'}`}>{type}</span>
                  <span className="text-sm text-text-primary truncate">{item.title || item.name}</span>
                </button>
              ))}
            </div>
          ) : query.length > 1 ? (
            <div className="py-8 text-center text-text-muted text-sm">No results found</div>
          ) : (
            <div>
              <p className="text-xxs text-text-muted uppercase tracking-widest px-3 py-2">Quick Navigation</p>
              {quickLinks.map(link => (
                <button
                  key={link.path}
                  onClick={() => { navigate(link.path); onClose() }}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-white/5 text-left transition-colors"
                >
                  <Clock className="w-3.5 h-3.5 text-text-muted" />
                  <span className="text-sm text-text-secondary">{link.label}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

const TopBar = () => {
  const location = useLocation()
  const navigate = useNavigate()
  const { userName, userRole } = useAuth()
  const { stats } = useApp()
  const [searchOpen, setSearchOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)

  const pageInfo = PAGE_TITLES[location.pathname] || { title: 'Fracta', subtitle: '' }

  // Keyboard shortcut
  useEffect(() => {
    const handler = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        setSearchOpen(true)
      }
      if (e.key === 'Escape') {
        setSearchOpen(false)
        setNotifOpen(false)
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  return (
    <>
      <header className="h-14 flex items-center justify-between px-5 border-b border-border bg-surface/80 backdrop-blur-sm flex-shrink-0">
        {/* Left: Page title */}
        <div className="flex items-center gap-3">
          <div>
            <h1 className="text-sm font-semibold text-text-primary leading-none">{pageInfo.title}</h1>
            <p className="text-xxs text-text-muted mt-0.5">{pageInfo.subtitle}</p>
          </div>
        </div>

        {/* Center: search trigger */}
        <button
          onClick={() => setSearchOpen(true)}
          className="hidden md:flex items-center gap-2 px-3 py-1.5 bg-bg/60 border border-border rounded-lg
            text-text-muted hover:border-border-light hover:text-text-secondary text-xs transition-all duration-150
            w-48 justify-between"
        >
          <div className="flex items-center gap-2">
            <Search className="w-3.5 h-3.5" />
            <span>Search...</span>
          </div>
          <kbd className="px-1 py-0.5 text-xxs font-mono border border-border rounded">⌘K</kbd>
        </button>

        {/* Right: actions */}
        <div className="flex items-center gap-1">
         

          {/* Critical alert badge */}
          {stats?.criticalSignals > 0 && (
            <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 bg-accent-red/10 border border-accent-red/30 rounded-lg">
              <Zap className="w-3 h-3 text-accent-red animate-pulse" />
              <span className="text-xxs font-bold text-accent-red">{stats.criticalSignals} Critical</span>
            </div>
          )}

          {/* Notifications */}
          <div className="relative">
            <button
              onClick={() => setNotifOpen(!notifOpen)}
              className="btn-icon relative"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
              {stats?.activeThreats > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-accent-red rounded-full border border-surface" />
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 top-full mt-2 w-72 bg-surface border border-border rounded-xl shadow-modal z-50 animate-fade-in overflow-hidden">
                <div className="flex items-center justify-between px-4 py-3 border-b border-border">
                  <span className="text-sm font-semibold text-text-primary">Notifications</span>
                  <span className="badge badge-red">{stats?.activeThreats} new</span>
                </div>
                <div className="divide-y divide-border/50">
                  {[
                    { text: 'Critical: Cross-platform coordinated op detected', time: '2m ago', type: 'critical' },
                    { text: 'Agent SentinelWatch completed analysis cycle', time: '8m ago', type: 'info' },
                    { text: 'New deepfake campaign identified via TikTok', time: '15m ago', type: 'warning' },
                  ].map((n, i) => (
                    <div key={i} className="flex items-start gap-3 px-4 py-3 hover:bg-white/[0.02] cursor-pointer transition-colors">
                      <div className={`w-1.5 h-1.5 rounded-full mt-1.5 flex-shrink-0 ${
                        n.type === 'critical' ? 'bg-accent-red' :
                        n.type === 'warning' ? 'bg-accent-yellow' : 'bg-primary'
                      }`} />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-text-secondary leading-snug">{n.text}</p>
                        <p className="text-xxs text-text-muted mt-1">{n.time}</p>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="px-4 py-2.5 border-t border-border">
                  <button className="text-xs text-primary hover:text-primary-light transition-colors">
                    View all notifications
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* User */}
          <div className="flex items-center gap-2 pl-2 border-l border-border ml-1">
            <div className="w-7 h-7 rounded-lg bg-primary/20 border border-primary/30 flex items-center justify-center">
              <span className="text-xs font-bold text-primary">{userName?.charAt(0).toUpperCase()}</span>
            </div>
            <div className="hidden sm:block">
              <div className="text-xs font-medium text-text-primary">{userName}</div>
              <div className="text-xxs text-text-muted">Admin</div>
            </div>
          </div>
        </div>
      </header>

      <SearchModal isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  )
}

export default TopBar