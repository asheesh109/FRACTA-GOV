import React from 'react'
import { TrendingUp, TrendingDown, Minus } from 'lucide-react'

const StatCard = ({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
  trendValue,
  color = 'primary',
  loading = false,
  className = '',
}) => {
  const colorMap = {
    primary: { icon: 'text-primary', bg: 'bg-primary/10', border: 'border-primary/20', glow: 'shadow-glow' },
    green: { icon: 'text-accent-green', bg: 'bg-accent-green/10', border: 'border-accent-green/20', glow: 'shadow-glow-green' },
    red: { icon: 'text-accent-red', bg: 'bg-accent-red/10', border: 'border-accent-red/20', glow: 'shadow-glow-red' },
    blue: { icon: 'text-accent', bg: 'bg-accent/10', border: 'border-accent/20', glow: 'shadow-glow-accent' },
    yellow: { icon: 'text-accent-yellow', bg: 'bg-accent-yellow/10', border: 'border-accent-yellow/20', glow: '' },
  }

  const c = colorMap[color] || colorMap.primary

  if (loading) {
    return (
      <div className={`card p-5 ${className}`}>
        <div className="flex items-start justify-between">
          <div className="space-y-3 flex-1">
            <div className="skeleton h-3 w-24 rounded" />
            <div className="skeleton h-8 w-16 rounded" />
            <div className="skeleton h-2.5 w-32 rounded" />
          </div>
          <div className="skeleton w-10 h-10 rounded-lg" />
        </div>
      </div>
    )
  }

  return (
    <div className={`card p-5 transition-all duration-250 hover:border-border-light hover:shadow-card-hover group ${className}`}>
      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <p className="text-xs font-medium text-text-muted uppercase tracking-wider mb-2">{title}</p>
          <p className="text-2xl font-bold text-text-primary tabular-nums leading-none mb-1">
            {typeof value === 'number' ? value.toLocaleString() : value}
          </p>
          {subtitle && (
            <p className="text-xs text-text-muted mt-1.5 leading-relaxed">{subtitle}</p>
          )}
          {trendValue !== undefined && (
            <div className="flex items-center gap-1 mt-2">
              {trend === 'up' ? (
                <TrendingUp className="w-3 h-3 text-accent-green" />
              ) : trend === 'down' ? (
                <TrendingDown className="w-3 h-3 text-accent-red" />
              ) : (
                <Minus className="w-3 h-3 text-text-muted" />
              )}
              <span className={`text-xxs font-medium ${
                trend === 'up' ? 'text-accent-green' :
                trend === 'down' ? 'text-accent-red' : 'text-text-muted'
              }`}>
                {trendValue}
              </span>
              <span className="text-xxs text-text-muted">vs last 24h</span>
            </div>
          )}
        </div>

        {Icon && (
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ml-3
            ${c.bg} border ${c.border} group-hover:${c.glow} transition-shadow duration-250`}>
            <Icon className={`w-5 h-5 ${c.icon}`} />
          </div>
        )}
      </div>
    </div>
  )
}

export default StatCard
