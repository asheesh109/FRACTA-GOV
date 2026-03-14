import React, { useState, useCallback, useRef } from 'react'
import {
  X, Play, RotateCcw, CheckCircle, AlertTriangle, Shield,
  Activity, ChevronDown, Zap, Filter, Eye, GitBranch,
  AlertCircle, Bell, Database, Download, List, Hash,
  TrendingUp, TrendingDown, Clock, Layers
} from 'lucide-react'

// ─────────────────────────────────────────────────────────────────
// CONSTANTS & HELPERS
// ─────────────────────────────────────────────────────────────────

const TYPE_ICONS = {
  trigger: Zap, filter: Filter, analyzer: Eye,
  classifier: GitBranch, action: AlertCircle, notifier: Bell, logger: Database,
}

const STATUS_STYLE = {
  passed:   { color: '#00FF88', bg: 'rgba(0,255,136,0.10)', border: 'rgba(0,255,136,0.28)', label: 'Passed'   },
  filtered: { color: '#FFB347', bg: 'rgba(255,179,71,0.10)', border: 'rgba(255,179,71,0.28)', label: 'Filtered' },
  skipped:  { color: '#606080', bg: 'rgba(96,96,128,0.10)',  border: 'rgba(96,96,128,0.25)',  label: 'Skipped'  },
  failed:   { color: '#FF4560', bg: 'rgba(255,69,96,0.10)',  border: 'rgba(255,69,96,0.28)',  label: 'Failed'   },
  running:  { color: '#6C63FF', bg: 'rgba(108,99,255,0.12)', border: 'rgba(108,99,255,0.40)', label: 'Running…' },
  pending:  { color: '#404060', bg: 'rgba(64,64,96,0.08)',   border: 'rgba(64,64,96,0.20)',   label: 'Pending'  },
}

const Chip = ({ status }) => {
  const s = STATUS_STYLE[status] || STATUS_STYLE.pending
  return (
    <span style={{
      display:'inline-flex', alignItems:'center', gap:4,
      padding:'2px 8px', borderRadius:99, whiteSpace:'nowrap',
      fontSize:10, fontWeight:700, letterSpacing:'0.06em', textTransform:'uppercase',
      color:s.color, background:s.bg, border:`1px solid ${s.border}`,
    }}>
      {status === 'running' && (
        <span style={{ width:5, height:5, borderRadius:'50%', background:s.color, animation:'pulse 1s infinite' }} />
      )}
      {s.label}
    </span>
  )
}

// ─────────────────────────────────────────────────────────────────
// TOPOLOGICAL SORT  (same engine, works for both modes)
// ─────────────────────────────────────────────────────────────────

const topologicalOrder = (nodes, connections) => {
  const adj = {}, inDeg = {}
  nodes.forEach(n => { adj[n.id] = []; inDeg[n.id] = 0 })
  connections.forEach(c => {
    if (adj[c.from]) adj[c.from].push(c.to)
    if (inDeg[c.to] !== undefined) inDeg[c.to]++
  })
  const queue  = nodes.filter(n => inDeg[n.id] === 0).map(n => n.id)
  const result = []
  while (queue.length) {
    const id = queue.shift(); result.push(id)
    ;(adj[id] || []).forEach(next => { if (--inDeg[next] === 0) queue.push(next) })
  }
  nodes.forEach(n => { if (!result.includes(n.id)) result.push(n.id) })
  return result
}

// ─────────────────────────────────────────────────────────────────
// NODE SIMULATION ENGINE  (shared by single + batch)
// ─────────────────────────────────────────────────────────────────

