import React, { useState, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, Play, Info, Layers, CheckCircle } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { useToast } from '../context/ToastContext'
import Canvas from '../components/AgentBuilder/Canvas'
import SimulationPanel from '../components/AgentBuilder/SimulationPanel'

const AgentBuilderPage = () => {
  const { agentId } = useParams()
  const navigate    = useNavigate()
  const { agents, signals, updateAgent } = useApp()
  const toast = useToast()

  const agent = agentId ? agents.find(a => a.id === agentId) : null

  // The canvas exposes its current state via onSave callback
  // We also track it via onStateChange so Simulate always has the latest
  const [canvasState, setCanvasState]   = useState(null)
  const [saved,       setSaved]         = useState(false)
  const [simOpen,     setSimOpen]       = useState(false)

  // Called by Canvas every time Save Workflow is clicked
  const handleSave = useCallback((state) => {
    setCanvasState(state)
    setSaved(true)
    if (agent) updateAgent(agent.id, { workflow: state })
    toast.success('Workflow saved', `${state.nodes.length} nodes · ${state.connections.length} connections`)
    setTimeout(() => setSaved(false), 2500)
  }, [agent, updateAgent, toast])

  // Canvas calls this any time nodes/connections change — keeps simulate up to date
  const handleStateChange = useCallback((state) => {
    setCanvasState(state)
  }, [])

  const openSimulate = () => {
    if (!canvasState || canvasState.nodes.length === 0) {
      toast.warning('Save your workflow first, then click Simulate', 'No workflow')
      return
    }
    setSimOpen(true)
  }

  return (
    <div className="flex flex-col h-full animate-fade-in">

      {/* ── Toolbar ───────────────────────────────────────────── */}
      <div className="flex items-center justify-between px-5 py-3 border-b border-border bg-surface/80 backdrop-blur-sm flex-shrink-0">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate('/agents')} className="btn-ghost text-xs flex items-center gap-1.5">
            <ArrowLeft className="w-3.5 h-3.5" />
            Back
          </button>
          <div className="w-px h-5 bg-border" />
          <div>
            <span className="text-sm font-semibold text-text-primary">
              {agent ? `Editing: ${agent.name}` : 'New Workflow'}
            </span>
            <span className="text-xxs text-text-muted ml-2">Visual Agent Builder</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Node/wire count */}
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-accent-green/10 border border-accent-green/20 rounded-lg">
            <Layers className="w-3 h-3 text-accent-green" />
            <span className="text-xxs text-accent-green font-medium">
              {canvasState ? `${canvasState.nodes.length} nodes · ${canvasState.connections.length} wires` : 'Draft'}
            </span>
          </div>

          {/* Saved flash */}
          {saved && (
            <div className="flex items-center gap-1.5 px-3 py-1.5 bg-accent-green/10 border border-accent-green/20 rounded-lg animate-fade-in">
              <CheckCircle className="w-3 h-3 text-accent-green" />
              <span className="text-xxs text-accent-green font-medium">Saved</span>
            </div>
          )}

          {/* Simulate — primary action */}
          <button
            onClick={openSimulate}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg border text-xs font-semibold transition-all duration-150
              bg-primary/15 border-primary/40 text-primary hover:bg-primary/25 hover:border-primary/70 hover:shadow-glow"
          >
            <Play className="w-3.5 h-3.5" />
            Simulate
          </button>
        </div>
      </div>

      {/* ── Hint bar ──────────────────────────────────────────── */}
      <div className="flex items-center gap-2 px-5 py-2 bg-primary/5 border-b border-primary/10 flex-shrink-0">
        <Info className="w-3.5 h-3.5 text-primary flex-shrink-0" />
        <p className="text-xxs text-text-muted">
          <span className="text-text-secondary">Drag</span> nodes to move ·{' '}
          <span className="text-text-secondary">● output port</span> → click <span className="text-text-secondary">○ input port</span> to connect ·{' '}
          <span className="text-text-secondary">Alt+drag</span> to pan ·{' '}
          <span className="text-text-secondary">Scroll</span> to zoom ·{' '}
          <span className="text-text-secondary">Save Workflow</span> then <span className="text-primary font-medium">Simulate</span> to test it live
        </p>
      </div>

      {/* ── Canvas ────────────────────────────────────────────── */}
      <div className="flex-1 overflow-hidden">
        <Canvas
          nodes={agent?.workflow?.nodes}
          connections={agent?.workflow?.connections}
          onSave={handleSave}
          onStateChange={handleStateChange}
        />
      </div>

      {/* ── Simulation modal ──────────────────────────────────── */}
      {simOpen && canvasState && (
        <SimulationPanel
          nodes={canvasState.nodes}
          connections={canvasState.connections}
          signals={signals}
          onClose={() => setSimOpen(false)}
        />
      )}
    </div>
  )
}

export default AgentBuilderPage