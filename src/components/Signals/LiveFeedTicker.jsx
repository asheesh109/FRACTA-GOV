import React, { useEffect, useRef, useState } from 'react'
import { Radio, Zap, AlertTriangle } from 'lucide-react'
import { useApp } from '../../context/AppContext'

const SEVERITY_STYLES = {
  Critical: { text: 'text-accent-red', bg: 'bg-accent-red/10', dot: 'bg-accent-red' },
  High: { text: 'text-accent-yellow', bg: 'bg-accent-yellow/10', dot: 'bg-accent-yellow' },
  Medium: { text: 'text-accent', bg: 'bg-accent/10', dot: 'bg-accent' },
  Low: { text: 'text-text-muted', bg: 'bg-white/5', dot: 'bg-text-muted' },
}

const TickerItem = ({ signal }) => {
  const style = SEVERITY_STYLES[signal.severity] || SEVERITY_STYLES.Low
  return (
    <span
      className={`inline-flex items-center gap-2 px-3 py-1 rounded-lg mx-2 flex-shrink-0 ${style.bg} border border-white/5`}
    >
      <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${style.dot} ${signal.severity === 'Critical' ? 'animate-pulse' : ''}`} />
      <span className={`text-xxs font-semibold ${style.text} uppercase tracking-widest`}>{signal.severity}</span>
      <span className="text-xxs text-text-muted">·</span>
      <span className="text-xxs text-text-secondary">{signal.source}</span>
      <span className="text-xxs text-text-muted">·</span>
      <span className="text-xxs text-text-secondary truncate max-w-[200px]">{signal.title}</span>
    </span>
  )
}

const LiveFeedTicker = () => {
  const { signals, realtimeConnected } = useApp()
  const containerRef = useRef(null)
  const animRef = useRef(null)
  const posRef = useRef(0)
  const [tickerSignals] = useState(() =>
    [...signals].sort((a, b) => new Date(b.created_at) - new Date(a.created_at)).slice(0, 12)
  )

  // CSS-driven infinite scroll animation
  useEffect(() => {
    const el = containerRef.current
    if (!el) return

    let animationId
    let pos = 0
    const speed = 0.4 // px per frame

    const tick = () => {
      pos -= speed
      const totalWidth = el.scrollWidth / 2
      if (Math.abs(pos) >= totalWidth) pos = 0
      el.style.transform = `translateX(${pos}px)`
      animationId = requestAnimationFrame(tick)
    }

    animationId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(animationId)
  }, [tickerSignals])

  if (tickerSignals.length === 0) return null

  const doubled = [...tickerSignals, ...tickerSignals]

  return (
    <div className="flex items-center h-9 bg-surface/60 border-b border-border overflow-hidden flex-shrink-0 select-none">
      {/* Left badge */}
      <div className="flex items-center gap-2 px-3 border-r border-border h-full flex-shrink-0 bg-surface z-10">
        <Radio className="w-3 h-3 text-accent-green" />
        <span className="text-xxs font-bold text-accent-green uppercase tracking-widest">Live</span>
        {realtimeConnected && (
          <span className="w-1.5 h-1.5 bg-accent-green rounded-full animate-pulse" />
        )}
      </div>

      {/* Scrolling ticker */}
      <div className="flex-1 overflow-hidden relative">
        <div ref={containerRef} className="flex items-center will-change-transform">
          {doubled.map((signal, i) => (
            <TickerItem key={`${signal.id}-${i}`} signal={signal} />
          ))}
        </div>
      </div>

      {/* Right count badge */}
      <div className="flex items-center gap-1.5 px-3 border-l border-border h-full flex-shrink-0 bg-surface">
        <Zap className="w-3 h-3 text-accent-red" />
        <span className="text-xxs text-accent-red font-bold">
          {signals.filter(s => s.severity === 'Critical').length} critical
        </span>
      </div>
    </div>
  )
}

export default LiveFeedTicker