const simulateNode = async (node, claim, previousResults, fast = false) => {
  if (!fast) await new Promise(r => setTimeout(r, 400 + Math.random() * 600))

  const risk       = parseFloat(claim.risk_score) || 0.5
  const severity   = claim.severity || 'Medium'
  const isCritical = severity === 'Critical' || risk >= 0.85
  const isHigh     = severity === 'High'     || risk >= 0.65

  switch (node.type) {

    case 'trigger': {
      const mode = node.config?.mode || 'Realtime feed'
      return {
        status:'passed', passed:true,
        summary:`Triggered via ${mode}`,
        detail:`Claim received at ${new Date().toLocaleTimeString()}.\nSource: ${claim.source||'Unknown'} · Language: ${(claim.language||'en').toUpperCase()}`,
        output:{ claim_id:claim.id, mode, triggered_at:new Date().toISOString() },
      }
    }

    case 'filter': {
      const mode = node.config?.mode || 'High-risk only (≥ 0.7)'
      let passed = true, reason = ''
      if      (mode.includes('≥ 0.7') || mode.includes('High-risk')) { passed = risk >= 0.7; reason = passed ? `Risk ${(risk*100).toFixed(0)}% ≥ 70% — passes` : `Risk ${(risk*100).toFixed(0)}% < 70% — blocked` }
      else if (mode.includes('Critical'))                              { passed = isCritical;  reason = passed ? 'Severity Critical — passes' : 'Severity below Critical — blocked' }
      else if (mode.includes('≥ 0.4') || mode.includes('Medium+'))    { passed = risk >= 0.4; reason = passed ? `Risk ${(risk*100).toFixed(0)}% ≥ 40% — passes` : `Risk ${(risk*100).toFixed(0)}% < 40% — blocked` }
      else { reason = `Platform "${claim.source||'Unknown'}" passes` }
      return { status: passed ? 'passed' : 'filtered', passed, summary: passed ? `✓ ${mode}` : `✗ ${mode}`, detail: reason, output:{ passed, mode, risk_score:risk } }
    }

    case 'analyzer': {
      const model      = node.config?.mode || 'GPT-4o Analysis'
      const confidence = claim.llm_confidence || claim.ml_confidence || (0.70 + Math.random()*0.25)
      const verdict    = claim.verdict || (isCritical ? 'FALSE' : isHigh ? 'MISLEADING' : 'UNVERIFIED')
      return {
        status:'passed', passed:true,
        summary:`${model} → ${verdict} (${(confidence*100).toFixed(0)}%)`,
        detail:`Model: ${model}\nConfidence: ${(confidence*100).toFixed(1)}%\nVerdict: ${verdict}${claim.evidence ? `\nEvidence: ${claim.evidence.slice(0,120)}…` : ''}`,
        output:{ model, confidence, verdict },
      }
    }

    case 'classifier': {
      const method   = node.config?.mode || 'ML category model'
      const category = claim.category || claim.ml_category || 'Disinformation'
      const mlConf   = claim.ml_confidence || (0.75 + Math.random()*0.2)
      return {
        status:'passed', passed:true,
        summary:`"${category}" (${(mlConf*100).toFixed(0)}%)`,
        detail:`Method: ${method}\nCategory: ${category}\nML Confidence: ${(mlConf*100).toFixed(1)}%\nRisk level: ${claim.risk_level||severity}`,
        output:{ method, category, ml_confidence:mlConf },
      }
    }

    case 'action': {
      const wasFiltered = previousResults.some(r => r.status === 'filtered')
      if (wasFiltered) return { status:'skipped', passed:true, summary:'Skipped — upstream filter', detail:'No action taken — claim did not pass the filter.', output:{ action:'none' } }
      const actionMode = node.config?.mode || 'Flag for review'
      const MAP = {
        'Flag for review':          { db:'OVERRIDDEN', ui:'Reviewing',  desc:'Flagged for human review'           },
        'Auto-approve':             { db:'APPROVED',   ui:'Resolved',   desc:'Automatically approved as safe'     },
        'Auto-reject':              { db:'REJECTED',   ui:'Archived',   desc:'Automatically rejected as false'    },
        'Escalate to admin':        { db:'OVERRIDDEN', ui:'Escalated',  desc:'Escalated to super_admin'           },
        'Deploy counter-narrative': { db:'APPROVED',   ui:'Resolved',   desc:'Counter-narrative deployed'         },
      }
      const act = MAP[actionMode] || MAP['Flag for review']
      return {
        status:'passed', passed:true,
        summary:`${actionMode} → ${act.ui}`,
        detail:`${act.desc}\nDB action: ${act.db}\nNew status: ${act.ui}\nTimestamp: ${new Date().toISOString()}`,
        output:{ action:act.db, new_status:act.ui },
        dbAction:act.db, newStatus:act.ui,
      }
    }

    case 'notifier': {
      const wasFiltered = previousResults.some(r => r.status === 'filtered')
      if (wasFiltered) return { status:'skipped', passed:true, summary:'Skipped — claim filtered', detail:'No notification sent.', output:{} }
      const channel = node.config?.mode || 'Slack webhook'
      const title   = (claim.title || claim.extracted_claim || 'Untitled').slice(0,60)
      return {
        status:'passed', passed:true,
        summary:`Alert sent via ${channel}`,
        detail:`Channel: ${channel}\nMessage: ⚠️ [Fracta] ${severity} claim detected\nClaim: ${title}…\nRisk: ${(risk*100).toFixed(0)}%\nSent: ${new Date().toLocaleTimeString()}`,
        output:{ channel, sent:true },
      }
    }

    case 'logger': {
      const dest = node.config?.mode || 'Supabase audit_log'
      return {
        status:'passed', passed:true,
        summary:`Logged to ${dest}`,
        detail:`Destination: ${dest}\nTable: ${dest.includes('audit')?'audit_log':'operator_log'}\nclaim_id: ${claim.id}\naction: SIMULATION_RUN\ncreated_at: ${new Date().toISOString()}`,
        output:{ destination:dest, logged:true },
      }
    }

    default:
      return { status:'passed', passed:true, summary:'Passthrough', detail:'Unknown node type.', output:{} }
  }
}

// Run entire workflow against ONE claim — returns { nodeResults[], finalAction, outcome }
const runWorkflow = async (nodes, connections, claim, fast = false, onStep = null) => {
  const order   = topologicalOrder(nodes, connections)
  const results = {}
  const accum   = []
  let finalAction = null

  for (const nodeId of order) {
    const node   = nodes.find(n => n.id === nodeId)
    if (!node) continue
    onStep?.(nodeId, 'running')
    const result = await simulateNode(node, claim, accum, fast)
    accum.push(result)
    results[nodeId] = result
    onStep?.(nodeId, result.status)
    if (result.dbAction) finalAction = result
  }

  const passed   = Object.values(results).filter(r => r.status === 'passed').length
  const filtered = Object.values(results).filter(r => r.status === 'filtered').length
  const skipped  = Object.values(results).filter(r => r.status === 'skipped').length
  const failed   = Object.values(results).filter(r => r.status === 'failed').length

  return { order, results, finalAction, passed, filtered, skipped, failed }
}

// ─────────────────────────────────────────────────────────────────
// VALIDATION
// ─────────────────────────────────────────────────────────────────

