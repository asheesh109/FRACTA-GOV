import React, { useMemo } from 'react'
import { Radio, Bot, ShieldAlert, Users, Activity } from 'lucide-react'
import { useApp } from '../context/AppContext'
import StatCard from '../components/UI/StatCard'
import StatsRow from '../components/Dashboard/StatsRow'
import ThreatChart from '../components/Dashboard/ThreatChart'
import PlatformChart from '../components/Dashboard/PlatformChart'
import RecentSignals from '../components/Dashboard/RecentSignals'
import AgentStatusPanel from '../components/Dashboard/AgentStatusPanel'
import { SkeletonCard } from '../components/UI/Skeleton'

const formatReach = (n) => {
  if (n >= 1000000) return `${(n / 1000000).toFixed(1)}M`
  if (n >= 1000) return `${(n / 1000).toFixed(0)}K`
  return String(n)
}

const DashboardPage = () => {
  const { stats: appStats, loading, realtimeConnected } = useApp()

  const secondaryStats = useMemo(
    () => [
      {
        label: 'Resolved Today',
        value: appStats.resolvedToday,
        change: 12,
        sparkline: [1, 3, 2, 4, 3, 5, 4, 6],
        sparklineColor: '#00FF88',
      },
      {
        label: 'Critical Signals',
        value: appStats.criticalSignals,
        change: -4,
        sparkline: [4, 3, 5, 3, 4, 2, 3, 2],
        sparklineColor: '#FF4560',
      },
      {
        label: 'Agent Accuracy',
        value: parseFloat(appStats.averageAccuracy),
        suffix: '%',
        sparkline: [91, 93, 92, 94, 93, 95, 94, 94],
        sparklineColor: '#6C63FF',
      },
      {
        label: 'Platforms Tracked',
        value: 6,
        sparkline: [5, 5, 5, 6, 6, 6, 6, 6],
        sparklineColor: '#00D4FF',
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [appStats.resolvedToday, appStats.criticalSignals, appStats.averageAccuracy]
  )

  if (loading) {
    return (
      <div className="p-6 space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6 animate-fade-in">
      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-text-primary">Intelligence Overview</h2>
          <p className="text-xs text-text-muted mt-0.5">
            {new Date().toLocaleDateString('en-US', {
              weekday: 'long',
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            })}
          </p>
        </div>
        {realtimeConnected && (
          <div className="flex items-center gap-2 px-3 py-1.5 bg-accent-green/10 border border-accent-green/20 rounded-lg">
            <Activity className="w-3.5 h-3.5 text-accent-green" />
            <span className="text-xxs font-medium text-accent-green uppercase tracking-widest">
              Live Feed Active
            </span>
          </div>
        )}
      </div>

      {/* Primary stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Active Threats"
          value={appStats.activeThreats}
          icon={ShieldAlert}
          color="red"
          trend="up"
          trendValue="+3 since 1h ago"
          subtitle="Requires immediate attention"
        />
        <StatCard
          title="Total Signals"
          value={appStats.totalSignals}
          icon={Radio}
          color="blue"
          trend="up"
          trendValue="+12% today"
          subtitle="Ingested across all platforms"
        />
        <StatCard
          title="Active Agents"
          value={`${appStats.activeAgents}/${appStats.totalAgents}`}
          icon={Bot}
          color="primary"
          subtitle={`${appStats.averageAccuracy}% avg accuracy`}
        />
        <StatCard
          title="Total Reach"
          value={formatReach(appStats.totalReach)}
          icon={Users}
          color="green"
          subtitle="Potential audience exposed"
          trend="down"
          trendValue="-8% vs yesterday"
        />
      </div>

      {/* Secondary animated stats with sparklines */}
      <StatsRow items={secondaryStats} />

      {/* Main charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2">
          <ThreatChart />
        </div>
        <div>
          <PlatformChart />
        </div>
      </div>

      {/* Bottom panels */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <RecentSignals />
        <AgentStatusPanel />
      </div>
    </div>
  )
}

export default DashboardPage