/**
 * SIMHASTHA SMART – Supabase Client
 *
 * This file creates ONE shared Supabase connection used by all pages.
 * The frontend talks directly to Supabase — no backend needed for database operations.
 * Backend (FastAPI) is only used for QR code generation and AI crowd counting.
 */
import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  console.error('❌ Supabase environment variables missing! Check your .env file.')
}

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)

// ─── Visitor helpers ──────────────────────────────────────────────────────────
export async function getVisitorCount() {
  const { count } = await supabase.from('visitors').select('*', { count: 'exact', head: true })
  return count || 0
}

// ─── Scan log helpers ─────────────────────────────────────────────────────────
export async function getTodayScans() {
  const today = new Date(); today.setHours(0,0,0,0)
  const { data: entries } = await supabase.from('scan_logs').select('id').eq('scan_type','ENTRY').gte('scanned_at', today.toISOString())
  const { data: exits }   = await supabase.from('scan_logs').select('id').eq('scan_type','EXIT').gte('scanned_at', today.toISOString())
  return { entries: entries?.length || 0, exits: exits?.length || 0 }
}

// ─── Generate unique visitor ID ───────────────────────────────────────────────
export async function generateVisitorId() {
  const { count } = await supabase.from('visitors').select('*', { count: 'exact', head: true })
  return `SIMHASTHA-${String((count || 0) + 1).padStart(5, '0')}`
}
