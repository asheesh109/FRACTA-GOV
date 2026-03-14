import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

// Supabase is used ONLY for realtime subscriptions.
// Authentication is handled by the FastAPI backend (src/lib/api.js).
export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder-key',
  {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
    realtime: {
      params: {
        eventsPerSecond: 10,
      },
    },
  }
)

export const isSupabaseConfigured = () =>
  !!(supabaseUrl && supabaseAnonKey &&
     !supabaseUrl.includes('placeholder') &&
     !supabaseAnonKey.includes('placeholder'))