// AdminDashboard.jsx – Ultra-Attractive Mission Control Command Center for Simhastha 2028
import { useEffect, useState, useCallback, useRef } from 'react'
import {
  XAxis, YAxis, Tooltip, ResponsiveContainer,
  Area, AreaChart, CartesianGrid
} from 'recharts'
import { supabase } from '../../lib/supabase'
import { motion } from 'framer-motion'
import { useTheme } from '../../contexts/ThemeContext'
import { useLanguage } from '../../contexts/LanguageContext'
import {
  Users, ArrowRight, ArrowLeft, AlertTriangle, Search, RefreshCw,
  TrendingUp, Activity, CheckCircle2, MapPin, Clock, ShieldAlert,
  Radio, Sparkles, ChevronRight, Layers, ArrowUpRight, Brain, X, Check, Shield
} from 'lucide-react'

export default function AdminDashboard() {
  const { tokens: t, isLight } = useTheme()
  const { t: tr, isHindi, formatNumber } = useLanguage()
  const [stats, setStats] = useState({ total: 0, entries: 0, exits: 0, missing: 0, emergencies: 0, ambulances: 0 })
  const [zones, setZones] = useState([])
  const [alerts, setAlerts] = useState([])
  const [recent, setRecent] = useState([])
  const [hourly, setHourly] = useState([])
  const [cameras, setCameras] = useState([])
  const [loading, setLoading] = useState(true)
  const [lastUpdated, setLastUpdated] = useState(null)
  const [currentTime, setCurrentTime] = useState(new Date())

  // Monitoring Mode: 'OFFLINE' | 'DEMO' | 'LIVE'
  const [demoModeActive, setDemoModeActive] = useState(false)
  const [dismissedAlerts, setDismissedAlerts] = useState({})
  const [showCriticalModal, setShowCriticalModal] = useState(false)
  const [aiAlerts, setAiAlerts] = useState([])
  const [liveStreams, setLiveStreams] = useState([])
  const [pyServiceOnline, setPyServiceOnline] = useState(false)
  const seenCriticalAlertIdsRef = useRef(new Set())

  const totalCamerasCount = cameras.length || 6
  const activeStreamIds = new Set([
    ...cameras.filter(c => c.status === 'online').map(c => c.camera_id),
    ...liveStreams.map(s => s.camera_id)
  ])
  const connectedCamerasCount = activeStreamIds.size
  const totalLiveDetected = liveStreams.reduce((sum, s) => sum + (s.detected_count || 0), 0)
  const verifiedLiveAlerts = aiAlerts.filter(a => !a.isDemo && a.source_mode !== 'DEMO')
  const monitoringMode = demoModeActive ? 'DEMO' : (connectedCamerasCount > 0 ? 'LIVE' : 'OFFLINE')

  useEffect(() => {
    const timeInterval = setInterval(() => setCurrentTime(new Date()), 1000)
    return () => clearInterval(timeInterval)
  }, [])

  const fetchAll = useCallback(async () => {
    const today = new Date(); today.setHours(0,0,0,0)
    const todayISO = today.toISOString()
    const [
      { count: total },
      { count: entries },
      { count: exits },
      { count: missing },
      { count: activeEmg },
      { count: ambulances },
      { data: zonesData },
      { data: recentScans },
      { data: emergencies },
      { data: hourlyScanData },
      { data: cameraRows },
    ] = await Promise.all([
      supabase.from('visitors').select('*', { count: 'exact', head: true }).eq('is_active', true),
      supabase.from('scan_logs').select('*', { count: 'exact', head: true }).eq('scan_type','ENTRY').gte('scanned_at', todayISO),
      supabase.from('scan_logs').select('*', { count: 'exact', head: true }).eq('scan_type','EXIT').gte('scanned_at', todayISO),
      supabase.from('missing_persons').select('*', { count: 'exact', head: true }).eq('status','missing'),
      supabase.from('emergencies').select('*', { count: 'exact', head: true }).neq('status','resolved'),
      supabase.from('ambulances').select('*', { count: 'exact', head: true }),
      supabase.from('crowd_counts').select('*').order('recorded_at', { ascending: false }).limit(20),
      supabase.from('scan_logs').select('*, visitors(full_name,city,status)').order('scanned_at', { ascending: false }).limit(8),
      supabase.from('emergencies').select('*').neq('status','resolved').order('reported_at', { ascending: false }).limit(5),
      supabase.from('scan_logs').select('scanned_at, scan_type').gte('scanned_at', todayISO).order('scanned_at', { ascending: true }),
      supabase.from('cameras').select('*').order('name'),
    ])

    setStats({
      total: total || 0,
      entries: entries || 0,
      exits: exits || 0,
      missing: missing || 0,
      emergencies: activeEmg || 0,
      ambulances: ambulances || 0
    })

    const zoneMap = {}
    ;(zonesData || []).forEach(z => { if (!zoneMap[z.zone]) zoneMap[z.zone] = z })
    setZones(Object.values(zoneMap))
    setRecent(recentScans || [])
    setAlerts(emergencies || [])
    setCameras(cameraRows || [])

    const hours = {}
    for (let h = 6; h <= 22; h++) hours[h] = { hour: `${h}:00`, entries: 0, exits: 0 }
    ;(hourlyScanData || []).forEach(scan => {
      const h = new Date(scan.scanned_at).getHours()
      if (hours[h]) {
        if (scan.scan_type === 'ENTRY') hours[h].entries++
        else hours[h].exits++
      }
    })
    setHourly(Object.values(hours))

    // Fetch live alert state machine & active camera streams
    try {
      const liveRes = await fetch('http://localhost:8000/crowd-alerts/live-status')
      if (liveRes.ok) {
        const liveData = await liveRes.json()
        setLiveStreams(liveData.activeCameras || [])
        if (liveData.alerts && liveData.alerts.length > 0) {
          setAiAlerts(liveData.alerts)
        }
      }
    } catch {}

    // Check Python YOLO11 Service Health (:8001)
    try {
      const pyRes = await fetch('http://localhost:8001/', { signal: AbortSignal.timeout(2000) })
      setPyServiceOnline(pyRes.ok)
    } catch {
      setPyServiceOnline(false)
    }

    setLoading(false)
    setLastUpdated(new Date())
  }, [])

  const fetchLiveStatus = useCallback(async () => {
    try {
      const liveRes = await fetch('http://localhost:8000/crowd-alerts/live-status')
      if (liveRes.ok) {
        const liveData = await liveRes.json()
        setLiveStreams(liveData.activeCameras || [])
        if (!demoModeActive) {
          const incoming = liveData.alerts || []
          setAiAlerts(incoming)
          const hasNewCritical = incoming.some(
            a => a.severity === 'CRITICAL' && !a.acknowledged && !seenCriticalAlertIdsRef.current.has(a.id)
          )
          if (hasNewCritical) {
            incoming.forEach(a => {
              if (a.severity === 'CRITICAL') seenCriticalAlertIdsRef.current.add(a.id)
            })
            setShowCriticalModal(true)
          }
        }
        setLastUpdated(new Date())
      }
    } catch {}
    try {
      const pyRes = await fetch('http://localhost:8001/', { signal: AbortSignal.timeout(1500) })
      setPyServiceOnline(pyRes.ok)
    } catch {
      setPyServiceOnline(false)
    }
  }, [demoModeActive])

  useEffect(() => {
    fetchAll()
    const pollInterval = setInterval(fetchAll, 10000)
    const liveInterval = setInterval(fetchLiveStatus, 3000)
    return () => {
      clearInterval(pollInterval)
      clearInterval(liveInterval)
    }
  }, [fetchAll, fetchLiveStatus])

  const currentInside = Math.max(0, stats.entries - stats.exits)

  // Executive Metric Cards Configuration
  const statCards = [
    {
      label: 'Registered Visitors',
      value: stats.total,
      badge: 'Verified Passes',
      icon: Users,
      accent: '#F97316',
      bgGlow: isLight ? 'rgba(249,115,22,0.1)' : 'rgba(249,115,22,0.14)',
      borderAccent: isLight ? 'rgba(249,115,22,0.3)' : 'rgba(249,115,22,0.25)',
    },
    {
      label: 'Current In Mela',
      value: currentInside,
      badge: 'Active Onsite',
      icon: TrendingUp,
      accent: '#10B981',
      bgGlow: isLight ? 'rgba(16,185,129,0.1)' : 'rgba(16,185,129,0.14)',
      borderAccent: isLight ? 'rgba(16,185,129,0.3)' : 'rgba(16,185,129,0.25)',
    },
    {
      label: "Today's Inflow",
      value: stats.entries,
      badge: 'Gate Ingress',
      icon: ArrowRight,
      accent: '#06B6D4',
      bgGlow: isLight ? 'rgba(6,182,212,0.1)' : 'rgba(6,182,212,0.14)',
      borderAccent: isLight ? 'rgba(6,182,212,0.3)' : 'rgba(6,182,212,0.25)',
    },
    {
      label: "Today's Outflow",
      value: stats.exits,
      badge: 'Gate Egress',
      icon: ArrowLeft,
      accent: '#8B5CF6',
      bgGlow: isLight ? 'rgba(139,92,246,0.1)' : 'rgba(139,92,246,0.14)',
      borderAccent: isLight ? 'rgba(139,92,246,0.3)' : 'rgba(139,92,246,0.25)',
    },
    {
      label: 'Missing Inquiries',
      value: stats.missing,
      badge: 'Search Desk',
      icon: Search,
      accent: '#EAB308',
      bgGlow: isLight ? 'rgba(234,179,8,0.1)' : 'rgba(234,179,8,0.14)',
      borderAccent: isLight ? 'rgba(234,179,8,0.3)' : 'rgba(234,179,8,0.25)',
    },
    {
      label: 'Active SOS Alerts',
      value: stats.emergencies,
      badge: 'Immediate Action',
      icon: AlertTriangle,
      accent: '#EF4444',
      bgGlow: isLight ? 'rgba(239,68,68,0.1)' : 'rgba(239,68,68,0.14)',
      borderAccent: isLight ? 'rgba(239,68,68,0.3)' : 'rgba(239,68,68,0.25)',
    },
  ]

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload?.length) {
      return (
        <div style={{
          background: isLight ? '#FFFFFF' : '#11131A',
          border: `1px solid ${t.border}`,
          borderRadius: '12px',
          padding: '12px',
          boxShadow: '0 10px 25px -5px rgba(0,0,0,0.15)',
          fontSize: '12px'
        }}>
          <div style={{ color: t.textSecondary, fontWeight: 700, marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Clock size={12} className="text-orange-500" /> {label} IST
          </div>
          {payload.map((p, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px', fontWeight: 700, padding: '2px 0' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '6px', color: p.color }}>
                <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: p.color }} />
                {p.name}
              </span>
              <span style={{ color: t.textPrimary, fontFamily: 'monospace' }}>{p.value} scans</span>
            </div>
          ))}
        </div>
      )
    }
    return null
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', maxWidth: '1500px', margin: '0 auto' }}>

      {/* ── Top Executive Hero Banner ── */}
      <div style={{
        position: 'relative',
        overflow: 'hidden',
        borderRadius: '24px',
        background: t.heroBg,
        border: `1px solid ${t.heroBorder}`,
        padding: '28px 32px',
        boxShadow: t.shadow,
        transition: 'all 0.2s ease'
      }}>
        {/* Subtle decorative mesh background glow */}
        <div style={{
          position: 'absolute', top: '-100px', right: '-100px', width: '380px', height: '380px',
          background: 'rgba(249,115,22,0.12)', borderRadius: '50%', filter: 'blur(80px)', pointerEvents: 'none'
        }} />
        <div style={{
          position: 'absolute', bottom: '-80px', left: '-80px', width: '320px', height: '320px',
          background: 'rgba(245,158,11,0.08)', borderRadius: '50%', filter: 'blur(70px)', pointerEvents: 'none'
        }} />

        <div style={{ position: 'relative', zIndex: 10, display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '20px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px', flexWrap: 'wrap' }}>
              <span style={{
                display: 'inline-flex', alignItems: 'center', gap: '6px',
                padding: '4px 12px', borderRadius: '999px',
                fontSize: '11px', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.06em',
                background: 'rgba(249,115,22,0.15)', border: '1px solid rgba(249,115,22,0.3)',
                color: isLight ? '#C2410C' : '#FB923C'
              }}>
                <Radio size={12} className="animate-pulse text-orange-500" /> Simhastha 2028 Mission Control
              </span>
              <span style={{ color: t.textMuted }}>·</span>
              <span style={{
                display: 'inline-flex', alignItems: 'center', gap: '6px',
                padding: '4px 12px', borderRadius: '999px',
                fontSize: '11px', fontWeight: 700,
                background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.25)',
                color: '#10B981'
              }}>
                <CheckCircle2 size={12} /> All Sectors Normal
              </span>
            </div>

            <h1 style={{ fontSize: '26px', fontWeight: 900, color: t.textPrimary, letterSpacing: '-0.02em', margin: 0 }}>
              Intelligent Crowd & Safety Command Center
            </h1>

            <p style={{ color: t.textSecondary, fontSize: '13px', margin: '6px 0 0', maxWidth: '640px', lineHeight: 1.5 }}>
              Live telemetry aggregated from AI CCTV cameras, QR checkpoint gates, and emergency responder dispatches across Mahakal & Ram Ghat sectors.
            </p>
          </div>

          {/* Right Action Block */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            {/* Live Clock Pill */}
            <div style={{
              background: isLight ? '#FFFFFF' : 'rgba(0,0,0,0.3)',
              border: `1px solid ${t.border}`,
              padding: '8px 16px', borderRadius: '14px',
              display: 'flex', alignItems: 'center', gap: '8px',
              fontSize: '12px', fontFamily: 'monospace', fontWeight: 700,
              color: t.textPrimary,
              boxShadow: isLight ? '0 1px 3px rgba(0,0,0,0.05)' : 'none'
            }}>
              <Clock size={14} className="text-orange-500" />
              <span>{currentTime.toLocaleTimeString('en-IN')} IST</span>
            </div>

            {/* Refresh Button */}
            <button
              onClick={fetchAll}
              disabled={loading}
              style={{
                display: 'flex', alignItems: 'center', gap: '8px',
                padding: '9px 18px', borderRadius: '14px',
                background: 'linear-gradient(135deg, #F97316 0%, #EA580C 100%)',
                color: '#FFFFFF', fontWeight: 700, fontSize: '12px',
                border: 'none', cursor: 'pointer',
                boxShadow: '0 4px 14px rgba(249,115,22,0.3)',
                transition: 'all 0.15s ease'
              }}
            >
              <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
              <span>{loading ? 'Refreshing…' : 'Sync Feed'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* ── SYSTEM STATUS SUMMARY (GREEN / YELLOW / RED / GREY) ── */}
      <div style={{
        background: t.card, border: `1px solid ${t.border}`,
        borderRadius: '20px', padding: '20px 24px', boxShadow: t.shadow
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '15px', fontWeight: 900, color: t.textPrimary }}>System Operational Status & Telemetry Summary</span>
              <span style={{
                fontSize: '11px', fontWeight: 800, padding: '3px 10px', borderRadius: '999px',
                color: monitoringMode === 'LIVE' ? '#10B981' : monitoringMode === 'DEMO' ? '#F59E0B' : '#94A3B8',
                background: monitoringMode === 'LIVE' ? 'rgba(16,185,129,0.1)' : monitoringMode === 'DEMO' ? 'rgba(245,158,11,0.1)' : 'rgba(148,163,184,0.1)',
                border: `1px solid ${monitoringMode === 'LIVE' ? 'rgba(16,185,129,0.3)' : monitoringMode === 'DEMO' ? 'rgba(245,158,11,0.3)' : 'rgba(148,163,184,0.3)'}`
              }}>
                ● {monitoringMode} MODE
              </span>
            </div>
            <p style={{ fontSize: '12px', color: t.textSecondary, margin: '2px 0 0' }}>
              Real-time hardware verification, AI pipeline health, and data validation audit
            </p>
          </div>

          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              onClick={() => {
                if (!demoModeActive) {
                  setDemoModeActive(true)
                  setAiAlerts([
                    {
                      id: 'DEMO-ALT-01',
                      location: 'Ram Ghat (Zone A)',
                      camera: 'CAM-RAMGHAT (Simulated Input)',
                      severity: 'CRITICAL',
                      timestamp: 'Simulated Just now',
                      condition: '[DEMO SIMULATION] Ram Ghat occupancy at 92% safe threshold. Inflow exceeds safe outflow.',
                      recommendation: '[DEMO ADVISORY] Divert incoming pilgrims toward Triveni Ghat or Northern Route.',
                      confidence: 'Simulation Test Feed (Ground truth unverified)',
                      isDemo: true,
                      acknowledged: false
                    }
                  ])
                  setShowCriticalModal(true)
                } else {
                  setDemoModeActive(false)
                  setAiAlerts([])
                  setShowCriticalModal(false)
                }
              }}
              style={{
                padding: '6px 14px', borderRadius: '10px', fontSize: '11px', fontWeight: 700,
                background: demoModeActive ? '#F59E0B' : t.cardSubtle,
                color: demoModeActive ? '#FFFFFF' : t.textSecondary,
                border: `1px solid ${demoModeActive ? '#F59E0B' : t.borderSoft}`,
                cursor: 'pointer'
              }}
            >
              {demoModeActive ? 'Disable Demo Simulation' : 'Enable Demo Simulation Mode'}
            </button>
          </div>
        </div>

        {/* 8-Point Status Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
          {/* 1. Camera Connectivity */}
          <div
            onClick={() => window.location.href = '/admin/crowd'}
            style={{
              background: t.cardSubtle, padding: '12px 14px', borderRadius: '12px',
              border: `1px solid ${t.borderSoft}`, cursor: 'pointer', transition: 'all 0.15s ease'
            }}
            onMouseEnter={e => e.currentTarget.style.borderColor = '#F97316'}
            onMouseLeave={e => e.currentTarget.style.borderColor = t.borderSoft}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '11px', color: t.textSecondary, fontWeight: 700 }}>Camera Connectivity</span>
              <span style={{ fontSize: '10px', fontWeight: 800, padding: '2px 6px', borderRadius: '4px', background: connectedCamerasCount > 0 ? 'rgba(16,185,129,0.1)' : 'rgba(148,163,184,0.15)', color: connectedCamerasCount > 0 ? '#10B981' : '#64748B' }}>
                {connectedCamerasCount > 0 ? 'GREEN: LIVE' : 'GREY: OFFLINE'}
              </span>
            </div>
            <div style={{ fontSize: '15px', fontWeight: 800, color: t.textPrimary, margin: '4px 0 2px' }}>
              {connectedCamerasCount} / {totalCamerasCount} Connected
            </div>
            <span style={{ fontSize: '11px', color: connectedCamerasCount > 0 ? '#10B981' : t.textMuted, fontWeight: connectedCamerasCount > 0 ? 700 : 400 }}>
              {liveStreams.length > 0
                ? liveStreams.map(s => `${s.camera_id} (${s.detected_count || 0})`).join(', ')
                : (connectedCamerasCount === 0 ? 'All RTSP streams disconnected' : `${connectedCamerasCount} camera feeds streaming`)}
            </span>
          </div>

          {/* 2. AI Model Status */}
          <div style={{ background: t.cardSubtle, padding: '12px 14px', borderRadius: '12px', border: `1px solid ${t.borderSoft}` }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '11px', color: t.textSecondary, fontWeight: 700 }}>AI Model Status</span>
              <span style={{ fontSize: '10px', fontWeight: 800, padding: '2px 6px', borderRadius: '4px', background: pyServiceOnline ? 'rgba(16,185,129,0.1)' : 'rgba(245,158,11,0.1)', color: pyServiceOnline ? '#10B981' : '#F59E0B' }}>
                {pyServiceOnline ? 'GREEN: YOLO11 ONLINE' : 'YELLOW: BROWSER TF'}
              </span>
            </div>
            <div style={{ fontSize: '14px', fontWeight: 800, color: t.textPrimary, margin: '4px 0 2px' }}>
              {pyServiceOnline ? 'YOLO11 + ByteTrack Ready' : 'COCO-SSD Browser Ready'}
            </div>
            <span style={{ fontSize: '11px', color: pyServiceOnline ? '#10B981' : t.textMuted, fontWeight: pyServiceOnline ? 700 : 400 }}>
              {pyServiceOnline ? 'Python YOLO11 Service: Online (:8001)' : 'Python YOLO11 Service: Offline (:8001)'}
            </span>
          </div>

          {/* 3. Live Inference Status */}
          <div style={{ background: t.cardSubtle, padding: '12px 14px', borderRadius: '12px', border: `1px solid ${t.borderSoft}` }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '11px', color: t.textSecondary, fontWeight: 700 }}>Live Inference</span>
              <span style={{ fontSize: '10px', fontWeight: 800, padding: '2px 6px', borderRadius: '4px', background: connectedCamerasCount > 0 ? 'rgba(16,185,129,0.1)' : 'rgba(148,163,184,0.15)', color: connectedCamerasCount > 0 ? '#10B981' : '#64748B' }}>
                {connectedCamerasCount > 0 ? 'GREEN: ACTIVE' : 'GREY: OFFLINE'}
              </span>
            </div>
            <div style={{ fontSize: '14px', fontWeight: 800, color: t.textPrimary, margin: '4px 0 2px' }}>
              {connectedCamerasCount > 0 ? 'Active Frame Inference' : 'Offline (No Camera Stream)'}
            </div>
            <span style={{ fontSize: '11px', color: connectedCamerasCount > 0 ? '#10B981' : t.textMuted, fontWeight: connectedCamerasCount > 0 ? 700 : 400 }}>
              {connectedCamerasCount > 0 ? `Real-time detection (${totalLiveDetected} detected)` : 'Awaiting video feed'}
            </span>
          </div>

          {/* 4. Active Verified Alerts */}
          <div style={{ background: t.cardSubtle, padding: '12px 14px', borderRadius: '12px', border: `1px solid ${t.borderSoft}` }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '11px', color: t.textSecondary, fontWeight: 700 }}>Verified Live Alerts</span>
              <span style={{ fontSize: '10px', fontWeight: 800, padding: '2px 6px', borderRadius: '4px', background: verifiedLiveAlerts.length > 0 ? 'rgba(239,68,68,0.12)' : connectedCamerasCount > 0 ? 'rgba(16,185,129,0.1)' : 'rgba(148,163,184,0.15)', color: verifiedLiveAlerts.length > 0 ? '#EF4444' : connectedCamerasCount > 0 ? '#10B981' : '#64748B' }}>
                {verifiedLiveAlerts.length > 0 ? `RED: ${verifiedLiveAlerts.length} ACTIVE` : connectedCamerasCount > 0 ? 'GREEN: NORMAL' : 'GREY: ZERO'}
              </span>
            </div>
            <div style={{ fontSize: '15px', fontWeight: 800, color: t.textPrimary, margin: '4px 0 2px' }}>
              {verifiedLiveAlerts.length} Verified Alert{verifiedLiveAlerts.length === 1 ? '' : 's'}
            </div>
            <span style={{ fontSize: '11px', color: t.textMuted }}>
              {verifiedLiveAlerts.length > 0 ? `${verifiedLiveAlerts[0].location} (${verifiedLiveAlerts[0].current_count})` : 'No critical surge from live feeds'}
            </span>
          </div>

          {/* 5. Demo Alerts */}
          <div style={{ background: t.cardSubtle, padding: '12px 14px', borderRadius: '12px', border: `1px solid ${t.borderSoft}` }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '11px', color: t.textSecondary, fontWeight: 700 }}>Demo Alerts</span>
              <span style={{ fontSize: '10px', fontWeight: 800, padding: '2px 6px', borderRadius: '4px', background: demoModeActive ? 'rgba(245,158,11,0.15)' : 'rgba(148,163,184,0.15)', color: demoModeActive ? '#F59E0B' : '#64748B' }}>
                {demoModeActive ? 'YELLOW: DEMO ACTIVE' : 'GREY: INACTIVE'}
              </span>
            </div>
            <div style={{ fontSize: '15px', fontWeight: 800, color: t.textPrimary, margin: '4px 0 2px' }}>
              {demoModeActive ? `${aiAlerts.length} Demo Alert(s)` : '0 Demo Alerts'}
            </div>
            <span style={{ fontSize: '11px', color: t.textMuted }}>
              {demoModeActive ? 'Generated from simulation test' : 'Simulation disabled'}
            </span>
          </div>

          {/* 6. Unverified Alerts */}
          <div style={{ background: t.cardSubtle, padding: '12px 14px', borderRadius: '12px', border: `1px solid ${t.borderSoft}` }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '11px', color: t.textSecondary, fontWeight: 700 }}>Unverified Alerts</span>
              <span style={{ fontSize: '10px', fontWeight: 800, padding: '2px 6px', borderRadius: '4px', background: 'rgba(148,163,184,0.15)', color: '#64748B' }}>
                GREY: ZERO
              </span>
            </div>
            <div style={{ fontSize: '15px', fontWeight: 800, color: t.textPrimary, margin: '4px 0 2px' }}>
              0 Unverified
            </div>
            <span style={{ fontSize: '11px', color: t.textMuted }}>
              No unconfirmed triggers
            </span>
          </div>

          {/* 7. Model Validation Status */}
          <div style={{ background: t.cardSubtle, padding: '12px 14px', borderRadius: '12px', border: `1px solid ${t.borderSoft}` }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '11px', color: t.textSecondary, fontWeight: 700 }}>Model Accuracy</span>
              <span style={{ fontSize: '10px', fontWeight: 800, padding: '2px 6px', borderRadius: '4px', background: 'rgba(148,163,184,0.15)', color: '#64748B' }}>
                GREY: PENDING
              </span>
            </div>
            <div style={{ fontSize: '13px', fontWeight: 800, color: t.textPrimary, margin: '4px 0 2px' }}>
              Accuracy not yet validated
            </div>
            <span style={{ fontSize: '11px', color: t.textMuted }}>
              Requires ground-truth video test
            </span>
          </div>

          {/* 8. Last Data Update */}
          <div style={{ background: t.cardSubtle, padding: '12px 14px', borderRadius: '12px', border: `1px solid ${t.borderSoft}` }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '11px', color: t.textSecondary, fontWeight: 700 }}>Last Telemetry Sync</span>
              <span style={{ fontSize: '10px', fontWeight: 800, padding: '2px 6px', borderRadius: '4px', background: connectedCamerasCount > 0 ? 'rgba(16,185,129,0.1)' : 'rgba(148,163,184,0.15)', color: connectedCamerasCount > 0 ? '#10B981' : '#64748B' }}>
                {connectedCamerasCount > 0 ? 'LIVE SYNC' : 'STANDBY'}
              </span>
            </div>
            <div style={{ fontSize: '13px', fontWeight: 800, color: t.textPrimary, margin: '4px 0 2px' }}>
              {lastUpdated ? lastUpdated.toLocaleTimeString('en-IN') : 'None (Offline)'}
            </div>
            <span style={{ fontSize: '11px', color: connectedCamerasCount > 0 ? '#10B981' : t.textMuted }}>
              {connectedCamerasCount > 0 ? 'Streaming live telemetry (3s)' : 'Waiting for live camera feed'}
            </span>
          </div>
        </div>
      </div>

      {/* ── OFFLINE MODE NOTICE (When no cameras streaming and demo inactive) ── */}
      {monitoringMode === 'OFFLINE' && (
        <div style={{
          background: t.cardSubtle,
          border: `1px solid ${t.borderSoft}`,
          borderRadius: '18px', padding: '20px 24px',
          display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: 'rgba(148,163,184,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Radio size={20} color="#64748B" />
            </div>
            <div>
              <div style={{ fontSize: '14px', fontWeight: 800, color: t.textPrimary }}>
                No active camera feed. Live crowd monitoring is currently unavailable.
              </div>
              <div style={{ fontSize: '12px', color: t.textSecondary, margin: '2px 0 0' }}>
                All 6 registered CCTV locations are offline. The dashboard will not fabricate fake real-time alerts without verified camera input.
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <button
              onClick={() => {
                setDemoModeActive(true)
                setAiAlerts([
                  {
                    id: 'DEMO-ALT-01',
                    location: 'Ram Ghat (Zone A)',
                    camera: 'CAM-RAMGHAT (Simulated Input)',
                    severity: 'CRITICAL',
                    timestamp: 'Simulated Just now',
                    condition: '[DEMO SIMULATION] Ram Ghat occupancy at 92% safe threshold. Inflow exceeds safe outflow.',
                    recommendation: '[DEMO ADVISORY] Divert incoming pilgrims toward Triveni Ghat or Northern Route.',
                    confidence: 'Simulation Test Feed (Ground truth unverified)',
                    isDemo: true,
                    acknowledged: false
                  }
                ])
                setShowCriticalModal(true)
              }}
              style={{
                padding: '8px 16px', borderRadius: '10px', fontSize: '12px', fontWeight: 700,
                background: '#F59E0B', color: '#FFFFFF', border: 'none', cursor: 'pointer'
              }}
            >
              Preview Demo Mode
            </button>
            <a
              href="/admin/crowd"
              style={{
                padding: '8px 16px', borderRadius: '10px', fontSize: '12px', fontWeight: 700,
                background: t.card, border: `1px solid ${t.border}`, color: t.textPrimary,
                textDecoration: 'none'
              }}
            >
              Open AI Command Centre →
            </a>
          </div>
        </div>
      )}

      {/* ── DEMO MODE NOTICE (When demo simulation is active) ── */}
      {monitoringMode === 'DEMO' && (
        <div style={{
          background: 'rgba(245,158,11,0.08)',
          border: '1px solid rgba(245,158,11,0.3)',
          borderRadius: '18px', padding: '16px 20px',
          display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <AlertTriangle size={18} color="#F59E0B" />
            <div>
              <div style={{ fontSize: '13px', fontWeight: 900, color: '#D97706' }}>
                DEMO MODE ACTIVE — SIMULATED DATA ONLY
              </div>
              <div style={{ fontSize: '12px', color: t.textSecondary }}>
                Alerts and recommendations shown below are generated from sample test data and do NOT reflect actual Mela ground conditions.
              </div>
            </div>
          </div>
          <button
            onClick={() => {
              setDemoModeActive(false)
              setAiAlerts([])
              setShowCriticalModal(false)
            }}
            style={{
              padding: '6px 12px', borderRadius: '8px', fontSize: '11px', fontWeight: 700,
              background: '#D97706', color: '#FFF', border: 'none', cursor: 'pointer'
            }}
          >
            Exit Demo Mode
          </button>
        </div>
      )}

      {/* ── AI-Generated Alerts & Operational Recommendations ── */}
      {aiAlerts.filter(a => !dismissedAlerts[a.id]).length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {aiAlerts.filter(a => !dismissedAlerts[a.id]).map(alt => {
            const isCrit = alt.severity === 'CRITICAL'
            return (
              <div
                key={alt.id}
                style={{
                  background: isCrit ? 'rgba(239,68,68,0.06)' : 'rgba(249,115,22,0.06)',
                  border: isCrit ? '1px solid rgba(239,68,68,0.3)' : '1px solid rgba(249,115,22,0.3)',
                  borderRadius: '18px', padding: '18px 22px',
                  boxShadow: t.shadow,
                  display: 'flex', flexDirection: 'column', gap: '10px'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                    <span style={{
                      display: 'inline-flex', alignItems: 'center', gap: '6px',
                      padding: '3px 10px', borderRadius: '8px', fontSize: '11px', fontWeight: 900,
                      color: alt.isDemo ? '#D97706' : isCrit ? '#EF4444' : '#F97316',
                      background: alt.isDemo ? 'rgba(245,158,11,0.15)' : isCrit ? 'rgba(239,68,68,0.12)' : 'rgba(249,115,22,0.12)',
                      border: alt.isDemo ? '1px solid rgba(245,158,11,0.3)' : isCrit ? '1px solid rgba(239,68,68,0.3)' : '1px solid rgba(249,115,22,0.3)'
                    }}>
                      <ShieldAlert size={14} className={isCrit ? 'animate-pulse' : ''} />
                      {alt.isDemo ? '🟡 [DEMO] SIMULATION ALERT' : isCrit ? 'CRITICAL AI CROWD ALERT' : 'OPERATIONAL OBSERVATION'}
                    </span>
                    <span style={{ fontSize: '13px', fontWeight: 800, color: t.textPrimary }}>
                      {alt.location}
                    </span>
                    <span style={{ fontSize: '11px', color: t.textMuted, fontFamily: 'monospace' }}>
                      Source: {alt.camera}
                    </span>
                    <span style={{ fontSize: '11px', color: t.textMuted }}>
                      · {alt.timestamp}
                    </span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    {!alt.acknowledged ? (
                      <button
                        onClick={() => {
                          setAiAlerts(prev => prev.map(a => a.id === alt.id ? { ...a, acknowledged: true } : a))
                        }}
                        style={{
                          padding: '5px 12px', borderRadius: '8px', fontSize: '11px', fontWeight: 800,
                          background: isCrit ? '#EF4444' : '#F97316', color: '#FFF',
                          border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px'
                        }}
                      >
                        <Check size={12} /> Acknowledge Alert
                      </button>
                    ) : (
                      <span style={{ fontSize: '11px', fontWeight: 800, color: '#10B981', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <CheckCircle2 size={13} /> Acknowledged by Admin
                      </span>
                    )}

                    <button
                      onClick={() => setDismissedAlerts(prev => ({ ...prev, [alt.id]: true }))}
                      style={{
                        padding: '4px 8px', borderRadius: '8px', fontSize: '11px',
                        background: t.cardSubtle, border: `1px solid ${t.borderSoft}`,
                        color: t.textMuted, cursor: 'pointer'
                      }}
                      title="Dismiss alert banner"
                    >
                      <X size={13} />
                    </button>
                  </div>
                </div>

                <div style={{ fontSize: '12px', color: t.textPrimary, lineHeight: 1.5 }}>
                  <strong>Observed Condition: </strong>{alt.condition}
                </div>

                <div style={{
                  background: t.card, border: `1px solid ${t.borderSoft}`,
                  borderRadius: '10px', padding: '10px 14px', fontSize: '12px', color: t.textPrimary,
                  borderLeft: `3px solid ${isCrit ? '#EF4444' : '#F97316'}`
                }}>
                  <span style={{ fontWeight: 800, color: isCrit ? '#EF4444' : '#F97316' }}>AI Recommendation: </span>
                  {alt.recommendation}
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11px', color: t.textMuted }}>
                  <span>Confidence: <strong>{alt.confidence}</strong></span>
                  <span style={{ color: t.textSecondary }}>Human Decision Required — Actions must be verified before executing crowd diversion</span>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* ── Critical Incident Modal Popup ── */}
      {(() => {
        const activeModalAlert = aiAlerts.find(a => a.severity === 'CRITICAL' && !a.acknowledged && !dismissedAlerts[a.id])
        if (!showCriticalModal || !activeModalAlert) return null
        const isDemoAlert = !!activeModalAlert.isDemo || activeModalAlert.source_mode === 'DEMO'
        return (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 9999,
          background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(5px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px'
        }}>
          <div style={{
            background: isLight ? '#FFFFFF' : '#11131A',
            border: '2px solid #EF4444',
            borderRadius: '24px', padding: '28px', maxWidth: '580px', width: '100%',
            boxShadow: '0 25px 50px -12px rgba(239,68,68,0.3)',
            display: 'flex', flexDirection: 'column', gap: '16px'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{ width: '40px', height: '40px', borderRadius: '12px', background: 'rgba(239,68,68,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <ShieldAlert size={22} color="#EF4444" className="animate-pulse" />
                </div>
                <div>
                  <span style={{
                    fontSize: '11px', fontWeight: 900,
                    color: isDemoAlert ? '#D97706' : '#EF4444',
                    textTransform: 'uppercase', letterSpacing: '0.06em'
                  }}>
                    {isDemoAlert ? '🟡 DEMO SIMULATION ONLY — TEST INCIDENT' : 'CRITICAL SURGE INCIDENT DETECTED'}
                  </span>
                  <h3 style={{ fontSize: '17px', fontWeight: 900, color: t.textPrimary, margin: '2px 0 0' }}>
                    {activeModalAlert.location || 'Ram Ghat (Zone A)'} · Capacity Threshold Exceeded {isDemoAlert ? '(DEMO)' : ''}
                  </h3>
                </div>
              </div>
              <button
                onClick={() => setShowCriticalModal(false)}
                style={{ background: 'none', border: 'none', color: t.textMuted, cursor: 'pointer', padding: '4px' }}
              >
                <X size={18} />
              </button>
            </div>

            <div style={{ background: t.cardSubtle, borderRadius: '14px', padding: '14px', border: `1px solid ${t.borderSoft}`, fontSize: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div>
                <span style={{ color: t.textSecondary, fontWeight: 700 }}>Telemetry Source: </span>
                <span style={{ fontFamily: 'monospace', color: t.textPrimary }}>
                  {activeModalAlert.camera_id || activeModalAlert.camera || 'CAM-RAMGHAT'}
                  {activeModalAlert.current_count !== undefined
                    ? ` (${activeModalAlert.current_count} Pilgrims Detected · Safe Limit: ${activeModalAlert.safe_capacity || activeModalAlert.threshold || 'N/A'})`
                    : ''}
                </span>
              </div>
              <div>
                <span style={{ color: t.textSecondary, fontWeight: 700 }}>Observation: </span>
                <span style={{ color: t.textPrimary }}>{activeModalAlert.condition}</span>
              </div>
              <div>
                <span style={{ color: t.textSecondary, fontWeight: 700 }}>AI Recommendation: </span>
                <span style={{ color: '#F97316', fontWeight: 700 }}>
                  {activeModalAlert.recommendation}
                </span>
              </div>
              <div style={{ fontSize: '11px', color: t.textMuted, borderTop: `1px solid ${t.borderSoft}`, paddingTop: '6px' }}>
                {activeModalAlert.confidence || 'Live AI Inference · Human confirmation required before taking active traffic diversion measures.'}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                onClick={() => setShowCriticalModal(false)}
                style={{
                  padding: '9px 18px', borderRadius: '10px', fontSize: '12px', fontWeight: 700,
                  background: t.cardSubtle, border: `1px solid ${t.borderSoft}`,
                  color: t.textSecondary, cursor: 'pointer'
                }}
              >
                Dismiss Popup
              </button>
              <button
                onClick={async () => {
                  if (!isDemoAlert && activeModalAlert.id) {
                    try {
                      await fetch(`http://localhost:8000/crowd-alerts/${activeModalAlert.id}/acknowledge`, { method: 'POST' })
                    } catch {}
                  }
                  setAiAlerts(prev => prev.map(a => a.id === activeModalAlert.id ? { ...a, acknowledged: true, status: 'ACKNOWLEDGED' } : a))
                  setShowCriticalModal(false)
                }}
                style={{
                  padding: '9px 20px', borderRadius: '10px', fontSize: '12px', fontWeight: 800,
                  background: 'linear-gradient(135deg, #EF4444 0%, #DC2626 100%)',
                  color: '#FFFFFF', border: 'none', cursor: 'pointer',
                  display: 'flex', alignItems: 'center', gap: '6px',
                  boxShadow: '0 4px 14px rgba(239,68,68,0.3)'
                }}
              >
                <Check size={14} /> Acknowledge & Authorize Advisory
              </button>
            </div>
          </div>
        </div>
        )
      })()}

      {/* ── 6 Modern Minimalist Stat Cards ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '16px' }}>
        {statCards.map((c, i) => (
          <motion.div
            key={c.label}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.04 }}
            style={{
              position: 'relative',
              borderRadius: '16px',
              background: t.card,
              border: `1px solid ${t.border}`,
              padding: '18px 20px',
              boxShadow: t.shadow,
              overflow: 'hidden',
              transition: 'all 0.2s ease'
            }}
          >
            {/* Top accent highlight bar */}
            <div
              style={{
                position: 'absolute', top: 0, left: 0, right: 0, height: '3px',
                background: `linear-gradient(90deg, ${c.accent}, transparent)`
              }}
            />

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
              <span style={{ fontSize: '11px', fontWeight: 800, color: t.textSecondary, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                {c.label}
              </span>
              <div
                style={{
                  width: '32px', height: '32px', borderRadius: '10px',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  background: c.bgGlow, border: `1px solid ${c.borderAccent}`,
                  flexShrink: 0
                }}
              >
                <c.icon size={15} style={{ color: c.accent }} />
              </div>
            </div>

            <div style={{ fontSize: '26px', fontWeight: 900, fontFamily: 'monospace', color: t.textPrimary, letterSpacing: '-0.02em' }}>
              {loading ? '—' : c.value.toLocaleString()}
            </div>

            <div style={{
              marginTop: '10px', paddingTop: '8px',
              borderTop: `1px solid ${t.borderSoft}`,
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              fontSize: '11px'
            }}>
              <span style={{ color: t.textMuted, fontWeight: 600 }}>{c.badge}</span>
              <span style={{ fontWeight: 800, display: 'flex', alignItems: 'center', gap: '2px', color: c.accent }}>
                Live <ArrowUpRight size={11} />
              </span>
            </div>
          </motion.div>
        ))}
      </div>

      {/* ── Main Data Visualizer: Hourly Visitor Flow AreaChart ── */}
      <div style={{
        borderRadius: '20px',
        background: t.card,
        border: `1px solid ${t.border}`,
        padding: '24px',
        boxShadow: t.shadow,
        transition: 'all 0.2s ease'
      }}>
        <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', marginBottom: '20px' }}>
          <div>
            <h2 style={{ fontSize: '16px', fontWeight: 800, color: t.textPrimary, display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
              <Activity className="text-orange-500" size={18} /> Today's Pedestrian Flow Dynamic
            </h2>
            <p style={{ fontSize: '12px', color: t.textSecondary, margin: '4px 0 0' }}>
              Live checkpoint influx (Emerald) vs. outflux (Saffron) across all Simhastha entry gates
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '11px', fontWeight: 700 }}>
            <span style={{
              display: 'inline-flex', alignItems: 'center', gap: '6px',
              color: '#10B981', background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.25)',
              padding: '4px 12px', borderRadius: '999px'
            }}>
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#10B981' }} /> Inflow (Entries)
            </span>
            <span style={{
              display: 'inline-flex', alignItems: 'center', gap: '6px',
              color: '#F97316', background: 'rgba(249,115,22,0.1)', border: '1px solid rgba(249,115,22,0.25)',
              padding: '4px 12px', borderRadius: '999px'
            }}>
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#F97316' }} /> Outflow (Exits)
            </span>
          </div>
        </div>

        {hourly.every(h => h.entries === 0 && h.exits === 0) ? (
          <div style={{
            textAlign: 'center', color: t.textMuted, padding: '50px 20px', fontSize: '13px',
            background: t.cardSubtle, borderRadius: '14px', border: `1px solid ${t.borderSoft}`
          }}>
            <Clock size={32} style={{ margin: '0 auto 8px', opacity: 0.3, color: t.textMuted }} />
            No scan logs recorded yet today. Scan visitor QR passes at checkpoints to stream real-time flow graphs.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={hourly} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="entryGradFlow" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10B981" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="exitGradFlow" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#F97316" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#F97316" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke={t.chartGrid} strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="hour" tick={{ fill: t.textSecondary, fontSize: 11 }} axisLine={{ stroke: t.border }} />
              <YAxis tick={{ fill: t.textSecondary, fontSize: 11 }} allowDecimals={false} axisLine={{ stroke: t.border }} />
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey="entries" name="Entries" stroke="#10B981" strokeWidth={2.5} fill="url(#entryGradFlow)" />
              <Area type="monotone" dataKey="exits" name="Exits" stroke="#F97316" strokeWidth={2.5} fill="url(#exitGradFlow)" />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* ── 2-Column Grid: Zone Monitor & Emergency SOS ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '20px' }}>

        {/* Zone Crowd Monitor */}
        <div style={{
          borderRadius: '20px',
          background: t.card,
          border: `1px solid ${t.border}`,
          padding: '24px',
          boxShadow: t.shadow,
          display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
          transition: 'all 0.2s ease'
        }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <div>
                <h3 style={{ fontSize: '15px', fontWeight: 800, color: t.textPrimary, display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
                  <MapPin className="text-orange-500" size={18} /> Zone Capacity & Density Monitor
                </h3>
                <p style={{ fontSize: '12px', color: t.textSecondary, margin: '3px 0 0' }}>Real-time occupancy across critical ghats and sectors</p>
              </div>
              <span style={{
                fontSize: '11px', fontFamily: 'monospace', fontWeight: 700,
                color: t.textSecondary, background: t.cardSubtle, border: `1px solid ${t.border}`,
                padding: '4px 10px', borderRadius: '10px'
              }}>
                {zones.length} Sectors Active
              </span>
            </div>

            {zones.length === 0 ? (
              <div style={{
                color: t.textMuted, fontSize: '12px', textAlign: 'center', padding: '40px 16px',
                background: t.cardSubtle, borderRadius: '14px', border: `1px solid ${t.borderSoft}`
              }}>
                No zone crowd data logged yet. Open the AI Crowd monitor to stream automated headcounts.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                {zones.map(z => {
                  const pct = Math.round((z.count / (z.capacity || 500)) * 100)
                  const isCritical = pct >= 90
                  const isModerate = pct >= 70 && pct < 90

                  const badgeColor = isCritical
                    ? { color: '#EF4444', bg: 'rgba(239,68,68,0.1)', border: 'rgba(239,68,68,0.25)' }
                    : isModerate
                    ? { color: '#F59E0B', bg: 'rgba(245,158,11,0.1)', border: 'rgba(245,158,11,0.25)' }
                    : { color: '#10B981', bg: 'rgba(16,185,129,0.1)', border: 'rgba(16,185,129,0.25)' }

                  const barBg = isCritical
                    ? 'linear-gradient(90deg, #EF4444, #DC2626)'
                    : isModerate
                    ? 'linear-gradient(90deg, #F59E0B, #EA580C)'
                    : 'linear-gradient(90deg, #10B981, #059669)'

                  return (
                    <div key={z.zone} style={{
                      background: t.cardSubtle, padding: '14px', borderRadius: '14px',
                      border: `1px solid ${t.borderSoft}`
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                        <span style={{ fontSize: '13px', fontWeight: 700, color: t.textPrimary }}>{z.zone}</span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span style={{ fontSize: '12px', fontFamily: 'monospace', fontWeight: 700, color: t.textSecondary }}>
                            {z.count} / {z.capacity || 500}
                          </span>
                          <span style={{
                            fontSize: '10px', fontWeight: 800, padding: '2px 8px', borderRadius: '6px',
                            color: badgeColor.color, background: badgeColor.bg, border: `1px solid ${badgeColor.border}`
                          }}>
                            {pct}% {isCritical ? 'ALERT' : isModerate ? 'MODERATE' : 'NORMAL'}
                          </span>
                        </div>
                      </div>
                      <div style={{ height: '8px', borderRadius: '999px', background: isLight ? '#E2E8F0' : 'rgba(255,255,255,0.08)', overflow: 'hidden' }}>
                        <div
                          style={{
                            height: '100%', borderRadius: '999px',
                            background: barBg, width: `${Math.min(pct, 100)}%`,
                            transition: 'width 0.5s ease'
                          }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        {/* Emergency & SOS Desk */}
        <div style={{
          borderRadius: '20px',
          background: t.card,
          border: `1px solid ${t.border}`,
          padding: '24px',
          boxShadow: t.shadow,
          display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
          transition: 'all 0.2s ease'
        }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <div>
                <h3 style={{ fontSize: '15px', fontWeight: 800, color: t.textPrimary, display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
                  <ShieldAlert className="text-rose-500" size={18} /> Active Emergency & SOS Desk
                </h3>
                <p style={{ fontSize: '12px', color: t.textSecondary, margin: '3px 0 0' }}>Prioritized incident response feed from emergency teams</p>
              </div>
              <span style={{
                fontSize: '11px', fontWeight: 800, padding: '4px 12px', borderRadius: '12px',
                color: alerts.length > 0 ? '#EF4444' : '#10B981',
                background: alerts.length > 0 ? 'rgba(239,68,68,0.1)' : 'rgba(16,185,129,0.1)',
                border: alerts.length > 0 ? '1px solid rgba(239,68,68,0.25)' : '1px solid rgba(16,185,129,0.25)'
              }}>
                {alerts.length > 0 ? `${alerts.length} Pending` : 'All Clear'}
              </span>
            </div>

            {alerts.length === 0 ? (
              <div style={{
                textAlign: 'center', padding: '44px 16px',
                background: t.cardSubtle, borderRadius: '14px', border: `1px solid ${t.borderSoft}`
              }}>
                <CheckCircle2 size={36} className="text-emerald-500" style={{ margin: '0 auto 8px', opacity: 0.9 }} />
                <div style={{ fontSize: '14px', fontWeight: 800, color: '#10B981' }}>Zero Active Emergencies</div>
                <div style={{ fontSize: '12px', color: t.textMuted, marginTop: '2px' }}>All sectors reporting peaceful & normal crowd status</div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {alerts.map(e => {
                  const isCrit = e.priority?.toLowerCase() === 'critical'
                  const isHigh = e.priority?.toLowerCase() === 'high'
                  const priColor = isCrit
                    ? { color: '#EF4444', bg: 'rgba(239,68,68,0.15)', border: 'rgba(239,68,68,0.3)' }
                    : isHigh
                    ? { color: '#F97316', bg: 'rgba(249,115,22,0.15)', border: 'rgba(249,115,22,0.3)' }
                    : { color: '#F59E0B', bg: 'rgba(245,158,11,0.15)', border: 'rgba(245,158,11,0.3)' }

                  return (
                    <div
                      key={e.id}
                      style={{
                        background: t.cardSubtle,
                        border: '1px solid rgba(239,68,68,0.25)',
                        borderRadius: '12px',
                        padding: '12px 14px'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                        <span style={{ fontSize: '12px', fontWeight: 700, color: t.textPrimary, display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <AlertTriangle size={13} className="text-rose-500" />
                          {e.emergency_type} — {e.location_name}
                        </span>
                        <span style={{
                          fontSize: '10px', fontWeight: 800, padding: '2px 6px', borderRadius: '6px',
                          color: priColor.color, background: priColor.bg, border: `1px solid ${priColor.border}`
                        }}>
                          {e.priority?.toUpperCase()}
                        </span>
                      </div>
                      <p style={{ fontSize: '12px', color: t.textSecondary, margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {e.description || 'No notes provided.'}
                      </p>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '10px', color: t.textMuted, marginTop: '8px', paddingTop: '6px', borderTop: `1px solid ${t.borderSoft}` }}>
                        <span>Reported: {e.reported_at ? new Date(e.reported_at).toLocaleTimeString('en-IN') : 'Just now'}</span>
                        <span style={{ color: '#F97316', fontWeight: 700 }}>{e.status?.toUpperCase() || 'DISPATCHED'}</span>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>

      </div>

      {/* ── Live Checkpoint Activity Table ── */}
      <div style={{
        borderRadius: '20px',
        background: t.card,
        border: `1px solid ${t.border}`,
        padding: '24px',
        boxShadow: t.shadow,
        transition: 'all 0.2s ease'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <div>
            <h3 style={{ fontSize: '15px', fontWeight: 800, color: t.textPrimary, display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
              <Clock className="text-orange-500" size={18} /> Live Gate Entry & Exit Stream
            </h3>
            <p style={{ fontSize: '12px', color: t.textSecondary, margin: '3px 0 0' }}>Real-time barcode scans verified at all sector checkpoints</p>
          </div>
          <span style={{
            fontSize: '11px', fontFamily: 'monospace', fontWeight: 700,
            color: '#10B981', background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.25)',
            padding: '4px 12px', borderRadius: '999px'
          }}>
            ● Stream Connected
          </span>
        </div>

        {recent.length === 0 ? (
          <div style={{
            color: t.textMuted, fontSize: '12px', textAlign: 'center', padding: '40px 16px',
            background: t.cardSubtle, borderRadius: '14px', border: `1px solid ${t.borderSoft}`
          }}>
            No scan logs recorded yet.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: `1px solid ${t.border}`, fontSize: '11px', color: t.textSecondary, textTransform: 'uppercase', fontWeight: 800, letterSpacing: '0.04em' }}>
                  <th style={{ paddingBottom: '12px', paddingLeft: '12px', paddingRight: '12px' }}>Visitor ID</th>
                  <th style={{ paddingBottom: '12px', paddingLeft: '12px', paddingRight: '12px' }}>Name</th>
                  <th style={{ paddingBottom: '12px', paddingLeft: '12px', paddingRight: '12px' }}>Scan Action</th>
                  <th style={{ paddingBottom: '12px', paddingLeft: '12px', paddingRight: '12px' }}>Current Status</th>
                  <th style={{ paddingBottom: '12px', paddingLeft: '12px', paddingRight: '12px' }}>Checkpoint Gate</th>
                  <th style={{ paddingBottom: '12px', paddingLeft: '12px', paddingRight: '12px' }}>Timestamp</th>
                </tr>
              </thead>
              <tbody style={{ fontSize: '12px' }}>
                {recent.map((s, i) => (
                  <tr key={s.id || i} style={{ borderBottom: `1px solid ${t.borderSoft}`, transition: 'background 0.15s ease' }}>
                    <td style={{ padding: '12px', color: '#F97316', fontFamily: 'monospace', fontWeight: 800 }}>{s.visitor_id}</td>
                    <td style={{ padding: '12px', color: t.textPrimary, fontWeight: 700 }}>{s.visitors?.full_name || '—'}</td>
                    <td style={{ padding: '12px' }}>
                      <span style={{
                        display: 'inline-flex', alignItems: 'center', gap: '4px',
                        fontSize: '11px', fontWeight: 800, padding: '2px 8px', borderRadius: '999px',
                        color: s.scan_type === 'ENTRY' ? '#10B981' : '#EF4444',
                        background: s.scan_type === 'ENTRY' ? 'rgba(16,185,129,0.1)' : 'rgba(239,68,68,0.1)',
                        border: s.scan_type === 'ENTRY' ? '1px solid rgba(16,185,129,0.25)' : '1px solid rgba(239,68,68,0.25)'
                      }}>
                        {s.scan_type === 'ENTRY' ? '🟢 ENTRY' : '🔴 EXIT'}
                      </span>
                    </td>
                    <td style={{ padding: '12px', color: t.textSecondary, fontFamily: 'monospace' }}>
                      {s.visitors?.status === 'INSIDE' ? 'Inside Mela' : s.visitors?.status === 'CHECKED_OUT' ? 'Checked Out' : 'Active Pass'}
                    </td>
                    <td style={{ padding: '12px', color: t.textPrimary }}>{s.checkpoint}</td>
                    <td style={{ padding: '12px', color: t.textMuted, fontFamily: 'monospace' }}>
                      {new Date(s.scanned_at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

    </div>
  )
}
