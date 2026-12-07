/**
 * AMBULANCE ROUTE — /ambulance
 */
const router = require('express').Router()
const { supabase } = require('../lib/supabase')

router.get('/', async (req, res) => {
  const { data } = await supabase.from('ambulances').select('*').order('vehicle_number')
  res.json({ ambulances: data || [] })
})

router.post('/update-location', async (req, res) => {
  const { vehicle_number, latitude, longitude, status } = req.body
  const update = { latitude, longitude, last_location_update: new Date().toISOString() }
  if (status) update.status = status
  const { data, error } = await supabase.from('ambulances').update(update).eq('vehicle_number', vehicle_number).select().single()
  if (error) return res.status(404).json({ error: 'Ambulance not found' })
  res.json({ success: true, data })
})

router.patch('/:vehicle/status', async (req, res) => {
  const { status, assigned_emergency_id } = req.body
  await supabase.from('ambulances').update({ status, assigned_emergency_id: assigned_emergency_id || null }).eq('vehicle_number', req.params.vehicle)
  res.json({ success: true })
})

module.exports = router
