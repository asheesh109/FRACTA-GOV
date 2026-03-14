import React, { useState, useEffect } from 'react'
import Modal from '../UI/Modal'
import { useApp } from '../../context/AppContext'
import { useToast } from '../../context/ToastContext'

const AGENT_TYPES = ['Monitor', 'Analyzer', 'Detector', 'Responder', 'Investigator']
const PRIORITIES = ['Low', 'Medium', 'High', 'Critical']
const PLATFORMS = ['twitter', 'telegram', 'facebook', 'youtube', 'tiktok', 'reddit', 'whatsapp', 'onchain', 'all']

const CreateAgentModal = ({ isOpen, onClose, editAgent = null }) => {
  const { addAgent, updateAgent } = useApp()
  const toast = useToast()
  const isEdit = !!editAgent

  const [form, setForm] = useState({
    name: '',
    type: 'Monitor',
    priority: 'Medium',
    description: '',
    platform_targets: [],
  })
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState({})

  useEffect(() => {
    if (editAgent) {
      setForm({
        name: editAgent.name || '',
        type: editAgent.type || 'Monitor',
        priority: editAgent.priority || 'Medium',
        description: editAgent.description || '',
        platform_targets: editAgent.platform_targets || [],
      })
    } else {
      setForm({ name: '', type: 'Monitor', priority: 'Medium', description: '', platform_targets: [] })
    }
    setErrors({})
  }, [editAgent, isOpen])

  const validate = () => {
    const e = {}
    if (!form.name.trim()) e.name = 'Agent name is required'
    if (form.name.trim().length < 3) e.name = 'Name must be at least 3 characters'
    if (!form.description.trim()) e.description = 'Description is required'
    if (form.platform_targets.length === 0) e.platforms = 'Select at least one platform'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = async () => {
    if (!validate()) return
    setSaving(true)
    await new Promise(r => setTimeout(r, 500))
    if (isEdit) {
      updateAgent(editAgent.id, form)
      toast.success('Agent updated successfully', form.name)
    } else {
      addAgent(form)
      toast.success('Agent created successfully', form.name)
    }
    setSaving(false)
    onClose()
  }

  const togglePlatform = (p) => {
    setForm(f => ({
      ...f,
      platform_targets: f.platform_targets.includes(p)
        ? f.platform_targets.filter(x => x !== p)
        : [...f.platform_targets, p]
    }))
  }

  const set = (field) => (e) => setForm(f => ({ ...f, [field]: e.target.value }))

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEdit ? 'Edit Agent' : 'Create New Agent'}
      subtitle={isEdit ? `Editing "${editAgent?.name}"` : 'Configure a new intelligence agent'}
      size="md"
      footer={
        <>
          <button onClick={onClose} className="btn-secondary" disabled={saving}>Cancel</button>
          <button onClick={handleSubmit} className="btn-primary" disabled={saving}>
            {saving ? (
              <span className="flex items-center gap-2">
                <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                {isEdit ? 'Saving...' : 'Creating...'}
              </span>
            ) : isEdit ? 'Save Changes' : 'Create Agent'}
          </button>
        </>
      }
    >
      <div className="space-y-5">
        {/* Name */}
        <div>
          <label className="input-label">Agent Name *</label>
          <input
            type="text"
            value={form.name}
            onChange={set('name')}
            className={`input ${errors.name ? 'border-accent-red focus:border-accent-red focus:ring-accent-red/30' : ''}`}
            placeholder="e.g. SentinelWatch Pro"
          />
          {errors.name && <p className="text-xxs text-accent-red mt-1">{errors.name}</p>}
        </div>

        {/* Type + Priority row */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="input-label">Agent Type</label>
            <select value={form.type} onChange={set('type')} className="input">
              {AGENT_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label className="input-label">Priority</label>
            <select value={form.priority} onChange={set('priority')} className="input">
              {PRIORITIES.map(p => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
        </div>

        {/* Description */}
        <div>
          <label className="input-label">Description *</label>
          <textarea
            value={form.description}
            onChange={set('description')}
            className={`input resize-none h-20 ${errors.description ? 'border-accent-red' : ''}`}
            placeholder="Describe what this agent monitors and how it responds..."
          />
          {errors.description && <p className="text-xxs text-accent-red mt-1">{errors.description}</p>}
        </div>

        {/* Platform targets */}
        <div>
          <label className="input-label">Platform Targets *</label>
          <div className="flex flex-wrap gap-2 mt-1">
            {PLATFORMS.map(p => (
              <button
                key={p}
                type="button"
                onClick={() => togglePlatform(p)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-150 border ${
                  form.platform_targets.includes(p)
                    ? 'bg-primary/20 text-primary border-primary/40'
                    : 'bg-surface-2 text-text-secondary border-border hover:border-border-light'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
          {errors.platforms && <p className="text-xxs text-accent-red mt-1">{errors.platforms}</p>}
        </div>
      </div>
    </Modal>
  )
}

export default CreateAgentModal
