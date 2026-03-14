import React, { useRef, useState, useCallback, useEffect, useId } from 'react'
import { ZoomIn, ZoomOut, Maximize2, Grid, RotateCcw } from 'lucide-react'
import CanvasNode from './CanvasNode'
import ConnectionSVG from './ConnectionSVG'

// ── Constants ─────────────────────────────────────────────────
const SNAP_GRID   = 20
const NODE_WIDTH  = 200
const NODE_HEIGHT = 110  // real measured height of a node card
const CANVAS_W    = 2400
const CANVAS_H    = 1600

const snap = (v) => Math.round(v / SNAP_GRID) * SNAP_GRID

// Stable per-session counter (not module-level to avoid StrictMode double-count)
let _counter = 0
const nextId = () => `node-${++_counter}-${Date.now()}`

const NODE_DEFAULTS = {
  trigger:    { label: 'Trigger',    color: '#6C63FF', description: 'Entry point — when does this agent activate?' },
  filter:     { label: 'Filter',     color: '#00D4FF', description: 'Filter claims by severity, platform, or keyword' },
  analyzer:   { label: 'Analyzer',   color: '#FFB347', description: 'AI-powered claim analysis and scoring' },
  classifier: { label: 'Classifier', color: '#00FF88', description: 'Categorise claims by type and risk level' },
  action:     { label: 'Action',     color: '#FF4560', description: 'Take automated response action on a claim' },
  notifier:   { label: 'Notifier',   color: '#8B85FF', description: 'Send alert to operators via Slack / email' },
  logger:     { label: 'Logger',     color: '#606080', description: 'Record event to audit trail and operator log' },
}

const NODE_TYPES = Object.entries(NODE_DEFAULTS).map(([type, d]) => ({ type, ...d }))

const makeNode = (type, x, y) => {
  const def = NODE_DEFAULTS[type] || NODE_DEFAULTS.action
  return { id: nextId(), type, label: def.label, description: def.description, color: def.color, x: snap(x), y: snap(y), config: {} }
}

// Default workflow shown on first open
const DEFAULT_NODES = [
  { id: 'dn-1', type: 'trigger',  label: 'Trigger',   color: '#6C63FF', description: 'Entry point — when does this agent activate?', x: 60,  y: 120, config: {} },
  { id: 'dn-2', type: 'filter',   label: 'Filter',    color: '#00D4FF', description: 'Filter claims by severity, platform, or keyword', x: 320, y: 120, config: {} },
  { id: 'dn-3', type: 'analyzer', label: 'Analyzer',  color: '#FFB347', description: 'AI-powered claim analysis and scoring', x: 580, y: 120, config: {} },
  { id: 'dn-4', type: 'action',   label: 'Action',    color: '#FF4560', description: 'Take automated response action on a claim', x: 840, y: 120, config: {} },
]
const DEFAULT_CONNS = [
  { id: 'dc-1', from: 'dn-1', to: 'dn-2' },
  { id: 'dc-2', from: 'dn-2', to: 'dn-3' },
  { id: 'dc-3', from: 'dn-3', to: 'dn-4' },
]

// ── Canvas ────────────────────────────────────────────────────

