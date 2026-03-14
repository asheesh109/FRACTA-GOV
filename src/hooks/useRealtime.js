import { useEffect, useRef, useCallback } from 'react'
import { supabase } from '../lib/supabase'

/**
 * useRealtime — subscribes to a Supabase table with INSERT/UPDATE/DELETE events
 * Falls back gracefully if Supabase is not configured (demo mode)
 *
 * @param {string} table — table name to subscribe to
 * @param {function} onInsert — callback for new rows
 * @param {function} onUpdate — callback for updated rows
 * @param {function} onDelete — callback for deleted rows
 * @param {Object} filter — optional { column, value } filter
 */
const useRealtime = ({ table, onInsert, onUpdate, onDelete, filter, enabled = true }) => {
  const channelRef = useRef(null)
  const callbacksRef = useRef({ onInsert, onUpdate, onDelete })

  // Keep callbacks fresh without re-subscribing
  useEffect(() => {
    callbacksRef.current = { onInsert, onUpdate, onDelete }
  }, [onInsert, onUpdate, onDelete])

  useEffect(() => {
    if (!enabled || !table) return

    // Skip if Supabase is not configured
    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
    if (!supabaseUrl || supabaseUrl.includes('placeholder')) return

    let channel = supabase.channel(`realtime-${table}-${Date.now()}`)

    const config = filter
      ? { event: '*', schema: 'public', table, filter: `${filter.column}=eq.${filter.value}` }
      : { event: '*', schema: 'public', table }

    channel = channel.on('postgres_changes', config, (payload) => {
      const { eventType, new: newRow, old: oldRow } = payload
      switch (eventType) {
        case 'INSERT':
          callbacksRef.current.onInsert?.(newRow)
          break
        case 'UPDATE':
          callbacksRef.current.onUpdate?.(newRow, oldRow)
          break
        case 'DELETE':
          callbacksRef.current.onDelete?.(oldRow)
          break
      }
    })

    channel.subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        console.debug(`[Fracta] Realtime subscribed: ${table}`)
      } else if (status === 'CHANNEL_ERROR') {
        console.warn(`[Fracta] Realtime error on table: ${table}`)
      }
    })

    channelRef.current = channel

    return () => {
      supabase.removeChannel(channel)
      channelRef.current = null
    }
  }, [table, enabled, filter?.column, filter?.value])

  const unsubscribe = useCallback(() => {
    if (channelRef.current) {
      supabase.removeChannel(channelRef.current)
      channelRef.current = null
    }
  }, [])

  return { unsubscribe }
}

export default useRealtime
