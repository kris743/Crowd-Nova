/**
 * SCANNER ROUTE — /scanner
 * QR scan → entry/exit recording with duplicate prevention.
 */
const router = require('express').Router()
const { supabase } = require('../lib/supabase')

// POST /scanner/scan
router.post('/scan', async (req, res) => {
  try {
    const { visitor_id, checkpoint, operator_note = '' } = req.body
    const vid = visitor_id?.trim().toUpperCase()
    if (!vid || !checkpoint) return res.status(400).json({ error: 'visitor_id and checkpoint required' })

    // 1. Verify visitor exists
    const { data: visitors } = await supabase.from('visitors').select('*').eq('visitor_id', vid)
    if (!visitors?.length) return res.status(404).json({ error: `Visitor '${vid}' not found` })
    const visitor = visitors[0]

    // 2. Fetch latest scan & check if pass is already disabled (checked out)
    const { data: last } = await supabase.from('scan_logs').select('scan_type').eq('visitor_id', vid).order('scanned_at', { ascending: false }).limit(1)
    const lastType = last?.[0]?.scan_type || null

    if (visitor.status === 'CHECKED_OUT' || visitor.is_active === false || lastType === 'EXIT') {
      return res.status(403).json({
        error: `QR Pass Disabled! ${visitor.full_name} (${vid}) has already checked out.`
      })
    }

    // 3. Determine ENTRY or EXIT and prevent duplicate Check-In / Check-Out
    const requestedType = req.body.scan_type ? req.body.scan_type.toUpperCase() : null
    const scan_type = requestedType || ((lastType === 'ENTRY') ? 'EXIT' : 'ENTRY')

    if (scan_type === 'ENTRY' && (visitor.status === 'INSIDE' || lastType === 'ENTRY')) {
      return res.status(409).json({
        error: `Duplicate Check-In blocked! ${visitor.full_name} (${vid}) is already INSIDE.`
      })
    }
    if (scan_type === 'EXIT' && lastType !== 'ENTRY' && visitor.status !== 'INSIDE') {
      return res.status(409).json({
        error: `Check-Out blocked! ${visitor.full_name} (${vid}) has not checked in yet.`
      })
    }

    // 4. Rapid duplicate check (5 min)
    const fiveMinAgo = new Date(Date.now() - 5 * 60 * 1000).toISOString()
    const { data: dup } = await supabase.from('scan_logs').select('*').eq('visitor_id', vid).eq('checkpoint', checkpoint).eq('scan_type', scan_type).gte('scanned_at', fiveMinAgo)
    if (dup?.length) return res.status(409).json({ error: `Duplicate scan! ${vid} already scanned for ${scan_type} at ${checkpoint} recently.` })

    // 5. On EXIT delete visitor data; on ENTRY record scan & update status
    if (scan_type === 'EXIT') {
      await supabase.from('scan_logs').delete().eq('visitor_id', vid)
      const { error: delErr } = await supabase.from('visitors').delete().eq('visitor_id', vid)
      if (delErr) throw delErr
      return res.json({ success: true, scan_type: 'EXIT', status: 'CHECKED_OUT', deleted: true, visitor_id: vid, visitor_name: visitor.full_name, checkpoint, timestamp: new Date().toISOString() })
    }

    await supabase.from('scan_logs').insert([{ visitor_id: vid, scan_type, checkpoint, operator_note }])
    await supabase.from('visitors').update({ status: 'INSIDE' }).eq('visitor_id', vid)

    res.json({ success: true, scan_type, status: 'INSIDE', visitor_id: vid, visitor_name: visitor.full_name, checkpoint, timestamp: new Date().toISOString() })
  } catch (e) {
    res.status(500).json({ error: e.message })
  }
})

// GET /scanner/logs
router.get('/logs', async (req, res) => {
  const { data } = await supabase.from('scan_logs').select('*, visitors(full_name, phone, city)').order('scanned_at', { ascending: false }).limit(100)
  res.json({ logs: data || [] })
})

module.exports = router
