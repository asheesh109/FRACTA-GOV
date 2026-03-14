import React, { useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import {
  LayoutDashboard, Radio, Bot, FileBarChart, Settings,
  ChevronLeft, ChevronRight, Shield, Zap, Activity,
  Cpu, LogOut, User, Bell, CircleDot
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useApp } from '../../context/AppContext'
import { useToast } from '../../context/ToastContext'

const NAV_ITEMS = [
  {
    section: 'Intelligence',
    items: [
      { path: '/dashboard', icon: LayoutDashboard, label: 'Overview', badge: null },
      { path: '/signals', icon: Radio, label: 'Signals', badge: 'live' },
      { path: '/agents', icon: Bot, label: 'Agents', badge: null },
    ],
  },
  {
    section: 'Analysis',
    items: [
      { path: '/reports', icon: FileBarChart, label: 'Reports', badge: null },
    ],
  },
  {
    section: 'System',
    items: [
      { path: '/settings', icon: Settings, label: 'Settings', badge: null },
    ],
  },
]

const NavItem = ({ item, collapsed }) => {
  const location = useLocation()
  const isActive = location.pathname === item.path ||
    (item.path !== '/dashboard' && location.pathname.startsWith(item.path))
  const Icon = item.icon

  return (
    <NavLink
      to={item.path}
      title={collapsed ? item.label : undefined}
      className={({ isActive: routerActive }) =>
        `group flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 relative
        ${isActive || routerActive
          ? 'bg-primary/10 text-text-primary border-l-2 border-primary'
          : 'text-text-secondary hover:bg-white/5 hover:text-text-primary border-l-2 border-transparent'
        }
        ${collapsed ? 'justify-center px-2' : ''}`
      }
    >
      <Icon className={`w-4 h-4 flex-shrink-0 transition-colors ${isActive ? 'text-primary' : 'text-text-muted group-hover:text-text-secondary'}`} />

      {!collapsed && (
        <span className="flex-1 truncate">{item.label}</span>
      )}

      {!collapsed && item.badge === 'live' && (
        <span className="flex items-center gap-1">
          <span className="w-1.5 h-1.5 bg-accent-green rounded-full animate-pulse" />
          <span className="text-xxs font-bold text-accent-green uppercase tracking-widest">Live</span>
        </span>
      )}

      {/* Tooltip for collapsed state */}
      {collapsed && (
        <div className="tooltip left-full ml-3 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
          {item.label}
        </div>
      )}
    </NavLink>
  )
}

const Sidebar = () => {
  const { sidebarCollapsed, setSidebarCollapsed, stats, realtimeConnected } = useApp()
  const { userName, userEmail, userRole, signOut } = useAuth()
  const toast = useToast()

  const handleSignOut = async () => {
    await signOut()
    toast.success('Signed out successfully')
  }

  return (
    <aside
      className={`relative flex flex-col bg-surface border-r border-border transition-all duration-300 ease-in-out
        ${sidebarCollapsed ? 'w-[60px]' : 'w-[220px]'} flex-shrink-0`}
      style={{ height: '100vh' }}
    >
      {/* Logo area */}
      <div className={`flex items-center gap-3 px-4 py-5 border-b border-border ${sidebarCollapsed ? 'justify-center px-2' : ''}`}>
        <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center flex-shrink-0 shadow-glow">
          <Shield className="w-4 h-4 text-white" />
        </div>
        {!sidebarCollapsed && (
          <div className="min-w-0">
            <div className="text-sm font-bold text-text-primary tracking-tight">FRACTA</div>
          </div>
        )}
      </div>




      {/* Navigation */}
      <nav className="flex-1 px-2 py-3 overflow-y-auto scrollbar-hide space-y-1">
        {NAV_ITEMS.map((section) => (
          <div key={section.section} className="mb-2">
            {!sidebarCollapsed && (
              <div className="px-3 mb-1.5">
                <span className="text-xxs font-semibold text-text-muted uppercase tracking-widest">
                  {section.section}
                </span>
              </div>
            )}
            {sidebarCollapsed && <div className="border-t border-border/30 my-2 mx-1" />}
            {section.items.map(item => (
              <NavItem key={item.path} item={item} collapsed={sidebarCollapsed} />
            ))}
          </div>
        ))}
      </nav>

      {/* Stats mini panel */}
      {!sidebarCollapsed && stats && (
        <div className="px-3 pb-3">
          <div className="bg-bg/50 border border-border/50 rounded-lg p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xxs text-text-muted uppercase tracking-widest">Active Threats</span>
              <span className="text-xs font-bold text-accent-red">{stats.activeThreats}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xxs text-text-muted uppercase tracking-widest">Active Agents</span>
              <span className="text-xs font-bold text-accent-green">{stats.activeAgents}</span>
            </div>
            <div className="w-full h-1 bg-border rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-primary to-accent rounded-full transition-all duration-500"
                style={{ width: `${(stats.activeAgents / stats.totalAgents) * 100}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* User profile */}
      <div className={`border-t border-border p-3 ${sidebarCollapsed ? 'flex justify-center' : ''}`}>
        <div className={`flex items-center gap-2.5 ${sidebarCollapsed ? '' : 'px-1'}`}>
          <div className="w-7 h-7 rounded-lg bg-primary/20 border border-primary/30 flex items-center justify-center flex-shrink-0">
            <span className="text-xs font-bold text-primary">{userName?.charAt(0).toUpperCase()}</span>
          </div>
          {!sidebarCollapsed && (
            <div className="flex-1 min-w-0">
              <div className="text-xs font-medium text-text-primary truncate">{userName}</div>
              <div className="text-xxs text-text-muted">Admin</div>
            </div>
          )}
          {!sidebarCollapsed && (
            <button
              onClick={handleSignOut}
              className="p-1 rounded hover:bg-white/5 text-text-muted hover:text-accent-red transition-colors"
              title="Sign out"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Collapse toggle */}
      <button
        onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
        className="absolute -right-3 top-16 w-6 h-6 bg-surface border border-border rounded-full
          flex items-center justify-center text-text-muted hover:text-primary hover:border-primary
          transition-all duration-150 z-10 shadow-card"
        aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      >
        {sidebarCollapsed ? <ChevronRight className="w-3 h-3" /> : <ChevronLeft className="w-3 h-3" />}
      </button>
    </aside>
  )
}

export default Sidebar