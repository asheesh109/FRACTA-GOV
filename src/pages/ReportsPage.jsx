import React, { useState, useMemo } from 'react'
import {
  FileBarChart, Download, Bot, Radio, AlertTriangle,
  Clock, CheckCircle, Loader, RefreshCw
} from 'lucide-react'
import { useApp } from '../context/AppContext'
import { useToast } from '../context/ToastContext'
import { generateAgentReport } from '../lib/generateReport'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts'

// ── Report templates ──────────────────────────────────────────
const REPORT_TEMPLATES = [
  {
    id: 'agent-performance',
    title: 'Agent Performance Report',
    description: 'Comprehensive analysis of all agent activity, accuracy metrics, and detection rates',
    icon: Bot,
    color: '#6C63FF',
    estimated: '~2 pages',
  },
  {
    id: 'threat-summary',
    title: 'Threat Intelligence Summary',
    description: 'Executive-level overview of current threat landscape and signal statistics',
    icon: AlertTriangle,
    color: '#FF4560',
    estimated: '~3 pages',
  },
  {
    id: 'signal-analysis',
    title: 'Signal Analysis Report',
    description: 'Deep-dive into signal patterns, platform distribution, and severity trends',
    icon: Radio,
    color: '#00D4FF',
    estimated: '~4 pages',
  },
  {
    id: 'weekly-digest',
    title: 'Weekly Intelligence Digest',
    description: 'Automated 7-day summary of all platform activity and key findings',
    icon: Clock,
    color: '#00FF88',
    estimated: '~5 pages',
  },
]

// ── Tooltip ───────────────────────────────────────────────────
const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-surface border border-border rounded-xl px-3 py-2 shadow-modal text-xs">
      <p className="text-text-muted mb-1">{label}</p>
      {payload.map(p => (
        <div key={p.dataKey} className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-sm flex-shrink-0" style={{ backgroundColor: p.fill }} />
          <span className="text-text-secondary capitalize">{p.dataKey}:</span>
          <span className="font-bold text-text-primary">{p.value}</span>
        </div>
      ))}
    </div>
  )
}

