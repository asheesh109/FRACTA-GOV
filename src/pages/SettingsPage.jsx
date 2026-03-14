import React, { useState } from 'react'
import {
  Shield, Bell, Database, Key, Globe, Palette, Users,
  Save, Eye, EyeOff, CheckCircle, AlertTriangle, Wifi,
  Moon, Monitor, Zap, Lock, RefreshCw
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

const SECTIONS = ['General', 'Notifications', 'Integrations', 'Security', 'Team', 'Appearance']

const ToggleSwitch = ({ value, onChange, label, description }) => (
  <div className="flex items-start justify-between gap-4 py-3.5 border-b border-border/50 last:border-0">
    <div>
      <p className="text-sm font-medium text-text-primary">{label}</p>
      {description && <p className="text-xs text-text-muted mt-0.5">{description}</p>}
    </div>
    <button
      onClick={() => onChange(!value)}
      className={`relative inline-flex h-5 w-9 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent
        transition-colors duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-primary
        ${value ? 'bg-primary' : 'bg-border'}`}
      role="switch"
      aria-checked={value}
    >
      <span
        className={`pointer-events-none inline-block h-4 w-4 rounded-full bg-white shadow-lg transform transition-transform duration-200 ease-in-out
          ${value ? 'translate-x-4' : 'translate-x-0'}`}
      />
    </button>
  </div>
)

const SettingSection = ({ title, icon: Icon, children }) => (
  <div className="card overflow-hidden">
    <div className="flex items-center gap-3 px-5 py-4 border-b border-border">
      <div className="w-8 h-8 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center">
        <Icon className="w-4 h-4 text-primary" />
      </div>
      <h3 className="text-sm font-semibold text-text-primary">{title}</h3>
    </div>
    <div className="px-5 py-2">{children}</div>
  </div>
)

const SettingsPage = () => {
  const { user, userName, userEmail, userRole } = useAuth()
  const toast = useToast()
  const [activeSection, setActiveSection] = useState('General')
  const [saving, setSaving] = useState(false)

  // General settings
  const [orgName, setOrgName] = useState('Fracta Intelligence Unit')
  const [timezone, setTimezone] = useState('UTC')
  

  // Notification settings
  const [notifs, setNotifs] = useState({
    criticalAlerts: true,
    agentErrors: true,
    weeklyDigest: false,
    signalThreshold: true,
    emailNotifs: false,
    slackNotifs: true,
  })

  // Security settings
  const [apiKey] = useState('frt_' + 'x'.repeat(32))
  const [showApiKey, setShowApiKey] = useState(false)
  const [mfa, setMfa] = useState(false)
  const [sessionTimeout, setSessionTimeout] = useState('8h')

  // Integrations
  const [integrations, setIntegrations] = useState({
    supabase: true,
    slack: false,
    jira: false,
    splunk: false,
    crowdstrike: false,
  })

  const handleSave = async () => {
    setSaving(true)
    await new Promise(r => setTimeout(r, 700))
    setSaving(false)
    toast.success('Settings saved successfully', 'Configuration updated')
  }

  const handleCopyApiKey = () => {
    navigator.clipboard.writeText(apiKey).then(() => {
      toast.success('API key copied to clipboard')
    })
  }

  const handleRegenerateKey = () => {
    toast.warning('API key regeneration requires admin confirmation')
  }

  return (
    <div className="p-6 space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-text-primary">Settings</h2>
          <p className="text-xs text-text-muted mt-0.5">System configuration and preferences</p>
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          className="btn-primary text-sm"
        >
          {saving ? (
            <><span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Saving...</>
          ) : (
            <><Save className="w-4 h-4" /> Save Changes</>
          )}
        </button>
      </div>

      {/* Section tabs */}
      <div className="flex items-center gap-1 bg-surface/60 border border-border rounded-xl p-1 overflow-x-auto scrollbar-hide">
        {SECTIONS.map(s => (
          <button
            key={s}
            onClick={() => setActiveSection(s)}
            className={`px-4 py-2 rounded-lg text-xs font-medium transition-all duration-150 flex-shrink-0 ${
              activeSection === s
                ? 'bg-primary text-white shadow-glow'
                : 'text-text-muted hover:text-text-primary hover:bg-white/5'
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main settings column */}
        <div className="lg:col-span-2 space-y-5">
          {activeSection === 'General' && (
            <>
              <SettingSection title="Organization" icon={Shield}>
                <div className="py-3 space-y-4">
                  <div>
                    <label className="input-label">Organization Name</label>
                    <input
                      type="text"
                      value={orgName}
                      onChange={e => setOrgName(e.target.value)}
                      className="input"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="input-label">Timezone</label>
                      <select value={timezone} onChange={e => setTimezone(e.target.value)} className="input">
                        <option value="UTC">UTC</option>
                        <option value="America/New_York">Eastern (ET)</option>
                        <option value="America/Los_Angeles">Pacific (PT)</option>
                        <option value="Europe/London">London (GMT)</option>
                        <option value="Europe/Berlin">Berlin (CET)</option>
                        <option value="Asia/Tokyo">Tokyo (JST)</option>
                      </select>
                    </div>
                    
                  </div>
                </div>
              </SettingSection>

              <SettingSection title="Signal Ingestion" icon={Wifi}>
                <div className="py-2">
                  <ToggleSwitch
                    value={true}
                    onChange={() => {}}
                    label="Real-time Signal Feed"
                    description="Enable continuous real-time signal ingestion from connected platforms"
                  />
                  <ToggleSwitch
                    value={true}
                    onChange={() => {}}
                    label="Auto-classify Signals"
                    description="Automatically run AI classification on newly ingested signals"
                  />
                  <ToggleSwitch
                    value={false}
                    onChange={() => {}}
                    label="Archive after 90 days"
                    description="Automatically archive resolved signals older than 90 days"
                  />
                </div>
              </SettingSection>
            </>
          )}

          {activeSection === 'Notifications' && (
            <SettingSection title="Alert Preferences" icon={Bell}>
              <div className="py-2">
                <ToggleSwitch
                  value={notifs.criticalAlerts}
                  onChange={v => setNotifs(n => ({ ...n, criticalAlerts: v }))}
                  label="Critical Threat Alerts"
                  description="Immediate notification for Critical severity signals"
                />
                <ToggleSwitch
                  value={notifs.agentErrors}
                  onChange={v => setNotifs(n => ({ ...n, agentErrors: v }))}
                  label="Agent Error Notifications"
                  description="Alert when an agent encounters an error or stops unexpectedly"
                />
                <ToggleSwitch
                  value={notifs.signalThreshold}
                  onChange={v => setNotifs(n => ({ ...n, signalThreshold: v }))}
                  label="Signal Volume Threshold"
                  description="Alert when signal volume exceeds defined thresholds"
                />
                <ToggleSwitch
                  value={notifs.weeklyDigest}
                  onChange={v => setNotifs(n => ({ ...n, weeklyDigest: v }))}
                  label="Weekly Digest Email"
                  description="Receive a weekly intelligence summary via email"
                />
                <ToggleSwitch
                  value={notifs.slackNotifs}
                  onChange={v => setNotifs(n => ({ ...n, slackNotifs: v }))}
                  label="Slack Notifications"
                  description="Send alerts to your configured Slack workspace"
                />
              </div>
            </SettingSection>
          )}

          {activeSection === 'Integrations' && (
            <SettingSection title="Platform Integrations" icon={Globe}>
              <div className="py-3 space-y-3">
                {[
                  { key: 'supabase', label: 'Supabase', description: 'Realtime database & auth', status: 'connected' },
                  { key: 'slack', label: 'Slack', description: 'Team notifications & alerts', status: 'disconnected' },
                  { key: 'jira', label: 'Jira', description: 'Incident tracking integration', status: 'disconnected' },
                  { key: 'splunk', label: 'Splunk', description: 'SIEM log forwarding', status: 'disconnected' },
                  { key: 'crowdstrike', label: 'CrowdStrike', description: 'Threat intelligence feed', status: 'disconnected' },
                ].map(integ => (
                  <div key={integ.key} className="flex items-center justify-between p-3 bg-bg/40 border border-border/50 rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className={`w-2 h-2 rounded-full flex-shrink-0 ${
                        integrations[integ.key] ? 'bg-accent-green animate-pulse' : 'bg-text-muted'
                      }`} />
                      <div>
                        <p className="text-xs font-medium text-text-primary">{integ.label}</p>
                        <p className="text-xxs text-text-muted">{integ.description}</p>
                      </div>
                    </div>
                    <button
                      onClick={() => setIntegrations(i => ({ ...i, [integ.key]: !i[integ.key] }))}
                      className={`px-3 py-1.5 rounded-lg text-xxs font-medium transition-all border ${
                        integrations[integ.key]
                          ? 'bg-accent-green/10 text-accent-green border-accent-green/30 hover:bg-accent-green/20'
                          : 'bg-surface-2 text-text-muted border-border hover:border-border-light'
                      }`}
                    >
                      {integrations[integ.key] ? 'Connected' : 'Connect'}
                    </button>
                  </div>
                ))}
              </div>
            </SettingSection>
          )}

          {activeSection === 'Security' && (
            <>
              <SettingSection title="API Access" icon={Key}>
                <div className="py-3 space-y-4">
                  <div>
                    <label className="input-label">API Key</label>
                    <div className="flex items-center gap-2">
                      <div className="relative flex-1">
                        <input
                          type={showApiKey ? 'text' : 'password'}
                          value={apiKey}
                          readOnly
                          className="input font-mono text-xs pr-10"
                        />
                        <button
                          onClick={() => setShowApiKey(!showApiKey)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-secondary"
                        >
                          {showApiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                      <button onClick={handleCopyApiKey} className="btn-secondary text-xs flex-shrink-0">Copy</button>
                      <button onClick={handleRegenerateKey} className="btn-ghost text-xs flex-shrink-0">
                        <RefreshCw className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="text-xxs text-text-muted mt-1">Keep this key secure. Never share it in public repositories.</p>
                  </div>
                </div>
              </SettingSection>

              <SettingSection title="Authentication" icon={Lock}>
                <div className="py-2">
                  <ToggleSwitch
                    value={mfa}
                    onChange={setMfa}
                    label="Multi-Factor Authentication"
                    description="Require MFA for all admin logins"
                  />
                  <div className="py-3.5 border-b border-border/50">
                    <label className="input-label">Session Timeout</label>
                    <select
                      value={sessionTimeout}
                      onChange={e => setSessionTimeout(e.target.value)}
                      className="input mt-1 w-48"
                    >
                      <option value="1h">1 hour</option>
                      <option value="4h">4 hours</option>
                      <option value="8h">8 hours (recommended)</option>
                      <option value="24h">24 hours</option>
                      <option value="never">Never expire</option>
                    </select>
                  </div>
                  <ToggleSwitch
                    value={true}
                    onChange={() => {}}
                    label="Audit Logging"
                    description="Log all user actions and system events for compliance"
                  />
                </div>
              </SettingSection>
            </>
          )}

          {activeSection === 'Team' && (
            <SettingSection title="Team Members" icon={Users}>
              <div className="py-3 space-y-2">
                {[
                  { name: 'Alex Mercer', email: 'admin@fracta.io', role: 'Admin', status: 'active' },
                  { name: 'Casey Park',  email: 'casey@fracta.io',  role: 'Admin', status: 'active' },
                ].map(member => (
                  <div key={member.email} className="flex items-center gap-3 p-3 bg-bg/40 border border-border/50 rounded-lg">
                    <div className="w-8 h-8 rounded-lg bg-primary/15 border border-primary/20 flex items-center justify-center flex-shrink-0">
                      <span className="text-xs font-bold text-primary">{member.name.charAt(0)}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-text-primary">{member.name}</p>
                      <p className="text-xxs text-text-muted">{member.email}</p>
                    </div>
                    <span className="badge badge-primary">{member.role}</span>
                    <span className={`w-2 h-2 rounded-full flex-shrink-0 ${member.status === 'active' ? 'bg-accent-green' : 'bg-text-muted'}`} />
                  </div>
                ))}
                <button className="w-full btn-secondary text-xs mt-2 justify-center">
                  + Invite Team Member
                </button>
              </div>
            </SettingSection>
          )}

          {activeSection === 'Appearance' && (
            <SettingSection title="Display Preferences" icon={Palette}>
              <div className="py-3 space-y-4">
                <div>
                  <label className="input-label">Theme</label>
                  <div className="grid grid-cols-3 gap-2 mt-1">
                    {[
                      { id: 'dark', label: 'Dark', icon: Moon },
                      { id: 'system', label: 'System', icon: Monitor },
                      { id: 'high-contrast', label: 'High Contrast', icon: Zap },
                    ].map(theme => {
                      const Icon = theme.icon
                      return (
                        <button
                          key={theme.id}
                          className={`flex flex-col items-center gap-2 p-3 rounded-xl border transition-all ${
                            theme.id === 'dark'
                              ? 'border-primary bg-primary/10 text-primary'
                              : 'border-border text-text-muted hover:border-border-light hover:text-text-secondary'
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                          <span className="text-xxs font-medium">{theme.label}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>
                <ToggleSwitch
                  value={true}
                  onChange={() => {}}
                  label="Compact Mode"
                  description="Reduce spacing for denser information display"
                />
                <ToggleSwitch
                  value={true}
                  onChange={() => {}}
                  label="Micro-animations"
                  description="Enable subtle interface animations and transitions"
                />
                <ToggleSwitch
                  value={true}
                  onChange={() => {}}
                  label="Grid Background"
                  description="Show background grid pattern on canvas and empty areas"
                />
              </div>
            </SettingSection>
          )}
        </div>

        {/* Right: Profile + system info */}
        <div className="space-y-5">
          {/* Profile card */}
          <div className="card p-5">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 rounded-xl bg-primary/15 border border-primary/30 flex items-center justify-center">
                <span className="text-lg font-bold text-primary">{userName?.charAt(0).toUpperCase()}</span>
              </div>
              <div>
                <p className="text-sm font-semibold text-text-primary">{userName}</p>
                <p className="text-xs text-text-muted">{userEmail}</p>
                <span className="badge badge-primary mt-1 capitalize">{userRole}</span>
              </div>
            </div>
            <div className="space-y-2">
              <div>
                <label className="input-label">Display Name</label>
                <input type="text" defaultValue={userName} className="input text-sm" />
              </div>
            </div>
          </div>

          {/* System status */}
          <div className="card p-5">
            <h3 className="text-sm font-semibold text-text-primary mb-4">System Status</h3>
            <div className="space-y-3">
              {[
                { label: 'Database', status: 'operational', color: 'bg-accent-green' },
                { label: 'Realtime Engine', status: 'operational', color: 'bg-accent-green' },
                { label: 'AI Analysis', status: 'operational', color: 'bg-accent-green' },
                { label: 'Alert Service', status: 'degraded', color: 'bg-accent-yellow' },
                { label: 'Report Generator', status: 'operational', color: 'bg-accent-green' },
              ].map(item => (
                <div key={item.label} className="flex items-center justify-between">
                  <span className="text-xs text-text-secondary">{item.label}</span>
                  <div className="flex items-center gap-1.5">
                    <span className={`w-1.5 h-1.5 rounded-full ${item.color} ${item.status === 'operational' ? 'animate-pulse' : ''}`} />
                    <span className={`text-xxs font-medium ${item.status === 'operational' ? 'text-accent-green' : 'text-accent-yellow'}`}>
                      {item.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Version info */}
          <div className="card p-4">
            <div className="space-y-2 text-xxs text-text-muted">
              <div className="flex justify-between">
                <span>Version</span>
                <span className="text-text-secondary font-mono">1.0.0</span>
              </div>
              <div className="flex justify-between">
                <span>Build</span>
                <span className="text-text-secondary font-mono">{Date.now().toString(36).toUpperCase()}</span>
              </div>
              <div className="flex justify-between">
                <span>Environment</span>
                <span className="text-accent-green font-medium">Production</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default SettingsPage