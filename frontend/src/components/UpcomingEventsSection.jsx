import { useState, useEffect } from 'react'
import { Calendar, MapPin, Clock, ChevronRight } from 'lucide-react'

export default function UpcomingEventsSection({ compact = false }) {
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('http://localhost:8000/events')
      .then(r => r.json())
      .then(d => setEvents(d.events || []))
      .catch(() => setEvents([]))
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <div style={{ background: '#fff', border: '1px solid #E8ECF0', borderRadius: '16px', padding: '16px', textAlign: 'center', fontSize: '12px', color: '#94A3B8' }}>
        Loading upcoming events…
      </div>
    )
  }

  if (!events || events.length === 0) {
    return (
      <div style={{
        background: '#fff', border: '1.5px dashed #CBD5E1', borderRadius: '14px',
        padding: '16px 20px', textAlign: 'center', margin: '16px 0'
      }}>
        <div style={{ fontSize: '11px', fontWeight: 800, color: '#F97316', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: '4px' }}>
          Simhastha 2028 Schedule
        </div>
        <div style={{ fontSize: '13px', fontWeight: 800, color: '#334155' }}>
          UPCOMING EVENTS – COMING SOON
        </div>
      </div>
    )
  }

  return (
    <div style={{
      background: '#fff', border: '1px solid #E8ECF0', borderRadius: '16px',
      padding: compact ? '16px' : '20px', boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
      margin: '16px 0'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <Calendar size={15} color="#F97316" />
          <span style={{ fontSize: '13px', fontWeight: 800, color: '#0A0F1E' }}>
            Official Upcoming Events
          </span>
        </div>
        <span style={{ fontSize: '10px', fontWeight: 700, color: '#16A34A', background: '#DCFCE7', padding: '2px 8px', borderRadius: '10px' }}>
          Verified Schedule ✓
        </span>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {events.slice(0, compact ? 2 : 4).map((ev) => (
          <div
            key={ev.id}
            style={{
              padding: '10px 12px', background: '#F8FAFC', borderRadius: '10px',
              border: '1px solid #F1F5F9', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px'
            }}
          >
            <div>
              <div style={{ fontSize: '13px', fontWeight: 700, color: '#0F172A', marginBottom: '3px' }}>
                {ev.event_name}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '11px', color: '#64748B', flexWrap: 'wrap' }}>
                <span style={{ color: '#EA580C', fontWeight: 600 }}>
                  📅 {new Date(ev.event_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                </span>
                {ev.event_time && <span>⏰ {ev.event_time}</span>}
                <span>📍 {ev.location}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
