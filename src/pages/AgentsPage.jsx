import React, { useState } from 'react'
import { Plus, Bot, Search, Filter, LayoutGrid, List, FileBarChart } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { useToast } from '../context/ToastContext'
import AgentCard from '../components/Agents/AgentCard'
import CreateAgentModal from '../components/Agents/CreateAgentModal'
import { generateAgentReport } from '../lib/generateReport'

const FILTERS = ['All', 'active', 'paused', 'inactive']
const TYPES = ['All', 'Monitor', 'Analyzer', 'Detector', 'Responder', 'Investigator']

const AgentsPage = () => {
  const { agents, signals, stats } = useApp()
  const toast = useToast()
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [typeFilter, setTypeFilter] = useState('All')
  const [view, setView] = useState('grid')
  const [createOpen, setCreateOpen] = useState(false)
  const [editAgent, setEditAgent] = useState(null)
  const [generatingReport, setGeneratingReport] = useState(null)

  const filtered = agents.filter(a => {
    const matchSearch = !search ||
      a.name?.toLowerCase().includes(search.toLowerCase()) ||
      a.description?.toLowerCase().includes(search.toLowerCase())
    const matchStatus = statusFilter === 'All' || a.status === statusFilter
    const matchType = typeFilter === 'All' || a.type === typeFilter
    return matchSearch && matchStatus && matchType
  })

  const handleGenerateReport = async (agent) => {
    setGeneratingReport(agent.id)
    toast.info('Generating PDF report...', agent.name)
    await new Promise(r => setTimeout(r, 300))
    try {
      generateAgentReport(agent, signals.slice(0, 20), [])
      toast.success('Report downloaded', agent.name)
    } catch (err) {
      toast.error('Failed to generate report', err.message)
    }
    setGeneratingReport(null)
  }

  return (
    <div className="p-6 space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-text-primary">Intelligence Agents</h2>
          <p className="text-xs text-text-muted mt-0.5">
            {stats.activeAgents} active · {agents.length} total
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => navigate('/agents/builder')}
            className="btn-secondary text-sm flex items-center gap-2"
          >
            <Bot className="w-4 h-4" />
            Builder Canvas
          </button>
          <button
            onClick={() => setCreateOpen(true)}
            className="btn-primary text-sm"
          >
            <Plus className="w-4 h-4" />
            New Agent
          </button>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-4 gap-4">
        {[
          { label: 'Total Agents', value: agents.length, color: 'text-text-primary' },
          { label: 'Active', value: agents.filter(a => a.status === 'active').length, color: 'text-accent-green' },
          { label: 'Paused', value: agents.filter(a => a.status === 'paused').length, color: 'text-accent-yellow' },
          { label: 'Avg Accuracy', value: `${stats.averageAccuracy}%`, color: 'text-primary' },
        ].map(item => (
          <div key={item.label} className="card px-4 py-3 flex items-center gap-3">
            <div className="flex-1">
              <div className={`text-xl font-bold ${item.color}`}>{item.value}</div>
              <div className="text-xxs text-text-muted mt-0.5">{item.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Filters & view toggle */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-48 max-w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-text-muted pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search agents..."
            className="input pl-8 h-8 text-xs"
          />
        </div>

        <div className="flex items-center gap-1 bg-bg/60 border border-border rounded-lg p-0.5">
          {FILTERS.map(f => (
            <button
              key={f}
              onClick={() => setStatusFilter(f)}
              className={`px-3 py-1 rounded text-xs font-medium transition-all capitalize ${
                statusFilter === f ? 'bg-primary text-white' : 'text-text-muted hover:text-text-primary'
              }`}
            >
              {f}
            </button>
          ))}
        </div>

        <select
          value={typeFilter}
          onChange={e => setTypeFilter(e.target.value)}
          className="input h-8 text-xs w-auto pr-8"
        >
          {TYPES.map(t => <option key={t} value={t}>{t === 'All' ? 'All types' : t}</option>)}
        </select>

        <div className="ml-auto flex items-center gap-1 bg-bg/60 border border-border rounded-lg p-0.5">
          <button
            onClick={() => setView('grid')}
            className={`p-1.5 rounded transition-colors ${view === 'grid' ? 'bg-primary text-white' : 'text-text-muted hover:text-text-primary'}`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setView('list')}
            className={`p-1.5 rounded transition-colors ${view === 'list' ? 'bg-primary text-white' : 'text-text-muted hover:text-text-primary'}`}
          >
            <List className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Agent grid/list */}
      {filtered.length === 0 ? (
        <div className="card py-16 flex flex-col items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-surface-2 border border-border flex items-center justify-center">
            <Bot className="w-7 h-7 text-text-muted" />
          </div>
          <div className="text-center">
            <p className="text-sm font-medium text-text-secondary">No agents found</p>
            <p className="text-xs text-text-muted mt-1">Try adjusting your filters or create a new agent</p>
          </div>
          <button onClick={() => setCreateOpen(true)} className="btn-primary text-sm">
            <Plus className="w-4 h-4" />
            Create first agent
          </button>
        </div>
      ) : (
        <div className={view === 'grid' ? 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4' : 'space-y-3'}>
          {filtered.map(agent => (
            <AgentCard
              key={agent.id}
              agent={agent}
              onEdit={(a) => { setEditAgent(a); setCreateOpen(true) }}
              onViewReport={handleGenerateReport}
            />
          ))}
        </div>
      )}

      {/* Modals */}
      <CreateAgentModal
        isOpen={createOpen}
        onClose={() => { setCreateOpen(false); setEditAgent(null) }}
        editAgent={editAgent}
      />
    </div>
  )
}

export default AgentsPage
