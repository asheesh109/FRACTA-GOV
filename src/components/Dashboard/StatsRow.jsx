import React, { useEffect, useRef } from 'react'
import { TrendingUp, TrendingDown, Activity } from 'lucide-react'

/**
 * AnimatedNumber — smoothly counts up to a target value
 */
const AnimatedNumber = ({ value, duration = 1200, prefix = '', suffix = '' }) => {
  const ref = useRef(null)
  const startRef = useRef(null)
  const rafRef = useRef(null)

  useEffect(() => {
    const target = typeof value === 'number' ? value : parseFloat(value) || 0
    const start = performance.now()
    startRef.current = start

    const animate = (now) => {
      const elapsed = now - start
      const progress = Math.min(elapsed / duration, 1)
      // Ease-out cubic
      const eased = 1 - Math.pow(1 - progress, 3)
      const current = Math.round(eased * target)

      if (ref.current) {
        ref.current.textContent = `${prefix}${current.toLocaleString()}${suffix}`
      }

      if (progress < 1) {
        rafRef.current = requestAnimationFrame(animate)
      }
    }

    rafRef.current = requestAnimationFrame(animate)
    return () => rafRef.current && cancelAnimationFrame(rafRef.current)
  }, [value, duration, prefix, suffix])

  return (
    <span
      ref={ref}
      className="tabular-nums"
      aria-live="polite"
    >
      {prefix}{typeof value === 'number' ? '0' : value}{suffix}
    </span>
  )
}

/**
 * MiniSparkline — tiny inline SVG sparkline chart
 */
const MiniSparkline = ({ data, color = '#6C63FF', width = 64, height = 24 }) => {
  if (!data || data.length < 2) return null

  const max = Math.max(...data)
  const min = Math.min(...data)
  const range = max - min || 1

  const points = data.map((v, i) => {
    const x = (i / (data.length - 1)) * width
    const y = height - ((v - min) / range) * height * 0.85 - 2
    return `${x},${y}`
  }).join(' ')

  const area = `M 0,${height} L ${points.split(' ').map(p => p).join(' L ')} L ${width},${height} Z`

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="flex-shrink-0">
      <defs>
        <linearGradient id={`spark-grad-${color.replace('#','')}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.3" />
          <stop offset="100%" stopColor={color} stopOpacity="0.02" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#spark-grad-${color.replace('#','')})`} />
      <polyline points={points} fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

const StatsRow = ({ items }) => {
  if (!items || items.length === 0) return null

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      {items.map((item) => (
        <div
          key={item.label}
          className="card px-4 py-3.5 flex items-center justify-between gap-3 group
            hover:border-border-light transition-all duration-250"
        >
          <div className="min-w-0">
            <p className="text-xxs text-text-muted uppercase tracking-wider mb-1">{item.label}</p>
            <p className="text-xl font-bold text-text-primary leading-none">
              <AnimatedNumber value={item.value} prefix={item.prefix} suffix={item.suffix} />
            </p>
            {item.change !== undefined && (
              <div className="flex items-center gap-1 mt-1.5">
                {item.change > 0 ? (
                  <TrendingUp className="w-3 h-3 text-accent-green" />
                ) : item.change < 0 ? (
                  <TrendingDown className="w-3 h-3 text-accent-red" />
                ) : (
                  <Activity className="w-3 h-3 text-text-muted" />
                )}
                <span className={`text-xxs font-medium ${
                  item.change > 0 ? 'text-accent-green' :
                  item.change < 0 ? 'text-accent-red' : 'text-text-muted'
                }`}>
                  {item.change > 0 ? '+' : ''}{item.change}%
                </span>
                <span className="text-xxs text-text-muted">24h</span>
              </div>
            )}
          </div>

          {item.sparkline && (
            <MiniSparkline
              data={item.sparkline}
              color={item.sparklineColor || '#6C63FF'}
            />
          )}
        </div>
      ))}
    </div>
  )
}

export { AnimatedNumber, MiniSparkline }
export default StatsRow
