// ============================================================
// src/lib/api.js
// FastAPI backend + Supabase direct queries.
//
// DATABASE SCHEMA (exact tables):
//   claims         — core signals table
//   audit_log      — action history per claim
//   operator_log   — operator activity log
//   user_reports   — user-submitted reports
//   blog_posts     — auto-generated blog from claims
//   users          — user accounts
//   refresh_tokens — JWT refresh tokens
//
// UI ↔ DB field mapping (claims table):
//   title       ← extracted_claim || raw_text
//   source      ← platform
//   category    ← ml_category
//   severity    ← risk_level  (CRITICAL/HIGH/MEDIUM/LOW from backend)
//   status      ← status      (PENDING/APPROVED/REJECTED/OVERRIDDEN)
//   reach       ← (not in schema — derived from blog_posts.views)
//   confidence  ← ml_confidence || llm_confidence
//   verdict     ← llm_verdict
//   evidence    ← evidence
// ============================================================

const API_URL = import.meta.env.VITE_API_URL || 'https://fracto-l151.onrender.com'

// ── Token helpers ────────────────────────────────────────────

export const getAccessToken  = () => sessionStorage.getItem('fracta_access')
export const getRefreshToken = () => sessionStorage.getItem('fracta_refresh')

export const getStoredUser = () => {
  try {
    const u = sessionStorage.getItem('fracta_user')
    return u ? JSON.parse(u) : null
  } catch { return null }
}

export const clearSession = () => {
  sessionStorage.removeItem('fracta_access')
  sessionStorage.removeItem('fracta_refresh')
  sessionStorage.removeItem('fracta_user')
}

// ── Auth ─────────────────────────────────────────────────────

export const loginUser = async (email, password) => {
  const res = await fetch(`${API_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })

  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.detail || err.message || 'Login failed')
  }

  const data = await res.json()

  sessionStorage.setItem('fracta_access', data.access_token)
  if (data.refresh_token) sessionStorage.setItem('fracta_refresh', data.refresh_token)

  // Backend returns user object nested or flat — handle both
  const rawUser = data.user || data
  const user = {
    id:    rawUser.id    || rawUser.user_id,
    email: rawUser.email || email,
    name:  rawUser.name  || rawUser.full_name || email.split('@')[0],
    role:  rawUser.role  || 'operator',
    city:  rawUser.city  || null,
    isDemo: false,
  }
  sessionStorage.setItem('fracta_user', JSON.stringify(user))
  return user
}

export const refreshAccessToken = async () => {
  const refreshToken = getRefreshToken()
  if (!refreshToken) return false
  try {
    const res = await fetch(`${API_URL}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: refreshToken }),
    })
    if (!res.ok) throw new Error()
    const data = await res.json()
    sessionStorage.setItem('fracta_access', data.access_token)
    if (data.refresh_token) sessionStorage.setItem('fracta_refresh', data.refresh_token)
    return true
  } catch {
    clearSession()
    return false
  }
}

// ── Authenticated fetch ───────────────────────────────────────

