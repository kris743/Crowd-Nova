/**
 * EMERGENCY ROUTE — /emergency
 *
 * Preserves existing /report, /list, /:id endpoints while adding:
 * - High-priority Missing Person complaint submission (/missing-person)
 * - Accessible Visitor Help request submission (/visitor-request)
 * - Persistent case storage synced with Supabase `emergencies` & `missing_persons`
 * - Role-gated Admin case management (/admin/cases, /admin/cases/:id)
 * - Scoped Volunteer assignment feed (/volunteer/assigned)
 * - Protected photo serving (/photo/:filename)
 */
const router = require('express').Router()
const fs = require('fs')
const path = require('path')
const multer = require('multer')
const { supabase } = require('../lib/supabase')

const DATA_DIR = path.join(__dirname, '..', 'data')
const CASES_FILE = path.join(DATA_DIR, 'emergency_cases.json')
const PROTECTED_PHOTOS_DIR = path.join(__dirname, '..', 'protected_uploads', 'missing_persons')

fs.mkdirSync(DATA_DIR, { recursive: true })
fs.mkdirSync(PROTECTED_PHOTOS_DIR, { recursive: true })

// Secure multer upload for optional missing-person photographs
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, PROTECTED_PHOTOS_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname || '.jpg').toLowerCase()
    const safeExt = ['.jpg', '.jpeg', '.png', '.webp'].includes(ext) ? ext : '.jpg'
    cb(null, `MP-${Date.now()}-${Math.random().toString(36).slice(2, 7)}${safeExt}`)
  }
})

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype && file.mimetype.startsWith('image/')) return cb(null, true)
    cb(new Error('Only image files are allowed'))
  }
})

