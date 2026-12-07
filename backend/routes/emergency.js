/**
 * EMERGENCY ROUTE — /emergency
 */
const router = require('express').Router()
const { supabase } = require('../lib/supabase')

async function makeEmgId() {
  const { count } = await supabase.from('emergencies').select('*', { count: 'exact', head: true })
  return `EMG-${new Date().getFullYear()}-${String((count || 0) + 1).padStart(4, '0')}`
}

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

module.exports = router
