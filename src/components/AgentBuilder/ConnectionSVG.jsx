import React, { useState, useCallback } from 'react'

const ConnectionSVG = ({ connection, fromNode, toNode, nodeWidth, nodeHeight, onDelete }) => {
  const [hovered, setHovered] = useState(false)

  // Port positions
  // Output port: right edge, vertical centre of fromNode
  const sx = fromNode.x + nodeWidth
  const sy = fromNode.y + nodeHeight / 2

  // Input port: left edge, vertical centre of toNode
  const ex = toNode.x
  const ey = toNode.y + nodeHeight / 2

  // Cubic bezier control points
  const dx     = ex - sx
  const cp     = Math.max(Math.abs(dx) * 0.5, 70)
  const cp1x   = sx + cp
  const cp2x   = ex - cp
  const pathD  = `M ${sx} ${sy} C ${cp1x} ${sy} ${cp2x} ${ey} ${ex} ${ey}`

  // Midpoint on the cubic bezier (t=0.5)
  const t   = 0.5
  const mt  = 1 - t
  const midX = mt*mt*mt*sx + 3*mt*mt*t*cp1x + 3*mt*t*t*cp2x + t*t*t*ex
  const midY = mt*mt*mt*sy + 3*mt*mt*t*sy    + 3*mt*t*t*ey   + t*t*t*ey

  return (
    // NOTE: this <g> needs pointer-events:all because the parent SVG has pointer-events:none
    // We re-enable it only on this group so hit-testing works
    <g
      style={{ pointerEvents: 'all' }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* Fat transparent hit area — makes hovering easy */}
      <path
        d={pathD}
        stroke="transparent"
        strokeWidth={14}
        fill="none"
        style={{ cursor: 'pointer', pointerEvents: 'stroke' }}
      />

      {/* Glow (hovered only) */}
      {hovered && (
        <path
          d={pathD}
          stroke="#6C63FF"
          strokeWidth={5}
          fill="none"
          opacity={0.2}
          filter="url(#glow)"
          style={{ pointerEvents: 'none' }}
        />
      )}

      {/* Main wire */}
      <path
        d={pathD}
        stroke={hovered ? '#6C63FF' : 'rgba(108,99,255,0.5)'}
        strokeWidth={hovered ? 2.5 : 1.5}
        fill="none"
        markerEnd={hovered ? 'url(#arrH)' : 'url(#arr)'}
        style={{ pointerEvents: 'none', transition: 'stroke 0.12s, stroke-width 0.12s' }}
      />

      {/* Animated flow dot when hovered */}
      {hovered && (
        <circle r="4.5" fill="#6C63FF" opacity="0.85" style={{ pointerEvents: 'none' }}>
          <animateMotion dur="1s" repeatCount="indefinite" path={pathD} />
        </circle>
      )}

      {/* Delete button at midpoint */}
      {hovered && (
        <foreignObject
          x={midX - 9}
          y={midY - 9}
          width={18}
          height={18}
          style={{ overflow: 'visible', pointerEvents: 'all' }}
        >
          <div
            onClick={() => onDelete?.(connection.id)}
            title="Remove connection"
            style={{
              width: 18, height: 18, borderRadius: '50%',
              background: '#FF4560', border: '1.5px solid rgba(255,69,96,0.5)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              cursor: 'pointer', boxShadow: '0 2px 8px rgba(0,0,0,0.5)',
            }}
            onMouseEnter={e => { e.currentTarget.style.background = '#ff6b85' }}
            onMouseLeave={e => { e.currentTarget.style.background = '#FF4560' }}
          >
            <svg width="8" height="8" viewBox="0 0 8 8">
              <path d="M1 1 L7 7 M7 1 L1 7" stroke="white" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </div>
        </foreignObject>
      )}
    </g>
  )
}

export default ConnectionSVG