// ── ReportsPage ───────────────────────────────────────────────
const ReportsPage = () => {
  const { agents, signals, stats } = useApp()
  const toast = useToast()
  const [generating, setGenerating] = useState(null)
  const [selectedAgent, setSelectedAgent] = useState(null)

  // Report history persisted to sessionStorage
  const [history, setHistory] = useState(() => {
    try {
      const stored = sessionStorage.getItem('fracta_report_history')
      return stored ? JSON.parse(stored) : []
    } catch { return [] }
  })

  const saveHistory = (updated) => {
    try { sessionStorage.setItem('fracta_report_history', JSON.stringify(updated)) } catch {}
    setHistory(updated)
  }

  // Active agent (default to first)
  const activeAgent = selectedAgent || agents[0] || null

  // ── Weekly bar chart — derived from real signals ────────────
  // Bucket signals into the last 7 days
  const weeklyData = useMemo(() => {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
    const now   = new Date()

    return Array.from({ length: 7 }, (_, i) => {
      const date    = new Date(now)
      date.setDate(now.getDate() - (6 - i))
      date.setHours(0, 0, 0, 0)
      const nextDay = new Date(date)
      nextDay.setDate(date.getDate() + 1)

      const daySignals = signals.filter(s => {
        const ts = new Date(s.created_at).getTime()
        return ts >= date.getTime() && ts < nextDay.getTime()
      })

      return {
        day:     days[date.getDay()],
        signals: daySignals.length,
        threats: daySignals.filter(s => s.severity === 'Critical' || s.severity === 'High').length,
      }
    })
  }, [signals])

  const totalWeekSignals  = weeklyData.reduce((a, d) => a + d.signals, 0)
  const totalWeekThreats  = weeklyData.reduce((a, d) => a + d.threats, 0)

  // ── Generate PDF ────────────────────────────────────────────
  const handleGenerate = async (template) => {
    setGenerating(template.id)
    toast.info(`Generating ${template.title}…`, 'Building PDF')
    await new Promise(r => setTimeout(r, 400))

    try {
      const agentForReport = template.id === 'agent-performance'
        ? activeAgent
        : {
            name:             template.title,
            description:      template.description,
            status:           'active',
            type:             'Analysis',
            priority:         'High',
            total_signals:    signals.length,
            threats_detected: stats.criticalSignals + stats.activeThreats,
            actions_taken:    stats.resolvedToday,
            accuracy:         parseFloat(stats.averageAccuracy) || 0,
            created_at:       new Date().toISOString(),
            last_run_at:      new Date().toISOString(),
            ...(activeAgent || {}),
          }

      generateAgentReport(agentForReport, signals.slice(0, 20), [])

      const newEntry = {
        id:       Date.now(),
        name:     template.title,
        date:     new Date().toISOString(),
        pages:    parseInt(template.estimated) || 3,
        template: template.id,
        status:   'completed',
        signals:  signals.length,
      }
      saveHistory([newEntry, ...history].slice(0, 20))
      toast.success('Report downloaded', template.title)
    } catch (err) {
      toast.error('Report generation failed', err.message)
    }
    setGenerating(null)
  }

  const handleAgentReport = async () => {
    if (!activeAgent) return
    setGenerating('agent-single')
    toast.info(`Generating report for ${activeAgent.name}…`)
    await new Promise(r => setTimeout(r, 400))
    try {
      generateAgentReport(activeAgent, signals.slice(0, 20), [])
      const newEntry = {
        id:       Date.now(),
        name:     `${activeAgent.name} — Agent Report`,
        date:     new Date().toISOString(),
        pages:    3,
        template: 'agent-single',
        status:   'completed',
        signals:  signals.length,
      }
      saveHistory([newEntry, ...history].slice(0, 20))
      toast.success('Agent report downloaded', activeAgent.name)
    } catch (err) {
      toast.error('Failed to generate', err.message)
    }
    setGenerating(null)
  }

  return (
    <div className="p-6 space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-text-primary">Reports</h2>
          <p className="text-xs text-text-muted mt-0.5">
            Generate and download intelligence PDF reports
          </p>
        </div>
        {history.length > 0 && (
          <div className="text-xxs text-text-muted">
            {history.length} report{history.length !== 1 ? 's' : ''} generated this session
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* ── Left: templates + agent picker + chart ─────────── */}
        <div className="lg:col-span-2 space-y-5">

          {/* Report templates */}
          <div className="card">
            <div className="px-5 py-4 border-b border-border">
              <h3 className="text-sm font-semibold text-text-primary">Report Templates</h3>
              <p className="text-xs text-text-muted mt-0.5">Click any template to generate and download as PDF</p>
            </div>
            <div className="p-5 grid grid-cols-2 gap-3">
              {REPORT_TEMPLATES.map(template => {
                const Icon      = template.icon
                const isLoading = generating === template.id
                return (
                  <button
                    key={template.id}
                    onClick={() => handleGenerate(template)}
                    disabled={!!generating}
                    className="card p-4 text-left hover:border-border-light hover:shadow-card-hover transition-all group disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    <div className="flex items-start gap-3 mb-3">
                      <div
                        className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
                        style={{ backgroundColor: `${template.color}15`, border: `1px solid ${template.color}30` }}
                      >
                        {isLoading
                          ? <Loader className="w-4 h-4 animate-spin" style={{ color: template.color }} />
                          : <Icon className="w-4 h-4" style={{ color: template.color }} />
                        }
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-text-primary group-hover:text-white transition-colors">
                          {template.title}
                        </p>
                        <p className="text-xxs text-text-muted mt-0.5">{template.estimated}</p>
                      </div>
                    </div>
                    <p className="text-xxs text-text-muted leading-relaxed">{template.description}</p>
                    <div className="flex items-center gap-1.5 mt-3">
                      <Download className="w-3 h-3" style={{ color: template.color }} />
                      <span className="text-xxs font-medium" style={{ color: template.color }}>
                        {isLoading ? 'Generating…' : 'Download PDF'}
                      </span>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Agent-specific report */}
          <div className="card p-5">
            <h3 className="text-sm font-semibold text-text-primary mb-1">Agent-Specific Report</h3>
            <p className="text-xs text-text-muted mb-3">
              Generate a detailed PDF for a single agent including its signal history
            </p>
            <div className="flex items-center gap-3">
              <select
                value={activeAgent?.id || ''}
                onChange={e => setSelectedAgent(agents.find(a => a.id === e.target.value) || null)}
                className="input flex-1"
                disabled={!!generating}
              >
                {agents.length === 0 && <option value="">No agents configured</option>}
                {agents.map(a => (
                  <option key={a.id} value={a.id}>{a.name} ({a.type})</option>
                ))}
              </select>
              <button
                onClick={handleAgentReport}
                disabled={!activeAgent || !!generating}
                className="btn-primary flex-shrink-0 text-sm"
              >
                {generating === 'agent-single'
                  ? <><Loader className="w-4 h-4 animate-spin" /> Generating…</>
                  : <><Download className="w-4 h-4" /> Generate</>
                }
              </button>
            </div>
            {activeAgent && (
              <div className="flex items-center gap-4 mt-3 pt-3 border-t border-border/50">
                <span className="text-xxs text-text-muted">
                  {activeAgent.total_signals?.toLocaleString() || 0} signals processed
                </span>
                <span className="text-xxs text-text-muted">
                  {activeAgent.threats_detected || 0} threats detected
                </span>
                <span className="text-xxs text-text-muted">
                  {activeAgent.accuracy || 0}% accuracy
                </span>
              </div>
            )}
          </div>

          {/* Weekly activity chart — from real signals */}
          <div className="card p-5">
            <div className="flex items-center justify-between mb-1">
              <h3 className="text-sm font-semibold text-text-primary">Weekly Signal Activity</h3>
              <div className="flex items-center gap-3 text-xxs text-text-muted">
                <span>{totalWeekSignals} signals</span>
                <span className="text-accent-red font-medium">{totalWeekThreats} threats</span>
              </div>
            </div>
            <p className="text-xs text-text-muted mb-4">
              Last 7 days — signal ingestion and threat detection
            </p>
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={weeklyData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }} barGap={4}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(42,42,74,0.5)" vertical={false} />
                <XAxis dataKey="day" tick={{ fill: '#606080', fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#606080', fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="signals" fill="#6C63FF" opacity={0.75} radius={[3, 3, 0, 0]} />
                <Bar dataKey="threats" fill="#FF4560" opacity={0.85} radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
            <div className="flex items-center gap-4 mt-2">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm" style={{ background: 'rgba(108,99,255,0.75)' }} />
                <span className="text-xxs text-text-muted">Signals</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm" style={{ background: 'rgba(255,69,96,0.85)' }} />
                <span className="text-xxs text-text-muted">High/Critical threats</span>
              </div>
            </div>
          </div>
        </div>

        {/* ── Right: history + quick stats ───────────────────── */}
        <div className="space-y-5">

          {/* Report history */}
          <div className="card">
            <div className="px-5 py-4 border-b border-border flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-text-primary">Report History</h3>
                <p className="text-xs text-text-muted mt-0.5">This session</p>
              </div>
              {history.length > 0 && (
                <button
                  onClick={() => saveHistory([])}
                  className="text-xxs text-text-muted hover:text-accent-red transition-colors"
                >
                  Clear
                </button>
              )}
            </div>
            <div className="divide-y divide-border/50">
              {history.length === 0 ? (
                <div className="px-5 py-8 text-center">
                  <FileBarChart className="w-8 h-8 text-text-muted mx-auto mb-2 opacity-40" />
                  <p className="text-xs text-text-muted">No reports generated yet</p>
                  <p className="text-xxs text-text-muted mt-1">Generate a report above to see it here</p>
                </div>
              ) : (
                history.slice(0, 10).map(report => (
                  <div key={report.id} className="flex items-start gap-3 px-5 py-3.5 hover:bg-white/[0.02] transition-colors">
                    <div className="w-8 h-8 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <FileBarChart className="w-4 h-4 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-text-primary truncate">{report.name}</p>
                      <p className="text-xxs text-text-muted mt-0.5">
                        {new Date(report.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        {' · '}{report.pages} pages
                        {report.signals ? ` · ${report.signals} signals` : ''}
                      </p>
                    </div>
                    <CheckCircle className="w-3.5 h-3.5 text-accent-green flex-shrink-0 mt-0.5" />
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Live stats cards */}
          <div className="card p-5 space-y-3">
            <h3 className="text-sm font-semibold text-text-primary">Current Stats</h3>
            <p className="text-xxs text-text-muted -mt-1">Live — from your signals feed</p>
            {[
              { label: 'Total Signals',   value: signals.length.toLocaleString(),     color: 'text-text-primary' },
              { label: 'Active Threats',  value: stats.activeThreats,                 color: 'text-accent-red'   },
              { label: 'Critical',        value: stats.criticalSignals,               color: 'text-accent-red'   },
              { label: 'Resolved',        value: stats.resolvedToday,                 color: 'text-accent-green' },
              { label: 'Active Agents',   value: `${stats.activeAgents}/${stats.totalAgents}`, color: 'text-primary' },
              { label: 'Avg Accuracy',    value: `${stats.averageAccuracy}%`,         color: 'text-primary'      },
            ].map(item => (
              <div key={item.label} className="flex items-center justify-between">
                <span className="text-xs text-text-muted">{item.label}</span>
                <span className={`text-sm font-bold ${item.color}`}>{item.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

export default ReportsPage