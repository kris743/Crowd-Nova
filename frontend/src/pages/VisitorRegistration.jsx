import { useState } from 'react'
import { supabase, generateVisitorId } from '../lib/supabase'
import toast from 'react-hot-toast'
import QRCode from 'qrcode'

const CHECKPOINTS = ['Gate 1 – Main Entrance', 'Gate 2 – East', 'Gate 3 – West', 'Gate 4 – VIP', 'Main Ghat', 'Zone A', 'Zone B', 'Zone C']

function Field({ label, children }) {
  return (
    <div>
      <label className="cc-label">{label}</label>
      {children}
    </div>
  )
}

// ─── Generate a styled HTML digital pass and open/print it ───────────────────
function downloadStyledPass(visitor) {
  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Simhastha Smart Pass – ${visitor.visitor_id}</title>
  <style>
    * { margin:0; padding:0; box-sizing:border-box; }
    body { font-family: Arial, sans-serif; background: #f0f4ff; display:flex; align-items:center; justify-content:center; min-height:100vh; padding:20px; }
    .pass {
      width: 380px;
      background: white;
      border-radius: 16px;
      overflow: hidden;
      box-shadow: 0 8px 32px rgba(0,0,0,0.2);
      print-color-adjust: exact;
      -webkit-print-color-adjust: exact;
    }
    .header {
      background: linear-gradient(135deg, #0d3a8f 0%, #1a5fd4 100%);
      padding: 20px 24px;
      color: white;
      position: relative;
    }
    .saffron-bar { height: 5px; background: linear-gradient(90deg, #FF9933, #FFB347); margin-bottom: 14px; border-radius: 2px; }
    .header-top { display:flex; align-items:center; gap:12px; margin-bottom:4px; }
    .header-icon { font-size:28px; }
    .header-title { font-size:18px; font-weight:800; letter-spacing:0.03em; }
    .header-sub { font-size:11px; color:rgba(255,255,255,0.7); letter-spacing:0.08em; }
    .visitor-id { background: rgba(255,153,51,0.2); border: 1px solid #FF9933; border-radius: 8px; padding: 8px 14px; margin-top:14px; display:inline-block; }
    .visitor-id-label { font-size:10px; color:rgba(255,255,255,0.6); text-transform:uppercase; letter-spacing:0.1em; }
    .visitor-id-value { font-size:16px; font-weight:800; color:#FF9933; letter-spacing:0.05em; }
    .body { padding: 20px 24px; }
    .qr-section { text-align:center; margin-bottom:18px; }
    .qr-section img { width:160px; height:160px; border:3px solid #0d3a8f; border-radius:10px; padding:4px; }
    .qr-label { font-size:11px; color:#666; margin-top:6px; }
    .info-grid { display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-bottom:14px; }
    .info-item { background:#f8faff; border:1px solid #e0e8ff; border-radius:8px; padding:8px 10px; }
    .info-label { font-size:9px; color:#94a3b8; text-transform:uppercase; letter-spacing:0.08em; font-weight:600; }
    .info-value { font-size:13px; font-weight:600; color:#1a2a52; margin-top:1px; }
    .footer {
      background: #0a1628;
      padding: 12px 24px;
      display:flex; justify-content:space-between; align-items:center;
    }
    .footer-left { font-size:10px; color:rgba(255,255,255,0.4); }
    .footer-badge { background:rgba(255,153,51,0.2); border:1px solid #FF9933; border-radius:20px; padding:4px 10px; font-size:10px; color:#FF9933; font-weight:600; }
    .emergency { background:#fff3f3; border:1px solid #ffcccc; border-radius:8px; padding:10px; margin-bottom:14px; font-size:11px; color:#cc0000; text-align:center; }
    @media print {
      body { background:white; }
      .pass { box-shadow:none; }
    }
  </style>
</head>
<body>
<div class="pass">
  <div class="header">
    <div class="saffron-bar"></div>
    <div class="header-top">
      <span class="header-icon">🏛️</span>
      <div>
        <div class="header-title">SIMHASTHA SMART</div>
        <div class="header-sub">OFFICIAL VISITOR PASS · 2026</div>
      </div>
    </div>
    <div class="visitor-id">
      <div class="visitor-id-label">Visitor ID</div>
      <div class="visitor-id-value">${visitor.visitor_id}</div>
    </div>
  </div>

  <div class="body">
    <div class="qr-section">
      <img src="${visitor.qr_code_data}" alt="QR Code" />
      <div class="qr-label">📷 Scan this QR at every checkpoint</div>
    </div>

    <div class="info-grid">
      <div class="info-item">
        <div class="info-label">Full Name</div>
        <div class="info-value">${visitor.full_name}</div>
      </div>
      <div class="info-item">
        <div class="info-label">Age / Gender</div>
        <div class="info-value">${visitor.age} / ${visitor.gender || 'N/A'}</div>
      </div>
      <div class="info-item">
        <div class="info-label">Phone</div>
        <div class="info-value">${visitor.phone}</div>
      </div>
      <div class="info-item">
        <div class="info-label">City / State</div>
        <div class="info-value">${visitor.city || '—'}, ${visitor.state || '—'}</div>
      </div>
      <div class="info-item">
        <div class="info-label">Family ID</div>
        <div class="info-value" style="font-size:11px;word-break:break-all">${visitor.family_id}</div>
      </div>
      <div class="info-item">
        <div class="info-label">Registered On</div>
        <div class="info-value" style="font-size:11px">${new Date(visitor.registered_at).toLocaleDateString('en-IN', {day:'2-digit',month:'short',year:'numeric'})}</div>
      </div>
    </div>

    <div class="emergency">
      🚨 Lost? Call Helpline: <strong>1800-XXX-SIMHA</strong> | Show this QR to any police officer
    </div>
  </div>

  <div class="footer">
    <div class="footer-left">Simhastha Mela Authority, Ujjain 2026</div>
    <div class="footer-badge">✅ VERIFIED</div>
  </div>
</div>
<script>window.onload = () => window.print()</script>
</body>
</html>`

  const blob = new Blob([html], { type: 'text/html' })
  const url  = URL.createObjectURL(blob)
  const win  = window.open(url, '_blank')
  if (!win) {
    // fallback: direct download
    const a = document.createElement('a')
    a.href = url; a.download = `${visitor.visitor_id}-pass.html`; a.click()
  }
  setTimeout(() => URL.revokeObjectURL(url), 5000)
}

export default function VisitorRegistration() {
  const [form, setForm] = useState({ full_name:'', age:'', gender:'', phone:'', address:'', city:'', state:'', family_id:'' })
  const [loading, setLoading] = useState(false)
  const [registered, setRegistered] = useState(null)
  const [visitors, setVisitors] = useState([])
  const [showList, setShowList] = useState(false)
  const [listLoading, setListLoading] = useState(false)
  const [searchFamily, setSearchFamily] = useState('')
  const [familyResult, setFamilyResult] = useState(null)

  const set = (k, v) => setForm(f => ({...f, [k]: v}))

  const handleRegister = async (e) => {
    e.preventDefault()
    if (!form.full_name || !form.phone || !form.age) {
      toast.error('Please fill Name, Age, and Phone number')
      return
    }
    setLoading(true)
    try {
      const visitor_id = await generateVisitorId()
      const family_id = form.family_id.trim() || visitor_id

      const qr_code_data = await QRCode.toDataURL(visitor_id, {
        width: 200, margin: 2,
        color: { dark: '#0d3a8f', light: '#ffffff' }
      })

      const { data, error } = await supabase.from('visitors').insert([{
        visitor_id, family_id,
        full_name: form.full_name,
        age: parseInt(form.age),
        gender: form.gender,
        phone: form.phone,
        address: form.address,
        city: form.city,
        state: form.state,
        qr_code_data,
        is_active: true,
      }]).select().single()

      if (error) throw error

      setRegistered(data)
      setForm({ full_name:'', age:'', gender:'', phone:'', address:'', city:'', state:'', family_id:'' })
      setFamilyResult(null)
      toast.success(`✅ ${visitor_id} registered successfully!`)
    } catch (err) {
      toast.error('Registration failed: ' + err.message)
    } finally {
      setLoading(false)
    }
  }

  const loadVisitors = async () => {
    setListLoading(true)
    setShowList(true)
    const { data } = await supabase.from('visitors').select('visitor_id,full_name,phone,city,registered_at').order('registered_at', { ascending: false }).limit(50)
    setVisitors(data || [])
    setListLoading(false)
  }

  const findFamily = async () => {
    if (!searchFamily.trim()) return
    const q = searchFamily.trim().toUpperCase()
    const { data } = await supabase.from('visitors').select('visitor_id,full_name,family_id').eq('visitor_id', q)
    if (data && data.length > 0) {
      setFamilyResult(data[0])
      set('family_id', data[0].family_id)
      toast.success(`Found: ${data[0].full_name} — Family ID auto-filled!`)
    } else {
      setFamilyResult({ notFound: true })
      toast.error('Visitor not found')
    }
  }

  return (
    <div style={{ color:'#f0f4ff' }}>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'24px' }}>
        <div>
          <h1 style={{ fontSize:'20px', fontWeight:800 }}>👤 Visitor Registration</h1>
          <p style={{ fontSize:'12px', color:'#4a6080', marginTop:'2px' }}>Register visitors and generate QR code passes</p>
        </div>
        <button className="btn-secondary" onClick={loadVisitors} style={{ fontSize:'12px' }}>
          📋 View All Visitors
        </button>
      </div>

      <div style={{ display:'grid', gridTemplateColumns: registered ? '1fr 380px' : '1fr', gap:'20px' }}>

        {/* ─── Registration Form ─── */}
        <div style={{ background:'#1a2a52', border:'1px solid #1e3460', borderRadius:'12px', padding:'24px' }}>
          <div style={{ fontSize:'14px', fontWeight:700, marginBottom:'20px', color:'#FF9933' }}>📝 New Visitor Details</div>
          <form onSubmit={handleRegister}>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'14px', marginBottom:'14px' }}>
              <Field label="Full Name *">
                <input className="cc-input" placeholder="e.g. Ramesh Kumar" value={form.full_name} onChange={e=>set('full_name',e.target.value)} required />
              </Field>
              <Field label="Phone Number *">
                <input className="cc-input" placeholder="+91-XXXXXXXXXX" value={form.phone} onChange={e=>set('phone',e.target.value)} required />
              </Field>
              <Field label="Age *">
                <input className="cc-input" type="number" placeholder="25" min="1" max="120" value={form.age} onChange={e=>set('age',e.target.value)} required />
              </Field>
              <Field label="Gender">
                <select className="cc-select" value={form.gender} onChange={e=>set('gender',e.target.value)}>
                  <option value="">Select Gender</option>
                  <option>Male</option><option>Female</option><option>Other</option>
                </select>
              </Field>
              <Field label="City">
                <input className="cc-input" placeholder="Ujjain" value={form.city} onChange={e=>set('city',e.target.value)} />
              </Field>
              <Field label="State">
                <input className="cc-input" placeholder="Madhya Pradesh" value={form.state} onChange={e=>set('state',e.target.value)} />
              </Field>
            </div>
            <div style={{ marginBottom:'14px' }}>
              <Field label="Address">
                <input className="cc-input" placeholder="House No, Street, Area" value={form.address} onChange={e=>set('address',e.target.value)} />
              </Field>
            </div>

            {/* Family ID with lookup */}
            <div style={{ marginBottom:'20px' }}>
              <label className="cc-label">Family ID (optional — link family members together)</label>
              <div style={{ display:'flex', gap:'8px', marginBottom:'8px' }}>
                <input className="cc-input" placeholder="Leave blank to create new family" value={form.family_id} onChange={e=>set('family_id',e.target.value)} style={{ flex:1 }} />
              </div>
              {/* Family finder */}
              <div style={{ background:'#0f1b35', border:'1px solid #1e3460', borderRadius:'8px', padding:'10px 12px' }}>
                <div style={{ fontSize:'11px', color:'#4a6080', marginBottom:'6px' }}>🔗 Find family member's ID by Visitor ID:</div>
                <div style={{ display:'flex', gap:'8px' }}>
                  <input className="cc-input" placeholder="SIMHASTHA-00001" value={searchFamily} onChange={e=>setSearchFamily(e.target.value)}
                    onKeyDown={e=>{ if(e.key==='Enter'){e.preventDefault();findFamily()} }}
                    style={{ flex:1, fontSize:'12px', padding:'7px 10px' }} />
                  <button type="button" onClick={findFamily} style={{ padding:'7px 12px', background:'rgba(255,153,51,0.15)', border:'1px solid #FF9933', borderRadius:'6px', color:'#FF9933', fontSize:'11px', fontWeight:600, cursor:'pointer', whiteSpace:'nowrap' }}>
                    🔍 Find
                  </button>
                </div>
                {familyResult && (
                  <div style={{ marginTop:'6px', fontSize:'11px', color: familyResult.notFound ? '#ef4444' : '#22c55e' }}>
                    {familyResult.notFound ? '❌ Visitor not found' : `✅ ${familyResult.full_name} → Family ID: ${familyResult.family_id} (auto-filled above)`}
                  </div>
                )}
              </div>
            </div>

            <button className="btn-primary" type="submit" disabled={loading} style={{ width:'100%', fontSize:'14px', padding:'13px' }}>
              {loading ? '⏳ Registering...' : '✅ Register Visitor & Generate QR Pass'}
            </button>
          </form>
        </div>

        {/* ─── Success Card ─── */}
        {registered && (
          <div style={{ background:'#1a2a52', border:'2px solid #22c55e', borderRadius:'12px', padding:'20px' }}>
            <div style={{ fontSize:'13px', fontWeight:700, color:'#22c55e', marginBottom:'16px', textAlign:'center' }}>
              ✅ Registration Successful!
            </div>

            {/* QR Code */}
            <div style={{ textAlign:'center', marginBottom:'16px' }}>
              <img src={registered.qr_code_data} alt="QR Code" style={{ width:'160px', height:'160px', borderRadius:'8px', border:'2px solid #1e3460' }} />
              <div style={{ fontSize:'10px', color:'#4a6080', marginTop:'6px' }}>Scan this QR at checkpoints</div>
            </div>

            {/* Visitor Info */}
            {[
              ['Visitor ID', registered.visitor_id],
              ['Family ID', registered.family_id],
              ['Name', registered.full_name],
              ['Age / Gender', `${registered.age} / ${registered.gender || 'N/A'}`],
              ['Phone', registered.phone],
              ['City', registered.city || '—'],
            ].map(([k,v]) => (
              <div key={k} style={{ display:'flex', justifyContent:'space-between', fontSize:'12px', padding:'6px 0', borderBottom:'1px solid #1e3460' }}>
                <span style={{ color:'#94a3b8' }}>{k}</span>
                <span style={{ color: k === 'Visitor ID' ? '#FF9933' : '#f0f4ff', fontWeight: k==='Visitor ID'?700:400 }}>{v}</span>
              </div>
            ))}

            <div style={{ display:'flex', flexDirection:'column', gap:'8px', marginTop:'16px' }}>
              <button className="btn-primary" onClick={() => downloadStyledPass(registered)} style={{ fontSize:'12px', padding:'10px' }}>
                🖨️ Print / Download Pass
              </button>
              <button className="btn-secondary" onClick={() => setRegistered(null)} style={{ fontSize:'12px', padding:'10px' }}>
                ➕ Register Another Visitor
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ─── Visitors List ─── */}
      {showList && (
        <div style={{ background:'#1a2a52', border:'1px solid #1e3460', borderRadius:'12px', padding:'20px', marginTop:'20px' }}>
          <div style={{ fontSize:'13px', fontWeight:700, marginBottom:'14px' }}>📋 Registered Visitors</div>
          {listLoading ? (
            <div style={{ color:'#4a6080', textAlign:'center', padding:'20px' }}>Loading...</div>
          ) : visitors.length === 0 ? (
            <div style={{ color:'#4a6080', textAlign:'center', padding:'20px' }}>No visitors registered yet.</div>
          ) : (
            <table style={{ width:'100%', borderCollapse:'collapse' }}>
              <thead>
                <tr style={{ background:'#0f1b35' }}>
                  {['Visitor ID','Name','Phone','City','Registered At'].map(h => (
                    <th key={h} style={{ padding:'8px 12px', fontSize:'11px', color:'#94a3b8', fontWeight:600, textTransform:'uppercase', textAlign:'left', borderBottom:'1px solid #1e3460' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {visitors.map(v => (
                  <tr key={v.visitor_id} style={{ borderBottom:'1px solid rgba(30,52,96,0.4)' }}>
                    <td style={{ padding:'10px 12px', fontSize:'12px', color:'#FF9933', fontWeight:600 }}>{v.visitor_id}</td>
                    <td style={{ padding:'10px 12px', fontSize:'12px', color:'#f0f4ff' }}>{v.full_name}</td>
                    <td style={{ padding:'10px 12px', fontSize:'12px', color:'#94a3b8' }}>{v.phone}</td>
                    <td style={{ padding:'10px 12px', fontSize:'12px', color:'#94a3b8' }}>{v.city || '—'}</td>
                    <td style={{ padding:'10px 12px', fontSize:'11px', color:'#4a6080' }}>{new Date(v.registered_at).toLocaleString('en-IN')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  )
}
