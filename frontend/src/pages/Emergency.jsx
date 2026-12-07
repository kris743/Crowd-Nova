import { useState } from 'react'
import { supabase } from '../lib/supabase'
import toast from 'react-hot-toast'

const TYPES = [
  { id:'medical',  label:'🏥 Medical Emergency', color:'#ef4444' },
  { id:'fire',     label:'🔥 Fire',               color:'#f97316' },
  { id:'accident', label:'💥 Accident',            color:'#eab308' },
  { id:'crowd',    label:'👥 Crowd Congestion',    color:'#a855f7' },
  { id:'missing',  label:'🔍 Missing Person',      color:'#3b82f6' },
  { id:'other',    label:'⚠️ Other',              color:'#94a3b8' },
]
const PRIORITIES = ['low','medium','high','critical']
const TEAMS = ['Team Alpha','Team Beta','Team Gamma','Medical Unit 1','Medical Unit 2','Fire Brigade','Police Unit']

function makeEmgId(count) {
  return `EMG-${new Date().getFullYear()}-${String(count + 1).padStart(4,'0')}`
}

export default function Emergency() {
  const [form, setForm] = useState({ emergency_type:'medical', description:'', location_name:'', priority:'high', reported_by:'', assigned_team:'' })
  const [lat, setLat] = useState(null)
  const [lng, setLng] = useState(null)
  const [gpsLoading, setGpsLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [emergencies, setEmergencies] = useState([])
  const [loaded, setLoaded] = useState(false)

  const set = (k, v) => setForm(f => ({...f, [k]: v}))

  const captureGPS = () => {
    setGpsLoading(true)
    navigator.geolocation.getCurrentPosition(
      pos => { setLat(pos.coords.latitude); setLng(pos.coords.longitude); setGpsLoading(false); toast.success('📍 GPS location captured!') },
      () => { toast.error('GPS not available. Enter location name manually.'); setGpsLoading(false) }
    )
  }

  const loadEmergencies = async () => {
    const { data } = await supabase.from('emergencies').select('*').order('reported_at', { ascending: false }).limit(30)
    setEmergencies(data || [])
    setLoaded(true)
  }

  const submit = async (e) => {
    e.preventDefault()
    if (!form.description || !form.location_name || !form.reported_by) {
      toast.error('Please fill all required fields')
      return
    }
    setSubmitting(true)
    try {
      const { count } = await supabase.from('emergencies').select('*', { count:'exact', head:true })
      const emergency_id = makeEmgId(count || 0)

      const { error } = await supabase.from('emergencies').insert([{
        emergency_id,
        emergency_type: form.emergency_type,
        description: form.description,
        location_name: form.location_name,
        latitude: lat,
        longitude: lng,
        priority: form.priority,
        status: 'reported',
        assigned_team: form.assigned_team || null,
        reported_by: form.reported_by,
      }])
      if (error) throw error

      toast.success(`🚨 Emergency ${emergency_id} reported!`)
      setForm({ emergency_type:'medical', description:'', location_name:'', priority:'high', reported_by:'', assigned_team:'' })
      setLat(null); setLng(null)
      loadEmergencies()
    } catch (err) {
      toast.error('Failed: ' + err.message)
    } finally {
      setSubmitting(false)
    }
  }

  const updateStatus = async (id, status) => {
    await supabase.from('emergencies').update({ status, ...(status==='resolved'?{resolved_at: new Date().toISOString()}:{}) }).eq('emergency_id', id)
    toast.success(`Status updated to ${status}`)
    loadEmergencies()
  }

  const priorityColor = (p) => ({ critical:'#ef4444', high:'#f97316', medium:'#eab308', low:'#22c55e' }[p] || '#94a3b8')
  const statusColor = (s) => ({ reported:'#eab308', responding:'#3b82f6', resolved:'#22c55e' }[s] || '#94a3b8')

  return (
    <div style={{ color:'#f0f4ff' }}>
      <h1 style={{ fontSize:'20px', fontWeight:800, marginBottom:'6px' }}>🚨 Emergency Management</h1>
      <p style={{ fontSize:'12px', color:'#4a6080', marginBottom:'24px' }}>Report emergencies, assign response teams, track resolution</p>

      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'20px', marginBottom:'20px' }}>

        {/* Report Form */}
        <div style={{ background:'#1a2a52', border:'1px solid #1e3460', borderRadius:'12px', padding:'20px' }}>
          <div style={{ fontSize:'13px', fontWeight:700, marginBottom:'16px', color:'#ef4444' }}>🚨 Report New Emergency</div>
          <form onSubmit={submit}>
            {/* Type selector */}
            <label className="cc-label">Emergency Type</label>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'8px', marginBottom:'14px' }}>
              {TYPES.map(t => (
                <button type="button" key={t.id} onClick={() => set('emergency_type', t.id)}
                  style={{ padding:'8px 10px', borderRadius:'8px', fontSize:'12px', fontWeight:600, cursor:'pointer', border:`2px solid ${form.emergency_type===t.id ? t.color : '#1e3460'}`, background: form.emergency_type===t.id ? `${t.color}22` : 'transparent', color: form.emergency_type===t.id ? t.color : '#94a3b8' }}>
                  {t.label}
                </button>
              ))}
            </div>

            <label className="cc-label">Priority</label>
            <div style={{ display:'flex', gap:'8px', marginBottom:'14px' }}>
              {PRIORITIES.map(p => (
                <button type="button" key={p} onClick={() => set('priority', p)}
                  style={{ flex:1, padding:'7px', borderRadius:'6px', fontSize:'11px', fontWeight:700, cursor:'pointer', border:`2px solid ${form.priority===p ? priorityColor(p) : '#1e3460'}`, background: form.priority===p ? `${priorityColor(p)}22` : 'transparent', color: form.priority===p ? priorityColor(p) : '#4a6080', textTransform:'uppercase' }}>
                  {p}
                </button>
              ))}
            </div>

            <label className="cc-label">Description *</label>
            <textarea className="cc-input" rows={3} placeholder="Describe the emergency..." value={form.description} onChange={e=>set('description',e.target.value)} style={{ marginBottom:'12px', resize:'vertical' }} required />

            <div style={{ display:'grid', gridTemplateColumns:'1fr auto', gap:'8px', marginBottom:'12px' }}>
              <div>
                <label className="cc-label">Location Name *</label>
                <input className="cc-input" placeholder="e.g. Main Ghat, Gate 2" value={form.location_name} onChange={e=>set('location_name',e.target.value)} required />
              </div>
              <div style={{ display:'flex', flexDirection:'column', justifyContent:'flex-end' }}>
                <button type="button" onClick={captureGPS} disabled={gpsLoading}
                  style={{ padding:'10px 12px', background: lat ? 'rgba(34,197,94,0.15)' : '#0f1b35', border:`1px solid ${lat?'#22c55e':'#1e3460'}`, borderRadius:'8px', color: lat?'#22c55e':'#94a3b8', fontSize:'11px', cursor:'pointer' }}>
                  {gpsLoading ? '...' : lat ? '📍 GPS ✓' : '📍 GPS'}
                </button>
              </div>
            </div>

            <label className="cc-label">Assign Team</label>
            <select className="cc-select" value={form.assigned_team} onChange={e=>set('assigned_team',e.target.value)} style={{ marginBottom:'12px' }}>
              <option value="">— Select Team —</option>
              {TEAMS.map(t => <option key={t}>{t}</option>)}
            </select>

            <label className="cc-label">Reported By *</label>
            <input className="cc-input" placeholder="Your name / officer ID" value={form.reported_by} onChange={e=>set('reported_by',e.target.value)} style={{ marginBottom:'16px' }} required />

            <button className="btn-primary" type="submit" disabled={submitting} style={{ width:'100%', fontSize:'14px', padding:'12px', background:'#ef4444' }}>
              {submitting ? '⏳ Reporting...' : '🚨 Report Emergency'}
            </button>
          </form>
        </div>

        {/* Emergency Stats */}
        <div style={{ display:'flex', flexDirection:'column', gap:'12px' }}>
          {[
            { label:'Critical / High', color:'#ef4444', filter: e => ['critical','high'].includes(e.priority) && e.status !== 'resolved' },
            { label:'Responding',      color:'#3b82f6', filter: e => e.status === 'responding' },
            { label:'Resolved Today',  color:'#22c55e', filter: e => e.status === 'resolved' },
          ].map(s => (
            <div key={s.label} style={{ background:'#1a2a52', border:`1px solid #1e3460`, borderLeft:`4px solid ${s.color}`, borderRadius:'12px', padding:'18px 20px' }}>
              <div style={{ fontSize:'11px', color:'#94a3b8', textTransform:'uppercase', fontWeight:600 }}>{s.label}</div>
              <div style={{ fontSize:'32px', fontWeight:800, color:s.color, marginTop:'4px' }}>
                {emergencies.filter(s.filter).length}
              </div>
            </div>
          ))}
          <button className="btn-secondary" onClick={loadEmergencies} style={{ fontSize:'12px' }}>
            🔄 Load / Refresh Emergency List
          </button>
        </div>
      </div>

      {/* Emergency List */}
      {loaded && (
        <div style={{ background:'#1a2a52', border:'1px solid #1e3460', borderRadius:'12px', padding:'20px' }}>
          <div style={{ fontSize:'13px', fontWeight:700, marginBottom:'14px' }}>📋 All Emergencies</div>
          {emergencies.length === 0 ? (
            <div style={{ color:'#22c55e', textAlign:'center', padding:'20px' }}>✅ No emergencies on record.</div>
          ) : emergencies.map(e => (
            <div key={e.id} style={{ background:'#0f1b35', border:'1px solid #1e3460', borderRadius:'10px', padding:'14px 16px', marginBottom:'10px' }}>
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:'8px' }}>
                <div style={{ display:'flex', gap:'8px', alignItems:'center' }}>
                  <span style={{ fontSize:'12px', fontWeight:700, color:'#FF9933' }}>{e.emergency_id}</span>
                  <span style={{ fontSize:'12px', fontWeight:600, color:'#f0f4ff', textTransform:'uppercase' }}>{e.emergency_type}</span>
                </div>
                <div style={{ display:'flex', gap:'6px', alignItems:'center' }}>
                  <span style={{ fontSize:'10px', fontWeight:700, color: priorityColor(e.priority), background:`${priorityColor(e.priority)}22`, padding:'2px 7px', borderRadius:'999px', textTransform:'uppercase' }}>{e.priority}</span>
                  <span style={{ fontSize:'10px', fontWeight:700, color: statusColor(e.status), background:`${statusColor(e.status)}22`, padding:'2px 7px', borderRadius:'999px', textTransform:'uppercase' }}>{e.status}</span>
                </div>
              </div>
              <div style={{ fontSize:'12px', color:'#94a3b8', marginBottom:'8px' }}>📍 {e.location_name} · {e.description}</div>
              {e.assigned_team && <div style={{ fontSize:'11px', color:'#4a6080', marginBottom:'8px' }}>👮 {e.assigned_team}</div>}
              {e.status !== 'resolved' && (
                <div style={{ display:'flex', gap:'8px' }}>
                  {e.status === 'reported' && (
                    <button onClick={() => updateStatus(e.emergency_id,'responding')}
                      style={{ padding:'5px 12px', background:'rgba(59,130,246,0.15)', border:'1px solid #3b82f6', borderRadius:'6px', color:'#3b82f6', fontSize:'11px', fontWeight:600, cursor:'pointer' }}>
                      ▶ Mark Responding
                    </button>
                  )}
                  <button onClick={() => updateStatus(e.emergency_id,'resolved')}
                    style={{ padding:'5px 12px', background:'rgba(34,197,94,0.15)', border:'1px solid #22c55e', borderRadius:'6px', color:'#22c55e', fontSize:'11px', fontWeight:600, cursor:'pointer' }}>
                    ✅ Resolve
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
