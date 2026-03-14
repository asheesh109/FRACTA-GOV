import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react'
import { supabase, isSupabaseConfigured } from '../lib/supabase'
import { getFeed, getAgents, actionClaim, uiStatusToAction, normaliseClaim } from '../lib/api'
import { useAuth } from './AuthContext'

const AppContext = createContext(null)

// ── Demo-only mock data ────────────────────────────────────────────────────────
// Used ONLY when user clicked "Demo" button (isDemo === true).
// Real credential logins NEVER see this data.

const MOCK_SIGNALS = [
  { id: 'sig-001', source: 'Twitter/X',  category: 'Disinformation', severity: 'Critical', status: 'Active',    title: 'Coordinated inauthentic behavior detected via state-sponsored campaign',  created_at: new Date(Date.now() - 5   * 60000).toISOString(), platform: 'twitter',  engagement: 15420, reach: 284000, risk_score: 0.94, ml_confidence: 0.91, llm_confidence: 0.89, verdict: 'FALSE',     evidence: 'Multiple independent fact-checkers have debunked this claim.', reasoning: ['Cross-referenced with 3 fact-check databases', 'Source has history of disinformation'], corrective: 'The factual information is: elections are held on the scheduled date per official government records.', sources: ['reuters.com/fact-check', 'snopes.com'], visual_flags: [] },
  { id: 'sig-002', source: 'Telegram',   category: 'Propaganda',     severity: 'High',     status: 'Reviewing', title: 'State-sponsored narrative amplification across encrypted channels',       created_at: new Date(Date.now() - 12  * 60000).toISOString(), platform: 'telegram', engagement: 8930,  reach: 125000, risk_score: 0.78, ml_confidence: 0.84, llm_confidence: 0.80, verdict: 'MISLEADING', evidence: 'Selective use of statistics to support a false narrative.',       reasoning: ['Statistics cherry-picked from out-of-context report'],          corrective: null, sources: ['who.int'], visual_flags: ['manipulated_image'] },
  { id: 'sig-003', source: 'Facebook',   category: 'Deepfake',       severity: 'High',     status: 'Active',    title: 'AI-generated video campaign promoting false electoral claims',           created_at: new Date(Date.now() - 28  * 60000).toISOString(), platform: 'facebook', engagement: 22140, reach: 456000, risk_score: 0.82, ml_confidence: 0.96, llm_confidence: 0.93, verdict: 'FALSE',     evidence: 'Deepfake detection algorithms flagged synthetic facial features.',  reasoning: ['FaceForensics++ model confidence: 96%'],                         corrective: null, sources: [], visual_flags: ['deepfake_detected', 'synthetic_audio'] },
  { id: 'sig-004', source: 'Reddit',     category: 'Astroturfing',   severity: 'Medium',   status: 'Resolved',  title: 'Automated upvote manipulation on political subreddit',                   created_at: new Date(Date.now() - 45  * 60000).toISOString(), platform: 'reddit',   engagement: 3200,  reach: 48000,  risk_score: 0.55, ml_confidence: 0.72, llm_confidence: 0.68, verdict: 'MISLEADING', evidence: 'Bot network analysis confirmed coordinated voting behavior.',       reasoning: ['Account age analysis shows coordinated creation'], corrective: null, sources: [], visual_flags: [] },
  { id: 'sig-005', source: 'YouTube',    category: 'Disinformation', severity: 'Medium',   status: 'Active',    title: 'Misleading health content cluster targeting vulnerable demographics',     created_at: new Date(Date.now() - 67  * 60000).toISOString(), platform: 'youtube',  engagement: 18750, reach: 320000, risk_score: 0.61, ml_confidence: 0.77, llm_confidence: 0.74, verdict: 'FALSE',     evidence: 'Claims contradict WHO and CDC official guidance.',                  reasoning: ['Cross-referenced with WHO guidance document'], corrective: 'Consult a licensed medical professional for health advice.', sources: ['who.int/health'], visual_flags: [] },
  { id: 'sig-006', source: 'TikTok',     category: 'Influence Op',   severity: 'Critical', status: 'Escalated', title: 'Cross-platform coordinated influence operation with foreign origin',      created_at: new Date(Date.now() - 90  * 60000).toISOString(), platform: 'tiktok',   engagement: 45600, reach: 890000, risk_score: 0.97, ml_confidence: 0.95, llm_confidence: 0.92, verdict: 'FALSE',     evidence: 'IP geolocation and linguistic analysis confirms foreign origin.',   reasoning: ['15 coordinated accounts traced to same IP block', 'Linguistic fingerprinting confirms non-native authorship'], corrective: null, sources: [], visual_flags: ['coordinated_network'] },
  { id: 'sig-007', source: 'WhatsApp',   category: 'Misinformation', severity: 'Low',      status: 'Archived',  title: 'Election date confusion narrative circulating in group chats',           created_at: new Date(Date.now() - 120 * 60000).toISOString(), platform: 'whatsapp', engagement: 1200,  reach: 18000,  risk_score: 0.32, ml_confidence: 0.65, llm_confidence: 0.60, verdict: 'FALSE',     evidence: 'Official election commission dates contradict the claim.',          reasoning: ['Checked against official government records'], corrective: 'The election is scheduled for the official announced date.', sources: ['eci.gov'], visual_flags: [] },
  { id: 'sig-008', source: 'Twitter/X',  category: 'Bot Network',    severity: 'High',     status: 'Active',    title: 'Automated retweet storm amplifying unverified financial claims',         created_at: new Date(Date.now() - 142 * 60000).toISOString(), platform: 'twitter',  engagement: 9870,  reach: 205000, risk_score: 0.76, ml_confidence: 0.88, llm_confidence: 0.85, verdict: 'UNVERIFIED', evidence: 'Network graph analysis shows coordinated bot amplification.',       reasoning: ['Retweet velocity exceeds organic patterns by 40x'], corrective: null, sources: [], visual_flags: [] },
]

