/**
 * EVENTS ROUTE — /events
 * Official Simhastha 2028 Schedule & Events
 */
const router = require('express').Router()
const { supabase } = require('../lib/supabase')

// GET /events — Public endpoint: fetch upcoming official Simhastha events
router.get('/', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('events')
      .select('*')
      .eq('is_official', true)
      .order('event_date', { ascending: true })

    if (error) {
      // If table error, fallback gracefully
      return res.json({ events: [] })
    }
    return res.json({ events: data || [] })
  } catch (err) {
    return res.json({ events: [] })
  }
})

// POST /events — Admin endpoint: create an official event
router.post('/', async (req, res) => {
  try {
    const { event_name, event_date, event_time, location, description } = req.body
    if (!event_name || !event_date || !location) {
      return res.status(400).json({ error: 'Event name, date, and location are required' })
    }

    const { data, error } = await supabase
      .from('events')
      .insert([{
        event_name: event_name.trim(),
        event_date,
        event_time: event_time ? event_time.trim() : null,
        location: location.trim(),
        description: description ? description.trim() : null,
        is_official: true
      }])
      .select()
      .single()

    if (error) throw error
    return res.status(201).json({ success: true, event: data })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

// PUT /events/:id — Admin endpoint: update an event
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params
    const { event_name, event_date, event_time, location, description } = req.body

    const updates = {}
    if (event_name) updates.event_name = event_name.trim()
    if (event_date) updates.event_date = event_date
    if (event_time !== undefined) updates.event_time = event_time
    if (location) updates.location = location.trim()
    if (description !== undefined) updates.description = description

    const { data, error } = await supabase
      .from('events')
      .update(updates)
      .eq('id', id)
      .select()
      .single()

    if (error) throw error
    return res.json({ success: true, event: data })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

// DELETE /events/:id — Admin endpoint: delete an event
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params
    const { error } = await supabase
      .from('events')
      .delete()
      .eq('id', id)

    if (error) throw error
    return res.json({ success: true, message: 'Event deleted' })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

module.exports = router
