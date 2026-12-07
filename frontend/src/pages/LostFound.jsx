import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import toast from 'react-hot-toast'

export default function LostFound() {
  const [form, setForm] = useState({ person_name:'', age:'', gender:'', description:'', reported_by:'', visitor_id:'', family_id:'' })
  const [photo, setPhoto] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [results, setResults] = useState([])
  const [searchQ, setSearchQ] = useState('')
  const [loaded, setLoaded] = useState(false)

  const set = (k,v) => setForm(f=>({...f,[k]:v}))

  const loadAll = async () => {
    const { data } = await supabase.from('missing_persons').select('*').order('reported_at', { ascending: false })
    setResults(data || [])
    setLoaded(true)
  }

  useEffect(() => { loadAll() }, [])

  const makeReportId = async () => {
    const { count } = await supabase.from('missing_persons').select('*', { count:'exact', head:true })
    return `MP-${new Date().getFullYear()}-${String((count||0)+1).padStart(4,'0')}`
  }

  const submit = async (e) => {
    e.preventDefault()
    if (!form.person_name || !form.reported_by) { toast.error('Name and reporter required'); return }
    setSubmitting(true)
    try {
      const report_id = await makeReportId()

      // If visitor ID given, find last checkpoint
      let last_seen_checkpoint = null
      if (form.visitor_id) {
        const { data: sc } = await supabase.from('scan_logs').select('checkpoint').eq('visitor_id', form.visitor_id.toUpperCase()).order('scanned_at', { ascending: false }).limit(1)
        if (sc && sc[0]) last_seen_checkpoint = sc[0].checkpoint
      }

      const { error } = await supabase.from('missing_persons').insert([{
        report_id,
        person_name: form.person_name,
        age: form.age ? parseInt(form.age) : null,
        gender: form.gender,
        description: form.description,
        visitor_id: form.visitor_id || null,
        family_id: form.family_id || null,
        last_seen_checkpoint,
        reported_by: form.reported_by,
        status: 'missing',
      }])
      if (error) throw error

      toast.success(`✅ Report ${report_id} filed!`)
      setForm({ person_name:'', age:'', gender:'', description:'', reported_by:'', visitor_id:'', family_id:'' })
      setPhoto(null)
      loadAll()
    } catch (err) {
      toast.error('Failed: ' + err.message)
    } finally {
      setSubmitting(false)
    }
  }

  const markFound = async (report_id) => {
    await supabase.from('missing_persons').update({ status:'found' }).eq('report_id', report_id)
    toast.success('✅ Marked as FOUND!')
    loadAll()
  }

  const filtered = results.filter(r => {
    const q = searchQ.toLowerCase()
    return !q || r.person_name?.toLowerCase().includes(q) || (r.visitor_id||'').toLowerCase().includes(q) || (r.family_id||'').toLowerCase().includes(q)
  })

  const statusColor = s => ({ missing:'#ef4444', found:'#22c55e', investigating:'#eab308' }[s] || '#94a3b8')

  return (
    <div style={{ color:'#f0f4ff' }}>
      <h1 style={{ fontSize:'20px', fontWeight:800, marginBottom:'6px' }}>🔍 Lost &amp; Found</h1>
      <p style={{ fontSize:'12px', color:'#4a6080', marginBottom:'24px' }}>Report missing persons and track their status</p>

      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'20px', marginBottom:'20px' }}>

        {/* Report Form */}
        <div style={{ background:'#1a2a52', border:'1px solid #1e3460', borderRadius:'12px', padding:'20px' }}>
          <div style={{ fontSize:'13px', fontWeight:700, marginBottom:'16px', color:'#ef4444' }}>📝 Report Missing Person</div>
          <form onSubmit={submit}>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'12px', marginBottom:'12px' }}>
              <div>
                <label className="cc-label">Person Name *</label>
                <input className="cc-input" placeholder="Full name" value={form.person_name} onChange={e=>set('person_name',e.target.value)} required />
              </div>
              <div>
                <label className="cc-label">Age</label>
                <input className="cc-input" type="number" placeholder="Age" value={form.age} onChange={e=>set('age',e.target.value)} />
              </div>
              <div>
                <label className="cc-label">Gender</label>
                <select className="cc-select" value={form.gender} onChange={e=>set('gender',e.target.value)}>
                  <option value="">Select</option>
                  <option>Male</option><option>Female</option><option>Other</option>
                </select>
              </div>
              <div>
                <label className="cc-label">Visitor ID (if registered)</label>
                <input className="cc-input" placeholder="SIMHASTHA-00001" value={form.visitor_id} onChange={e=>set('visitor_id',e.target.value)} />
              </div>
            </div>
            <label className="cc-label">Family ID</label>
            <input className="cc-input" placeholder="Family ID (if known)" value={form.family_id} onChange={e=>set('family_id',e.target.value)} style={{ marginBottom:'12px' }} />
            <label className="cc-label">Description / Clothing</label>
            <textarea className="cc-input" rows={3} placeholder="Physical description, clothing worn, last known location..." value={form.description} onChange={e=>set('description',e.target.value)} style={{ marginBottom:'12px', resize:'vertical' }} />
            <label className="cc-label">Reported By *</label>
            <input className="cc-input" placeholder="Your name / phone number" value={form.reported_by} onChange={e=>set('reported_by',e.target.value)} style={{ marginBottom:'16px' }} required />
            <button className="btn-primary" type="submit" disabled={submitting} style={{ width:'100%', fontSize:'14px', padding:'12px', background:'#ef4444' }}>
              {submitting ? '⏳ Filing Report...' : '🔍 File Missing Person Report'}
            </button>
          </form>
        </div>

        {/* Stats */}
        <div style={{ display:'flex', flexDirection:'column', gap:'12px' }}>
          {[
            { label:'Total Missing', color:'#ef4444', filter: r => r.status === 'missing' },
            { label:'Found',         color:'#22c55e', filter: r => r.status === 'found' },
            { label:'Investigating', color:'#eab308', filter: r => r.status === 'investigating' },
          ].map(s => (
            <div key={s.label} style={{ background:'#1a2a52', border:`1px solid #1e3460`, borderLeft:`4px solid ${s.color}`, borderRadius:'12px', padding:'18px 20px' }}>
              <div style={{ fontSize:'11px', color:'#94a3b8', textTransform:'uppercase', fontWeight:600 }}>{s.label}</div>
              <div style={{ fontSize:'32px', fontWeight:800, color:s.color, marginTop:'4px' }}>
                {results.filter(s.filter).length}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Search + List */}
      <div style={{ background:'#1a2a52', border:'1px solid #1e3460', borderRadius:'12px', padding:'20px' }}>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'14px' }}>
          <div style={{ fontSize:'13px', fontWeight:700 }}>📋 All Reports ({filtered.length})</div>
          <input className="cc-input" placeholder="🔍 Search by name, visitor ID or family ID..." value={searchQ} onChange={e=>setSearchQ(e.target.value)} style={{ width:'300px' }} />
        </div>
        {filtered.length === 0 ? (
          <div style={{ color:'#4a6080', textAlign:'center', padding:'30px' }}>No records found.</div>
        ) : filtered.map(r => (
          <div key={r.id} style={{ background:'#0f1b35', border:'1px solid #1e3460', borderRadius:'10px', padding:'14px 16px', marginBottom:'10px' }}>
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start' }}>
              <div>
                <div style={{ display:'flex', gap:'8px', alignItems:'center', marginBottom:'6px' }}>
                  <span style={{ fontSize:'13px', fontWeight:700, color:'#f0f4ff' }}>{r.person_name}</span>
                  {r.age && <span style={{ fontSize:'12px', color:'#94a3b8' }}>Age: {r.age}</span>}
                  {r.gender && <span style={{ fontSize:'12px', color:'#94a3b8' }}>{r.gender}</span>}
                  <span style={{ fontSize:'10px', fontWeight:700, color: statusColor(r.status), background:`${statusColor(r.status)}22`, padding:'2px 8px', borderRadius:'999px', textTransform:'uppercase' }}>{r.status}</span>
                </div>
                <div style={{ fontSize:'11px', color:'#4a6080' }}>
                  🆔 {r.report_id} · {r.visitor_id && `Visitor: ${r.visitor_id} · `}{r.last_seen_checkpoint && `Last seen: ${r.last_seen_checkpoint} · `}By: {r.reported_by}
                </div>
                {r.description && <div style={{ fontSize:'12px', color:'#94a3b8', marginTop:'4px' }}>{r.description}</div>}
              </div>
              {r.status === 'missing' && (
                <button onClick={() => markFound(r.report_id)}
                  style={{ padding:'6px 14px', background:'rgba(34,197,94,0.15)', border:'1px solid #22c55e', borderRadius:'6px', color:'#22c55e', fontSize:'11px', fontWeight:600, cursor:'pointer', flexShrink:0 }}>
                  ✅ Mark Found
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
