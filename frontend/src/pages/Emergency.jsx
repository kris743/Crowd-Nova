import { useState, useEffect, useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useTheme } from '../contexts/ThemeContext'
import toast from 'react-hot-toast'
import {
  Phone, MapPin, Clock, UserCheck, ShieldAlert, CheckCircle2,
  FileText, RefreshCw, Image as ImageIcon
} from 'lucide-react'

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
const VOLUNTEERS = [
  { id: 'VOL-001', name: 'Rahul Sharma (Main Ghat)' },
  { id: 'VOL-002', name: 'Priya Patel (Zone A)' },
  { id: 'VOL-003', name: 'Amit Kumar (Zone B)' },
  { id: 'VOL-004', name: 'Sneha Verma (Food Court)' },
  { id: 'VOL-005', name: 'Deepak Singh (Parking)' },
  { id: 'VOL-006', name: 'Meera Joshi (Zone C)' },
]
const CASE_STATUSES = ['NEW', 'ACKNOWLEDGED', 'INVESTIGATING', 'ASSIGNED', 'RESOLVED', 'CLOSED']

function makeEmgId(count) {
  return `EMG-${new Date().getFullYear()}-${String(count + 1).padStart(4,'0')}`
}

function ProtectedCasePhoto({ filename }) {
  const [blobUrl, setBlobUrl] = useState(null)
  useEffect(() => {
    if (!filename) return
    let active = true
    fetch(`http://localhost:8000/emergency/photo/${encodeURIComponent(filename)}`, {
      headers: { 'x-portal-role': 'admin' }
    })
      .then(r => r.ok ? r.blob() : null)
      .then(b => {
        if (active && b) setBlobUrl(URL.createObjectURL(b))
      })
      .catch(() => {})
    return () => { active = false }
  }, [filename])

  if (!filename) return null
  if (!blobUrl) return <div style={{ fontSize: '11px', color: '#94A3B8' }}>Loading protected photograph…</div>
  return (
    <img
      src={blobUrl}
      alt="Missing person"
      style={{ width: '110px', height: '110px', objectFit: 'cover', borderRadius: '10px', border: '1px solid #CBD5E1' }}
    />
  )
}

