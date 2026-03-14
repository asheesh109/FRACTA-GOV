import React from 'react'
import { useNavigate } from 'react-router-dom'
import { Bot, ArrowRight, Play, Pause, Circle } from 'lucide-react'
import { useApp } from '../../context/AppContext'

const AgentStatusPanel = () => {
  const { agents } = useApp()
  const navigate = useNavigate()
  const topAgents = agents.slice(0, 5)

  const getStatusIcon = (status) => {
    if (status === 'active') return <span className="w-2 h-2 bg-accent-green rounded-full animate-pulse flex-shrink-0" />
    if (status === 'paused') return <span className="w-2 h-2 bg-accent-yellow rounded-full flex-shrink-0" />
    return <span className="w-2 h-2 bg-text-muted rounded-full flex-shrink-0" />
  }

  return (
    <div className="card">
      <div className="flex items-center justify-between px-5 py-4 border-b border-border">
        <div>
          <h3 className="text-sm font-semibold text-text-primary">Agent Status</h3>
          <p className="text-xs text-text-muted mt-0.5">Running intelligence agents</p>
        </div>
        <button
          onClick={() => navigate('/agents')}
          className="btn-ghost text-xs flex items-center gap-1.5"
        >
          Manage
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="divide-y divide-border/40">
        {topAgents.map(agent => (
          <div
            key={agent.id}
            onClick={() => navigate('/agents')}
            className="flex items-center gap-3 px-5 py-3.5 hover:bg-white/[0.02] transition-colors cursor-pointer group"
          >
            <div className="w-8 h-8 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center flex-shrink-0">
              <Bot className="w-4 h-4 text-primary" />
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                {getStatusIcon(agent.status)}
                <span className="text-xs font-medium text-text-primary truncate">{agent.name}</span>
              </div>
              <div className="flex items-center gap-3 mt-1">
                <span className="text-xxs text-text-muted">{agent.type}</span>
                <span className="text-xxs text-text-muted">{agent.total_signals.toLocaleString()} signals</span>
              </div>
            </div>

            <div className="text-right flex-shrink-0">
              <div className="text-xs font-semibold text-text-primary">{agent.accuracy}%</div>
              <div className="text-xxs text-text-muted">accuracy</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default AgentStatusPanel
