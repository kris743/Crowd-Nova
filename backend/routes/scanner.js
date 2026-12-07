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

    // 2. Duplicate check (5 min)
    const fiveMinAgo = new Date(Date.now() - 5 * 60 * 1000).toISOString()
    const { data: dup } = await supabase.from('scan_logs').select('*').eq('visitor_id', vid).eq('checkpoint', checkpoint).gte('scanned_at', fiveMinAgo)
    if (dup?.length) return res.status(409).json({ error: `Duplicate scan! ${vid} already scanned at ${checkpoint} recently.` })

    // 3. Determine ENTRY or EXIT
    const { data: last } = await supabase.from('scan_logs').select('scan_type').eq('visitor_id', vid).order('scanned_at', { ascending: false }).limit(1)
    const scan_type = (last?.[0]?.scan_type === 'ENTRY') ? 'EXIT' : 'ENTRY'

    // 4. Record scan
    await supabase.from('scan_logs').insert([{ visitor_id: vid, scan_type, checkpoint, operator_note }])

    res.json({ success: true, scan_type, visitor_id: vid, visitor_name: visitor.full_name, checkpoint, timestamp: new Date().toISOString() })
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