export default function Emergency() {
  const { tokens: tm, isLight } = useTheme()
  const [searchParams] = useSearchParams()
  const highlightedCaseId = searchParams.get('case')

  // Persistent Missing Person & Visitor Help Cases
  const [cases, setCases] = useState([])
  const [casesLoading, setCasesLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [selectedCase, setSelectedCase] = useState(null)
  const [noteInput, setNoteInput] = useState('')
  const [assignVolId, setAssignVolId] = useState('')
  const [assignTeam, setAssignTeam] = useState('')
  const [updatingCase, setUpdatingCase] = useState(false)

  // Legacy Admin Direct Emergency Form & Supabase List
  const [form, setForm] = useState({ emergency_type:'medical', description:'', location_name:'', priority:'high', reported_by:'', assigned_team:'' })
  const [lat, setLat] = useState(null)
  const [lng, setLng] = useState(null)
  const [gpsLoading, setGpsLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [emergencies, setEmergencies] = useState([])
  const [loaded, setLoaded] = useState(false)

  const set = (k, v) => setForm(f => ({...f, [k]: v}))

  const loadCases = useCallback(async () => {
    try {
      const res = await fetch('http://localhost:8000/emergency/admin/cases', {
        headers: { 'x-portal-role': 'admin' }
      })
      if (res.ok) {
        const data = await res.json()
        const list = data.cases || []
        setCases(list)
        if (highlightedCaseId) {
          const match = list.find(c => c.reference_id === highlightedCaseId)
          if (match) setSelectedCase(match)
        } else if (!selectedCase && list.length > 0) {
          setSelectedCase(list[0])
        }
      }
    } catch {}
    finally {
      setCasesLoading(false)
    }
  }, [highlightedCaseId])

  const loadEmergencies = async () => {
    const { data } = await supabase.from('emergencies').select('*').order('reported_at', { ascending: false }).limit(30)
    setEmergencies(data || [])
    setLoaded(true)
  }

  useEffect(() => {
    loadCases()
    loadEmergencies()
  }, [loadCases])

  useEffect(() => {
    if (selectedCase) {
      setAssignVolId(selectedCase.assigned_volunteer_id || '')
      setAssignTeam(selectedCase.assigned_team || '')
    }
  }, [selectedCase])

  const updateCase = async (caseId, payload) => {
    setUpdatingCase(true)
    try {
      const res = await fetch(`http://localhost:8000/emergency/admin/cases/${encodeURIComponent(caseId)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'x-portal-role': 'admin'
        },
        body: JSON.stringify({ ...payload, admin_name: 'Command Admin' })
      })
      const data = await res.json()
      if (!res.ok || !data.success) throw new Error(data.error || 'Update failed')
      setSelectedCase(data.case)
      setNoteInput('')
      toast.success(`Case ${caseId} updated`)
      loadCases()
      loadEmergencies()
    } catch (err) {
      toast.error(err.message)
    } finally {
      setUpdatingCase(false)
    }
  }

  const captureGPS = () => {
    setGpsLoading(true)
    navigator.geolocation.getCurrentPosition(
      pos => { setLat(pos.coords.latitude); setLng(pos.coords.longitude); setGpsLoading(false); toast.success('📍 GPS location captured!') },
      () => { toast.error('GPS not available. Enter location name manually.'); setGpsLoading(false) }
    )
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

  const priorityColor = (p) => ({ critical:'#ef4444', HIGH_PRIORITY:'#dc2626', high:'#f97316', medium:'#eab308', low:'#22c55e' }[p] || '#94a3b8')
  const statusColor = (s) => ({
    NEW:'#dc2626', ACKNOWLEDGED:'#ea580c', INVESTIGATING:'#2563eb', ASSIGNED:'#7c3aed',
    RESOLVED:'#16a34a', CLOSED:'#64748b', reported:'#eab308', responding:'#3b82f6', resolved:'#22c55e'
  }[s] || '#94a3b8')

  const filteredCases = statusFilter === 'ALL' ? cases : cases.filter(c => c.status === statusFilter)

  return (
    <div style={{ color: tm.textPrimary, display: 'flex', flexDirection: 'column', gap: '22px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ fontSize: '22px', fontWeight: 900, margin: 0 }}>🚨 Emergency & Missing Person Command</h1>
          <p style={{ fontSize: '12.5px', color: tm.textSecondary, margin: '4px 0 0' }}>
            Review high-priority visitor complaints, assign field volunteers, and track resolution audit trails
          </p>
        </div>
        <button
          type="button"
          onClick={() => { loadCases(); loadEmergencies() }}
          style={{
            display: 'inline-flex', alignItems: 'center', gap: '6px',
            padding: '8px 14px', borderRadius: '10px', fontSize: '12px', fontWeight: 700,
            background: tm.card, border: `1px solid ${tm.border}`, color: tm.textPrimary, cursor: 'pointer'
          }}
        >
          <RefreshCw size={14} /> Refresh Cases
        </button>
      </div>

      {/* ── PERSISTENT MISSING PERSON & VISITOR COMPLAINTS WORKSPACE ── */}
      <div style={{
        background: tm.card, border: `1px solid ${tm.border}`, borderRadius: '18px',
        padding: '20px', boxShadow: tm.shadow, display: 'flex', flexDirection: 'column', gap: '16px'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
          <div style={{ fontSize: '15px', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <ShieldAlert size={18} color="#DC2626" />
            <span>Visitor Missing-Person & Emergency Queue ({cases.length})</span>
          </div>
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            {['ALL', ...CASE_STATUSES].map(st => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                style={{
                  padding: '5px 10px', borderRadius: '8px', fontSize: '11px', fontWeight: 700, cursor: 'pointer',
                  background: statusFilter === st ? '#2563EB' : tm.cardSubtle,
                  color: statusFilter === st ? '#FFFFFF' : tm.textSecondary,
                  border: `1px solid ${statusFilter === st ? '#2563EB' : tm.border}`
                }}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {casesLoading ? (
          <div style={{ padding: '24px', textAlign: 'center', color: tm.textSecondary, fontSize: '13px' }}>Loading complaint records…</div>
        ) : filteredCases.length === 0 ? (
          <div style={{ padding: '24px', textAlign: 'center', color: tm.textSecondary, fontSize: '13px', background: tm.cardSubtle, borderRadius: '12px' }}>
            No visitor complaints in "{statusFilter}" status.
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '16px', alignItems: 'start' }}>
            {/* Left: Case List */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '520px', overflowY: 'auto' }}>
              {filteredCases.map(c => {
                const isSelected = selectedCase?.reference_id === c.reference_id
                return (
                  <button
                    key={c.reference_id}
                    type="button"
                    onClick={() => setSelectedCase(c)}
                    style={{
                      textAlign: 'left', padding: '14px', borderRadius: '14px', cursor: 'pointer',
                      background: isSelected ? (isLight ? '#EFF6FF' : 'rgba(37,99,235,0.16)') : tm.cardSubtle,
                      border: `1.5px solid ${isSelected ? '#2563EB' : (c.status === 'NEW' && c.type === 'MISSING_PERSON' ? '#DC2626' : tm.border)}`,
                      display: 'flex', flexDirection: 'column', gap: '6px'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', width: '100%' }}>
                      <span style={{ fontSize: '12px', fontWeight: 900, fontFamily: 'monospace', color: '#EA580C' }}>
                        {c.reference_id}
                      </span>
                      <span style={{
                        fontSize: '10px', fontWeight: 800, padding: '2px 8px', borderRadius: '999px',
                        background: `${statusColor(c.status)}22`, color: statusColor(c.status)
                      }}>
                        {c.status}
                      </span>
                    </div>
                    <div style={{ fontSize: '13.5px', fontWeight: 800, color: tm.textPrimary }}>
                      {c.type === 'MISSING_PERSON'
                        ? `MISSING PERSON: ${c.missing_person_name || 'Name Unknown'}${c.age ? ` (${c.age})` : ''}`
                        : c.type}
                    </div>
                    <div style={{ fontSize: '11.5px', color: tm.textSecondary }}>
                      📍 {c.last_seen_location} · {new Date(c.created_at).toLocaleString('en-IN')}
                    </div>
                  </button>
                )
              })}
            </div>

            {/* Right: Selected Complaint Detail & Admin Actions */}
            {selectedCase && (
              <div style={{
                background: tm.cardSubtle, border: `1px solid ${tm.border}`, borderRadius: '16px',
                padding: '18px', display: 'flex', flexDirection: 'column', gap: '14px'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '8px' }}>
                  <div>
                    <span style={{
                      fontSize: '10px', fontWeight: 900, padding: '3px 8px', borderRadius: '999px',
                      background: `${priorityColor(selectedCase.priority)}22`, color: priorityColor(selectedCase.priority)
                    }}>
                      {selectedCase.type} · {selectedCase.priority}
                    </span>
                    <h3 style={{ fontSize: '17px', fontWeight: 900, margin: '6px 0 2px', color: tm.textPrimary }}>
                      {selectedCase.reference_id}
                    </h3>
                    <div style={{ fontSize: '11.5px', color: tm.textSecondary }}>
                      Submitted: {new Date(selectedCase.created_at).toLocaleString('en-IN')}
                    </div>
                  </div>
                  <ProtectedCasePhoto filename={selectedCase.photo_filename} />
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '13px', color: tm.textPrimary }}>
                  <div><strong>Complainant:</strong> {selectedCase.complainant_name}</div>
                  <div>
                    <strong>Contact Number:</strong>{' '}
                    <a href={`tel:${selectedCase.contact_number}`} style={{ color: '#2563EB', fontWeight: 800, textDecoration: 'none' }}>
                      📞 {selectedCase.contact_number}
                    </a>
                  </div>
                  {selectedCase.type === 'MISSING_PERSON' && (
                    <div><strong>Missing Person:</strong> {selectedCase.missing_person_name || 'Name Unknown'} {selectedCase.age ? `(Age: ${selectedCase.age})` : ''}</div>
                  )}
                  <div><strong>Last Seen Location:</strong> {selectedCase.last_seen_location}</div>
                  {selectedCase.last_seen_datetime && <div><strong>Last Seen Time:</strong> {selectedCase.last_seen_datetime}</div>}
                  <div><strong>Description:</strong> {selectedCase.description}</div>
                  {selectedCase.additional_details && <div><strong>Additional Notes:</strong> {selectedCase.additional_details}</div>}
                </div>

                {/* Status Transition Controls */}
                <div style={{ borderTop: `1px solid ${tm.border}`, paddingTop: '12px' }}>
                  <div style={{ fontSize: '11px', fontWeight: 800, color: tm.textSecondary, marginBottom: '6px', textTransform: 'uppercase' }}>
                    Update Case Status
                  </div>
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    {CASE_STATUSES.map(st => (
                      <button
                        key={st}
                        type="button"
                        disabled={updatingCase}
                        onClick={() => updateCase(selectedCase.reference_id, { status: st })}
                        style={{
                          padding: '5px 10px', borderRadius: '8px', fontSize: '11px', fontWeight: 800, cursor: 'pointer',
                          background: selectedCase.status === st ? statusColor(st) : tm.card,
                          color: selectedCase.status === st ? '#FFFFFF' : tm.textPrimary,
                          border: `1px solid ${selectedCase.status === st ? statusColor(st) : tm.border}`
                        }}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Assign Volunteer / Team */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                  <select
                    value={assignVolId}
                    onChange={e => setAssignVolId(e.target.value)}
                    style={{ padding: '8px 10px', borderRadius: '8px', border: `1px solid ${tm.border}`, background: tm.card, color: tm.textPrimary, fontSize: '12px' }}
                  >
                    <option value="">— Assign Volunteer —</option>
                    {VOLUNTEERS.map(v => <option key={v.id} value={v.id}>{v.id} · {v.name}</option>)}
                  </select>
                  <select
                    value={assignTeam}
                    onChange={e => setAssignTeam(e.target.value)}
                    style={{ padding: '8px 10px', borderRadius: '8px', border: `1px solid ${tm.border}`, background: tm.card, color: tm.textPrimary, fontSize: '12px' }}
                  >
                    <option value="">— Assign Response Team —</option>
                    {TEAMS.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>

                {/* Internal Note + Save Assignment */}
                <div style={{ display: 'flex', gap: '8px' }}>
                  <input
                    type="text"
                    value={noteInput}
                    onChange={e => setNoteInput(e.target.value)}
                    placeholder="Add internal note (optional)..."
                    style={{ flex: 1, padding: '8px 12px', borderRadius: '8px', border: `1px solid ${tm.border}`, background: tm.card, color: tm.textPrimary, fontSize: '12px' }}
                  />
                  <button
                    type="button"
                    disabled={updatingCase}
                    onClick={() => {
                      const vol = VOLUNTEERS.find(v => v.id === assignVolId)
                      updateCase(selectedCase.reference_id, {
                        assigned_volunteer_id: assignVolId || null,
                        assigned_volunteer_name: vol?.name || null,
                        assigned_team: assignTeam || null,
                        internal_note: noteInput.trim() || undefined,
                        ...(assignVolId && selectedCase.status === 'NEW' ? { status: 'ASSIGNED' } : {})
                      })
                    }}
                    style={{
                      padding: '8px 14px', borderRadius: '8px', border: 'none',
                      background: '#2563EB', color: '#FFFFFF', fontSize: '12px', fontWeight: 700, cursor: 'pointer'
                    }}
                  >
                    Save / Assign
                  </button>
                </div>

                {/* Status History Audit Log */}
                {selectedCase.status_history?.length > 0 && (
                  <div style={{ borderTop: `1px solid ${tm.border}`, paddingTop: '10px' }}>
                    <div style={{ fontSize: '11px', fontWeight: 800, color: tm.textSecondary, marginBottom: '6px', textTransform: 'uppercase' }}>
                      Status & Audit Log
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', maxHeight: '120px', overflowY: 'auto' }}>
                      {selectedCase.status_history.slice().reverse().map((h, idx) => (
                        <div key={idx} style={{ fontSize: '11px', color: tm.textSecondary }}>
                          <strong style={{ color: statusColor(h.status) }}>{h.status}</strong> · {new Date(h.timestamp).toLocaleTimeString('en-IN')} · {h.by} — {h.note}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* ── EXISTING EMERGENCY REPORTING & SUPABASE LIST (PRESERVED) ── */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(300px, 1fr))', gap:'20px' }}>
        <div style={{ background: tm.card, border:`1px solid ${tm.border}`, borderRadius:'16px', padding:'20px' }}>
          <div style={{ fontSize:'14px', fontWeight:800, marginBottom:'16px', color:'#ef4444' }}>🚨 Log New Control Room Incident</div>
          <form onSubmit={submit}>
            <label className="cc-label">Emergency Type</label>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'8px', marginBottom:'14px' }}>
              {TYPES.map(t => (
                <button type="button" key={t.id} onClick={() => set('emergency_type', t.id)}
                  style={{ padding:'8px 10px', borderRadius:'8px', fontSize:'12px', fontWeight:600, cursor:'pointer', border:`2px solid ${form.emergency_type===t.id ? t.color : tm.border}`, background: form.emergency_type===t.id ? `${t.color}22` : 'transparent', color: form.emergency_type===t.id ? t.color : tm.textSecondary }}>
                  {t.label}
                </button>
              ))}
            </div>

            <label className="cc-label">Priority</label>
            <div style={{ display:'flex', gap:'8px', marginBottom:'14px' }}>
              {PRIORITIES.map(p => (
                <button type="button" key={p} onClick={() => set('priority', p)}
                  style={{ flex:1, padding:'7px', borderRadius:'6px', fontSize:'11px', fontWeight:700, cursor:'pointer', border:`2px solid ${form.priority===p ? priorityColor(p) : tm.border}`, background: form.priority===p ? `${priorityColor(p)}22` : 'transparent', color: form.priority===p ? priorityColor(p) : tm.textSecondary, textTransform:'uppercase' }}>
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
                  style={{ padding:'10px 12px', background: lat ? 'rgba(34,197,94,0.15)' : tm.cardSubtle, border:`1px solid ${lat?'#22c55e':tm.border}`, borderRadius:'8px', color: lat?'#22c55e':tm.textSecondary, fontSize:'11px', cursor:'pointer' }}>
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

        <div style={{ display:'flex', flexDirection:'column', gap:'12px' }}>
          {[
            { label:'Critical / High', color:'#ef4444', filter: e => ['critical','high'].includes(e.priority) && e.status !== 'resolved' && e.status !== 'RESOLVED' },
            { label:'Responding / Investigating', color:'#3b82f6', filter: e => ['responding','ACKNOWLEDGED','INVESTIGATING','ASSIGNED'].includes(e.status) },
            { label:'Resolved', color:'#22c55e', filter: e => ['resolved','RESOLVED','CLOSED'].includes(e.status) },
          ].map(s => (
            <div key={s.label} style={{ background: tm.card, border:`1px solid ${tm.border}`, borderLeft:`4px solid ${s.color}`, borderRadius:'14px', padding:'18px 20px' }}>
              <div style={{ fontSize:'11px', color: tm.textSecondary, textTransform:'uppercase', fontWeight:700 }}>{s.label}</div>
              <div style={{ fontSize:'32px', fontWeight:800, color:s.color, marginTop:'4px' }}>
                {emergencies.filter(s.filter).length}
              </div>
            </div>
          ))}
        </div>
      </div>

      {loaded && (
        <div style={{ background: tm.card, border:`1px solid ${tm.border}`, borderRadius:'16px', padding:'20px' }}>
          <div style={{ fontSize:'14px', fontWeight:800, marginBottom:'14px' }}>📋 Supabase Emergencies Log ({emergencies.length})</div>
          {emergencies.length === 0 ? (
            <div style={{ color:'#22c55e', textAlign:'center', padding:'20px' }}>✅ No emergencies on record.</div>
          ) : emergencies.map(e => (
            <div key={e.id} style={{ background: tm.cardSubtle, border:`1px solid ${tm.border}`, borderRadius:'10px', padding:'14px 16px', marginBottom:'10px' }}>
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:'8px', flexWrap:'wrap', gap:'6px' }}>
                <div style={{ display:'flex', gap:'8px', alignItems:'center' }}>
                  <span style={{ fontSize:'12px', fontWeight:800, color:'#F97316' }}>{e.emergency_id}</span>
                  <span style={{ fontSize:'12px', fontWeight:700, color: tm.textPrimary, textTransform:'uppercase' }}>{e.emergency_type}</span>
                </div>
                <div style={{ display:'flex', gap:'6px', alignItems:'center' }}>
                  <span style={{ fontSize:'10px', fontWeight:700, color: priorityColor(e.priority), background:`${priorityColor(e.priority)}22`, padding:'2px 7px', borderRadius:'999px', textTransform:'uppercase' }}>{e.priority}</span>
                  <span style={{ fontSize:'10px', fontWeight:700, color: statusColor(e.status), background:`${statusColor(e.status)}22`, padding:'2px 7px', borderRadius:'999px', textTransform:'uppercase' }}>{e.status}</span>
                </div>
              </div>
              <div style={{ fontSize:'12px', color: tm.textSecondary, marginBottom:'8px' }}>📍 {e.location_name} · {e.description}</div>
              {e.assigned_team && <div style={{ fontSize:'11px', color: tm.textMuted, marginBottom:'8px' }}>👮 {e.assigned_team}</div>}
              {!['resolved','RESOLVED','CLOSED'].includes(e.status) && (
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
