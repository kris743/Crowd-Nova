import { useState } from 'react'
import { supabase } from '../lib/supabase'
import toast from 'react-hot-toast'
import QRCode from 'qrcode'

// ─── Realistic Indian names for demo ─────────────────────────────────────────
const MALE_NAMES   = ['Ramesh Kumar','Suresh Patel','Mahesh Singh','Dinesh Sharma','Rajesh Verma','Arun Mishra','Vikram Joshi','Deepak Tiwari','Sanjay Gupta','Ankit Yadav','Kiran Bhatt','Mohit Dubey','Rohit Pandey','Pradeep Nair','Amit Chaurasia']
const FEMALE_NAMES = ['Priya Sharma','Sunita Devi','Kavita Patel','Reena Singh','Anjali Verma','Seema Joshi','Pooja Tiwari','Meena Gupta','Ritu Yadav','Sapna Mishra','Nisha Pandey','Geeta Bhatt','Lata Dubey','Manju Nair','Rekha Chaurasia']
const CITIES  = ['Ujjain','Indore','Bhopal','Jabalpur','Gwalior','Ratlam','Dewas','Sehore','Hoshangabad','Vidisha','Satna','Rewa','Nagpur','Pune','Mumbai','Ahmedabad','Jaipur','Delhi','Varanasi','Prayagraj']
const STATES  = ['Madhya Pradesh','Maharashtra','Gujarat','Rajasthan','Uttar Pradesh','Bihar','Karnataka','Tamil Nadu','West Bengal','Andhra Pradesh']
const CHECKPOINTS = ['Gate 1 – Main Entrance','Gate 2 – East','Gate 3 – West','Main Ghat','Zone A','Zone B','Zone C','Food Court']

function rnd(arr) { return arr[Math.floor(Math.random() * arr.length)] }
function rndInt(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min }

