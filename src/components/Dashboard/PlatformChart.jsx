import React, { useMemo } from 'react'
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts'
import { useApp } from '../../context/AppContext'

const PLATFORM_COLORS = {
  'twitter/x':  '#6C63FF',
  twitter:      '#6C63FF',
  telegram:     '#00D4FF',
  facebook:     '#FF4560',
  tiktok:       '#FFB347',
  youtube:      '#00FF88',
  reddit:       '#FF6B35',
  whatsapp:     '#25D366',
  instagram:    '#E1306C',
  linkedin:     '#0A66C2',
  other:        '#606080',
}

const platformKey = (src = '') => src.toLowerCase().replace(/[/\s]/g, '').replace('x', 'twitter/x') || 'other'
const colorFor = (src) => {
  const key = platformKey(src)
  return PLATFORM_COLORS[key] || PLATFORM_COLORS[src.toLowerCase()] || PLATFORM_COLORS.other
}

const CustomTooltip = ({ active, payload }) => {
  if (!active || !payload?.length) return null
  const d = payload[0]
  return (
    <div className="bg-surface border border-border rounded-xl px-3 py-2.5 shadow-modal text-xs">
      <div className="flex items-center gap-2">
        <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: d.payload.color }} />
        <span className="text-text-secondary">{d.payload.name}:</span>
        <span className="font-semibold text-text-primary">{d.payload.count}</span>
        <span className="text-text-muted">({d.value}%)</span>
      </div>
    </div>
  )
}

const PlatformChart = () => {
  const { signals } = useApp()

  const platformData = useMemo(() => {
    if (!signals.length) return []

    // Count signals per platform (using source field)
    const counts = {}
    signals.forEach(s => {
      const name = s.source || s.platform || 'Unknown'
      counts[name] = (counts[name] || 0) + 1
    })

    const total = signals.length
    const sorted = Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6) // top 6 platforms

    // Anything outside top 6 goes into "Other"
    const topTotal = sorted.reduce((acc, [, n]) => acc + n, 0)
    const otherCount = total - topTotal

    const result = sorted.map(([name, count]) => ({
      name,
      value: Math.round((count / total) * 100),
      count,
      color: colorFor(name),
    }))

    if (otherCount > 0) {
      result.push({
        name:  'Other',
        value: Math.round((otherCount / total) * 100),
        count: otherCount,
        color: PLATFORM_COLORS.other,
      })
    }

    return result
  }, [signals])

  // Fallback when no signals
  const displayData = platformData.length > 0 ? platformData : [
    { name: 'Twitter/X', value: 38, count: 0, color: '#6C63FF' },
    { name: 'Telegram',  value: 22, count: 0, color: '#00D4FF' },
    { name: 'Facebook',  value: 18, count: 0, color: '#FF4560' },
    { name: 'TikTok',    value: 12, count: 0, color: '#FFB347' },
    { name: 'YouTube',   value:  7, count: 0, color: '#00FF88' },
    { name: 'Other',     value:  3, count: 0, color: '#606080' },
  ]

  return (
    <div className="card p-5">
      <div className="mb-4">
        <h3 className="text-sm font-semibold text-text-primary">Platform Distribution</h3>
        <p className="text-xs text-text-muted mt-0.5">
          {signals.length > 0 ? `${signals.length} signals across ${displayData.length} sources` : 'Signal sources breakdown'}
        </p>
      </div>

      <div className="flex items-center gap-4">
        {/* Donut */}
        <div className="relative flex-shrink-0" style={{ width: 130, height: 130 }}>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={displayData}
                cx="50%"
                cy="50%"
                innerRadius={38}
                outerRadius={58}
                paddingAngle={3}
                dataKey="value"
                strokeWidth={0}
              >
                {displayData.map((entry, idx) => (
                  <Cell key={idx} fill={entry.color} opacity={0.85} />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
            </PieChart>
          </ResponsiveContainer>
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <span className="text-lg font-bold text-text-primary">{displayData.length}</span>
            <span className="text-xxs text-text-muted">Sources</span>
          </div>
        </div>

        {/* Legend */}
        <div className="flex-1 space-y-1.5 min-w-0">
          {displayData.map(item => (
            <div key={item.name} className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: item.color }} />
              <span className="text-xs text-text-secondary truncate flex-1">{item.name}</span>
              <div className="flex items-center gap-1.5 flex-shrink-0">
                <div className="w-14 h-1 bg-border rounded-full overflow-hidden">
                  <div className="h-full rounded-full" style={{ width: `${item.value}%`, backgroundColor: item.color }} />
                </div>
                <span className="text-xxs text-text-muted w-6 text-right">{item.value}%</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default PlatformChart