const apiFetch = async (path, options = {}, retried = false) => {
  const token = getAccessToken()
  const res = await fetch(`${API_URL}${path.startsWith('/') ? path : '/' + path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  })
  if (res.status === 401 && !retried) {
    const ok = await refreshAccessToken()
    if (ok) return apiFetch(path, options, true)
    clearSession()
    window.location.href = '/login'
    throw new Error('Session expired')
  }
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.detail || err.message || `HTTP ${res.status}`)
  }
  return res.json()
}

// ── Claims / Feed ─────────────────────────────────────────────
// Maps the `claims` table to the UI's signal shape.

export const getFeed = async (limit = 100) => {
  const data = await apiFetch(`/feed/?limit=${limit}`)
  const items = Array.isArray(data) ? data : (data.items || data.results || data.claims || [])
  return items.map(normaliseClaim)
}

export const getClaim = async (id) => {
  const data = await apiFetch(`/feed/${id}`)
  return normaliseClaim(data)
}

export const getHighRisk = async () => {
  const data = await apiFetch('/feed/high-risk')
  const items = Array.isArray(data) ? data : (data.items || data.results || [])
  return items.map(normaliseClaim)
}

export const getFeedStats = async () => {
  return apiFetch('/feed/stats')
}

// POST /action/{claim_id} — approve / reject / override a claim
export const actionClaim = async (id, action, note = '') => {
  return apiFetch(`/action/${id}`, {
    method: 'POST',
    body: JSON.stringify({ action, operator_note: note }),
  })
}

// ── Operator / Admin ─────────────────────────────────────────

// Operator log — maps to `operator_log` table
export const getOperatorLog = async (limit = 50) => {
  try {
    const data = await apiFetch(`/admin/operator-log?limit=${limit}`)
    return Array.isArray(data) ? data : (data.items || [])
  } catch { return [] }
}

// Users list — maps to `users` table (super_admin only)
export const getUsers = async () => {
  try {
    const data = await apiFetch('/admin/users')
    return Array.isArray(data) ? data : (data.items || data.users || [])
  } catch { return [] }
}

// Blog posts — maps to `blog_posts` table
export const getBlogPosts = async (limit = 20) => {
  try {
    const data = await apiFetch(`/blog?limit=${limit}`)
    return Array.isArray(data) ? data : (data.items || data.posts || [])
  } catch { return [] }
}

// Agents (operator_log grouped by action type — no agents table in DB)
// Falls back to empty so AgentsPage stays functional for demo accounts
export const getAgents = async () => []

export const runAgent = async (id) => {
  return apiFetch(`/admin/agents/${id}/run`, { method: 'POST' })
}

// ── Claim → UI signal normaliser ─────────────────────────────
// Exact field mapping against the `claims` table schema

export const normaliseClaim = (raw) => {
  if (!raw) return null
  return {
    // Identity
    id:         raw.id,

    // Title: prefer extracted_claim, fall back to first 120 chars of raw_text
    title:      raw.extracted_claim
                  || (raw.raw_text ? raw.raw_text.slice(0, 120) + (raw.raw_text.length > 120 ? '…' : '') : '(no content)'),

    // Full text for detail panel
    raw_text:   raw.raw_text || '',
    extracted_claim: raw.extracted_claim || '',

    // Source = platform column
    source:     raw.platform || raw.source_type || 'Unknown',
    platform:   raw.platform || '',
    source_type: raw.source_type || '',
    language:   raw.language || 'en',

    // Category = ml_category
    category:   raw.ml_category || raw.category || 'Uncategorized',

    // Severity: map risk_level strings to UI palette
    severity:   normaliseRiskLevel(raw.risk_level, raw.risk_score),

    // Status: map DB enum to UI enum
    status:     normaliseClaimStatus(raw.status),

    // AI analysis fields
    verdict:       raw.llm_verdict    || null,
    evidence:      raw.evidence       || null,
    reasoning:     raw.reasoning_steps || [],
    corrective:    raw.corrective_response || null,
    sources:       raw.sources        || [],
    visual_flags:  raw.visual_flags   || [],

    // Confidence scores (0–1 from DB, shown as %)
    ml_confidence:  raw.ml_confidence  || 0,
    llm_confidence: raw.llm_confidence || 0,

    // Risk
    risk_score: raw.risk_score || 0,
    risk_level: raw.risk_level || null,

    // Relations
    submitted_by: raw.submitted_by || null,

    // Timestamps
    created_at: raw.created_at || new Date().toISOString(),

    // UI compat fields (not in DB — set sensible defaults)
    reach:      0,
    engagement: 0,
  }
}

// ── Risk level normaliser ─────────────────────────────────────
// DB stores risk_level as text (HIGH, LOW, etc.) or risk_score 0–100

const normaliseRiskLevel = (riskLevel, riskScore) => {
  // Text value takes precedence
  if (riskLevel) {
    const v = String(riskLevel).toUpperCase()
    if (v === 'CRITICAL' || v === 'VERY_HIGH')     return 'Critical'
    if (v === 'HIGH')                               return 'High'
    if (v === 'MEDIUM' || v === 'MODERATE')         return 'Medium'
    if (v === 'LOW' || v === 'VERY_LOW')            return 'Low'
  }
  // Fall back to numeric risk_score
  const score = parseFloat(riskScore) || 0
  if (score >= 0.85 || score >= 85) return 'Critical'
  if (score >= 0.65 || score >= 65) return 'High'
  if (score >= 0.40 || score >= 40) return 'Medium'
  return 'Low'
}

// ── Status normaliser ─────────────────────────────────────────
// DB: PENDING | APPROVED | REJECTED | OVERRIDDEN
// UI: Active  | Resolved | Archived | Reviewing | Escalated

const normaliseClaimStatus = (val) => {
  if (!val) return 'Active'
  const v = String(val).toUpperCase()
  if (v === 'PENDING')    return 'Active'
  if (v === 'APPROVED')   return 'Resolved'
  if (v === 'REJECTED')   return 'Archived'
  if (v === 'OVERRIDDEN') return 'Reviewing'
  return 'Active'
}

// Reverse: UI status → DB action string for actionClaim
export const uiStatusToAction = (uiStatus) => {
  const map = {
    'Resolved':  'APPROVED',
    'Archived':  'REJECTED',
    'Reviewing': 'OVERRIDDEN',
    'Escalated': 'OVERRIDDEN',
  }
  return map[uiStatus] || 'APPROVED'
}