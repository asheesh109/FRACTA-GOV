import React, { useState } from 'react'
import { Bot, Play, Pause, Trash2, Edit3, MoreVertical, FileBarChart, Cpu, Activity } from 'lucide-react'
import { StatusBadge } from '../UI/Badge'
import { useApp } from '../../context/AppContext'
import { useToast } from '../../context/ToastContext'
import ConfirmDialog from '../UI/ConfirmDialog'

const PRIORITY_COLORS = {
  Critical: 'text-accent-red',
  High: 'text-accent-yellow',
  Medium: 'text-accent',
  Low: 'text-text-muted',
}

const AgentCard = ({ agent, onEdit, onViewReport }) => {
  const { updateAgent, deleteAgent } = useApp()
  const toast = useToast()
  const [menuOpen, setMenuOpen] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [toggling, setToggling] = useState(false)

  const handleToggle = async () => {
    setToggling(true)
    const newStatus = agent.status === 'active' ? 'paused' : 'active'
    await new Promise(r => setTimeout(r, 400)) // simulate async
    updateAgent(agent.id, { status: newStatus })
    toast.success(`Agent ${newStatus === 'active' ? 'activated' : 'paused'}`, agent.name)
    setToggling(false)
  }

  const handleDelete = () => {
    deleteAgent(agent.id)
    toast.success('Agent deleted', agent.name)
    setConfirmDelete(false)
  }

  const accuracyColor = agent.accuracy >= 90 ? 'text-accent-green' :
    agent.accuracy >= 75 ? 'text-accent-yellow' : 'text-accent-red'

  return (
    <>
      <div className="card p-5 flex flex-col gap-4 transition-all duration-250 hover:border-border-light hover:shadow-card-hover group">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center border flex-shrink-0 ${
              agent.status === 'active'
                ? 'bg-primary/10 border-primary/30'
                : 'bg-surface-2 border-border'
            }`}>
              {toggling ? (
                <span className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
              ) : (
                <Bot className={`w-5 h-5 ${agent.status === 'active' ? 'text-primary' : 'text-text-muted'}`} />
              )}
            </div>
            <div>
              <h3 className="text-sm font-semibold text-text-primary">{agent.name}</h3>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="text-xxs text-text-muted">{agent.type}</span>
                <span className="text-text-muted/40">·</span>
                <span className={`text-xxs font-medium ${PRIORITY_COLORS[agent.priority] || 'text-text-muted'}`}>
                  {agent.priority}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 relative">
            <StatusBadge status={agent.status} />
            <div className="relative">
              <button
                onClick={() => setMenuOpen(!menuOpen)}
                className="btn-icon opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <MoreVertical className="w-4 h-4" />
              </button>
              {menuOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
                  <div className="absolute right-0 top-full mt-1 w-44 bg-surface border border-border rounded-xl shadow-modal z-20 overflow-hidden animate-fade-in">
                    <button
                      onClick={() => { onEdit?.(agent); setMenuOpen(false) }}
                      className="w-full flex items-center gap-2.5 px-4 py-2.5 text-xs text-text-secondary hover:bg-white/5 hover:text-text-primary transition-colors text-left"
                    >
                      <Edit3 className="w-3.5 h-3.5" /> Edit Agent
                    </button>
                    <button
                      onClick={() => { onViewReport?.(agent); setMenuOpen(false) }}
                      className="w-full flex items-center gap-2.5 px-4 py-2.5 text-xs text-text-secondary hover:bg-white/5 hover:text-text-primary transition-colors text-left"
                    >
                      <FileBarChart className="w-3.5 h-3.5" /> Generate Report
                    </button>
                    <div className="border-t border-border my-1" />
                    <button
                      onClick={() => { setConfirmDelete(true); setMenuOpen(false) }}
                      className="w-full flex items-center gap-2.5 px-4 py-2.5 text-xs text-accent-red hover:bg-accent-red/5 transition-colors text-left"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Delete Agent
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Description */}
        <p className="text-xs text-text-muted leading-relaxed truncate-2">{agent.description}</p>

        {/* Stats grid */}
        <div className="grid grid-cols-3 gap-2">
          <div className="bg-bg/50 border border-border/50 rounded-lg p-2.5 text-center">
            <div className="text-sm font-bold text-text-primary">{agent.total_signals?.toLocaleString() || 0}</div>
            <div className="text-xxs text-text-muted mt-0.5">Signals</div>
          </div>
          <div className="bg-bg/50 border border-border/50 rounded-lg p-2.5 text-center">
            <div className="text-sm font-bold text-accent-red">{agent.threats_detected || 0}</div>
            <div className="text-xxs text-text-muted mt-0.5">Threats</div>
          </div>
          <div className="bg-bg/50 border border-border/50 rounded-lg p-2.5 text-center">
            <div className={`text-sm font-bold ${accuracyColor}`}>{agent.accuracy || 0}%</div>
            <div className="text-xxs text-text-muted mt-0.5">Accuracy</div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between pt-2 border-t border-border/50">
          <span className="text-xxs text-text-muted">
            {agent.last_run_at
              ? `Last run: ${new Date(agent.last_run_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
              : 'Never run'
            }
          </span>
          <button
            onClick={handleToggle}
            disabled={toggling || agent.status === 'inactive'}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-150
              ${agent.status === 'active'
                ? 'bg-accent-yellow/10 text-accent-yellow border border-accent-yellow/30 hover:bg-accent-yellow/20'
                : agent.status === 'inactive'
                ? 'bg-surface-2 text-text-muted border border-border cursor-not-allowed'
                : 'bg-accent-green/10 text-accent-green border border-accent-green/30 hover:bg-accent-green/20'
              }`}
          >
            {agent.status === 'active' ? (
              <><Pause className="w-3 h-3" /> Pause</>
            ) : (
              <><Play className="w-3 h-3" /> Activate</>
            )}
          </button>
        </div>
      </div>

      <ConfirmDialog
        isOpen={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={handleDelete}
        title="Delete Agent"
        message={`Are you sure you want to delete "${agent.name}"? All configuration and history will be permanently removed.`}
        confirmLabel="Delete Agent"
      />
    </>
  )
}

export default AgentCard
