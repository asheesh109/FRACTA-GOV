import React, { useState, useRef, useCallback } from 'react'
import {
  Trash2, Settings, Link, AlertCircle, Zap,
  Filter, Eye, Bell, Database, GitBranch, X
} from 'lucide-react'

const TYPE_ICONS = {
  trigger:    Zap,
  filter:     Filter,
  analyzer:   Eye,
  classifier: GitBranch,
  action:     AlertCircle,
  notifier:   Bell,
  logger:     Database,
}

const CONFIG_OPTIONS = {
  trigger:    ['Realtime feed', 'Schedule (cron)', 'Webhook', 'Manual'],
  filter:     ['High-risk only (≥ 0.7)', 'Medium+ (≥ 0.4)', 'Critical only', 'By platform', 'By keyword'],
  analyzer:   ['GPT-4o Analysis', 'ollama 332bq', 'Gemini Pro 1.5', 'Custom endpoint'],
  classifier: ['ML category model', 'LLM classification', 'Rule-based', 'Hybrid ML+LLM'],
  action:     ['Flag for review', 'Auto-approve', 'Auto-reject', 'Escalate to admin', 'Deploy counter-narrative'],
  notifier:   ['Slack webhook', 'Email (SMTP)', 'HTTP webhook', 'In-app toast'],
  logger:     ['Supabase audit_log', 'operator_log', 'External Elasticsearch', 'Console only'],
}