const MOCK_AGENTS = [
  { id: 'agent-001', name: 'SentinelWatch',   type: 'Monitor',      status: 'active',   priority: 'Critical', description: 'Continuous monitoring of state-sponsored disinformation campaigns across social platforms',  total_signals: 1847, threats_detected: 312, actions_taken: 289, accuracy: 94.2, last_run_at: new Date(Date.now() - 2  * 60000).toISOString(), created_at: new Date('2024-01-15').toISOString(), platform_targets: ['twitter','telegram','facebook'] },
  { id: 'agent-002', name: 'DeepScan Pro',    type: 'Analyzer',     status: 'active',   priority: 'High',     description: 'AI-powered deepfake and synthetic media detection using multimodal analysis',               total_signals: 923,  threats_detected: 87,  actions_taken: 81,  accuracy: 96.8, last_run_at: new Date(Date.now() - 8  * 60000).toISOString(), created_at: new Date('2024-02-03').toISOString(), platform_targets: ['youtube','tiktok','facebook'] },
  { id: 'agent-003', name: 'NarrativeMapper', type: 'Analyzer',     status: 'active',   priority: 'High',     description: 'Network-level narrative tracking and influence propagation mapping',                         total_signals: 2341, threats_detected: 456, actions_taken: 398, accuracy: 91.5, last_run_at: new Date(Date.now() - 15 * 60000).toISOString(), created_at: new Date('2024-02-20').toISOString(), platform_targets: ['twitter','reddit','telegram'] },
  { id: 'agent-004', name: 'BotHunter',       type: 'Detector',     status: 'paused',   priority: 'Medium',   description: 'Automated bot network identification and coordination pattern analysis',                     total_signals: 567,  threats_detected: 134, actions_taken: 120, accuracy: 89.3, last_run_at: new Date(Date.now() - 3  * 3600000).toISOString(), created_at: new Date('2024-03-10').toISOString(), platform_targets: ['twitter','facebook'] },
  { id: 'agent-005', name: 'InfluenceOps',    type: 'Responder',    status: 'active',   priority: 'Critical', description: 'Counter-narrative deployment and influence operation disruption',                           total_signals: 789,  threats_detected: 201, actions_taken: 186, accuracy: 93.1, last_run_at: new Date(Date.now() - 30 * 60000).toISOString(), created_at: new Date('2024-03-25').toISOString(), platform_targets: ['all'] },
  { id: 'agent-006', name: 'CryptoTrace',     type: 'Investigator', status: 'inactive', priority: 'Low',      description: 'Financial infrastructure tracking for funded disinformation operations',                    total_signals: 123,  threats_detected: 22,  actions_taken: 18,  accuracy: 88.7, last_run_at: new Date(Date.now() - 7 * 24 * 3600000).toISOString(), created_at: new Date('2024-04-01').toISOString(), platform_targets: ['onchain'] },
]

