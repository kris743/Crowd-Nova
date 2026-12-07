import { useEffect, useState, useCallback } from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line, CartesianGrid, Area, AreaChart } from 'recharts'
import { supabase } from '../lib/supabase'

export default function Dashboard() {
  const [stats, setStats]   = useState({ total: 0, entries: 0, exits: 0, missing: 0, emergencies: 0 })
  const [zones, setZones]   = useState([])
  const [alerts, setAlerts] = useState([])
  const [recent, setRecent] = useState([])
  const [hourly, setHourly] = useState([])
  const [loading, setLoading] = useState(true)
  const [time, setTime] = useState(new Date())
  const [lastUpdated, setLastUpdated] = useState(null)

  // Live clock
  useEffect(() => { const t = setInterval(() => setTime(new Date()), 1000); return () => clearInterval(t) }, [])

  const fetchAll = useCallback(async () => {
    const today = new Date(); today.setHours(0,0,0,0)
    const todayISO = today.toISOString()

    const [
      { count: total },
      { count: entries },
      { count: exits },
      { count: missing },
      { count: activeEmg },
      { data: zonesData },
      { data: recentScans },
      { data: emergencies },
      { data: hourlyScanData },
    ] = await Promise.all([
      supabase.from('visitors').select('*', { count: 'exact', head: true }),
      supabase.from('scan_logs').select('*', { count: 'exact', head: true }).eq('scan_type','ENTRY').gte('scanned_at', todayISO),
      supabase.from('scan_logs').select('*', { count: 'exact', head: true }).eq('scan_type','EXIT').gte('scanned_at', todayISO),
      supabase.from('missing_persons').select('*', { count: 'exact', head: true }).eq('status','missing'),
      supabase.from('emergencies').select('*', { count: 'exact', head: true }).neq('status','resolved'),
      supabase.from('crowd_counts').select('*').order('recorded_at', { ascending: false }).limit(20),
      supabase.from('scan_logs').select('*, visitors(full_name,city)').order('scanned_at', { ascending: false }).limit(8),
      supabase.from('emergencies').select('*').neq('status','resolved').order('reported_at', { ascending: false }).limit(5),
      supabase.from('scan_logs').select('scanned_at, scan_type').gte('scanned_at', todayISO).order('scanned_at', { ascending: true }),
    ])

    setStats({ total: total||0, entries: entries||0, exits: exits||0, missing: missing||0, emergencies: activeEmg||0 })

    // Build zone data (deduplicate by zone, keep latest)
    const zoneMap = {}
    ;(zonesData||[]).forEach(z => { if (!zoneMap[z.zone]) zoneMap[z.zone] = z })
    setZones(Object.values(zoneMap))
    setRecent(recentScans || [])
    setAlerts(emergencies || [])

    // Build hourly chart data
    const hours = {}
    for (let h = 6; h <= 22; h++) {
      hours[h] = { hour: `${h}:00`, entries: 0, exits: 0 }
    }
    ;(hourlyScanData || []).forEach(scan => {
      const h = new Date(scan.scanned_at).getHours()
      if (hours[h]) {
        if (scan.scan_type === 'ENTRY') hours[h].entries++
        else hours[h].exits++
      }
    })
    setHourly(Object.values(hours))

    setLoading(false)
    setLastUpdated(new Date())
  }, [])

  useEffect(() => { fetchAll(); const t = setInterval(fetchAll, 15000); return () => clearInterval(t) }, [fetchAll])

  const current = Math.max(0, stats.entries - stats.exits)

  const statCards = [
    { label: 'Total Registered',    value: stats.total,       icon: '👥', color: '#3b82f6' },
    { label: "Today's Entries",     value: stats.entries,     icon: '🚪', color: '#22c55e' },
    { label: "Today's Exits",       value: stats.exits,       icon: '🏃', color: '#FF9933' },
    { label: 'Est. Current Crowd',  value: current,           icon: '📍', color: '#a855f7' },
    { label: 'Missing Persons',     value: stats.missing,     icon: '🔍', color: '#ef4444' },
    { label: 'Active Emergencies',  value: stats.emergencies, icon: '🚨', color: '#ef4444' },
  ]

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div style={{ background:'#1a2a52', border:'1px solid #1e3460', borderRadius:'8px', padding:'10px 14px', fontSize:'12px' }}>
          <div style={{ color:'#94a3b8', marginBottom:'4px' }}>{label}</div>
          {payload.map((p, i) => (
            <div key={i} style={{ color: p.color, fontWeight:600 }}>{p.name}: {p.value}</div>
          ))}
        </div>
      )
    }
    return null
  }

  return (
    <div style={{ color: '#f0f4ff' }}>
      {/* Header */}
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'20px' }}>
        <div>
          <h1 style={{ fontSize:'20px', fontWeight:800 }}>📊 Command Centre Dashboard</h1>
          <p style={{ fontSize:'12px', color:'#4a6080', marginTop:'2px' }}>
            Live data from Supabase · Auto-refreshes every 15s
            {lastUpdated && <span> · Updated {lastUpdated.toLocaleTimeString('en-IN')}</span>}
          </p>
        </div>
        <div style={{ textAlign:'right' }}>
          <div style={{ fontSize:'22px', fontWeight:700, color:'#FF9933', fontVariantNumeric:'tabular-nums' }}>
            {time.toLocaleTimeString('en-IN')}
          </div>
          <div style={{ display:'flex', alignItems:'center', gap:'6px', justifyContent:'flex-end', marginTop:'2px' }}>
            <div style={{ width:'7px', height:'7px', background: loading ? '#eab308' : '#22c55e', borderRadius:'50%' }} />
            <span style={{ fontSize:'11px', color: loading ? '#eab308' : '#22c55e', fontWeight:600 }}>
              {loading ? 'LOADING...' : 'LIVE · SUPABASE'}
            </span>
          </div>
        </div>
      </div>

      {/* Stat Cards */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill, minmax(185px,1fr))', gap:'12px', marginBottom:'20px' }}>
        {statCards.map(c => (
          <div key={c.label} style={{ background:'#1a2a52', border:'1px solid #1e3460', borderLeft:`4px solid ${c.color}`, borderRadius:'12px', padding:'16px 18px' }}>
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start' }}>
              <div>
                <div style={{ fontSize:'10px', color:'#94a3b8', fontWeight:600, textTransform:'uppercase', letterSpacing:'0.05em' }}>{c.label}</div>
                <div style={{ fontSize:'28px', fontWeight:800, color:c.color, marginTop:'4px', lineHeight:1 }}>
                  {loading ? '—' : c.value.toLocaleString()}
                </div>
              </div>
              <span style={{ fontSize:'24px' }}>{c.icon}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Hourly Flow Chart */}
      <div style={{ background:'#1a2a52', border:'1px solid #1e3460', borderRadius:'12px', padding:'18px', marginBottom:'16px' }}>
        <div style={{ fontSize:'13px', fontWeight:700, marginBottom:'4px' }}>📈 Hourly Visitor Flow (Today)</div>
        <div style={{ fontSize:'11px', color:'#4a6080', marginBottom:'14px' }}>Entry and exit scans per hour</div>
        {hourly.every(h => h.entries === 0 && h.exits === 0) ? (
          <div style={{ textAlign:'center', color:'#4a6080', padding:'30px 0', fontSize:'13px' }}>
            No scan activity yet today.<br/>
            <span style={{ fontSize:'11px' }}>Register visitors and scan QR codes — the chart will appear here.</span>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={hourly} margin={{ top:5, right:10, left:-20, bottom:0 }}>
              <defs>
                <linearGradient id="gEntry" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#22c55e" stopOpacity={0}/>
                </linearGradient>
                <linearGradient id="gExit" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid stroke="#1e3460" strokeDasharray="3 3" />
              <XAxis dataKey="hour" tick={{ fill:'#4a6080', fontSize:10 }} />
              <YAxis tick={{ fill:'#4a6080', fontSize:10 }} allowDecimals={false} />
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey="entries" name="Entries" stroke="#22c55e" fill="url(#gEntry)" strokeWidth={2} dot={false} />
              <Area type="monotone" dataKey="exits"   name="Exits"   stroke="#ef4444" fill="url(#gExit)"  strokeWidth={2} dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Charts Row */}
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'16px', marginBottom:'16px' }}>
        {/* Zone Capacity Bars */}
        <div style={{ background:'#1a2a52', border:'1px solid #1e3460', borderRadius:'12px', padding:'18px' }}>
          <div style={{ fontSize:'13px', fontWeight:700, marginBottom:'14px' }}>🗺️ Zone Crowd Monitor</div>
          {zones.length === 0 ? (
            <div style={{ color:'#4a6080', fontSize:'13px', textAlign:'center', padding:'30px 0' }}>
              No crowd data yet.<br/>
              <span style={{ fontSize:'11px' }}>Use AI Crowd page to count people and save to dashboard.</span>
            </div>
          ) : (
            zones.map(z => {
              const pct = Math.round((z.count / z.capacity) * 100)
              const color = pct >= 90 ? '#ef4444' : pct >= 70 ? '#eab308' : '#22c55e'
              return (
                <div key={z.zone} style={{ marginBottom:'10px' }}>
                  <div style={{ display:'flex', justifyContent:'space-between', marginBottom:'4px', fontSize:'12px' }}>
                    <span style={{ color:'#c8d8f0' }}>{z.zone}</span>
                    <span style={{ color, fontWeight:700 }}>{z.count}/{z.capacity} ({pct}%)</span>
                  </div>
                  <div style={{ background:'#0f1b35', borderRadius:'999px', height:'7px' }}>
                    <div style={{ width:`${Math.min(pct,100)}%`, height:'100%', background:color, borderRadius:'999px', transition:'width 0.5s' }} />
                  </div>
                </div>
              )
            })
          )}
        </div>

        {/* Active Emergencies */}
        <div style={{ background:'#1a2a52', border:'1px solid #1e3460', borderRadius:'12px', padding:'18px' }}>
          <div style={{ fontSize:'13px', fontWeight:700, marginBottom:'14px' }}>🚨 Active Emergencies</div>
          {alerts.length === 0 ? (
            <div style={{ color:'#22c55e', fontSize:'13px', textAlign:'center', padding:'30px 0' }}>
              ✅ No active emergencies
            </div>
          ) : (
            alerts.map(e => {
              const priorityColor = e.priority === 'critical' ? '#ef4444' : e.priority === 'high' ? '#f97316' : '#eab308'
              return (
                <div key={e.id} style={{ background:'rgba(239,68,68,0.08)', border:'1px solid rgba(239,68,68,0.2)', borderRadius:'8px', padding:'10px 12px', marginBottom:'8px' }}>
                  <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                    <span style={{ fontSize:'12px', fontWeight:600, color:'#f0f4ff' }}>
                      {e.emergency_type?.toUpperCase()} — {e.location_name}
                    </span>
                    <span style={{ fontSize:'10px', fontWeight:700, color: priorityColor, background:`${priorityColor}22`, padding:'2px 7px', borderRadius:'999px' }}>
                      {e.priority?.toUpperCase()}
                    </span>
                  </div>
                  <div style={{ fontSize:'11px', color:'#94a3b8', marginTop:'4px' }}>{e.description}</div>
                </div>
              )
            })
          )}
        </div>
      </div>

      {/* Recent Activity Table */}
      <div style={{ background:'#1a2a52', border:'1px solid #1e3460', borderRadius:'12px', padding:'18px' }}>
        <div style={{ fontSize:'13px', fontWeight:700, marginBottom:'14px' }}>📋 Recent Scan Activity</div>
        {recent.length === 0 ? (
          <div style={{ color:'#4a6080', fontSize:'13px', textAlign:'center', padding:'20px 0' }}>
            No scans yet. Register a visitor and scan their QR code to see activity here.
          </div>
        ) : (
          <table style={{ width:'100%', borderCollapse:'collapse' }}>
            <thead>
              <tr style={{ background:'#0f1b35' }}>
                {['Visitor ID','Name','Type','Checkpoint','Time'].map(h => (
                  <th key={h} style={{ padding:'8px 12px', fontSize:'11px', color:'#94a3b8', fontWeight:600, textTransform:'uppercase', textAlign:'left', borderBottom:'1px solid #1e3460' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {recent.map(s => (
                <tr key={s.id} style={{ borderBottom:'1px solid rgba(30,52,96,0.4)' }}>
                  <td style={{ padding:'10px 12px', fontSize:'12px', color:'#FF9933', fontWeight:600 }}>{s.visitor_id}</td>
                  <td style={{ padding:'10px 12px', fontSize:'12px', color:'#f0f4ff' }}>{s.visitors?.full_name || '—'}</td>
                  <td style={{ padding:'10px 12px' }}>
                    <span style={{ background: s.scan_type==='ENTRY' ? 'rgba(34,197,94,0.15)' : 'rgba(239,68,68,0.15)', color: s.scan_type==='ENTRY' ? '#22c55e' : '#ef4444', padding:'2px 8px', borderRadius:'999px', fontSize:'11px', fontWeight:700 }}>
                      {s.scan_type}
                    </span>
                  </td>
                  <td style={{ padding:'10px 12px', fontSize:'12px', color:'#94a3b8' }}>{s.checkpoint}</td>
                  <td style={{ padding:'10px 12px', fontSize:'11px', color:'#4a6080' }}>{new Date(s.scanned_at).toLocaleTimeString('en-IN')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