const CanvasNode = ({
  node,
  nodeWidth,
  nodeHeight,
  isSelected,
  isConnecting,
  isConnectingFrom,
  onDragStart,
  onStartConnect,
  onEndConnect,
  onDelete,
  onUpdate,
}) => {
  const [showConfig, setShowConfig] = useState(false)
  const [label, setLabel]           = useState(node.label)
  const Icon = TYPE_ICONS[node.type] || Zap

  const borderColor = isSelected
    ? node.color
    : isConnecting && !isConnectingFrom
      ? `${node.color}80`   // faint highlight on hover targets
      : 'rgba(42,42,74,0.9)'

  const glow = isSelected
    ? `0 0 0 2px ${node.color}60, 0 8px 24px rgba(0,0,0,0.5)`
    : '0 4px 16px rgba(0,0,0,0.4)'

  // ── Node mousedown: start drag OR accept connection ─────────
  const handleNodeMouseDown = useCallback((e) => {
    // Ignore clicks on interactive children
    if (['INPUT','BUTTON','SELECT','TEXTAREA'].includes(e.target.tagName)) return
    e.stopPropagation()

    if (isConnecting && !isConnectingFrom) {
      // We're in connection mode — this node is the destination
      onEndConnect(node.id, e)
    } else if (!isConnecting) {
      // Normal drag
      onDragStart(node.id, e)
    }
  }, [isConnecting, isConnectingFrom, node.id, onDragStart, onEndConnect])

  // ── Output port mousedown: start connection ─────────────────
  const handleOutputPort = useCallback((e) => {
    e.stopPropagation()
    e.preventDefault()
    onStartConnect(node.id, e)
  }, [node.id, onStartConnect])

  // ── Input port mousedown: accept connection ──────────────────
  const handleInputPort = useCallback((e) => {
    e.stopPropagation()
    e.preventDefault()
    if (isConnecting && !isConnectingFrom) {
      onEndConnect(node.id, e)
    }
  }, [isConnecting, isConnectingFrom, node.id, onEndConnect])

  const configOptions = CONFIG_OPTIONS[node.type] || []

  return (
    <div
      style={{
        position:  'absolute',
        left:      node.x,
        top:       node.y,
        width:     nodeWidth,
        zIndex:    isSelected ? 30 : isConnecting && !isConnectingFrom ? 20 : 10,
        cursor:    isConnecting && !isConnectingFrom ? 'crosshair' : 'grab',
      }}
      onMouseDown={handleNodeMouseDown}
    >
      {/* ── Input port (left centre) ──────────────────────── */}
      <div
        title="Input — drop connection here"
        style={{
          position:        'absolute',
          left:            -8,
          top:             '50%',
          transform:       'translateY(-50%)',
          width:           16,
          height:          16,
          borderRadius:    '50%',
          border:          `2px solid ${node.color}`,
          backgroundColor: isConnecting && !isConnectingFrom ? `${node.color}50` : 'rgba(13,13,26,0.9)',
          cursor:          isConnecting && !isConnectingFrom ? 'crosshair' : 'default',
          zIndex:          10,
          transition:      'transform 0.1s, background-color 0.15s',
          boxShadow:       isConnecting && !isConnectingFrom ? `0 0 8px ${node.color}80` : 'none',
        }}
        onMouseDown={handleInputPort}
        // Scale up on hover when in connect mode
        onMouseEnter={e => { if (isConnecting && !isConnectingFrom) e.currentTarget.style.transform = 'translateY(-50%) scale(1.4)' }}
        onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(-50%) scale(1)' }}
      />

      {/* ── Node card ─────────────────────────────────────── */}
      <div
        style={{
          background:   '#1A1A2E',
          border:       `2px solid ${borderColor}`,
          borderRadius: 12,
          boxShadow:    glow,
          overflow:     'hidden',
          transition:   'border-color 0.15s, box-shadow 0.15s',
        }}
      >
        {/* Colour stripe */}
        <div style={{ height: 3, backgroundColor: node.color }} />

        {/* Header row */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 12px 6px' }}>
          {/* Icon */}
          <div style={{
            width: 28, height: 28, borderRadius: 8, flexShrink: 0,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            backgroundColor: `${node.color}18`, border: `1px solid ${node.color}35`,
          }}>
            <Icon style={{ width: 14, height: 14, color: node.color }} />
          </div>

          {/* Label */}
          <div style={{ flex: 1, minWidth: 0 }}>
            {isSelected ? (
              <input
                type="text"
                value={label}
                onChange={e => { setLabel(e.target.value); onUpdate(node.id, { label: e.target.value }) }}
                onMouseDown={e => e.stopPropagation()}
                onClick={e => e.stopPropagation()}
                style={{
                  width: '100%', background: 'transparent', border: 'none',
                  borderBottom: `1px solid ${node.color}60`, outline: 'none',
                  fontSize: 12, fontWeight: 600, color: '#F0F0FF', padding: '1px 0',
                }}
              />
            ) : (
              <div style={{ fontSize: 12, fontWeight: 600, color: '#F0F0FF', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {node.label}
              </div>
            )}
            <div style={{ fontSize: 10, color: node.color, marginTop: 1, textTransform: 'capitalize' }}>
              {node.type}
            </div>
          </div>

          {/* Action buttons (only when selected) */}
          {isSelected && (
            <div style={{ display: 'flex', gap: 2, flexShrink: 0 }} onMouseDown={e => e.stopPropagation()}>
              <button
                onClick={e => { e.stopPropagation(); setShowConfig(v => !v) }}
                style={{ padding: 4, borderRadius: 6, border: 'none', background: showConfig ? `${node.color}20` : 'transparent', cursor: 'pointer', color: showConfig ? node.color : '#606080', display: 'flex' }}
                title="Configure"
              >
                <Settings style={{ width: 12, height: 12 }} />
              </button>
              <button
                onClick={e => { e.stopPropagation(); onDelete(node.id) }}
                style={{ padding: 4, borderRadius: 6, border: 'none', background: 'transparent', cursor: 'pointer', color: '#606080', display: 'flex' }}
                title="Delete node"
                onMouseEnter={e => { e.currentTarget.style.color = '#FF4560'; e.currentTarget.style.background = 'rgba(255,69,96,0.1)' }}
                onMouseLeave={e => { e.currentTarget.style.color = '#606080'; e.currentTarget.style.background = 'transparent' }}
              >
                <Trash2 style={{ width: 12, height: 12 }} />
              </button>
            </div>
          )}
        </div>

        {/* Description */}
        <div style={{ padding: '0 12px 8px', fontSize: 10, color: '#606080', lineHeight: 1.4, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
          {node.description}
        </div>

        {/* Config panel */}
        {showConfig && isSelected && (
          <div
            style={{ borderTop: '1px solid rgba(42,42,74,0.8)', padding: '8px 12px', background: 'rgba(13,13,26,0.5)' }}
            onMouseDown={e => e.stopPropagation()}
          >
            <div style={{ fontSize: 9, color: '#606080', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 6 }}>
              Config
            </div>
            <select
              defaultValue={configOptions[0]}
              onChange={e => onUpdate(node.id, { config: { ...node.config, mode: e.target.value } })}
              style={{
                width: '100%', background: '#0D0D1A', border: '1px solid rgba(42,42,74,0.8)',
                borderRadius: 6, padding: '4px 6px', fontSize: 10, color: '#A0A0C0', cursor: 'pointer',
              }}
            >
              {configOptions.map(opt => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
            </select>
          </div>
        )}

        {/* Output port row */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', padding: '4px 10px 8px' }}>
          <button
            title="Output — drag to connect to another node"
            onMouseDown={handleOutputPort}
            style={{
              width: 16, height: 16, borderRadius: '50%',
              border: `2px solid ${node.color}`,
              backgroundColor: isConnectingFrom ? node.color : 'rgba(13,13,26,0.9)',
              cursor: 'crosshair', display: 'flex', alignItems: 'center', justifyContent: 'center',
              transition: 'transform 0.1s, background-color 0.15s',
              boxShadow: isConnectingFrom ? `0 0 8px ${node.color}` : 'none',
            }}
            onMouseEnter={e => { e.currentTarget.style.transform = 'scale(1.35)'; e.currentTarget.style.backgroundColor = `${node.color}60` }}
            onMouseLeave={e => { e.currentTarget.style.transform = 'scale(1)'; e.currentTarget.style.backgroundColor = isConnectingFrom ? node.color : 'rgba(13,13,26,0.9)' }}
          >
            <Link style={{ width: 8, height: 8, color: node.color }} />
          </button>
        </div>
      </div>

      {/* Output port visual indicator label */}
      {isConnectingFrom && (
        <div style={{
          position: 'absolute', right: -4, top: '50%', transform: 'translateY(-50%)',
          fontSize: 9, color: node.color, whiteSpace: 'nowrap', pointerEvents: 'none',
          background: 'rgba(13,13,26,0.9)', padding: '2px 4px', borderRadius: 4,
          border: `1px solid ${node.color}40`,
        }}>
          connecting…
        </div>
      )}
    </div>
  )
}

export default CanvasNode