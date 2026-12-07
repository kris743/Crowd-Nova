import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { supabase } from '../lib/supabase'

const pageTitles = {
  '/dashboard':    { title: 'Command Centre Dashboard', icon: '📊' },
  '/visitors':     { title: 'Visitor Registration',      icon: '👤' },
  '/scanner':      { title: 'QR Code Scanner',           icon: '📷' },
  '/crowd-ai':     { title: 'AI Crowd Monitoring',       icon: '🤖' },
  '/lost-found':   { title: 'Lost & Found',              icon: '🔍' },
  '/emergency':    { title: 'Emergency Management',      icon: '🚨' },
  '/ambulance':    { title: 'Ambulance Tracking',        icon: '🚑' },
  '/demo-seeder':  { title: 'Demo Data Seeder',          icon: '🌱' },
}

export default function Navbar() {
  const location = useLocation()
  const page = pageTitles[location.pathname] || { title: 'SIMHASTHA SMART', icon: '🏛️' }
  const [time, setTime] = useState(new Date())
  const [dbOk, setDbOk]  = useState(null)
  const [visitorCount, setVisitorCount] = useState(null)

  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000)
    return () => clearInterval(t)
  }, [])

  useEffect(() => {
    // Check Supabase connection
    supabase.from('visitors').select('*', { count: 'exact', head: true })
      .then(({ count, error }) => {
        setDbOk(!error)
        if (!error) setVisitorCount(count || 0)
      })
  }, [location.pathname])

  return (
    <header style={{
      background: '#0a1628',
      borderBottom: '1px solid #1e3460',
      padding: '0 24px',
      height: '60px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      flexShrink: 0,
    }}>
      {/* Left: Page title */}
      <div style={{ display:'flex', alignItems:'center', gap:'10px' }}>
        <span style={{ fontSize:'20px' }}>{page.icon}</span>
        <div>
          <div style={{ fontWeight:700, fontSize:'14px', color:'#f0f4ff' }}>{page.title}</div>
          <div style={{ fontSize:'10px', color:'#4a6080' }}>SIMHASTHA SMART SYSTEM</div>
        </div>
      </div>

      {/* Right: Status bar */}
      <div style={{ display:'flex', alignItems:'center', gap:'16px' }}>

        {/* Visitor count */}
        {visitorCount !== null && (
          <div style={{ fontSize:'11px', color:'#94a3b8', display:'flex', alignItems:'center', gap:'5px' }}>
            <span>👥</span>
            <span style={{ color:'#FF9933', fontWeight:700 }}>{visitorCount.toLocaleString()}</span>
            <span>registered</span>
          </div>
        )}

        {/* Supabase connection */}
        <div style={{ display:'flex', alignItems:'center', gap:'5px' }}>
          <div style={{
            width:'7px', height:'7px', borderRadius:'50%',
            background: dbOk === null ? '#eab308' : dbOk ? '#22c55e' : '#ef4444',
          }} />
          <span style={{ fontSize:'11px', color: dbOk ? '#22c55e' : '#ef4444' }}>
            {dbOk === null ? 'Connecting...' : dbOk ? 'Supabase Connected' : 'DB Offline'}
          </span>
        </div>

        <div style={{ width:'1px', height:'24px', background:'#1e3460' }} />

        {/* Clock */}
        <div style={{ textAlign:'right' }}>
          <div style={{ fontSize:'13px', fontWeight:600, color:'#f0f4ff', fontVariantNumeric:'tabular-nums' }}>
            {time.toLocaleTimeString('en-IN', { hour:'2-digit', minute:'2-digit', second:'2-digit' })}
          </div>
          <div style={{ fontSize:'10px', color:'#4a6080' }}>
            {time.toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric' })}
          </div>
        </div>

        {/* Admin badge */}
        <div style={{
          background:'rgba(255,153,51,0.15)',
          border:'1px solid rgba(255,153,51,0.3)',
          borderRadius:'20px',
          padding:'4px 12px',
          fontSize:'11px',
          fontWeight:600,
          color:'#FF9933',
        }}>
          👮 ADMIN
        </div>
      </div>
    </header>
  )
}