export default function DemoSeeder() {
  const [running, setRunning] = useState(false)
  const [log, setLog] = useState([])
  const [done, setDone] = useState(false)

  const addLog = (msg, type = 'info') => setLog(prev => [...prev, { msg, type, t: new Date().toLocaleTimeString('en-IN') }])

  const clearAll = async () => {
    if (!window.confirm('⚠️ This will DELETE all demo data (visitors, scans, emergencies, missing persons, crowd counts). Ambulances will NOT be deleted.\n\nAre you sure?')) return
    setRunning(true); setLog([]); setDone(false)
    try {
      addLog('Clearing all existing data...')
      await Promise.all([
        supabase.from('scan_logs').delete().gt('id', 0),
        supabase.from('missing_persons').delete().gt('id', 0),
        supabase.from('emergencies').delete().gt('id', 0),
        supabase.from('crowd_counts').delete().gt('id', 0),
        supabase.from('visitors').delete().gt('id', 0),
      ])
      addLog('✅ All data cleared!', 'success')
      toast.success('All data cleared')
    } catch(err) {
      addLog('❌ Error: ' + err.message, 'error')
    }
    setRunning(false)
  }

  const seedDemo = async () => {
    setRunning(true); setLog([]); setDone(false)
    try {
      // ── 1. Create visitors ────────────────────────────────────────────────
      addLog('👥 Creating 25 demo visitors...')
      const visitors = []
      for (let i = 1; i <= 25; i++) {
        const isMale   = Math.random() > 0.4
        const name     = isMale ? rnd(MALE_NAMES) : rnd(FEMALE_NAMES)
        const gender   = isMale ? 'Male' : 'Female'
        const city     = rnd(CITIES)
        const state    = city === 'Ujjain' || city === 'Indore' || city === 'Bhopal' ? 'Madhya Pradesh' : rnd(STATES)
        const visitor_id = `SIMHASTHA-${String(i).padStart(5,'0')}`
        const family_id  = i <= 5 ? visitor_id : `SIMHASTHA-${String(rndInt(1,5)).padStart(5,'0')}`

        const qr_code_data = await QRCode.toDataURL(visitor_id, { width:180, margin:2, color:{dark:'#0d3a8f',light:'#ffffff'} })

        // Backdate registration over last 3 days
        const hoursAgo = rndInt(1, 72)
        const registered_at = new Date(Date.now() - hoursAgo * 3600000).toISOString()

        visitors.push({ visitor_id, family_id, full_name: name, age: rndInt(15,75), gender, phone: `+91-${rndInt(70000,99999)}${rndInt(10000,99999)}`, city, state, qr_code_data, is_active: true, registered_at })
      }

      // Insert in batches of 10
      for (let i = 0; i < visitors.length; i += 10) {
        const { error } = await supabase.from('visitors').insert(visitors.slice(i, i + 10))
        if (error) throw error
      }
      addLog(`✅ ${visitors.length} visitors registered`, 'success')

      // ── 2. Create scan logs ───────────────────────────────────────────────
      addLog('📷 Creating scan history (entries & exits)...')
      const scans = []
      for (const v of visitors) {
        // Every visitor enters at least once
        const entryCheckpoint = rnd(CHECKPOINTS)
        const entryTime = new Date(Date.now() - rndInt(1, 8) * 3600000).toISOString()
        scans.push({ visitor_id: v.visitor_id, scan_type: 'ENTRY', checkpoint: entryCheckpoint, scanned_at: entryTime })

        // 60% also exit
        if (Math.random() > 0.4) {
          const exitTime = new Date(new Date(entryTime).getTime() + rndInt(30, 180) * 60000).toISOString()
          scans.push({ visitor_id: v.visitor_id, scan_type: 'EXIT', checkpoint: rnd(CHECKPOINTS), scanned_at: exitTime })
        }

        // 30% visited multiple zones
        if (Math.random() > 0.7) {
          const secondEntry = new Date(new Date(entryTime).getTime() + rndInt(10, 60) * 60000).toISOString()
          scans.push({ visitor_id: v.visitor_id, scan_type: 'ENTRY', checkpoint: rnd(CHECKPOINTS), scanned_at: secondEntry })
        }
      }
      for (let i = 0; i < scans.length; i += 20) {
        await supabase.from('scan_logs').insert(scans.slice(i, i + 20))
      }
      addLog(`✅ ${scans.length} scan records created`, 'success')

      // ── 3. Create crowd counts ────────────────────────────────────────────
      addLog('📊 Creating zone crowd count data...')
      const zones  = ['Main Ghat','Zone A','Zone B','Zone C','Parking','Food Court']
      const caps   = { 'Main Ghat':500, 'Zone A':300, 'Zone B':300, 'Zone C':400, 'Parking':200, 'Food Court':150 }
      const crowdCounts = []
      for (const zone of zones) {
        const capacity = caps[zone]
        // Create 8 hourly counts for today
        for (let h = 0; h < 8; h++) {
          const count = rndInt(Math.floor(capacity*0.2), Math.floor(capacity*0.95))
          const pct   = count / capacity
          const status = pct >= 0.9 ? 'critical' : pct >= 0.7 ? 'warning' : 'normal'
          const recorded_at = new Date(Date.now() - (7 - h) * 3600000).toISOString()
          crowdCounts.push({ zone, count, capacity, status, source:'ai', recorded_at })
        }
      }
      await supabase.from('crowd_counts').insert(crowdCounts)
      addLog(`✅ ${crowdCounts.length} crowd count records created`, 'success')

      // ── 4. Create emergencies ─────────────────────────────────────────────
      addLog('🚨 Creating sample emergencies...')
      const emergencies = [
        { emergency_id:'EMG-2026-0001', emergency_type:'medical', description:'Elderly pilgrim collapsed near Main Ghat steps. Breathing shallow.', location_name:'Main Ghat', priority:'critical', status:'resolved', assigned_team:'Medical Unit 1', reported_by:'Officer Sharma', reported_at: new Date(Date.now()-3*3600000).toISOString(), resolved_at: new Date(Date.now()-2.5*3600000).toISOString() },
        { emergency_id:'EMG-2026-0002', emergency_type:'crowd',   description:'Crowd congestion at Gate 1. Pilgrims unable to move. Risk of stampede.', location_name:'Gate 1 – Main Entrance', priority:'high', status:'resolved', assigned_team:'Team Alpha', reported_by:'Inspector Patel', reported_at: new Date(Date.now()-5*3600000).toISOString(), resolved_at: new Date(Date.now()-4*3600000).toISOString() },
        { emergency_id:'EMG-2026-0003', emergency_type:'missing', description:'Child (age 7, red shirt) separated from family near food court.', location_name:'Food Court', priority:'high', status:'responding', assigned_team:'Team Beta', reported_by:'Family Member', reported_at: new Date(Date.now()-1*3600000).toISOString() },
        { emergency_id:'EMG-2026-0004', emergency_type:'medical', description:'Dehydration case. Pilgrim needs IV fluids and rest.', location_name:'Zone B', priority:'medium', status:'reported', assigned_team:'Medical Unit 2', reported_by:'Volunteer Ravi', reported_at: new Date(Date.now()-0.5*3600000).toISOString() },
      ]
      await supabase.from('emergencies').insert(emergencies)
      addLog(`✅ ${emergencies.length} emergencies created`, 'success')

      // ── 5. Create missing persons ─────────────────────────────────────────
      addLog('🔍 Creating missing person reports...')
      const missing = [
        { report_id:'MP-2026-0001', person_name:'Suresh Kumar', age:72, gender:'Male', description:'Wearing white dhoti-kurta, grey hair, hearing aid. Last seen near Ghats.', visitor_id:'SIMHASTHA-00003', family_id:'SIMHASTHA-00001', last_seen_checkpoint:'Main Ghat', reported_by:'Ramesh Kumar +91-9876543210', status:'found' },
        { report_id:'MP-2026-0002', person_name:'Kamla Devi', age:65, gender:'Female', description:'Orange saree, vermillion bindi, silver anklets. Cannot speak Hindi clearly.', visitor_id:null, family_id:null, last_seen_checkpoint:'Gate 2 – East', reported_by:'Son – Vinod +91-9123456789', status:'missing' },
        { report_id:'MP-2026-0003', person_name:'Ravi (child)', age:7, gender:'Male', description:'Red shirt, blue shorts. Speaks Gujarati. Name tag: Ravi Patel from Ahmedabad.', visitor_id:null, family_id:null, last_seen_checkpoint:'Food Court', reported_by:'Parent – Meena Patel', status:'investigating' },
      ]
      await supabase.from('missing_persons').insert(missing)
      addLog(`✅ ${missing.length} missing person reports created`, 'success')

      addLog('', 'divider')
      addLog('🎉 Demo data seeded successfully! Open the Dashboard to see live stats.', 'success')
      toast.success('🎉 Demo data seeded! Check the Dashboard.')
      setDone(true)
    } catch(err) {
      addLog('❌ Error: ' + err.message, 'error')
      toast.error('Seeding failed: ' + err.message)
    }
    setRunning(false)
  }

  const logColor = (type) => ({ success:'#22c55e', error:'#ef4444', divider:'#1e3460', info:'#94a3b8' }[type] || '#94a3b8')

  return (
    <div style={{ color:'#f0f4ff' }}>
      <h1 style={{ fontSize:'20px', fontWeight:800, marginBottom:'6px' }}>🌱 Demo Data Seeder</h1>
      <p style={{ fontSize:'12px', color:'#4a6080', marginBottom:'24px' }}>
        Populate the database with realistic demo data for college presentation. All data is clearly labelled as DEMO.
      </p>

      {/* Warning */}
      <div style={{ background:'rgba(234,179,8,0.08)', border:'1px solid rgba(234,179,8,0.25)', borderRadius:'10px', padding:'14px 16px', marginBottom:'24px', fontSize:'12px', color:'#eab308' }}>
        ⚠️ <strong>For Demo Purposes Only.</strong> This creates fake data to demonstrate the system features. In a real deployment, all data would come from actual registrations and scans.
      </div>

      {/* Action Buttons */}
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'16px', marginBottom:'24px' }}>
        
        <div style={{ background:'#1a2a52', border:'2px solid #22c55e', borderRadius:'12px', padding:'24px' }}>
          <div style={{ fontSize:'32px', marginBottom:'12px' }}>🌱</div>
          <div style={{ fontSize:'14px', fontWeight:700, marginBottom:'8px' }}>Seed Demo Data</div>
          <div style={{ fontSize:'12px', color:'#94a3b8', marginBottom:'16px', lineHeight:1.6 }}>
            Creates:<br/>
            • 25 registered visitors with QR codes<br/>
            • 40+ scan logs (entries &amp; exits)<br/>
            • Zone crowd counts for all 6 zones<br/>
            • 4 emergency incidents (mix of statuses)<br/>
            • 3 missing person reports
          </div>
          <button
            className="btn-primary"
            onClick={seedDemo}
            disabled={running}
            style={{ width:'100%', background:'#22c55e', color:'#000', fontWeight:700 }}
          >
            {running ? '⏳ Seeding...' : '🌱 Seed Demo Data'}
          </button>
        </div>

        <div style={{ background:'#1a2a52', border:'2px solid #ef4444', borderRadius:'12px', padding:'24px' }}>
          <div style={{ fontSize:'32px', marginBottom:'12px' }}>🗑️</div>
          <div style={{ fontSize:'14px', fontWeight:700, marginBottom:'8px' }}>Clear All Data</div>
          <div style={{ fontSize:'12px', color:'#94a3b8', marginBottom:'16px', lineHeight:1.6 }}>
            Deletes:<br/>
            • All registered visitors<br/>
            • All scan logs<br/>
            • All emergencies<br/>
            • All missing person reports<br/>
            • All crowd count data
          </div>
          <button
            onClick={clearAll}
            disabled={running}
            style={{ width:'100%', padding:'11px', background:'rgba(239,68,68,0.15)', border:'2px solid #ef4444', borderRadius:'8px', color:'#ef4444', fontWeight:700, cursor:'pointer', fontSize:'13px' }}
          >
            🗑️ Clear All Data
          </button>
        </div>
      </div>

      {/* Log output */}
      {log.length > 0 && (
        <div style={{ background:'#0a1628', border:'1px solid #1e3460', borderRadius:'12px', padding:'16px' }}>
          <div style={{ fontSize:'13px', fontWeight:700, marginBottom:'12px' }}>📋 Operation Log</div>
          <div style={{ fontFamily:'monospace', fontSize:'12px', maxHeight:'300px', overflowY:'auto' }}>
            {log.map((entry, i) => (
              entry.type === 'divider'
                ? <div key={i} style={{ borderTop:'1px solid #1e3460', margin:'8px 0' }} />
                : <div key={i} style={{ color: logColor(entry.type), marginBottom:'4px', display:'flex', gap:'10px' }}>
                    <span style={{ color:'#4a6080', flexShrink:0 }}>{entry.t}</span>
                    <span>{entry.msg}</span>
                  </div>
            ))}
          </div>

          {done && (
            <div style={{ marginTop:'16px', display:'flex', gap:'10px' }}>
              <a href="/dashboard" style={{ flex:1, padding:'10px', background:'#FF9933', color:'#000', border:'none', borderRadius:'8px', fontWeight:700, cursor:'pointer', fontSize:'13px', textDecoration:'none', textAlign:'center', display:'block' }}>
                📊 Open Dashboard →
              </a>
            </div>
          )}
        </div>
      )}

      {/* Instructions */}
      <div style={{ background:'rgba(59,130,246,0.08)', border:'1px solid rgba(59,130,246,0.2)', borderRadius:'10px', padding:'14px 16px', marginTop:'20px', fontSize:'12px', color:'#94a3b8', lineHeight:1.7 }}>
        <div style={{ fontWeight:700, color:'#f0f4ff', marginBottom:'6px' }}>📖 Demo Presentation Flow</div>
        <ol style={{ paddingLeft:'16px', margin:0 }}>
          <li>Click <strong style={{color:'#22c55e'}}>Seed Demo Data</strong> above to populate the database</li>
          <li>Go to <strong style={{color:'#FF9933'}}>Dashboard</strong> → see 25 registered visitors, entries/exits, zone bars</li>
          <li>Go to <strong style={{color:'#FF9933'}}>Visitor Registration</strong> → register a real visitor live during demo</li>
          <li>Go to <strong style={{color:'#FF9933'}}>QR Scanner</strong> → type the new visitor ID to record their entry</li>
          <li>Go to <strong style={{color:'#FF9933'}}>AI Crowd</strong> → load model, start camera, show people detection</li>
          <li>Go to <strong style={{color:'#FF9933'}}>Lost & Found</strong> → show 3 missing person reports with statuses</li>
          <li>Go to <strong style={{color:'#FF9933'}}>Emergency</strong> → submit a live emergency during demo</li>
          <li>Go to <strong style={{color:'#FF9933'}}>Ambulance</strong> → enable Driver Mode, start GPS tracking on map</li>
        </ol>
      </div>
    </div>
  )
}