const validateWorkflow = (nodes, connections) => {
  if (!nodes.length)                                         return 'Add at least one node to the canvas'
  if (!nodes.some(n => n.type === 'trigger'))                return 'Workflow needs a Trigger node as entry point'
  if (nodes.length > 1 && !connections.length)              return 'Connect your nodes — draw wires between them'
  return null
}

// ─────────────────────────────────────────────────────────────────
// SINGLE MODE  — step-by-step for one claim
// ─────────────────────────────────────────────────────────────────

const SingleMode = ({ nodes, connections, signals }) => {
  const [claimIdx,    setClaimIdx]    = useState(0)
  const [running,     setRunning]     = useState(false)
  const [done,        setDone]        = useState(false)
  const [stepStatus,  setStepStatus]  = useState({}) // nodeId → status
  const [stepResults, setStepResults] = useState({}) // nodeId → result
  const [order,       setOrder]       = useState([])
  const [summary,     setSummary]     = useState(null)
  const [expanded,    setExpanded]    = useState({})
  const abortRef = useRef(false)

  const claims = signals?.length ? signals.slice(0,12) : [PLACEHOLDER_CLAIM]
  const claim  = claims[claimIdx] || claims[0]
  const error  = validateWorkflow(nodes, connections)

  const run = async () => {
    abortRef.current = false
    setRunning(true); setDone(false)
    setStepStatus({}); setStepResults({}); setSummary(null); setOrder([])

    const ord = topologicalOrder(nodes, connections)
    setOrder(ord)

    const accum = []
    let finalAction = null

    for (const nodeId of ord) {
      if (abortRef.current) break
      const node = nodes.find(n => n.id === nodeId)
      if (!node) continue
      setStepStatus(p => ({ ...p, [nodeId]:'running' }))
      const result = await simulateNode(node, claim, accum)
      accum.push(result)
      if (result.dbAction) finalAction = result
      if (!abortRef.current) {
        setStepStatus(p  => ({ ...p,  [nodeId]: result.status }))
        setStepResults(p => ({ ...p,  [nodeId]: result }))
      }
    }

    if (!abortRef.current) {
      const vals = accum
      setSummary({
        passed:   vals.filter(r=>r.status==='passed').length,
        filtered: vals.filter(r=>r.status==='filtered').length,
        skipped:  vals.filter(r=>r.status==='skipped').length,
        failed:   vals.filter(r=>r.status==='failed').length,
        finalAction,
      })
      setRunning(false); setDone(true)
    }
  }

  const stop  = () => { abortRef.current=true; setRunning(false) }
  const reset = () => { abortRef.current=true; setRunning(false); setDone(false); setStepStatus({}); setStepResults({}); setOrder([]); setSummary(null); setExpanded({}) }

  return (
    <div>
      {/* Error */}
      {error && <ErrBanner msg={error} />}

      {/* Claim selector */}
      <ClaimSelector claims={claims} idx={claimIdx} onChange={i => { setClaimIdx(i); reset() }} disabled={running} />

      {/* Execution trace */}
      {order.length > 0 && (
        <div style={{ marginTop:16 }}>
          <Label>Execution trace</Label>
          <div style={{ display:'flex', flexDirection:'column', gap:6, marginTop:8 }}>
            {order.map((nodeId, i) => {
              const node   = nodes.find(n => n.id === nodeId)
              const status = stepStatus[nodeId] || 'pending'
              const result = stepResults[nodeId]
              const Icon   = node ? (TYPE_ICONS[node.type] || Zap) : Zap
              const exp    = expanded[nodeId]
              return (
                <div key={nodeId} style={{ background:'rgba(13,13,26,0.55)', border:`1px solid ${STATUS_STYLE[status]?.border||'rgba(42,42,74,0.6)'}`, borderRadius:10, overflow:'hidden', transition:'border-color 0.2s' }}>
                  <div style={{ display:'flex', alignItems:'center', gap:10, padding:'9px 14px', cursor: result ? 'pointer' : 'default' }}
                    onClick={() => result?.detail && setExpanded(p => ({ ...p, [nodeId]:!p[nodeId] }))}>
                    <StepNum n={i+1} />
                    <NodeIcon node={node} Icon={Icon} />
                    <div style={{ flex:1, minWidth:0 }}>
                      <div style={{ fontSize:12, fontWeight:600, color:'#F0F0FF' }}>{node?.label || nodeId}</div>
                      {result?.summary && <div style={{ fontSize:10, color:'#A0A0C0', marginTop:1, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{result.summary}</div>}
                      {status==='running' && !result && <div style={{ fontSize:10, color:'#6C63FF' }}>Executing…</div>}
                    </div>
                    <Chip status={status} />
                    {result?.detail && <ChevronDown style={{ width:13, height:13, color:'#606080', transform: exp?'rotate(180deg)':'none', transition:'transform 0.15s', flexShrink:0 }} />}
                  </div>
                  {exp && result?.detail && (
                    <div style={{ padding:'0 14px 12px 54px', borderTop:'1px solid rgba(42,42,74,0.5)' }}>
                      <pre style={{ fontSize:10, color:'#A0A0C0', lineHeight:1.65, whiteSpace:'pre-wrap', wordBreak:'break-word', fontFamily:'JetBrains Mono,monospace', marginTop:10 }}>{result.detail}</pre>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Summary */}
      {done && summary && <SingleSummary summary={summary} />}

      {/* Footer */}
      <SimFooter
        running={running} done={done} error={error}
        statusText={running ? `Executing nodes…` : done ? `${summary?.passed+summary?.filtered+summary?.skipped+summary?.failed||0} steps completed` : 'Select a claim and run'}
        onRun={run} onStop={stop} onReset={reset}
      />
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────
// BATCH MODE  — run all selected claims fast, show results table
// ─────────────────────────────────────────────────────────────────

const PLACEHOLDER_CLAIM = {
  id:'sim-001', title:'Sample claim for simulation', source:'Twitter/X',
  severity:'High', risk_score:0.78, ml_confidence:0.84, llm_confidence:0.80,
  verdict:'FALSE', category:'Disinformation', status:'Active', language:'en',
  evidence:'Simulated claim for workflow testing.', created_at:new Date().toISOString(),
}

// 4 fixed batch test claims — always present even without Supabase data
const BATCH_TEST_CLAIMS = [
  { id:'b-1', title:'Coordinated inauthentic behavior: state-sponsored campaign (Critical)',  source:'Twitter/X',  severity:'Critical', risk_score:0.94, category:'Disinformation',     language:'en', verdict:'FALSE',     ml_confidence:0.91, llm_confidence:0.89 },
  { id:'b-2', title:'Misleading statistics shared without context (High)',                    source:'Facebook',   severity:'High',     risk_score:0.74, category:'Propaganda',          language:'en', verdict:'MISLEADING', ml_confidence:0.80, llm_confidence:0.78 },
  { id:'b-3', title:'Unverified rumour about product recall spreading on WhatsApp (Medium)',  source:'WhatsApp',   severity:'Medium',   risk_score:0.44, category:'Misinformation',      language:'en', verdict:'UNVERIFIED', ml_confidence:0.65, llm_confidence:0.60 },
  { id:'b-4', title:'Low-credibility satire misread as factual news (Low)',                   source:'Reddit',     severity:'Low',      risk_score:0.18, category:'General',             language:'en', verdict:'SATIRE',     ml_confidence:0.55, llm_confidence:0.52 },
]

const BatchMode = ({ nodes, connections, signals }) => {
  // Merge 4 fixed test claims + up to 8 from real feed
  const realClaims  = (signals||[]).slice(0,8)
  const allClaims   = [...BATCH_TEST_CLAIMS, ...realClaims]

  const [selected,  setSelected]  = useState(new Set(['b-1','b-2','b-3','b-4']))
  const [running,   setRunning]   = useState(false)
  const [progress,  setProgress]  = useState(0)   // 0-100
  const [results,   setResults]   = useState([])  // [{ claim, passed,filtered,skipped,failed,finalAction,outcome }]
  const [done,      setDone]      = useState(false)
  const abortRef = useRef(false)

  const error    = validateWorkflow(nodes, connections)
  const selected_claims = allClaims.filter(c => selected.has(c.id))

  const toggleAll = () => {
    if (selected.size === allClaims.length) setSelected(new Set())
    else setSelected(new Set(allClaims.map(c => c.id)))
  }

  const toggle = (id) => {
    setSelected(prev => {
      const n = new Set(prev)
      n.has(id) ? n.delete(id) : n.add(id)
      return n
    })
  }

  const run = async () => {
    if (!selected_claims.length) return
    abortRef.current = false
    setRunning(true); setDone(false); setResults([]); setProgress(0)

    const out = []
    for (let i = 0; i < selected_claims.length; i++) {
      if (abortRef.current) break
      const claim = selected_claims[i]
      const res   = await runWorkflow(nodes, connections, claim, true /* fast mode */)
      out.push({
        claim,
        ...res,
        outcome: res.finalAction
          ? `${res.finalAction.newStatus} (${res.finalAction.dbAction})`
          : res.filtered > 0 ? 'Filtered — no action' : '—',
      })
      setResults([...out])
      setProgress(Math.round(((i+1) / selected_claims.length) * 100))
    }

    if (!abortRef.current) { setRunning(false); setDone(true) }
  }

  const stop  = () => { abortRef.current=true; setRunning(false) }
  const reset = () => { abortRef.current=true; setRunning(false); setDone(false); setResults([]); setProgress(0) }

  // Export results as CSV
  const exportCSV = () => {
    const rows = [
      ['Claim','Source','Severity','Risk Score','Passed','Filtered','Skipped','Failed','Outcome'],
      ...results.map(r => [
        (r.claim.title||r.claim.extracted_claim||'').replace(/,/g,''),
        r.claim.source||'',
        r.claim.severity||'',
        ((r.claim.risk_score||0)*100).toFixed(0)+'%',
        r.passed, r.filtered, r.skipped, r.failed,
        r.outcome,
      ])
    ]
    const csv  = rows.map(r => r.map(v => `"${v}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type:'text/csv' })
    const url  = URL.createObjectURL(blob)
    const a    = document.createElement('a'); a.href=url; a.download=`fracta-batch-sim-${Date.now()}.csv`; a.click()
    URL.revokeObjectURL(url)
  }

  // Aggregate stats across all results
  const totalPassed   = results.filter(r => r.filtered===0 && r.failed===0).length
  const totalFiltered = results.filter(r => r.filtered > 0).length
  const totalFailed   = results.filter(r => r.failed   > 0).length
  const passRate      = results.length ? Math.round((totalPassed/results.length)*100) : 0

  return (
    <div>
      {error && <ErrBanner msg={error} />}

      {/* Claim selection table */}
      <div style={{ marginBottom:16 }}>
        <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:8 }}>
          <Label>Select claims to test ({selected.size} of {allClaims.length} selected)</Label>
          <button onClick={toggleAll} style={{ fontSize:10, color:'#6C63FF', background:'none', border:'none', cursor:'pointer', padding:'2px 6px' }}>
            {selected.size===allClaims.length ? 'Deselect all' : 'Select all'}
          </button>
        </div>

        <div style={{ border:'1px solid rgba(42,42,74,0.7)', borderRadius:10, overflow:'hidden' }}>
          {/* Header */}
          <div style={{ display:'grid', gridTemplateColumns:'28px 1fr 80px 60px 70px', gap:8, padding:'7px 12px', background:'rgba(42,42,74,0.3)', borderBottom:'1px solid rgba(42,42,74,0.6)' }}>
            {['','Claim','Source','Risk','Severity'].map(h => (
              <div key={h} style={{ fontSize:9, fontWeight:700, color:'#606080', textTransform:'uppercase', letterSpacing:'0.08em' }}>{h}</div>
            ))}
          </div>
          {/* Rows */}
          {allClaims.map((c, i) => {
            const isSel  = selected.has(c.id)
            const isTest = c.id.startsWith('b-')
            return (
              <div key={c.id}
                onClick={() => !running && toggle(c.id)}
                style={{
                  display:'grid', gridTemplateColumns:'28px 1fr 80px 60px 70px', gap:8,
                  padding:'8px 12px', cursor: running?'default':'pointer',
                  background: isSel ? 'rgba(108,99,255,0.06)' : 'transparent',
                  borderBottom: i<allClaims.length-1 ? '1px solid rgba(42,42,74,0.35)' : 'none',
                  transition:'background 0.12s',
                }}
              >
                {/* Checkbox */}
                <div style={{ display:'flex', alignItems:'center', justifyContent:'center' }}>
                  <div style={{
                    width:14, height:14, borderRadius:4, border:`1.5px solid ${isSel?'#6C63FF':'rgba(42,42,74,0.8)'}`,
                    background: isSel ? '#6C63FF' : 'transparent', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0,
                  }}>
                    {isSel && <svg width="8" height="6" viewBox="0 0 8 6"><path d="M1 3L3 5L7 1" stroke="white" strokeWidth="1.5" strokeLinecap="round" fill="none"/></svg>}
                  </div>
                </div>
                {/* Claim title */}
                <div style={{ minWidth:0 }}>
                  <div style={{ fontSize:11, color: isSel ? '#F0F0FF' : '#A0A0C0', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
                    {(c.title||c.extracted_claim||'Untitled').slice(0,70)}
                  </div>
                  {isTest && <span style={{ fontSize:9, color:'#6C63FF', fontWeight:600 }}>TEST CLAIM</span>}
                </div>
                <div style={{ fontSize:10, color:'#606080', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{c.source||'—'}</div>
                <div style={{ fontSize:10, color: (c.risk_score||0)>=0.7?'#FF4560':(c.risk_score||0)>=0.4?'#FFB347':'#00FF88', fontWeight:700 }}>
                  {((c.risk_score||0)*100).toFixed(0)}%
                </div>
                <div>
                  <Chip status={
                    c.severity==='Critical'?'failed': c.severity==='High'?'running':
                    c.severity==='Medium'?'filtered':'pending'
                  } />
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Progress bar */}
      {(running || (done && results.length > 0)) && (
        <div style={{ marginBottom:16 }}>
          <div style={{ display:'flex', justifyContent:'space-between', marginBottom:4 }}>
            <span style={{ fontSize:10, color:'#A0A0C0' }}>{running ? `Processing ${results.length} of ${selected_claims.length} claims…` : `${results.length} claims processed`}</span>
            <span style={{ fontSize:10, color:'#6C63FF', fontWeight:700 }}>{progress}%</span>
          </div>
          <div style={{ width:'100%', height:6, background:'rgba(42,42,74,0.5)', borderRadius:99, overflow:'hidden' }}>
            <div style={{ height:'100%', width:`${progress}%`, background:'linear-gradient(90deg,#6C63FF,#00D4FF)', borderRadius:99, transition:'width 0.3s' }} />
          </div>
        </div>
      )}

      {/* Results table */}
      {results.length > 0 && (
        <div style={{ marginBottom:16 }}>
          {/* Aggregate row */}
          {done && (
            <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:8, marginBottom:12 }}>
              {[
                { label:'Workflow Passed', value:totalPassed,   color:'#00FF88', icon:CheckCircle },
                { label:'Filtered Out',   value:totalFiltered, color:'#FFB347', icon:Filter      },
                { label:'Errors',         value:totalFailed,   color:'#FF4560', icon:AlertCircle },
                { label:'Pass Rate',      value:`${passRate}%`,color:'#6C63FF', icon:TrendingUp  },
              ].map(s => {
                const Icon = s.icon
                return (
                  <div key={s.label} style={{ textAlign:'center', padding:'10px 8px', background:'rgba(13,13,26,0.6)', borderRadius:10, border:`1px solid ${s.color}20` }}>
                    <Icon style={{ width:14, height:14, color:s.color, margin:'0 auto 4px' }} />
                    <div style={{ fontSize:18, fontWeight:800, color:s.color }}>{s.value}</div>
                    <div style={{ fontSize:9, color:'#606080', marginTop:2 }}>{s.label}</div>
                  </div>
                )
              })}
            </div>
          )}

          {/* Per-claim results table */}
          <div style={{ border:'1px solid rgba(42,42,74,0.7)', borderRadius:10, overflow:'hidden' }}>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 70px 60px 140px 50px 50px 50px', gap:6, padding:'7px 12px', background:'rgba(42,42,74,0.3)', borderBottom:'1px solid rgba(42,42,74,0.6)' }}>
              {['Claim','Source','Risk','Outcome','✓','⊘','↷'].map(h => (
                <div key={h} style={{ fontSize:9, fontWeight:700, color:'#606080', textTransform:'uppercase', letterSpacing:'0.06em' }}>{h}</div>
              ))}
            </div>
            {results.map((r,i) => {
              const overallStatus = r.failed>0 ? 'failed' : r.filtered>0 ? 'filtered' : 'passed'
              return (
                <div key={r.claim.id} style={{
                  display:'grid', gridTemplateColumns:'1fr 70px 60px 140px 50px 50px 50px', gap:6,
                  padding:'8px 12px', borderBottom: i<results.length-1?'1px solid rgba(42,42,74,0.35)':'none',
                  background: overallStatus==='passed'?'rgba(0,255,136,0.03)': overallStatus==='filtered'?'rgba(255,179,71,0.03)': 'rgba(255,69,96,0.03)',
                }}>
                  <div style={{ fontSize:11, color:'#D0D0F0', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
                    {(r.claim.title||'').slice(0,55)}
                  </div>
                  <div style={{ fontSize:10, color:'#606080', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{r.claim.source||'—'}</div>
                  <div style={{ fontSize:10, fontWeight:700, color: (r.claim.risk_score||0)>=0.7?'#FF4560':(r.claim.risk_score||0)>=0.4?'#FFB347':'#00FF88' }}>
                    {((r.claim.risk_score||0)*100).toFixed(0)}%
                  </div>
                  <div><Chip status={overallStatus} /></div>
                  <div style={{ fontSize:11, color:'#00FF88', fontWeight:700, textAlign:'center' }}>{r.passed}</div>
                  <div style={{ fontSize:11, color:'#FFB347', fontWeight:700, textAlign:'center' }}>{r.filtered}</div>
                  <div style={{ fontSize:11, color:'#606080', fontWeight:700, textAlign:'center' }}>{r.skipped}</div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Footer */}
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', paddingTop:16, borderTop:'1px solid rgba(42,42,74,0.6)', marginTop:4 }}>
        <div style={{ fontSize:11, color:'#606080' }}>
          {running ? `Processing claim ${results.length+1} of ${selected_claims.length}…` : done ? `Batch complete — ${results.length} claims` : `${selected.size} claims selected`}
        </div>
        <div style={{ display:'flex', gap:8 }}>
          {done && results.length>0 && (
            <button onClick={exportCSV} style={{ display:'flex', alignItems:'center', gap:5, padding:'7px 14px', borderRadius:9, border:'1px solid rgba(42,42,74,0.8)', background:'transparent', cursor:'pointer', fontSize:11, color:'#A0A0C0', fontWeight:600 }}>
              <Download style={{ width:12, height:12 }} /> Export CSV
            </button>
          )}
          {(done || running) && (
            <button onClick={reset} style={{ display:'flex', alignItems:'center', gap:5, padding:'7px 14px', borderRadius:9, border:'1px solid rgba(42,42,74,0.8)', background:'transparent', cursor:'pointer', fontSize:11, color:'#A0A0C0', fontWeight:600 }}>
              <RotateCcw style={{ width:12, height:12 }} /> Reset
            </button>
          )}
          {running ? (
            <button onClick={stop} style={{ display:'flex', alignItems:'center', gap:5, padding:'7px 14px', borderRadius:9, border:'1px solid rgba(255,69,96,0.4)', background:'rgba(255,69,96,0.08)', cursor:'pointer', fontSize:11, color:'#FF4560', fontWeight:600 }}>
              <X style={{ width:12, height:12 }} /> Stop
            </button>
          ) : (
            <button onClick={run} disabled={!!error || selected.size===0}
              style={{ display:'flex', alignItems:'center', gap:5, padding:'7px 18px', borderRadius:9, border:`1px solid ${error||!selected.size?'rgba(42,42,74,0.5)':'rgba(108,99,255,0.5)'}`, background: error||!selected.size?'rgba(42,42,74,0.2)':'rgba(108,99,255,0.15)', cursor:error||!selected.size?'not-allowed':'pointer', fontSize:11, color:error||!selected.size?'#404060':'#8B85FF', fontWeight:700, boxShadow:error?'none':'0 0 14px rgba(108,99,255,0.15)' }}>
              <Play style={{ width:12, height:12 }} />
              {done ? 'Run Again' : `Run Batch (${selected.size})`}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────
// SHARED SUB-COMPONENTS
// ─────────────────────────────────────────────────────────────────

const Label    = ({ children }) => <div style={{ fontSize:10, color:'#606080', textTransform:'uppercase', letterSpacing:'0.08em', fontWeight:700 }}>{children}</div>
const ErrBanner = ({ msg }) => (
  <div style={{ display:'flex', alignItems:'center', gap:10, padding:'11px 16px', background:'rgba(255,69,96,0.07)', border:'1px solid rgba(255,69,96,0.25)', borderRadius:10, marginBottom:16 }}>
    <AlertTriangle style={{ width:15, height:15, color:'#FF4560', flexShrink:0 }} />
    <span style={{ fontSize:12, color:'#FF4560' }}>{msg}</span>
  </div>
)
const StepNum  = ({ n }) => <div style={{ width:18, height:18, borderRadius:'50%', background:'rgba(42,42,74,0.8)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:9, color:'#606080', fontWeight:700, flexShrink:0 }}>{n}</div>
const NodeIcon = ({ node, Icon }) => (
  <div style={{ width:24, height:24, borderRadius:6, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0, background: node?`${node.color}18`:'rgba(42,42,74,0.5)', border:`1px solid ${node?`${node.color}30`:'rgba(42,42,74,0.5)'}` }}>
    <Icon style={{ width:12, height:12, color:node?.color||'#606080' }} />
  </div>
)

const ClaimSelector = ({ claims, idx, onChange, disabled }) => (
  <div style={{ marginBottom:16 }}>
    <Label>Test claim</Label>
    <select value={idx} onChange={e=>onChange(Number(e.target.value))} disabled={disabled}
      style={{ width:'100%', background:'#0D0D1A', border:'1px solid rgba(42,42,74,0.8)', borderRadius:9, padding:'9px 12px', fontSize:12, color:'#A0A0C0', cursor:'pointer', outline:'none', marginTop:6 }}>
      {claims.map((c,i) => (
        <option key={c.id} value={i}>
          [{c.severity||'Medium'} · {((c.risk_score||0)*100).toFixed(0)}% · {c.source||'Unknown'}] {(c.title||c.extracted_claim||'Untitled').slice(0,75)}
        </option>
      ))}
    </select>
    {/* Preview card */}
    <div style={{ marginTop:8, padding:'9px 12px', background:'rgba(13,13,26,0.55)', border:'1px solid rgba(42,42,74,0.45)', borderRadius:9 }}>
      <div style={{ fontSize:11, color:'#F0F0FF', fontWeight:600, marginBottom:5, lineHeight:1.4 }}>
        {(claims[idx]?.title||claims[idx]?.extracted_claim||'No title').slice(0,110)}
      </div>
      <div style={{ display:'flex', gap:14, flexWrap:'wrap' }}>
        {[['Source',claims[idx]?.source||'—'],['Severity',claims[idx]?.severity||'—'],['Risk',`${((claims[idx]?.risk_score||0)*100).toFixed(0)}%`],['Verdict',claims[idx]?.verdict||'—']].map(([k,v])=>(
          <span key={k} style={{ fontSize:10, color:'#606080' }}><span style={{ color:'#A0A0C0' }}>{k}:</span> {v}</span>
        ))}
      </div>
    </div>
  </div>
)

const SingleSummary = ({ summary }) => (
  <div style={{ padding:'14px 18px', background:'rgba(108,99,255,0.05)', border:'1px solid rgba(108,99,255,0.18)', borderRadius:13, marginTop:14 }}>
    <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:12 }}>
      <Shield style={{ width:15, height:15, color:'#6C63FF' }} />
      <span style={{ fontSize:13, fontWeight:700, color:'#F0F0FF' }}>Simulation Complete</span>
    </div>
    <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:8, marginBottom:12 }}>
      {[['Passed',summary.passed,'#00FF88'],['Filtered',summary.filtered,'#FFB347'],['Skipped',summary.skipped,'#606080'],['Failed',summary.failed,'#FF4560']].map(([l,v,c])=>(
        <div key={l} style={{ textAlign:'center', padding:'8px 4px', background:'rgba(13,13,26,0.6)', borderRadius:8, border:`1px solid ${c}22` }}>
          <div style={{ fontSize:18, fontWeight:800, color:c }}>{v}</div>
          <div style={{ fontSize:9, color:'#606080', marginTop:2 }}>{l}</div>
        </div>
      ))}
    </div>
    {summary.finalAction && (
      <div style={{ display:'flex', alignItems:'center', gap:8, padding:'9px 12px', background:'rgba(0,255,136,0.05)', border:'1px solid rgba(0,255,136,0.18)', borderRadius:9 }}>
        <CheckCircle style={{ width:13, height:13, color:'#00FF88', flexShrink:0 }} />
        <span style={{ fontSize:11, color:'#A0A0C0' }}>
          Outcome: status → <span style={{ color:'#00FF88', fontWeight:700 }}>{summary.finalAction.newStatus}</span>
          {' '}· DB: <span style={{ fontFamily:'monospace', color:'#6C63FF' }}>{summary.finalAction.dbAction}</span>
        </span>
      </div>
    )}
    {summary.filtered > 0 && !summary.finalAction && (
      <div style={{ display:'flex', alignItems:'center', gap:8, padding:'9px 12px', background:'rgba(255,179,71,0.05)', border:'1px solid rgba(255,179,71,0.18)', borderRadius:9 }}>
        <AlertTriangle style={{ width:13, height:13, color:'#FFB347', flexShrink:0 }} />
        <span style={{ fontSize:11, color:'#A0A0C0' }}>
          Claim was <span style={{ color:'#FFB347', fontWeight:700 }}>filtered</span> — downstream nodes skipped. Try a higher-risk claim.
        </span>
      </div>
    )}
  </div>
)

const SimFooter = ({ running, done, error, statusText, onRun, onStop, onReset }) => (
  <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', paddingTop:16, borderTop:'1px solid rgba(42,42,74,0.6)', marginTop:8 }}>
    <div style={{ fontSize:11, color:'#606080' }}>{statusText}</div>
    <div style={{ display:'flex', gap:8 }}>
      {(done||running) && (
        <button onClick={onReset} style={{ display:'flex', alignItems:'center', gap:5, padding:'7px 14px', borderRadius:9, border:'1px solid rgba(42,42,74,0.8)', background:'transparent', cursor:'pointer', fontSize:11, color:'#A0A0C0', fontWeight:600 }}>
          <RotateCcw style={{ width:12, height:12 }} /> Reset
        </button>
      )}
      {running ? (
        <button onClick={onStop} style={{ display:'flex', alignItems:'center', gap:5, padding:'7px 14px', borderRadius:9, border:'1px solid rgba(255,69,96,0.4)', background:'rgba(255,69,96,0.08)', cursor:'pointer', fontSize:11, color:'#FF4560', fontWeight:600 }}>
          <X style={{ width:12, height:12 }} /> Stop
        </button>
      ) : (
        <button onClick={onRun} disabled={!!error}
          style={{ display:'flex', alignItems:'center', gap:5, padding:'7px 18px', borderRadius:9, border:`1px solid ${error?'rgba(42,42,74,0.5)':'rgba(108,99,255,0.5)'}`, background:error?'rgba(42,42,74,0.2)':'rgba(108,99,255,0.15)', cursor:error?'not-allowed':'pointer', fontSize:11, color:error?'#404060':'#8B85FF', fontWeight:700, boxShadow:error?'none':'0 0 14px rgba(108,99,255,0.15)' }}>
          <Play style={{ width:12, height:12 }} />
          {done ? 'Run Again' : 'Run Simulation'}
        </button>
      )}
    </div>
  </div>
)

// ─────────────────────────────────────────────────────────────────
// ROOT PANEL  — tab switcher + modal shell
// ─────────────────────────────────────────────────────────────────

const SimulationPanel = ({ nodes, connections, signals, onClose }) => {
  const [mode, setMode] = useState('single') // 'single' | 'batch'

  const TABS = [
    { id:'single', label:'Single Claim', icon:Hash,  desc:'Step-by-step trace for one claim' },
    { id:'batch',  label:'Batch Run',    icon:Layers, desc:'Test multiple claims at once'     },
  ]

  return (
    <div style={{ position:'fixed', inset:0, zIndex:200, background:'rgba(13,13,26,0.88)', backdropFilter:'blur(5px)', display:'flex', alignItems:'center', justifyContent:'center', padding:20 }}>
      <div style={{ background:'#1A1A2E', border:'1px solid rgba(42,42,74,0.9)', borderRadius:20, boxShadow:'0 32px 80px rgba(0,0,0,0.85)', width:'100%', maxWidth:780, maxHeight:'92vh', display:'flex', flexDirection:'column', overflow:'hidden' }}>

        {/* Header */}
        <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'16px 22px', borderBottom:'1px solid rgba(42,42,74,0.7)', flexShrink:0 }}>
          <div style={{ display:'flex', alignItems:'center', gap:10 }}>
            <div style={{ width:30, height:30, borderRadius:9, background:'rgba(108,99,255,0.12)', border:'1px solid rgba(108,99,255,0.28)', display:'flex', alignItems:'center', justifyContent:'center' }}>
              <Activity style={{ width:15, height:15, color:'#6C63FF' }} />
            </div>
            <div>
              <div style={{ fontSize:14, fontWeight:700, color:'#F0F0FF' }}>Workflow Simulator</div>
              <div style={{ fontSize:10, color:'#606080', marginTop:1 }}>{nodes.length} nodes · {connections.length} connections</div>
            </div>
          </div>
          <button onClick={onClose} style={{ padding:6, borderRadius:7, border:'none', background:'transparent', cursor:'pointer', color:'#606080', display:'flex' }}
            onMouseEnter={e=>e.currentTarget.style.color='#F0F0FF'} onMouseLeave={e=>e.currentTarget.style.color='#606080'}>
            <X style={{ width:17, height:17 }} />
          </button>
        </div>

        {/* Mode tabs */}
        <div style={{ display:'flex', gap:2, padding:'12px 22px', borderBottom:'1px solid rgba(42,42,74,0.6)', flexShrink:0 }}>
          {TABS.map(tab => {
            const Icon   = tab.icon
            const active = mode === tab.id
            return (
              <button key={tab.id} onClick={() => setMode(tab.id)}
                style={{ display:'flex', alignItems:'center', gap:8, padding:'8px 16px', borderRadius:10, border:`1px solid ${active?'rgba(108,99,255,0.45)':'rgba(42,42,74,0.6)'}`, background:active?'rgba(108,99,255,0.12)':'transparent', cursor:'pointer', transition:'all 0.15s' }}>
                <Icon style={{ width:13, height:13, color:active?'#6C63FF':'#606080' }} />
                <div style={{ textAlign:'left' }}>
                  <div style={{ fontSize:12, fontWeight:600, color:active?'#F0F0FF':'#A0A0C0' }}>{tab.label}</div>
                  <div style={{ fontSize:9, color:'#606080', marginTop:1 }}>{tab.desc}</div>
                </div>
              </button>
            )
          })}
        </div>

        {/* Mode content */}
        <div style={{ flex:1, overflowY:'auto', padding:'20px 22px' }}>
          {mode === 'single'
            ? <SingleMode nodes={nodes} connections={connections} signals={signals} />
            : <BatchMode  nodes={nodes} connections={connections} signals={signals} />
          }
        </div>
      </div>
    </div>
  )
}

export default SimulationPanel