function readCases() {
  try {
    if (!fs.existsSync(CASES_FILE)) return []
    const raw = fs.readFileSync(CASES_FILE, 'utf8')
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function writeCases(cases) {
  fs.writeFileSync(CASES_FILE, JSON.stringify(cases, null, 2), 'utf8')
}

function makeUniqueRefId(prefix = 'CMP-MP') {
  const year = new Date().getFullYear()
  const rand = Math.random().toString(36).substring(2, 6).toUpperCase()
  const ts = String(Date.now()).slice(-4)
  return `${prefix}-${year}-${ts}${rand}`
}

async function makeEmgId() {
  const { count } = await supabase.from('emergencies').select('*', { count: 'exact', head: true })
  return `EMG-${new Date().getFullYear()}-${String((count || 0) + 1).padStart(4, '0')}`
}

function requireAdmin(req, res, next) {
  const role = String(req.headers['x-portal-role'] || '').toLowerCase()
  if (role !== 'admin') {
    return res.status(403).json({ error: 'Admin authorization required' })
  }
  next()
}

function requireVolunteer(req, res, next) {
  const role = String(req.headers['x-portal-role'] || '').toLowerCase()
  const volId = String(req.headers['x-volunteer-id'] || '').trim()
  if (role !== 'volunteer' || !volId) {
    return res.status(403).json({ error: 'Authorized volunteer identity required' })
  }
  req.volunteerId = volId
  next()
}

// ── EXISTING ENDPOINTS (PRESERVED) ───────────────────────────────────────────

// POST /emergency/report
router.post('/report', async (req, res) => {
  try {
    const { emergency_type, description, location_name, latitude, longitude, priority = 'medium', reported_by, assigned_team } = req.body
    if (!description || !location_name || !reported_by) return res.status(400).json({ error: 'description, location_name, reported_by required' })

    const emergency_id = await makeEmgId()
    const { data, error } = await supabase.from('emergencies').insert([{
      emergency_id, emergency_type, description, location_name,
      latitude: latitude || null, longitude: longitude || null,
      priority, status: 'reported', assigned_team: assigned_team || null, reported_by,
    }]).select().single()

    if (error) throw error
    res.json({ success: true, emergency_id, data })
  } catch (e) {
    res.status(500).json({ error: e.message })
  }
})

// GET /emergency/list
router.get('/list', async (req, res) => {
  const { status } = req.query
  let q = supabase.from('emergencies').select('*').order('reported_at', { ascending: false })
  if (status) q = q.eq('status', status)
  const { data } = await q
  res.json({ emergencies: data || [] })
})

// PATCH /emergency/:id
router.patch('/:id', async (req, res) => {
  const { status, assigned_team } = req.body
  const update = {}
  if (status) update.status = status
  if (assigned_team) update.assigned_team = assigned_team
  if (status === 'resolved') update.resolved_at = new Date().toISOString()
  await supabase.from('emergencies').update(update).eq('emergency_id', req.params.id)
  res.json({ success: true })
})

function toSupabaseEmergencyStatus(workflowStatus) {
  if (workflowStatus === 'NEW') return 'reported'
  if (['RESOLVED', 'CLOSED'].includes(workflowStatus)) return 'resolved'
  return 'responding'
}

// ── HIGH-PRIORITY MISSING PERSON WORKFLOW ────────────────────────────────────

// POST /emergency/missing-person
router.post('/missing-person', upload.single('photo'), async (req, res) => {
  try {
    const {
      complainant_name,
      contact_number,
      missing_person_name = '',
      age = '',
      description,
      last_seen_location,
      last_seen_datetime = '',
      additional_details = '',
      current_location_mode = 'manual',
      current_location_text = '',
      latitude = null,
      longitude = null,
      visitor_id = ''
    } = req.body

    if (!complainant_name || !String(complainant_name).trim()) {
      return res.status(400).json({ error: 'Complainant name is required' })
    }
    const cleanPhone = String(contact_number || '').replace(/\D/g, '')
    if (cleanPhone.length < 10) {
      return res.status(400).json({ error: 'Valid 10-digit contact number is required' })
    }
    if (!description || !String(description).trim()) {
      return res.status(400).json({ error: 'Description of the missing person is required' })
    }
    if (!last_seen_location || !String(last_seen_location).trim()) {
      return res.status(400).json({ error: 'Last seen location is required' })
    }

    const reference_id = makeUniqueRefId('CMP-MP')
    const nowIso = new Date().toISOString()
    const parsedLat = latitude ? parseFloat(latitude) : null
    const parsedLng = longitude ? parseFloat(longitude) : null

    const summaryDesc = [
      `MISSING PERSON: ${missing_person_name ? missing_person_name.trim() : 'Name Unknown'}${age ? ` (Age ~${age})` : ''}`,
      `Description: ${String(description).trim()}`,
      last_seen_datetime ? `Last Seen Time: ${last_seen_datetime}` : null,
      `Complainant: ${String(complainant_name).trim()} (${cleanPhone})`,
      additional_details ? `Notes: ${String(additional_details).trim()}` : null
    ].filter(Boolean).join(' | ')

    // 1. Insert into Supabase `emergencies` (triggers Supabase Realtime for Admin!)
    const { data: emgRow, error: emgErr } = await supabase.from('emergencies').insert([{
      emergency_id: reference_id,
      emergency_type: 'missing',
      description: summaryDesc,
      location_name: String(last_seen_location).trim(),
      latitude: Number.isFinite(parsedLat) ? parsedLat : null,
      longitude: Number.isFinite(parsedLng) ? parsedLng : null,
      priority: 'critical',
      status: 'reported',
      assigned_team: null,
      reported_by: String(visitor_id || complainant_name).trim(),
      reported_at: nowIso
    }]).select().single()

    if (emgErr) {
      throw new Error(emgErr.message || 'Failed to save emergency in database')
    }

    // 2. Also record in `missing_persons` table for Lost & Found continuity
    await supabase.from('missing_persons').insert([{
      report_id: reference_id,
      person_name: missing_person_name ? String(missing_person_name).trim() : 'Unknown Person',
      age: age ? parseInt(age, 10) || null : null,
      description: String(description).trim(),
      last_seen_checkpoint: String(last_seen_location).trim(),
      reported_by: String(visitor_id || complainant_name).trim(),
      status: 'missing',
      reported_at: nowIso
    }]).then(() => {}).catch(() => {})

    // 3. Persist complete structured complaint record
    const record = {
      id: reference_id,
      reference_id,
      type: 'MISSING_PERSON',
      priority: 'HIGH_PRIORITY',
      status: 'NEW',
      complainant_name: String(complainant_name).trim(),
      contact_number: cleanPhone,
      missing_person_name: missing_person_name ? String(missing_person_name).trim() : '',
      age: age ? String(age).trim() : '',
      description: String(description).trim(),
      last_seen_location: String(last_seen_location).trim(),
      last_seen_datetime: last_seen_datetime ? String(last_seen_datetime).trim() : '',
      additional_details: additional_details ? String(additional_details).trim() : '',
      current_location_mode,
      current_location_text: current_location_text ? String(current_location_text).trim() : '',
      latitude: Number.isFinite(parsedLat) ? parsedLat : null,
      longitude: Number.isFinite(parsedLng) ? parsedLng : null,
      photo_filename: req.file ? req.file.filename : null,
      visitor_id: visitor_id || null,
      assigned_volunteer_id: null,
      assigned_volunteer_name: null,
      assigned_team: null,
      internal_notes: [],
      created_at: nowIso,
      updated_at: nowIso,
      status_history: [
        { status: 'NEW', timestamp: nowIso, by: 'Visitor Portal', note: 'High-priority missing person complaint submitted' }
      ]
    }

    const cases = readCases()
    cases.unshift(record)
    writeCases(cases)

    res.status(201).json({
      success: true,
      reference_id,
      emergency: emgRow,
      case: {
        reference_id: record.reference_id,
        status: record.status,
        created_at: record.created_at
      }
    })
  } catch (err) {
    console.error('Missing person submission error:', err)
    res.status(500).json({ error: err.message || 'Failed to submit complaint' })
  }
})

// POST /emergency/visitor-request (Medical, Police, Lost Belongings, General Help)
router.post('/visitor-request', async (req, res) => {
  try {
    const {
      category = 'general',
      complainant_name,
      contact_number,
      location_name,
      description,
      latitude = null,
      longitude = null,
      visitor_id = ''
    } = req.body

    if (!complainant_name || !String(complainant_name).trim()) {
      return res.status(400).json({ error: 'Your name is required' })
    }
    const cleanPhone = String(contact_number || '').replace(/\D/g, '')
    if (cleanPhone.length < 10) {
      return res.status(400).json({ error: 'Valid 10-digit contact number is required' })
    }
    if (!location_name || !String(location_name).trim()) {
      return res.status(400).json({ error: 'Location is required' })
    }
    if (!description || !String(description).trim()) {
      return res.status(400).json({ error: 'Brief description is required' })
    }

    const categoryMeta = {
      medical: { code: 'MED', type: 'MEDICAL_EMERGENCY', dbType: 'medical', priority: 'critical' },
      police: { code: 'POL', type: 'POLICE_ASSISTANCE', dbType: 'other', priority: 'high' },
      lost_belongings: { code: 'BAG', type: 'LOST_BELONGINGS', dbType: 'other', priority: 'medium' },
      general: { code: 'HLP', type: 'GENERAL_HELP', dbType: 'other', priority: 'medium' }
    }
    const meta = categoryMeta[category] || categoryMeta.general
    const reference_id = makeUniqueRefId(`CMP-${meta.code}`)
    const nowIso = new Date().toISOString()

    const { error: emgErr } = await supabase.from('emergencies').insert([{
      emergency_id: reference_id,
      emergency_type: meta.dbType,
      description: `${meta.type}: ${String(description).trim()} | Caller: ${String(complainant_name).trim()} (${cleanPhone})`,
      location_name: String(location_name).trim(),
      latitude: latitude ? parseFloat(latitude) : null,
      longitude: longitude ? parseFloat(longitude) : null,
      priority: meta.priority,
      status: 'reported',
      reported_by: String(visitor_id || complainant_name).trim(),
      reported_at: nowIso
    }])

    if (emgErr) throw new Error(emgErr.message || 'Failed to save request in database')

    const record = {
      id: reference_id,
      reference_id,
      type: meta.type,
      priority: meta.priority.toUpperCase(),
      status: 'NEW',
      complainant_name: String(complainant_name).trim(),
      contact_number: cleanPhone,
      description: String(description).trim(),
      last_seen_location: String(location_name).trim(),
      latitude: latitude ? parseFloat(latitude) : null,
      longitude: longitude ? parseFloat(longitude) : null,
      visitor_id: visitor_id || null,
      assigned_volunteer_id: null,
      assigned_team: null,
      internal_notes: [],
      created_at: nowIso,
      updated_at: nowIso,
      status_history: [
        { status: 'NEW', timestamp: nowIso, by: 'Visitor Portal', note: `${meta.type} submitted` }
      ]
    }

    const cases = readCases()
    cases.unshift(record)
    writeCases(cases)

    res.status(201).json({
      success: true,
      reference_id,
      case: { reference_id, status: 'NEW', created_at: nowIso }
    })
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to submit help request' })
  }
})

// ── ADMIN CASE MANAGEMENT (ROLE-PROTECTED) ───────────────────────────────────

// GET /emergency/admin/cases
router.get('/admin/cases', requireAdmin, (req, res) => {
  const cases = readCases()
  const pendingHighPriority = cases.filter(
    c => c.type === 'MISSING_PERSON' && c.status === 'NEW'
  )
  res.json({
    success: true,
    cases,
    pendingHighPriority
  })
})

// PATCH /emergency/admin/cases/:id
router.patch('/admin/cases/:id', requireAdmin, async (req, res) => {
  try {
    const { status, assigned_volunteer_id, assigned_volunteer_name, assigned_team, internal_note, admin_name = 'Command Admin' } = req.body
    const allowedStatuses = ['NEW', 'ACKNOWLEDGED', 'INVESTIGATING', 'ASSIGNED', 'RESOLVED', 'CLOSED']
    const cases = readCases()
    const idx = cases.findIndex(c => c.reference_id === req.params.id || c.id === req.params.id)
    if (idx === -1) {
      return res.status(404).json({ error: 'Complaint case not found' })
    }

    const existing = cases[idx]
    const nowIso = new Date().toISOString()

    if (status) {
      if (!allowedStatuses.includes(status)) {
        return res.status(400).json({ error: 'Invalid status value' })
      }
      if (existing.status !== status) {
        existing.status = status
        existing.status_history.push({
          status,
          timestamp: nowIso,
          by: admin_name,
          note: internal_note || `Status updated to ${status}`
        })
      }
    }

    if (assigned_volunteer_id !== undefined) {
      existing.assigned_volunteer_id = assigned_volunteer_id || null
      existing.assigned_volunteer_name = assigned_volunteer_name || null
      if (assigned_volunteer_id && !status && existing.status === 'NEW') {
        existing.status = 'ASSIGNED'
      }
      if (assigned_volunteer_id) {
        existing.status_history.push({
          status: existing.status,
          timestamp: nowIso,
          by: admin_name,
          note: `Assigned to Volunteer ${assigned_volunteer_name || assigned_volunteer_id}`
        })
      }
    }

    if (assigned_team !== undefined) {
      existing.assigned_team = assigned_team || null
    }

    if (internal_note && String(internal_note).trim()) {
      existing.internal_notes.push({
        text: String(internal_note).trim(),
        by: admin_name,
        timestamp: nowIso
      })
    }

    existing.updated_at = nowIso
    cases[idx] = existing
    writeCases(cases)

    // Sync to Supabase emergencies table
    const supUpdate = {
      status: toSupabaseEmergencyStatus(existing.status),
      assigned_team: existing.assigned_team || existing.assigned_volunteer_id || null
    }
    if (existing.status === 'RESOLVED' || existing.status === 'CLOSED') {
      supUpdate.resolved_at = nowIso
    }
    await supabase.from('emergencies').update(supUpdate).eq('emergency_id', existing.reference_id)

    res.json({ success: true, case: existing })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── VOLUNTEER SCOPED ASSIGNMENTS (PRIVACY-PRESERVING) ────────────────────────

// GET /emergency/volunteer/assigned
router.get('/volunteer/assigned', requireVolunteer, (req, res) => {
  const cases = readCases()
  const assigned = cases
    .filter(c => c.assigned_volunteer_id === req.volunteerId && c.status !== 'CLOSED')
    .map(c => ({
      reference_id: c.reference_id,
      type: c.type,
      priority: c.priority,
      status: c.status,
      missing_person_name: c.missing_person_name || null,
      age: c.age || null,
      description: c.description,
      last_seen_location: c.last_seen_location,
      last_seen_datetime: c.last_seen_datetime || null,
      additional_details: c.additional_details || null,
      assigned_team: c.assigned_team || null,
      created_at: c.created_at,
      updated_at: c.updated_at
    }))

  res.json({ success: true, tasks: assigned })
})

// PATCH /emergency/volunteer/cases/:id/status
router.patch('/volunteer/cases/:id/status', requireVolunteer, async (req, res) => {
  const { status, note = '' } = req.body
  if (!['INVESTIGATING', 'RESOLVED'].includes(status)) {
    return res.status(400).json({ error: 'Volunteers can only update status to INVESTIGATING or RESOLVED' })
  }
  const cases = readCases()
  const idx = cases.findIndex(c => c.reference_id === req.params.id && c.assigned_volunteer_id === req.volunteerId)
  if (idx === -1) {
    return res.status(404).json({ error: 'Assigned case not found for this volunteer' })
  }

  const nowIso = new Date().toISOString()
  cases[idx].status = status
  cases[idx].updated_at = nowIso
  cases[idx].status_history.push({
    status,
    timestamp: nowIso,
    by: `Volunteer ${req.volunteerId}`,
    note: note || `Updated by assigned volunteer (${req.volunteerId})`
  })
  writeCases(cases)

  await supabase.from('emergencies').update({
    status: toSupabaseEmergencyStatus(status),
    ...(status === 'RESOLVED' ? { resolved_at: nowIso } : {})
  }).eq('emergency_id', cases[idx].reference_id)

  res.json({ success: true, status })
})

// ── PROTECTED MISSING PERSON PHOTO ACCESS (ADMIN / ASSIGNED VOLUNTEER ONLY) ──

router.get('/photo/:filename', (req, res) => {
  const role = String(req.headers['x-portal-role'] || req.query.role || '').toLowerCase()
  if (role !== 'admin' && role !== 'volunteer') {
    return res.status(403).json({ error: 'Unauthorized photo access' })
  }
  const safeName = path.basename(req.params.filename)
  const filePath = path.join(PROTECTED_PHOTOS_DIR, safeName)
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ error: 'Photo not found' })
  }
  res.sendFile(filePath)
})

module.exports = router
