import React from 'react'

const VARIANTS = {
  primary: 'bg-primary/20 text-primary border-primary/30',
  green: 'bg-accent-green/20 text-accent-green border-accent-green/30',
  red: 'bg-accent-red/20 text-accent-red border-accent-red/30',
  yellow: 'bg-accent-yellow/20 text-accent-yellow border-accent-yellow/30',
  blue: 'bg-accent/20 text-accent border-accent/30',
  muted: 'bg-white/5 text-text-muted border-white/10',
  purple: 'bg-primary/20 text-primary-light border-primary/30',
}

const SEVERITY_MAP = {
  Critical: 'red',
  High: 'yellow',
  Medium: 'blue',
  Low: 'muted',
}

const STATUS_MAP = {
  active: 'green',
  Active: 'green',
  paused: 'yellow',
  Reviewing: 'yellow',
  inactive: 'muted',
  Resolved: 'muted',
  Archived: 'muted',
  Escalated: 'red',
  Pending: 'blue',
}

const Badge = ({ children, variant = 'primary', dot = false, pulse = false, className = '' }) => {
  const style = VARIANTS[variant] || VARIANTS.primary
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xxs font-semibold uppercase tracking-wide border ${style} ${className}`}>
      {dot && (
        <span className={`w-1.5 h-1.5 rounded-full bg-current flex-shrink-0 ${pulse ? 'animate-pulse' : ''}`} />
      )}
      {children}
    </span>
  )
}

export const SeverityBadge = ({ severity }) => {
  const variant = SEVERITY_MAP[severity] || 'muted'
  return <Badge variant={variant} dot>{severity}</Badge>
}

export const StatusBadge = ({ status }) => {
  const variant = STATUS_MAP[status] || 'muted'
  const isPulse = status === 'active' || status === 'Active'
  return <Badge variant={variant} dot pulse={isPulse}>{status}</Badge>
}

export default Badge