const Canvas = ({ nodes: initNodes, connections: initConns, onSave, onStateChange }) => {
  const wrapRef  = useRef(null)   // the outer overflow-hidden wrapper
  const [nodes,       setNodes]       = useState(() => (initNodes?.length > 0 ? initNodes : DEFAULT_NODES))
  const [connections, setConnections] = useState(() => (initConns?.length > 0 ? initConns : DEFAULT_CONNS))
  const [selected,    setSelected]    = useState(null)   // node id
  const [connecting,  setConnecting]  = useState(null)   // { fromId }
  const [dragging,    setDragging]    = useState(null)   // node id
  const [zoom,        setZoom]        = useState(1)
  const [pan,         setPan]         = useState({ x: 40, y: 40 })
  const [showGrid,    setShowGrid]    = useState(true)
  const [mouseCanvas, setMouseCanvas] = useState({ x: 0, y: 0 }) // in canvas-space
  const [saved,       setSaved]       = useState(false)

  // Refs to avoid stale closures in mouse handlers
  const panRef      = useRef(pan)
  const zoomRef     = useRef(zoom)
  const draggingRef = useRef(null)
  const panningRef  = useRef(false)
  const panStartRef = useRef(null)
  const dragOffRef  = useRef({ x: 0, y: 0 })
  const connectingRef = useRef(null)

  useEffect(() => { panRef.current = pan },       [pan])
  useEffect(() => { zoomRef.current = zoom },     [zoom])
  useEffect(() => { connectingRef.current = connecting }, [connecting])

  // Notify parent of state changes (so Simulate always has latest without Save)
  useEffect(() => {
    onStateChange?.({ nodes, connections })
  }, [nodes, connections, onStateChange])

  // ── Coordinate helper ───────────────────────────────────────
  const clientToCanvas = useCallback((cx, cy) => {
    const rect = wrapRef.current?.getBoundingClientRect()
    if (!rect) return { x: 0, y: 0 }
    return {
      x: (cx - rect.left  - panRef.current.x) / zoomRef.current,
      y: (cy - rect.top   - panRef.current.y) / zoomRef.current,
    }
  }, [])

  // ── Global mouse move + up (attached to window so drag works outside canvas) ─

  useEffect(() => {
    const onMove = (e) => {
      const pos = clientToCanvas(e.clientX, e.clientY)
      setMouseCanvas(pos)

      if (panningRef.current && panStartRef.current) {
        setPan({
          x: e.clientX - panStartRef.current.x,
          y: e.clientY - panStartRef.current.y,
        })
        return
      }

      if (draggingRef.current) {
        const nx = Math.max(0, snap(pos.x - dragOffRef.current.x))
        const ny = Math.max(0, snap(pos.y - dragOffRef.current.y))
        setNodes(prev => prev.map(n =>
          n.id === draggingRef.current ? { ...n, x: nx, y: ny } : n
        ))
      }
    }

    const onUp = () => {
      draggingRef.current = null
      panningRef.current  = false
      panStartRef.current = null
      setDragging(null)
    }

    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup',   onUp)
    return () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup',   onUp)
    }
  }, [clientToCanvas])

  // ── Wheel zoom ──────────────────────────────────────────────
  useEffect(() => {
    const el = wrapRef.current
    if (!el) return
    const onWheel = (e) => {
      e.preventDefault()
      // Zoom toward mouse cursor position
      const rect   = el.getBoundingClientRect()
      const mouseX = e.clientX - rect.left
      const mouseY = e.clientY - rect.top
      const factor = e.deltaY > 0 ? 0.92 : 1.08
      setZoom(z => {
        const nz = Math.min(2, Math.max(0.25, z * factor))
        // Adjust pan so the point under cursor stays fixed
        setPan(p => ({
          x: mouseX - (mouseX - p.x) * (nz / z),
          y: mouseY - (mouseY - p.y) * (nz / z),
        }))
        return nz
      })
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [])

  // ── Keyboard shortcuts ──────────────────────────────────────
  useEffect(() => {
    const onKey = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return
      if (e.key === 'Escape') {
        setConnecting(null)
        connectingRef.current = null
        setSelected(null)
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && selected) {
        setNodes(prev => prev.filter(n => n.id !== selected))
        setConnections(prev => prev.filter(c => c.from !== selected && c.to !== selected))
        setSelected(null)
      }
      if (e.key === 'f' || e.key === 'F') fitView()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [selected])

  // ── Canvas background mousedown (pan / deselect) ───────────
  const onBgMouseDown = useCallback((e) => {
    // Only fire if the click target IS the background element (not a child node)
    if (e.target !== e.currentTarget) return
    if (e.button === 1 || (e.button === 0 && e.altKey)) {
      panningRef.current  = true
      panStartRef.current = { x: e.clientX - panRef.current.x, y: e.clientY - panRef.current.y }
      e.preventDefault()
    } else if (e.button === 0) {
      setSelected(null)
      setConnecting(null)
      connectingRef.current = null
    }
  }, [])

  // ── Node drag start (called by CanvasNode) ──────────────────
  const startDrag = useCallback((nodeId, e) => {
    if (connectingRef.current) return
    e.stopPropagation()
    e.preventDefault()
    const node = nodes.find(n => n.id === nodeId)
    if (!node) return
    const pos = clientToCanvas(e.clientX, e.clientY)
    dragOffRef.current  = { x: pos.x - node.x, y: pos.y - node.y }
    draggingRef.current = nodeId
    setDragging(nodeId)
    setSelected(nodeId)
  }, [nodes, clientToCanvas])

  // ── Connection: start from output port ─────────────────────
  const startConnect = useCallback((fromId, e) => {
    e.stopPropagation()
    e.preventDefault()
    setConnecting({ fromId })
    connectingRef.current = { fromId }
  }, [])

  // ── Connection: end on input port ──────────────────────────
  const endConnect = useCallback((toId, e) => {
    e.stopPropagation()
    const conn = connectingRef.current
    if (!conn || conn.fromId === toId) {
      setConnecting(null)
      connectingRef.current = null
      return
    }
    const exists = connections.some(
      c => (c.from === conn.fromId && c.to === toId) ||
           (c.from === toId && c.to === conn.fromId)
    )
    if (!exists) {
      const newConn = { id: `c-${Date.now()}`, from: conn.fromId, to: toId }
      setConnections(prev => [...prev, newConn])
    }
    setConnecting(null)
    connectingRef.current = null
  }, [connections])

  const deleteNode = useCallback((id) => {
    setNodes(prev => prev.filter(n => n.id !== id))
    setConnections(prev => prev.filter(c => c.from !== id && c.to !== id))
    setSelected(null)
  }, [])

  const deleteConnection = useCallback((id) => {
    setConnections(prev => prev.filter(c => c.id !== id))
  }, [])

  const addNode = useCallback((type) => {
    // Place near centre of current viewport
    const rect = wrapRef.current?.getBoundingClientRect()
    const cx = rect ? (rect.width  / 2 - panRef.current.x) / zoomRef.current : 400
    const cy = rect ? (rect.height / 2 - panRef.current.y) / zoomRef.current : 300
    const n = makeNode(type, cx - NODE_WIDTH / 2 + (Math.random() - 0.5) * 80, cy - NODE_HEIGHT / 2 + (Math.random() - 0.5) * 80)
    setNodes(prev => [...prev, n])
    setSelected(n.id)
  }, [])

  const updateNode = useCallback((id, patch) => {
    setNodes(prev => prev.map(n => n.id === id ? { ...n, ...patch } : n))
  }, [])

  const fitView = useCallback(() => {
    if (nodes.length === 0) return
    const rect = wrapRef.current?.getBoundingClientRect()
    if (!rect) return
    const minX = Math.min(...nodes.map(n => n.x))
    const maxX = Math.max(...nodes.map(n => n.x)) + NODE_WIDTH
    const minY = Math.min(...nodes.map(n => n.y))
    const maxY = Math.max(...nodes.map(n => n.y)) + NODE_HEIGHT
    const pad  = 60
    const scaleX = (rect.width  - pad * 2) / (maxX - minX || 1)
    const scaleY = (rect.height - pad * 2) / (maxY - minY || 1)
    const nz = Math.min(1, Math.min(scaleX, scaleY))
    setZoom(nz)
    setPan({ x: pad - minX * nz, y: pad - minY * nz })
  }, [nodes])

  const handleSave = () => {
    onSave?.({ nodes, connections })
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const resetCanvas = () => {
    setNodes(DEFAULT_NODES)
    setConnections(DEFAULT_CONNS)
    setSelected(null)
    setConnecting(null)
    connectingRef.current = null
    setPan({ x: 40, y: 40 })
    setZoom(1)
  }

  // ── In-progress connection line ─────────────────────────────
  const connLine = (() => {
    if (!connecting) return null
    const from = nodes.find(n => n.id === connecting.fromId)
    if (!from) return null
    const sx = from.x + NODE_WIDTH      // right edge output port
    const sy = from.y + NODE_HEIGHT / 2 // vertical centre
    const ex = mouseCanvas.x
    const ey = mouseCanvas.y
    const dx = ex - sx
    const cp = Math.max(Math.abs(dx) * 0.5, 60)
    return `M ${sx} ${sy} C ${sx + cp} ${sy} ${ex - cp} ${ey} ${ex} ${ey}`
  })()

  return (
    <div className="flex h-full select-none">

      {/* ── Left palette ───────────────────────────────────── */}
      <div className="w-48 flex-shrink-0 border-r border-border bg-surface flex flex-col p-3 gap-1 overflow-y-auto">
        <p className="text-xxs text-text-muted uppercase tracking-widest mb-1 px-1">Add Nodes</p>
        {NODE_TYPES.map(nt => (
          <button
            key={nt.type}
            onClick={() => addNode(nt.type)}
            className="flex items-center gap-2.5 px-3 py-2 rounded-lg border border-border
              hover:border-border-light bg-bg/40 hover:bg-surface-2 transition-all text-left group"
          >
            <span className="w-2.5 h-2.5 rounded-sm flex-shrink-0" style={{ backgroundColor: nt.color }} />
            <span className="text-xs text-text-secondary group-hover:text-text-primary">{nt.label}</span>
          </button>
        ))}

        <div className="border-t border-border pt-3 mt-2 space-y-1.5">
          <p className="text-xxs text-text-muted uppercase tracking-widest px-1 mb-1">Canvas</p>
          <button
            onClick={() => setShowGrid(g => !g)}
            className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg border text-xs transition-all ${
              showGrid ? 'border-primary/30 bg-primary/10 text-primary' : 'border-border text-text-muted hover:text-text-secondary'
            }`}
          >
            <Grid className="w-3.5 h-3.5" />
            {showGrid ? 'Grid On' : 'Grid Off'}
          </button>
          <button
            onClick={fitView}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg border border-border text-text-muted hover:text-text-secondary hover:border-border-light text-xs transition-all"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            Fit View
          </button>
          <button
            onClick={resetCanvas}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg border border-border text-text-muted hover:text-accent-red hover:border-accent-red/30 text-xs transition-all"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>

        {/* Keyboard reference */}
        <div className="mt-auto pt-3 border-t border-border space-y-1.5">
          {[
            ['Drag node',  'Move it'],
            ['● port',     'Start connection'],
            ['○ port',     'End connection'],
            ['Alt+drag',   'Pan canvas'],
            ['Scroll',     'Zoom'],
            ['ESC',        'Cancel / deselect'],
            ['Del / ⌫',   'Delete selected'],
            ['F',          'Fit all nodes'],
          ].map(([key, tip]) => (
            <div key={key} className="flex items-center justify-between gap-1">
              <kbd className="px-1.5 py-0.5 text-xxs font-mono text-text-muted border border-border rounded bg-bg/60 flex-shrink-0 max-w-[68px] truncate">{key}</kbd>
              <span className="text-xxs text-text-muted text-right leading-tight">{tip}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ── Canvas wrapper ──────────────────────────────────── */}
      <div
        ref={wrapRef}
        className="flex-1 relative overflow-hidden bg-bg"
        style={{ cursor: panningRef.current ? 'grabbing' : connecting ? 'crosshair' : 'default' }}
      >
        {/* Dot grid */}
        {showGrid && (
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              backgroundImage: 'radial-gradient(circle, rgba(108,99,255,0.18) 1px, transparent 1px)',
              backgroundSize:  `${SNAP_GRID * zoom}px ${SNAP_GRID * zoom}px`,
              backgroundPosition: `${pan.x % (SNAP_GRID * zoom)}px ${pan.y % (SNAP_GRID * zoom)}px`,
            }}
          />
        )}

        {/* Background — captures pan / deselect clicks */}
        <div
          className="absolute inset-0"
          onMouseDown={onBgMouseDown}
          style={{ zIndex: 0 }}
        />

        {/* ── Transform group ─────────────────────────────── */}
        <div
          style={{
            position:        'absolute',
            top:             0,
            left:            0,
            width:           CANVAS_W,
            height:          CANVAS_H,
            transform:       `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: '0 0',
            zIndex:          1,
          }}
        >
          {/* SVG layer for connections — pointer-events:all on the group, none on paths */}
          <svg
            style={{
              position: 'absolute',
              inset:    0,
              width:    CANVAS_W,
              height:   CANVAS_H,
              overflow: 'visible',
              zIndex:   2,
              pointerEvents: 'none',
            }}
          >
            <defs>
              <marker id="arr"  markerWidth="8" markerHeight="8" refX="7" refY="3" orient="auto">
                <path d="M0,0 L0,6 L8,3 z" fill="rgba(108,99,255,0.6)" />
              </marker>
              <marker id="arrH" markerWidth="8" markerHeight="8" refX="7" refY="3" orient="auto">
                <path d="M0,0 L0,6 L8,3 z" fill="#6C63FF" />
              </marker>
              <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur stdDeviation="2.5" result="blur" />
                <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
              </filter>
            </defs>

            {/* Existing connections */}
            {connections.map(conn => {
              const fn = nodes.find(n => n.id === conn.from)
              const tn = nodes.find(n => n.id === conn.to)
              if (!fn || !tn) return null
              return (
                <ConnectionSVG
                  key={conn.id}
                  connection={conn}
                  fromNode={fn}
                  toNode={tn}
                  nodeWidth={NODE_WIDTH}
                  nodeHeight={NODE_HEIGHT}
                  onDelete={deleteConnection}
                />
              )
            })}

            {/* In-progress connection wire */}
            {connLine && (
              <path
                d={connLine}
                stroke="#6C63FF"
                strokeWidth="2"
                fill="none"
                strokeDasharray="7 4"
                opacity="0.75"
                filter="url(#glow)"
                style={{ pointerEvents: 'none' }}
              />
            )}
          </svg>

          {/* Nodes layer (above SVG) */}
          <div style={{ position: 'absolute', inset: 0, zIndex: 3 }}>
            {nodes.map(node => (
              <CanvasNode
                key={node.id}
                node={node}
                nodeWidth={NODE_WIDTH}
                nodeHeight={NODE_HEIGHT}
                isSelected={selected === node.id}
                isConnecting={!!connecting}
                isConnectingFrom={connecting?.fromId === node.id}
                onDragStart={startDrag}
                onStartConnect={startConnect}
                onEndConnect={endConnect}
                onDelete={deleteNode}
                onUpdate={updateNode}
              />
            ))}
          </div>
        </div>

        {/* ── HUD overlays ──────────────────────────────────── */}

        {/* Zoom controls */}
        <div className="absolute bottom-4 right-4 flex items-center gap-1 bg-surface border border-border rounded-xl p-1 shadow-card z-10">
          <button onClick={() => setZoom(z => Math.min(2, parseFloat((z + 0.1).toFixed(2))))} className="btn-icon w-7 h-7">
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <span className="text-xxs text-text-muted font-mono w-10 text-center">{Math.round(zoom * 100)}%</span>
          <button onClick={() => setZoom(z => Math.max(0.25, parseFloat((z - 0.1).toFixed(2))))} className="btn-icon w-7 h-7">
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Save button */}
        <div className="absolute bottom-4 left-[196px] z-10">
          <button
            onClick={handleSave}
            className={`btn-primary text-xs shadow-glow transition-all ${saved ? 'bg-accent-green border-accent-green' : ''}`}
          >
            {saved ? '✓ Saved' : 'Save Workflow'}
          </button>
        </div>

        {/* Stats badge */}
        <div className="absolute top-3 right-3 z-10">
          <div className="flex items-center gap-3 px-3 py-1.5 bg-surface/90 border border-border rounded-lg text-xxs text-text-muted backdrop-blur-sm">
            <span>{nodes.length} nodes</span>
            <span className="w-px h-3 bg-border" />
            <span>{connections.length} wires</span>
          </div>
        </div>

        {/* Connection mode banner */}
        {connecting && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-10 pointer-events-none">
            <div className="flex items-center gap-2 px-4 py-2 bg-primary/20 border border-primary/50 rounded-xl text-xs text-primary backdrop-blur-sm">
              <span className="w-2 h-2 bg-primary rounded-full animate-pulse" />
              Click the <span className="font-bold mx-1">○ input port</span> of any node to connect · ESC to cancel
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default Canvas