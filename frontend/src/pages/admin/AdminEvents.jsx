import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Calendar, Plus, MapPin, Clock, Trash2, Edit3, CheckCircle2, RefreshCw, X, AlertCircle } from 'lucide-react'
import { useTheme } from '../../contexts/ThemeContext'
import toast from 'react-hot-toast'

export default function AdminEvents() {
  const { tokens: t } = useTheme()
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [editingEvent, setEditingEvent] = useState(null)
  const [formData, setFormData] = useState({
    event_name: '',
    event_date: '',
    event_time: '',
    location: '',
    description: ''
  })
  const [saving, setSaving] = useState(false)

  const fetchEvents = async () => {
    setLoading(true)
    try {
      const res = await fetch('http://localhost:8000/events')
      const data = await res.json()
      setEvents(data.events || [])
    } catch (err) {
      toast.error('Failed to load events: ' + err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchEvents()
  }, [])

  const handleOpenAdd = () => {
    setFormData({
      event_name: '',
      event_date: '',
      event_time: '',
      location: '',
      description: ''
    })
    setEditingEvent(null)
    setModalOpen(true)
  }

  const handleOpenEdit = (ev) => {
    setFormData({
      event_name: ev.event_name,
      event_date: ev.event_date,
      event_time: ev.event_time || '',
      location: ev.location,
      description: ev.description || ''
    })
    setEditingEvent(ev)
    setModalOpen(true)
  }

  const handleSave = async (e) => {
    e.preventDefault()
    if (!formData.event_name.trim() || !formData.event_date || !formData.location.trim()) {
      toast.error('Please enter Event Name, Date, and Location')
      return
    }

    setSaving(true)
    try {
      const url = editingEvent
        ? `http://localhost:8000/events/${editingEvent.id}`
        : 'http://localhost:8000/events'
      const method = editingEvent ? 'PUT' : 'POST'

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      })

      const data = await res.json()
      if (!res.ok || data.error) throw new Error(data.error || 'Failed to save event')

      toast.success(editingEvent ? '✅ Event updated successfully!' : '✅ Official Event added!')
      setModalOpen(false)
      fetchEvents()
    } catch (err) {
      toast.error(err.message)
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Are you sure you want to delete "${name}"?`)) return
    try {
      const res = await fetch(`http://localhost:8000/events/${id}`, { method: 'DELETE' })
      const data = await res.json()
      if (!res.ok || data.error) throw new Error(data.error || 'Failed to delete event')
      toast.success('Event deleted')
      fetchEvents()
    } catch (err) {
      toast.error(err.message)
    }
  }

  return (
    <div style={{ maxWidth: '1400px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
            <span style={{ fontSize: '11px', fontWeight: 800, color: t.accent, textTransform: 'uppercase', letterSpacing: '0.08em', background: 'rgba(249,115,22,0.1)', padding: '2px 8px', borderRadius: '4px' }}>
              Official Schedule
            </span>
          </div>
          <h1 style={{ fontSize: '24px', fontWeight: 900, color: t.textPrimary, margin: 0, letterSpacing: '-0.02em' }}>
            Simhastha 2028 Official Events & Shahi Snan
          </h1>
          <p style={{ color: t.textSecondary, fontSize: '13px', margin: '4px 0 0' }}>
            Manage official Mela schedules published to visitors and security teams.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <button
            onClick={fetchEvents}
            style={{
              display: 'flex', alignItems: 'center', gap: '6px',
              padding: '9px 14px', borderRadius: '10px', fontSize: '13px', fontWeight: 600,
              background: t.card, border: `1px solid ${t.border}`, color: t.textSecondary, cursor: 'pointer'
            }}
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh
          </button>
          <button
            onClick={handleOpenAdd}
            style={{
              display: 'flex', alignItems: 'center', gap: '6px',
              padding: '9px 16px', borderRadius: '10px', fontSize: '13px', fontWeight: 700,
              background: '#F97316', color: '#fff', border: 'none', cursor: 'pointer',
              boxShadow: '0 2px 8px rgba(249,115,22,0.3)'
            }}
          >
            <Plus size={16} /> Add Official Event
          </button>
        </div>
      </div>

      {/* Events List */}
      {loading ? (
        <div style={{ padding: '60px', textAlign: 'center', color: t.textMuted }}>Loading official events…</div>
      ) : events.length === 0 ? (
        <div style={{ background: t.card, border: `1px solid ${t.border}`, borderRadius: '16px', padding: '60px', textAlign: 'center' }}>
          <Calendar size={48} color={t.textMuted} style={{ margin: '0 auto 16px' }} />
          <h3 style={{ fontSize: '16px', fontWeight: 800, color: t.textPrimary, margin: '0 0 6px' }}>UPCOMING EVENTS – COMING SOON</h3>
          <p style={{ fontSize: '13px', color: t.textSecondary, margin: '0 0 20px' }}>No official events have been registered yet.</p>
          <button
            onClick={handleOpenAdd}
            style={{ padding: '10px 18px', background: '#F97316', color: '#fff', border: 'none', borderRadius: '10px', fontSize: '13px', fontWeight: 700, cursor: 'pointer' }}
          >
            + Add First Official Event
          </button>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '16px' }}>
          {events.map((ev, i) => (
            <motion.div
              key={ev.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              style={{
                background: t.card, border: `1px solid ${t.border}`, borderRadius: '14px',
                padding: '20px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between'
              }}
            >
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '10px' }}>
                  <span style={{ fontSize: '11px', fontWeight: 700, color: '#16A34A', background: '#DCFCE7', padding: '3px 8px', borderRadius: '6px' }}>
                    Official Simhastha Event ✓
                  </span>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button
                      onClick={() => handleOpenEdit(ev)}
                      style={{ background: 'none', border: 'none', color: t.textSecondary, cursor: 'pointer', padding: '4px' }}
                      title="Edit"
                    >
                      <Edit3 size={15} />
                    </button>
                    <button
                      onClick={() => handleDelete(ev.id, ev.event_name)}
                      style={{ background: 'none', border: 'none', color: '#EF4444', cursor: 'pointer', padding: '4px' }}
                      title="Delete"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>

                <h3 style={{ fontSize: '16px', fontWeight: 800, color: t.textPrimary, margin: '0 0 8px' }}>
                  {ev.event_name}
                </h3>

                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', color: '#EA580C', fontWeight: 700, marginBottom: '6px' }}>
                  <Calendar size={14} />
                  <span>{new Date(ev.event_date).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' })}</span>
                  {ev.event_time && (
                    <>
                      <span>·</span>
                      <Clock size={13} />
                      <span>{ev.event_time}</span>
                    </>
                  )}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: t.textSecondary, marginBottom: '10px' }}>
                  <MapPin size={13} />
                  <span>{ev.location}</span>
                </div>

                {ev.description && (
                  <p style={{ fontSize: '12px', color: t.textMuted, lineHeight: 1.5, margin: 0 }}>
                    {ev.description}
                  </p>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
          <div style={{ background: t.card, border: `1px solid ${t.border}`, borderRadius: '16px', padding: '28px', maxWidth: '500px', width: '100%', boxShadow: '0 20px 40px rgba(0,0,0,0.3)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h2 style={{ fontSize: '18px', fontWeight: 800, color: t.textPrimary, margin: 0 }}>
                {editingEvent ? 'Edit Official Event' : 'Add Official Simhastha Event'}
              </h2>
              <button onClick={() => setModalOpen(false)} style={{ background: 'none', border: 'none', color: t.textMuted, cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: t.textSecondary, marginBottom: '5px' }}>
                  Event Name *
                </label>
                <input
                  type="text"
                  placeholder="e.g. First Shahi Snan"
                  value={formData.event_name}
                  onChange={e => setFormData({ ...formData, event_name: e.target.value })}
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: `1px solid ${t.border}`, background: t.inputBg, color: t.textPrimary, outline: 'none', fontSize: '14px' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: t.textSecondary, marginBottom: '5px' }}>
                    Date *
                  </label>
                  <input
                    type="date"
                    value={formData.event_date}
                    onChange={e => setFormData({ ...formData, event_date: e.target.value })}
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: `1px solid ${t.border}`, background: t.inputBg, color: t.textPrimary, outline: 'none', fontSize: '14px' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: t.textSecondary, marginBottom: '5px' }}>
                    Time
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 04:00 AM"
                    value={formData.event_time}
                    onChange={e => setFormData({ ...formData, event_time: e.target.value })}
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: `1px solid ${t.border}`, background: t.inputBg, color: t.textPrimary, outline: 'none', fontSize: '14px' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: t.textSecondary, marginBottom: '5px' }}>
                  Official Location *
                </label>
                <input
                  type="text"
                  placeholder="e.g. Ram Ghat, Shipra River"
                  value={formData.location}
                  onChange={e => setFormData({ ...formData, location: e.target.value })}
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: `1px solid ${t.border}`, background: t.inputBg, color: t.textPrimary, outline: 'none', fontSize: '14px' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: t.textSecondary, marginBottom: '5px' }}>
                  Description / Significance
                </label>
                <textarea
                  rows={3}
                  placeholder="Official instructions or significance for pilgrims"
                  value={formData.description}
                  onChange={e => setFormData({ ...formData, description: e.target.value })}
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: `1px solid ${t.border}`, background: t.inputBg, color: t.textPrimary, outline: 'none', fontSize: '14px' }}
                />
              </div>

              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '10px' }}>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  style={{ padding: '9px 16px', background: 'transparent', border: `1px solid ${t.border}`, borderRadius: '8px', color: t.textSecondary, fontSize: '13px', cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  style={{ padding: '9px 20px', background: '#F97316', border: 'none', borderRadius: '8px', color: '#fff', fontSize: '13px', fontWeight: 700, cursor: 'pointer' }}
                >
                  {saving ? 'Saving…' : editingEvent ? 'Save Changes' : 'Publish Official Event'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
