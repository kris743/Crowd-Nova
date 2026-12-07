/**
 * DASHBOARD ROUTE — /dashboard
 * Live statistics from Supabase.
 */
const router = require('express').Router()
const { supabase } = require('../lib/supabase')

router.get('/stats', async (req, res) => {
  try {
    const today = new Date(); today.setHours(0,0,0,0)
    const todayISO = today.toISOString()

    const [
      { count: total },
      { count: entries },
      { count: exits },
      { count: missing },
      { count: activeEmg },
      { data: ambulances },
      { data: zones },
      { data: recent },
    ] = await Promise.all([
      supabase.from('visitors').select('*', { count: 'exact', head: true }),
      supabase.from('scan_logs').select('*', { count: 'exact', head: true }).eq('scan_type','ENTRY').gte('scanned_at', todayISO),
      supabase.from('scan_logs').select('*', { count: 'exact', head: true }).eq('scan_type','EXIT').gte('scanned_at', todayISO),
      supabase.from('missing_persons').select('*', { count: 'exact', head: true }).eq('status','missing'),
      supabase.from('emergencies').select('*', { count: 'exact', head: true }).neq('status','resolved'),
      supabase.from('ambulances').select('*').order('vehicle_number'),
      supabase.from('crowd_counts').select('*').order('recorded_at', { ascending: false }).limit(20),
      supabase.from('scan_logs').select('*, visitors(full_name)').order('scanned_at', { ascending: false }).limit(10),
    ])

    res.json({
      total_registered:   total   || 0,
      today_entries:      entries || 0,
      today_exits:        exits   || 0,
      current_crowd:      Math.max(0, (entries || 0) - (exits || 0)),
      missing_persons:    missing || 0,
      active_emergencies: activeEmg || 0,
      ambulances:         ambulances || [],
      crowd_zones:        zones || [],
      recent_activity:    recent || [],
    })
  } catch (e) {
    res.status(500).json({ error: e.message })
  }
})

module.exports = router