// ── Derived stats ──────────────────────────────────────────────────────────────

const deriveStats = (signals, agents) => ({
  totalSignals:    signals.length,
  activeThreats:   signals.filter(s => s.status === 'Active' || s.status === 'Escalated').length,
  criticalSignals: signals.filter(s => s.severity === 'Critical').length,
  activeAgents:    agents.filter(a => a.status === 'active').length,
  totalAgents:     agents.length,
  resolvedToday:   signals.filter(s => s.status === 'Resolved' || s.status === 'Archived').length,
  averageAccuracy: agents.length
    ? (agents.reduce((a, ag) => a + (parseFloat(ag.accuracy) || 0), 0) / agents.length).toFixed(1)
    : '0.0',
  totalReach: signals.reduce((a, s) => a + (s.reach || 0), 0),
})

// ── Provider ───────────────────────────────────────────────────────────────────

export const AppProvider = ({ children }) => {
  const { isAuthenticated, isDemo } = useAuth()

  // For real users: start with empty arrays + loading=true
  // For demo users: start with mock data + loading=false
  // NOTE: isDemo is stable by the time AppProvider mounts because
  // AuthContext restores from sessionStorage synchronously in its useEffect
  // before setting loading=false, and App.jsx only renders AppProvider
  // inside PrivateRoute (which waits for loading=false).
  const [signals, setSignals]                   = useState([])
  const [agents,  setAgents]                    = useState([])
  const [loading, setLoading]                   = useState(true)
  const [fetchError, setFetchError]             = useState(null)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [activeSignal, setActiveSignal]         = useState(null)
  const [activeAgent,  setActiveAgent]          = useState(null)
  const [realtimeConnected, setRealtimeConnected] = useState(false)

  const stats = deriveStats(signals, agents)

  // ── Bootstrap: load correct data source once auth is known ────────────────

  useEffect(() => {
    if (!isAuthenticated) return

    if (isDemo) {
      // Demo user — load mock data immediately, no API calls
      setSignals(MOCK_SIGNALS)
      setAgents(MOCK_AGENTS)
      setLoading(false)
      return
    }

    // Real user — fetch from backend
    let cancelled = false

    const fetchAll = async () => {
      setLoading(true)
      setFetchError(null)
      setSignals([])  // clear any stale mock data

      // ── Try FastAPI /feed/ first ──────────────────────────────
      let signalsFetched = false
      try {
        const feedData = await getFeed(100)
        if (!cancelled) {
          setSignals(feedData)
          signalsFetched = true
        }
      } catch (apiErr) {
        console.warn('[Fracta] FastAPI /feed/ failed:', apiErr.message, '— trying Supabase direct')
      }

      // ── Fallback: Supabase `claims` table directly ────────────
      if (!signalsFetched && !cancelled && isSupabaseConfigured()) {
        try {
          const { data, error } = await supabase
            .from('claims')
            .select(`
              id,
              raw_text,
              extracted_claim,
              source_type,
              platform,
              language,
              ml_category,
              ml_confidence,
              llm_verdict,
              llm_confidence,
              evidence,
              sources,
              reasoning_steps,
              corrective_response,
              risk_score,
              risk_level,
              visual_flags,
              status,
              submitted_by,
              created_at
            `)
            .order('created_at', { ascending: false })
            .limit(200)

          if (!cancelled) {
            if (error) {
              console.error('[Fracta] Supabase claims error:', error.message)
              setFetchError('Unable to load claims: ' + error.message)
            } else {
              const normalised = (data || []).map(normaliseClaim).filter(Boolean)
              setSignals(normalised)
              signalsFetched = true
            }
          }
        } catch (sbErr) {
          console.error('[Fracta] Supabase query exception:', sbErr.message)
          if (!cancelled) setFetchError('Database connection failed.')
        }
      }

      if (!signalsFetched && !cancelled) {
        setFetchError('Could not load signals. Check your API and database configuration.')
      }

      // ── Agents: stored in sessionStorage so admin edits persist ──
      // Your backend has no agents table — agents are managed locally
      // by the admin within the session and saved to sessionStorage.
      if (!cancelled) {
        try {
          const stored = sessionStorage.getItem('fracta_agents')
          const parsed = stored ? JSON.parse(stored) : null
          setAgents(parsed && parsed.length > 0 ? parsed : MOCK_AGENTS)
        } catch {
          setAgents(MOCK_AGENTS)
        }
      }

      if (!cancelled) setLoading(false)
    }

    fetchAll()
    return () => { cancelled = true }
  }, [isAuthenticated, isDemo])

  // ── Supabase realtime — `claims` table (real users only) ──────────────────

  useEffect(() => {
    if (!isAuthenticated || isDemo || !isSupabaseConfigured()) return

    const channel = supabase
      .channel('fracta-claims-realtime')
      // New claim inserted
      .on('postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'claims' },
        (payload) => {
          const normalised = normaliseClaim(payload.new)
          if (normalised) setSignals(prev => [normalised, ...prev.slice(0, 199)])
        }
      )
      // Claim status updated (e.g. operator approved/rejected)
      .on('postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'claims' },
        (payload) => {
          const normalised = normaliseClaim(payload.new)
          if (normalised) {
            setSignals(prev => prev.map(s => s.id === normalised.id ? { ...s, ...normalised } : s))
          }
        }
      )
      // Claim deleted
      .on('postgres_changes',
        { event: 'DELETE', schema: 'public', table: 'claims' },
        (payload) => {
          setSignals(prev => prev.filter(s => s.id !== payload.old.id))
        }
      )
      .subscribe((status) => {
        setRealtimeConnected(status === 'SUBSCRIBED')
        if (status === 'CHANNEL_ERROR') {
          console.warn('[Fracta] Supabase realtime channel error on claims table')
        }
      })

    return () => {
      supabase.removeChannel(channel)
      setRealtimeConnected(false)
    }
  }, [isAuthenticated, isDemo])

  // ── Demo simulated realtime ticker ────────────────────────────────────────

  useEffect(() => {
    if (!isDemo) return

    setRealtimeConnected(true)

    const PLATFORMS  = ['Twitter/X', 'Telegram', 'Facebook', 'Reddit', 'YouTube', 'TikTok']
    const CATEGORIES = ['Disinformation', 'Propaganda', 'Deepfake', 'Bot Network', 'Influence Op']
    const SEVERITIES = ['Low', 'Medium', 'High', 'Critical']
    const STATUSES   = ['Active', 'Active', 'Active', 'Reviewing', 'Escalated']
    const VERDICTS   = ['FALSE', 'MISLEADING', 'UNVERIFIED']

    const interval = setInterval(() => {
      if (Math.random() > 0.65) {
        const platform = PLATFORMS[Math.floor(Math.random() * PLATFORMS.length)]
        setSignals(prev => [{
          id:              `sig-demo-${Date.now()}`,
          source:          platform,
          platform:        platform.toLowerCase().replace(/[/\s]/g, ''),
          category:        CATEGORIES[Math.floor(Math.random() * CATEGORIES.length)],
          severity:        SEVERITIES[Math.floor(Math.random() * SEVERITIES.length)],
          status:          STATUSES[Math.floor(Math.random() * STATUSES.length)],
          title:           'New claim detected via simulated realtime feed',
          raw_text:        'Demo: simulated claim text content.',
          extracted_claim: 'Demo: simulated extracted claim.',
          risk_score:      Math.random(),
          ml_confidence:   Math.random() * 0.4 + 0.6,
          llm_confidence:  Math.random() * 0.4 + 0.6,
          verdict:         VERDICTS[Math.floor(Math.random() * VERDICTS.length)],
          created_at:      new Date().toISOString(),
          engagement:      Math.floor(Math.random() * 50000),
          reach:           Math.floor(Math.random() * 500000),
          reasoning:       [],
          sources:         [],
          visual_flags:    [],
        }, ...prev.slice(0, 98)])
      }
    }, 8000)

    return () => {
      clearInterval(interval)
      setRealtimeConnected(false)
    }
  }, [isDemo])

  // ── CRUD helpers ──────────────────────────────────────────────────────────

  // Update signal status — calls FastAPI for real users, local-only for demo
  const updateSignalStatus = useCallback(async (id, uiStatus) => {
    // Always update UI immediately (optimistic)
    setSignals(prev => prev.map(s => s.id === id ? { ...s, status: uiStatus } : s))

    if (!isDemo) {
      try {
        const action = uiStatusToAction(uiStatus)
        await actionClaim(id, action)
      } catch (err) {
        console.error('[Fracta] actionClaim failed:', err.message)
        // On failure, re-fetch to restore correct server state
        getFeed(100)
          .then(data => setSignals(data))
          .catch(() => {
            // If API also fails, try Supabase direct
            if (isSupabaseConfigured()) {
              supabase.from('claims')
                .select('*').order('created_at', { ascending: false }).limit(200)
                .then(({ data }) => {
                  if (data) setSignals(data.map(normaliseClaim).filter(Boolean))
                })
            }
          })
      }
    }
  }, [isDemo])

  // Manual refresh (pull-to-refresh button on signals page)
  const refreshSignals = useCallback(async () => {
    if (isDemo) return
    setLoading(true)
    setFetchError(null)
    try {
      const data = await getFeed(100)
      setSignals(data)
    } catch {
      if (isSupabaseConfigured()) {
        const { data, error } = await supabase
          .from('claims')
          .select('id,raw_text,extracted_claim,source_type,platform,language,ml_category,ml_confidence,llm_verdict,llm_confidence,evidence,sources,reasoning_steps,corrective_response,risk_score,risk_level,visual_flags,status,submitted_by,created_at')
          .order('created_at', { ascending: false })
          .limit(200)
        if (!error && data) setSignals(data.map(normaliseClaim).filter(Boolean))
        else setFetchError(error?.message || 'Refresh failed')
      }
    } finally {
      setLoading(false)
    }
  }, [isDemo])

  // Agent helpers — persisted to sessionStorage within the session
  const saveAgents = (updated) => {
    try { sessionStorage.setItem('fracta_agents', JSON.stringify(updated)) } catch {}
  }

  const addAgent = useCallback((agent) => {
    const n = {
      ...agent,
      id: `agent-${Date.now()}`,
      created_at: new Date().toISOString(),
      total_signals: 0, threats_detected: 0, actions_taken: 0,
      accuracy: 0, last_run_at: null, status: 'inactive',
    }
    setAgents(prev => {
      const updated = [n, ...prev]
      saveAgents(updated)
      return updated
    })
    return n
  }, [])

  const updateAgent = useCallback((id, updates) => {
    setAgents(prev => {
      const updated = prev.map(a => a.id === id ? { ...a, ...updates } : a)
      saveAgents(updated)
      return updated
    })
  }, [])

  const deleteAgent = useCallback((id) => {
    setAgents(prev => {
      const updated = prev.filter(a => a.id !== id)
      saveAgents(updated)
      return updated
    })
  }, [])

  const value = {
    signals,
    agents,
    loading,
    fetchError,
    stats,
    sidebarCollapsed,
    setSidebarCollapsed,
    activeSignal,  setActiveSignal,
    activeAgent,   setActiveAgent,
    realtimeConnected,
    addAgent,
    updateAgent,
    deleteAgent,
    updateSignalStatus,
    refreshSignals,
    setAgents,
    setSignals,
  }

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export const useApp = () => {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used within AppProvider')
  return ctx
}