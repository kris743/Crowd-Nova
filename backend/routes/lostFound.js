/**
 * LOST & FOUND ROUTE — /lost-found
 */
const router = require('express').Router()
const multer = require('multer')
const path   = require('path')
const { supabase } = require('../lib/supabase')

// File upload config
const storage = multer.diskStorage({
  destination: 'uploads/photos/',
  filename: (req, file, cb) => cb(null, `MP-${Date.now()}${path.extname(file.originalname)}`)
})
const upload = multer({ storage, limits: { fileSize: 5 * 1024 * 1024 } })

async function makeReportId() {
  const { count } = await supabase.from('missing_persons').select('*', { count: 'exact', head: true })
  return `MP-${new Date().getFullYear()}-${String((count || 0) + 1).padStart(4, '0')}`
}

// POST /lost-found/report
router.post('/report', upload.single('photo'), async (req, res) => {
  try {
    const { person_name, age, gender, description, reported_by, visitor_id, family_id } = req.body
    if (!person_name || !reported_by) return res.status(400).json({ error: 'person_name and reported_by required' })

    const report_id = await makeReportId()
    const photo_url = req.file ? `http://localhost:8000/uploads/photos/${req.file.filename}` : null

    // Find last checkpoint if visitor ID given
    let last_seen_checkpoint = null
    if (visitor_id) {
      const { data: sc } = await supabase.from('scan_logs').select('checkpoint').eq('visitor_id', visitor_id.toUpperCase()).order('scanned_at', { ascending: false }).limit(1)
      if (sc?.[0]) last_seen_checkpoint = sc[0].checkpoint
    }

    const { data, error } = await supabase.from('missing_persons').insert([{
      report_id, person_name, age: parseInt(age) || null, gender, description,
      photo_url, visitor_id: visitor_id || null, family_id: family_id || null,
      last_seen_checkpoint, reported_by, status: 'missing',
    }]).select().single()

    if (error) throw error
    res.json({ success: true, report_id, last_seen_checkpoint, data })
  } catch (e) {
    res.status(500).json({ error: e.message })
  }
})

// GET /lost-found/search?q=
router.get('/search', async (req, res) => {
  const { data } = await supabase.from('missing_persons').select('*').order('reported_at', { ascending: false })
  const q = (req.query.q || '').toLowerCase()
  const filtered = q ? data.filter(r =>
    r.person_name?.toLowerCase().includes(q) ||
    (r.visitor_id||'').toLowerCase().includes(q) ||
    (r.family_id||'').toLowerCase().includes(q)
  ) : data
  res.json({ results: filtered })
})

// POST /lost-found/found/:id
router.post('/found/:id', async (req, res) => {
  await supabase.from('missing_persons').update({ status: 'found' }).eq('report_id', req.params.id)
  res.json({ success: true })
})

module.exports = router
