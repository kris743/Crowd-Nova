import { NavLink, useNavigate, useLocation } from 'react-router-dom'
import { useState, useEffect, useRef, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { useTheme } from '../contexts/ThemeContext'
import { useLanguage } from '../contexts/LanguageContext'
import HeaderControls from '../components/HeaderControls'
import {
  LayoutDashboard, Users, QrCode, Brain, Search,
  AlertTriangle, Ambulance, UserCheck, Map, BarChart3,
  Bell, Settings, ChevronRight, LogOut, Sprout, Zap, Camera,
  ExternalLink, Clock, Sun, Moon, Calendar, Phone, MapPin, X, ShieldAlert
} from 'lucide-react'

export default function AdminLayout({ children }) {
  const navigate = useNavigate()
  const location = useLocation()
  const { theme, setTheme, isDark, isLight, tokens: t } = useTheme()
  const { t: tr, isHindi } = useLanguage()
  const [time, setTime] = useState(new Date())
  const [highPriorityPopup, setHighPriorityPopup] = useState(null)
  const [pendingCasesCount, setPendingCasesCount] = useState(0)

  const seenIdsRef = useRef(new Set(
    (() => {
      try {
        return JSON.parse(localStorage.getItem('crowdnova_seen_mp_popups') || '[]')
      } catch {
        return []
      }
    })()
  ))

  const markPopupSeen = useCallback((refId) => {
    if (!refId) return
    seenIdsRef.current.add(refId)
    try {
      localStorage.setItem('crowdnova_seen_mp_popups', JSON.stringify(Array.from(seenIdsRef.current)))
    } catch {}
  }, [])

  const syncPendingComplaints = useCallback(async () => {
    try {
      const res = await fetch('http://localhost:8000/emergency/admin/cases', {
        headers: { 'x-portal-role': 'admin' }
      })
      if (!res.ok) return
      const data = await res.json()
      const allCases = data.cases || []
      const pending = allCases.filter(c => c.status === 'NEW' || c.status === 'ACKNOWLEDGED')
      setPendingCasesCount(pending.length)

      const unshownHighPriority = (data.pendingHighPriority || []).find(
        c => c.reference_id && !seenIdsRef.current.has(c.reference_id)
      )
      if (unshownHighPriority) {
        markPopupSeen(unshownHighPriority.reference_id)
        setHighPriorityPopup(unshownHighPriority)
      }
    } catch {}
  }, [markPopupSeen])

  useEffect(() => {
    syncPendingComplaints()
    const poll = setInterval(syncPendingComplaints, 5000)

    const channel = supabase
      .channel('admin-emergencies-realtime')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'emergencies' },
        (payload) => {
          if (payload?.new?.emergency_type === 'missing' || payload?.new?.emergency_type === 'missing_person') {
            syncPendingComplaints()
          }
        }
      )
      .subscribe()

    return () => {
      clearInterval(poll)
      supabase.removeChannel(channel)
    }
  }, [syncPendingComplaints])

  const handleAcknowledgePopup = async (refId) => {
    try {
      await fetch(`http://localhost:8000/emergency/admin/cases/${encodeURIComponent(refId)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'x-portal-role': 'admin'
        },
        body: JSON.stringify({ status: 'ACKNOWLEDGED', admin_name: 'Command Admin' })
      })
      syncPendingComplaints()
    } catch {}
    setHighPriorityPopup(null)
  }

  const NAV = [
    { section: isHindi ? 'सिंहावलोकन' : 'OVERVIEW', items: [
      { path: '/admin',           icon: LayoutDashboard, label: tr('admin.commandTitle', 'Dashboard') },
      { path: '/admin/crowd',     icon: Brain,           label: tr('admin.feedMode', 'AI Crowd Monitor') },
      { path: '/admin/cameras',   icon: Camera,          label: tr('admin.capacityMode', 'Cameras & Capacity') },
    ]},
    { section: isHindi ? 'प्रबंधन' : 'MANAGEMENT', items: [
      { path: '/admin/visitors',    icon: Users,       label: tr('nav.visitorManagement', 'Visitors') },
      { path: '/admin/events',      icon: Calendar,    label: isHindi ? 'आधिकारिक पर्व' : 'Official Events' },
      { path: '/admin/checkpoints', icon: QrCode,      label: isHindi ? 'चेकपॉइंट्स' : 'Checkpoints' },
      { path: '/admin/zones',       icon: Map,         label: isHindi ? 'जोन प्रबंधन' : 'Zones' },
      { path: '/admin/volunteers',  icon: UserCheck,   label: tr('nav.volunteerManagement', 'Volunteers') },
    ]},
    { section: isHindi ? 'आपातकालीन सेवाएं' : 'EMERGENCY', items: [
      { path: '/admin/lost-found',  icon: Search,          label: isHindi ? 'गुमशुदा सहायता' : 'Lost & Found' },
      { path: '/admin/emergency',   icon: AlertTriangle,   label: isHindi ? 'आपातकाल' : 'Emergencies' },
      { path: '/admin/ambulance',   icon: Ambulance,       label: isHindi ? 'एम्बुलेंस' : 'Ambulance' },
    ]},
    { section: isHindi ? 'रिपोर्ट्स एवं टूल्स' : 'REPORTS & TOOLS', items: [
      { path: '/admin/analytics',     icon: BarChart3, label: tr('nav.analyticsReports', 'Analytics') },
      { path: '/demo-seeder',         icon: Sprout,    label: isHindi ? 'डेमो सीडर' : 'Demo Seeder' },
    ]},
  ]

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  const handleLogout = async () => {
    localStorage.removeItem('simhastha_admin_session')
    if (localStorage.getItem('simhastha_role') === 'admin') {
      localStorage.removeItem('simhastha_role')
    }
    await supabase.auth.signOut()
    navigate('/admin/login')
  }

  // Theme palettes (Strictly 2 themes: Light & Dark)
  const styles = {
    canvasBg: isLight ? '#F8FAFC' : '#0B1220',
    sidebarBg: isLight ? '#FFFFFF' : '#111C2E',
    sidebarBorder: isLight ? '#E2E8F0' : '#29374B',
    topbarBg: isLight ? 'rgba(255,255,255,0.95)' : 'rgba(17,28,46,0.92)',
    topbarBorder: isLight ? '#E2E8F0' : '#29374B',
    textPrimary: isLight ? '#172033' : '#F1F5F9',
    textSecondary: isLight ? '#475569' : '#A7B3C5',
    textMuted: isLight ? '#94A3B8' : '#64748B',
    navHover: isLight ? '#F1F5F9' : 'rgba(255,255,255,0.05)',
    navActiveBg: isLight ? 'rgba(37,99,235,0.08)' : 'rgba(37,99,235,0.18)',
    navActiveText: isLight ? '#2563EB' : '#60A5FA',
    navActiveBorder: isLight ? '#2563EB' : '#60A5FA',
    cardInner: isLight ? '#FFFFFF' : '#17243A',
    borderSoft: isLight ? '#E2E8F0' : '#29374B'
  }

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: styles.canvasBg, color: styles.textPrimary, transition: 'background 0.2s ease' }}>

      {/* ── Sidebar ── */}
      <aside style={{
        width: '245px',
        minHeight: '100vh',
        background: styles.sidebarBg,
        borderRight: `1px solid ${styles.sidebarBorder}`,
        display: 'flex',
        flexDirection: 'column',
        flexShrink: 0,
        position: 'fixed',
        left: 0, top: 0, bottom: 0,
        zIndex: 50,
        transition: 'all 0.2s ease'
      }}>
        {/* Top accent bar */}
        <div style={{ height: '3px', background: 'linear-gradient(90deg, #0D9488 0%, #2563EB 50%, #0D9488 100%)' }} />

        {/* Brand Header */}
        <div style={{ padding: '20px 18px', borderBottom: `1px solid ${styles.sidebarBorder}`, display: 'flex', alignItems: 'center', gap: '11px' }}>
          <div style={{
            width: '36px', height: '36px',
            background: isLight ? 'linear-gradient(135deg, #142B4A 0%, #2563EB 100%)' : 'linear-gradient(135deg, #0D9488 0%, #2563EB 100%)',
            borderRadius: '10px',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '18px',
            boxShadow: '0 4px 14px rgba(13,148,136,0.25)',
            color: '#fff'
          }}>
            🏛️
          </div>
          <div>
            <div style={{ fontWeight: 900, fontSize: '13.5px', color: styles.textPrimary, letterSpacing: '-0.02em' }}>
              SIMHASTHA SMART
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '1px' }}>
              <span style={{ fontSize: '10px', color: '#0D9488', fontWeight: 800, letterSpacing: '0.06em' }}>COMMAND CENTRE</span>
              <span style={{ fontSize: '9px', background: 'rgba(13,148,136,0.15)', color: isLight ? '#0F766E' : '#2DD4BF', border: '1px solid rgba(13,148,136,0.3)', padding: '0.5px 5px', borderRadius: '4px', fontWeight: 700 }}>2028</span>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav style={{ flex: 1, padding: '14px 10px', overflowY: 'auto' }}>
          {NAV.map(group => (
            <div key={group.section} style={{ marginBottom: '16px' }}>
              <div style={{
                fontSize: '10px',
                fontWeight: 800,
                color: styles.textMuted,
                letterSpacing: '0.08em',
                padding: '4px 8px 6px',
                textTransform: 'uppercase',
                display: 'flex',
                alignItems: 'center',
                gap: '5px'
              }}>
                <span style={{ width: '3px', height: '3px', borderRadius: '50%', background: '#F97316' }} />
                {group.section}
              </div>
              {group.items.map(item => {
                const Icon = item.icon
                const isActive = location.pathname === item.path || (item.path !== '/admin' && location.pathname.startsWith(item.path))
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    end={item.path === '/admin'}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      padding: '8px 10px',
                      borderRadius: '8px',
                      marginBottom: '2px',
                      textDecoration: 'none',
                      transition: 'all 0.15s ease',
                      background: isActive ? styles.navActiveBg : 'transparent',
                      color: isActive ? styles.navActiveText : styles.textSecondary,
                      fontWeight: isActive ? 700 : 500,
                      fontSize: '13px',
                      borderLeft: isActive ? `3px solid ${styles.navActiveBorder}` : '3px solid transparent',
                    }}
                  >
                    <Icon size={16} style={{ color: isActive ? '#F97316' : styles.textMuted, flexShrink: 0 }} />
                    <span style={{ flex: 1 }}>{item.label}</span>
                    {item.path === '/admin/emergency' && pendingCasesCount > 0 && (
                      <span style={{
                        fontSize: '10px', fontWeight: 900, padding: '1px 6px', borderRadius: '999px',
                        background: '#DC2626', color: '#FFFFFF'
                      }}>
                        {pendingCasesCount}
                      </span>
                    )}
                  </NavLink>
                )
              })}
            </div>
          ))}
        </nav>

        {/* Footer */}
        <div style={{
          padding: '14px 16px',
          borderTop: `1px solid ${styles.sidebarBorder}`,
          background: isLight ? '#F8FAFC' : 'rgba(0,0,0,0.2)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{
                width: '28px', height: '28px', borderRadius: '8px',
                background: 'rgba(249,115,22,0.12)',
                border: '1px solid rgba(249,115,22,0.25)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '13px', color: '#F97316', fontWeight: 800
              }}>
                👮
              </div>
              <div>
                <div style={{ fontSize: '12px', fontWeight: 700, color: styles.textPrimary }}>
                  Super Admin
                </div>
                <div style={{ fontSize: '10px', color: styles.textMuted }}>
                  Control Hub
                </div>
              </div>
            </div>
            <span style={{ fontSize: '10px', color: '#10B981', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '4px' }}>
              <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#10B981' }} /> Live
            </span>
          </div>
          <button
            onClick={handleLogout}
            style={{
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px',
              width: '100%', padding: '7px 10px',
              background: 'rgba(239,68,68,0.08)',
              border: '1px solid rgba(239,68,68,0.2)',
              borderRadius: '8px',
              color: '#EF4444', fontSize: '11px', fontWeight: 700,
              cursor: 'pointer', transition: 'all 0.15s ease'
            }}
          >
            <LogOut size={12} /> Sign Out
          </button>
        </div>
      </aside>

      {/* ── Main Content ── */}
      <div style={{ marginLeft: '245px', minHeight: '100vh', flex: 1, display: 'flex', flexDirection: 'column' }}>

        {/* Topbar */}
        <header style={{
          height: '62px',
          background: styles.topbarBg,
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          borderBottom: `1px solid ${styles.topbarBorder}`,
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '0 28px',
          position: 'sticky', top: 0, zIndex: 40,
        }}>
          {/* Status badge */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{
              display: 'inline-flex', alignItems: 'center', gap: '7px',
              background: 'rgba(16,185,129,0.1)',
              border: '1px solid rgba(16,185,129,0.25)',
              padding: '4px 10px', borderRadius: '20px',
              fontSize: '11px', color: '#10B981', fontWeight: 800
            }}>
              <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#10B981' }} />
              OPERATIONAL TELEMETRY ACTIVE
            </span>
            <span style={{ fontSize: '12px', color: styles.textMuted }}>·</span>
            <span style={{ fontSize: '12px', color: styles.textSecondary, fontWeight: 500 }}>
              Ujjain Command Network
            </span>
          </div>

          {/* Right Actions: Theme Selector, Clock, Public Portal */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>

            {/* ── Interactive Bilingual & Two-Theme Switcher (Phase 2 & Phase 3) ── */}
            <HeaderControls />

            {/* Live Clock */}
            <div style={{
              display: 'flex', alignItems: 'center', gap: '6px',
              background: styles.cardInner, border: `1px solid ${styles.borderSoft}`,
              padding: '5px 12px', borderRadius: '8px',
              fontSize: '12px', color: styles.textPrimary, fontWeight: 700, fontFamily: 'monospace'
            }}>
              <Clock size={13} className="text-orange-500" />
              <span>{time.toLocaleTimeString('en-IN')} IST</span>
            </div>

            <div style={{ width: '1px', height: '18px', background: styles.sidebarBorder }} />

            <NavLink
              to="/"
              style={{
                display: 'flex', alignItems: 'center', gap: '6px',
                background: isLight ? '#FFFFFF' : 'rgba(255,255,255,0.03)',
                border: `1px solid ${styles.borderSoft}`,
                padding: '6px 12px', borderRadius: '8px',
                fontSize: '12px', color: styles.textSecondary, textDecoration: 'none',
                fontWeight: 600, transition: 'all 0.15s ease'
              }}
            >
              <span>Public Portal</span>
              <ExternalLink size={12} />
            </NavLink>
          </div>
        </header>

        {/* Main Body */}
        <main style={{ padding: '24px 28px', flex: 1, background: styles.canvasBg }}>
          {children}
        </main>
      </div>

      {/* ── High-Priority Missing Person Real-Time Admin Notification Modal ── */}
      {highPriorityPopup && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 10000,
          background: 'rgba(2, 6, 23, 0.72)', backdropFilter: 'blur(6px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px'
        }}>
          <div style={{
            background: isDark ? '#111C2E' : '#FFFFFF',
            border: '2px solid #DC2626',
            borderRadius: '22px',
            maxWidth: '540px', width: '100%',
            padding: '24px',
            boxShadow: '0 25px 50px -12px rgba(220,38,38,0.4)',
            display: 'flex', flexDirection: 'column', gap: '14px'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{
                  width: '40px', height: '40px', borderRadius: '12px',
                  background: 'rgba(220,38,38,0.14)', color: '#DC2626',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0
                }}>
                  <ShieldAlert size={22} />
                </div>
                <div>
                  <span style={{
                    display: 'inline-block', fontSize: '10px', fontWeight: 900, letterSpacing: '0.06em',
                    background: '#DC2626', color: '#FFFFFF', padding: '2px 8px', borderRadius: '999px'
                  }}>
                    MISSING PERSON – HIGH PRIORITY
                  </span>
                  <div style={{ fontSize: '15px', fontWeight: 900, color: styles.textPrimary, marginTop: '4px', fontFamily: 'monospace' }}>
                    {highPriorityPopup.reference_id}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setHighPriorityPopup(null)}
                style={{ background: 'none', border: 'none', color: styles.textMuted, cursor: 'pointer', padding: '4px' }}
              >
                <X size={18} />
              </button>
            </div>

            <div style={{
              background: isDark ? '#17243A' : '#FEF2F2',
              border: `1px solid ${isDark ? '#29374B' : '#FECACA'}`,
              borderRadius: '14px', padding: '14px',
              display: 'flex', flexDirection: 'column', gap: '7px',
              fontSize: '12.5px', color: styles.textPrimary
            }}>
              <div>
                <strong>Submitted:</strong> {new Date(highPriorityPopup.created_at).toLocaleString('en-IN')}
              </div>
              <div>
                <strong>Complainant:</strong> {highPriorityPopup.complainant_name} ·{' '}
                <a href={`tel:${highPriorityPopup.contact_number}`} style={{ color: '#2563EB', fontWeight: 800, textDecoration: 'none' }}>
                  {highPriorityPopup.contact_number}
                </a>
              </div>
              <div>
                <strong>Missing Person:</strong>{' '}
                {highPriorityPopup.missing_person_name || 'Name Unknown'}
                {highPriorityPopup.age ? ` (Age: ${highPriorityPopup.age})` : ''}
              </div>
              <div>
                <strong>Last Seen Location:</strong> {highPriorityPopup.last_seen_location}
                {highPriorityPopup.last_seen_datetime ? ` (${highPriorityPopup.last_seen_datetime})` : ''}
              </div>
              <div>
                <strong>Description:</strong> {highPriorityPopup.description}
              </div>
              {highPriorityPopup.additional_details && (
                <div>
                  <strong>Additional Info:</strong> {highPriorityPopup.additional_details}
                </div>
              )}
            </div>

            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => {
                  const id = highPriorityPopup.reference_id
                  setHighPriorityPopup(null)
                  navigate(`/admin/emergency?case=${encodeURIComponent(id)}`)
                }}
                style={{
                  flex: 1, padding: '11px 14px', borderRadius: '11px', border: 'none',
                  background: '#2563EB', color: '#FFFFFF', fontSize: '13px', fontWeight: 800, cursor: 'pointer'
                }}
              >
                Open Complete Complaint
              </button>
              <button
                type="button"
                onClick={() => handleAcknowledgePopup(highPriorityPopup.reference_id)}
                style={{
                  flex: 1, padding: '11px 14px', borderRadius: '11px',
                  border: '1px solid #16A34A', background: 'rgba(22,163,74,0.12)',
                  color: '#16A34A', fontSize: '13px', fontWeight: 800, cursor: 'pointer'
                }}
              >
                Acknowledge Emergency
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
