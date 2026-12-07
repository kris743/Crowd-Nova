import { useState, useEffect, useCallback } from 'react'
import { motion } from 'framer-motion'
import {
  Scan, AlertTriangle, Shield, Clock, CheckCircle, TrendingUp,
  MapPin, Phone, HelpCircle, ArrowRight, UserCheck, ShieldCheck,
  CheckCircle2, AlertCircle, Compass
} from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { useLanguage } from '../../contexts/LanguageContext'
import { useTheme } from '../../contexts/ThemeContext'

export default function VolunteerDashboard() {
  const { t, isHindi, formatNumber } = useLanguage()
  const { isDark, tokens: tm } = useTheme()

  const [stats, setStats] = useState({ scans: 0, entries: 0, exits: 0, emergencies: 0 })
  const [recent, setRecent] = useState([])
  const [assignedTasks, setAssignedTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [time, setTime] = useState(new Date())

  // Volunteer operational duty state
  const [dutyInfo, setDutyInfo] = useState({
    id: 'VOL-001',
    name: 'Field Volunteer',
    zone: 'Zone A · Ram Ghat Sector',
    location: 'Gate 1 – Main Riverfront Corridor',
    shift: 'Morning Shift (06:00 AM – 02:00 PM)',
    status: 'ACTIVE',
    supervisorContact: 'Control Room: 0734-2550100'
  })

  useEffect(() => {
    const clock = setInterval(() => setTime(new Date()), 1000)
    return () => clearInterval(clock)
  }, [])

  const fetchData = useCallback(async () => {
    const today = new Date(); today.setHours(0, 0, 0, 0)
    const todayISO = today.toISOString()
    try {
      const [
        { count: scans },
        { count: entries },
        { count: exits },
        { count: emergencies },
        { data: recentScans },
      ] = await Promise.all([
        supabase.from('scan_logs').select('*', { count: 'exact', head: true }).gte('scanned_at', todayISO),
        supabase.from('scan_logs').select('*', { count: 'exact', head: true }).eq('scan_type', 'ENTRY').gte('scanned_at', todayISO),
        supabase.from('scan_logs').select('*', { count: 'exact', head: true }).eq('scan_type', 'EXIT').gte('scanned_at', todayISO),
        supabase.from('emergencies').select('*', { count: 'exact', head: true }).neq('status', 'resolved'),
        supabase.from('scan_logs').select('*, visitors(full_name)').order('scanned_at', { ascending: false }).limit(6),
      ])
      setStats({ scans: scans || 0, entries: entries || 0, exits: exits || 0, emergencies: emergencies || 0 })
      setRecent(recentScans || [])

      // Fetch ONLY emergency tasks assigned specifically to this volunteer
      try {
        const res = await fetch('http://localhost:8000/emergency/volunteer/assigned', {
          headers: {
            'x-portal-role': 'volunteer',
            'x-volunteer-id': dutyInfo.id
          }
        })
        if (res.ok) {
          const d = await res.json()
          setAssignedTasks(d.tasks || [])
        }
      } catch {}
    } catch (err) {
      console.warn('Volunteer data sync notice:', err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
    const poll = setInterval(fetchData, 15000)
    return () => clearInterval(poll)
  }, [fetchData])

  const updateTaskStatus = async (refId, status) => {
    try {
      const res = await fetch(`http://localhost:8000/emergency/volunteer/cases/${encodeURIComponent(refId)}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'x-portal-role': 'volunteer',
          'x-volunteer-id': dutyInfo.id
        },
        body: JSON.stringify({ status })
      })
      if (res.ok) {
        fetchData()
      }
    } catch {}
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
      {/* ── Scoped Assigned Emergency Task Notifications (Only for this Volunteer) ── */}
      {assignedTasks.length > 0 && (
        <div style={{
          background: isDark ? 'rgba(234,88,12,0.14)' : '#FFF7ED',
          border: `1.5px solid ${isDark ? 'rgba(234,88,12,0.5)' : '#FDBA74'}`,
          borderRadius: '16px', padding: '18px 20px',
          display: 'flex', flexDirection: 'column', gap: '12px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#EA580C', fontWeight: 900, fontSize: '13.5px' }}>
            <AlertTriangle size={18} />
            <span>
              {isHindi
                ? `आपको आवंटित आपातकालीन कार्य (${assignedTasks.length})`
                : `Assigned Emergency Dispatch (${assignedTasks.length})`}
            </span>
          </div>
          {assignedTasks.map(task => (
            <div key={task.reference_id} style={{
              background: isDark ? '#111C2E' : '#FFFFFF',
              border: `1px solid ${isDark ? '#29374B' : '#FED7AA'}`,
              borderRadius: '12px', padding: '14px',
              display: 'flex', flexDirection: 'column', gap: '6px'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px' }}>
                <span style={{ fontSize: '12px', fontWeight: 900, fontFamily: 'monospace', color: '#EA580C' }}>
                  {task.reference_id} · {task.type}
                </span>
                <span style={{ fontSize: '10.5px', fontWeight: 800, padding: '2px 8px', borderRadius: '999px', background: 'rgba(37,99,235,0.12)', color: '#2563EB' }}>
                  {task.status}
                </span>
              </div>
              {task.missing_person_name && (
                <div style={{ fontSize: '13px', fontWeight: 700, color: isDark ? '#F1F5F9' : '#142B4A' }}>
                  {isHindi ? 'व्यक्ति:' : 'Person:'} {task.missing_person_name}{task.age ? ` (${task.age})` : ''}
                </div>
              )}
              <div style={{ fontSize: '12.5px', color: isDark ? '#CBD5E1' : '#334155' }}>
                📍 {task.last_seen_location}{task.last_seen_datetime ? ` · ${task.last_seen_datetime}` : ''}
              </div>
              <div style={{ fontSize: '12px', color: isDark ? '#94A3B8' : '#64748B' }}>
                {task.description}
              </div>
              {task.status !== 'RESOLVED' && (
                <div style={{ display: 'flex', gap: '8px', marginTop: '6px', flexWrap: 'wrap' }}>
                  {task.status !== 'INVESTIGATING' && (
                    <button
                      type="button"
                      onClick={() => updateTaskStatus(task.reference_id, 'INVESTIGATING')}
                      style={{
                        padding: '6px 12px', borderRadius: '8px', fontSize: '11.5px', fontWeight: 700,
                        background: '#2563EB', color: '#FFFFFF', border: 'none', cursor: 'pointer'
                      }}
                    >
                      {isHindi ? 'जांच शुरू करें' : 'Mark Investigating'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => updateTaskStatus(task.reference_id, 'RESOLVED')}
                    style={{
                      padding: '6px 12px', borderRadius: '8px', fontSize: '11.5px', fontWeight: 700,
                      background: '#16A34A', color: '#FFFFFF', border: 'none', cursor: 'pointer'
                    }}
                  >
                    {isHindi ? 'समाधान रिपोर्ट करें' : 'Mark Resolved'}
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* ── Top Duty Header ── */}
      <div style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start',
        flexWrap: 'wrap', gap: '12px'
      }}>
        <div>
          <h1 style={{
            fontSize: '24px', fontWeight: 900,
            color: isDark ? '#F1F5F9' : '#142B4A',
            letterSpacing: '-0.02em', margin: 0
          }}>
            {t('volunteer.portalTitle')}
          </h1>
          <p style={{
            fontSize: '13px', color: isDark ? '#A7B3C5' : '#64748B',
            marginTop: '4px', marginBottom: 0
          }}>
            {t('volunteer.portalSub')}
          </p>
        </div>

        {/* Live Clock & Shift Badge */}
        <div style={{
          display: 'flex', alignItems: 'center', gap: '10px',
          background: isDark ? '#111C2E' : '#FFFFFF',
          border: `1px solid ${isDark ? '#29374B' : '#E2E8F0'}`,
          borderRadius: '12px', padding: '8px 16px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.04)'
        }}>
          <Clock size={16} color="#0D9488" />
          <div style={{ textAlign: 'right' }}>
            <div style={{
              fontSize: '14px', fontWeight: 800,
              color: isDark ? '#60A5FA' : '#2563EB',
              fontFamily: 'monospace'
            }}>
              {time.toLocaleTimeString(isHindi ? 'hi-IN' : 'en-IN')} IST
            </div>
            <div style={{ fontSize: '11px', color: isDark ? '#A7B3C5' : '#64748B' }}>
              {time.toLocaleDateString(isHindi ? 'hi-IN' : 'en-IN', { weekday: 'short', month: 'short', day: 'numeric' })}
            </div>
          </div>
        </div>
      </div>

      {/* ── Active Assignment Card (Gentle Blue / Muted Teal / Soft Green) ── */}
      <div style={{
        background: isDark
          ? 'linear-gradient(135deg, rgba(13,148,136,0.12) 0%, rgba(37,99,235,0.12) 100%)'
          : 'linear-gradient(135deg, #F0FDF4 0%, #EFF6FF 100%)',
        border: `1.5px solid ${isDark ? '#1E375B' : '#BFDBFE'}`,
        borderRadius: '16px',
        padding: '20px 24px',
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        flexWrap: 'wrap', gap: '16px',
        boxShadow: '0 2px 8px rgba(0,0,0,0.03)'
      }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '14px' }}>
          <div style={{
            width: '46px', height: '46px',
            background: isDark ? 'rgba(34,197,94,0.18)' : '#DCFCE7',
            borderRadius: '12px',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: '#16A34A', flexShrink: 0
          }}>
            <ShieldCheck size={26} />
          </div>
          <div>
            <div style={{ fontSize: '12px', fontWeight: 700, color: '#0D9488', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              {t('volunteer.myDuty')}
            </div>
            <div style={{ fontSize: '17px', fontWeight: 800, color: isDark ? '#F1F5F9' : '#142B4A', marginTop: '2px' }}>
              {dutyInfo.location}
            </div>
            <div style={{ fontSize: '12.5px', color: isDark ? '#A7B3C5' : '#475569', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
              <span>📍 {dutyInfo.zone}</span>
              <span>⏰ {dutyInfo.shift}</span>
              <span>🦺 ID: <strong>{dutyInfo.id}</strong></span>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span style={{
            display: 'inline-flex', alignItems: 'center', gap: '6px',
            background: '#DCFCE7', color: '#15803D',
            border: '1px solid #86EFAC',
            fontSize: '12px', fontWeight: 800,
            padding: '5px 14px', borderRadius: '99px'
          }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#16A34A' }} />
            {t('volunteer.statusAssigned')}
          </span>
        </div>
      </div>

      {/* ── Operational Metrics ── */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: '14px'
      }}>
        {[
          {
            label: isHindi ? "आज के कुल स्कैन" : "Today's Pass Scans",
            val: stats.scans,
            icon: Scan,
            color: '#0D9488',
            bg: isDark ? '#111C2E' : '#FFFFFF'
          },
          {
            label: isHindi ? "प्रवेश दर्ज (Entry)" : "Entries Logged",
            val: stats.entries,
            icon: TrendingUp,
            color: '#2563EB',
            bg: isDark ? '#111C2E' : '#FFFFFF'
          },
          {
            label: isHindi ? "निकास दर्ज (Exit)" : "Exits Logged",
            val: stats.exits,
            icon: Clock,
            color: '#0284C7',
            bg: isDark ? '#111C2E' : '#FFFFFF'
          },
          {
            label: isHindi ? "सक्रिय आपात मामले" : "Active Incidents",
            val: stats.emergencies,
            icon: AlertTriangle,
            color: stats.emergencies > 0 ? '#DC2626' : '#16A34A',
            bg: isDark ? '#111C2E' : '#FFFFFF'
          },
        ].map((item, i) => {
          const Icon = item.icon
          return (
            <div key={i} style={{
              background: item.bg,
              border: `1px solid ${isDark ? '#29374B' : '#E2E8F0'}`,
              borderRadius: '14px',
              padding: '16px 18px',
              boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <span style={{ fontSize: '12px', color: isDark ? '#A7B3C5' : '#64748B', fontWeight: 600 }}>
                  {item.label}
                </span>
                <div style={{
                  width: '32px', height: '32px', borderRadius: '8px',
                  background: `${item.color}18`, display: 'flex', alignItems: 'center', justifyContent: 'center'
                }}>
                  <Icon size={16} color={item.color} />
                </div>
              </div>
              <div style={{ fontSize: '26px', fontWeight: 900, color: item.color }}>
                {loading ? '—' : formatNumber(item.val)}
              </div>
            </div>
          )
        })}
      </div>

      {/* ── Quick Action Cards ── */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
        gap: '16px'
      }}>
        {/* Pass Scanner */}
        <motion.a
          href="/volunteer/scanner"
          whileHover={{ y: -2 }}
          style={{
            background: isDark ? '#111C2E' : '#FFFFFF',
            border: `1.5px solid ${isDark ? '#29374B' : '#E2E8F0'}`,
            borderRadius: '16px',
            padding: '20px',
            textDecoration: 'none',
            display: 'flex', alignItems: 'flex-start', gap: '14px',
            transition: 'border-color 0.2s ease',
            boxShadow: '0 2px 6px rgba(0,0,0,0.03)'
          }}
        >
          <div style={{
            width: '42px', height: '42px', borderRadius: '10px',
            background: isDark ? 'rgba(37,99,235,0.2)' : '#EFF6FF',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: '#2563EB', flexShrink: 0
          }}>
            <Scan size={22} />
          </div>
          <div>
            <div style={{ fontSize: '15px', fontWeight: 800, color: isDark ? '#F1F5F9' : '#142B4A' }}>
              {t('volunteer.scanQRBadge')}
            </div>
            <p style={{ fontSize: '12.5px', color: isDark ? '#A7B3C5' : '#64748B', margin: '4px 0 0', lineHeight: 1.4 }}>
              {isHindi ? 'चेकपॉइंट पर श्रद्धालु के डिजिटल क्यूआर पास को स्कैन करके प्रवेश दर्ज करें।' : 'Scan and verify digital QR visitor passes at your checkpoint.'}
            </p>
          </div>
        </motion.a>

        {/* Emergency Dispatch */}
        <motion.a
          href="/volunteer/emergency"
          whileHover={{ y: -2 }}
          style={{
            background: isDark ? '#111C2E' : '#FFFFFF',
            border: `1.5px solid ${isDark ? '#29374B' : '#E2E8F0'}`,
            borderRadius: '16px',
            padding: '20px',
            textDecoration: 'none',
            display: 'flex', alignItems: 'flex-start', gap: '14px',
            transition: 'border-color 0.2s ease',
            boxShadow: '0 2px 6px rgba(0,0,0,0.03)'
          }}
        >
          <div style={{
            width: '42px', height: '42px', borderRadius: '10px',
            background: isDark ? 'rgba(220,38,38,0.18)' : '#FEF2F2',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: '#DC2626', flexShrink: 0
          }}>
            <AlertTriangle size={22} />
          </div>
          <div>
            <div style={{ fontSize: '15px', fontWeight: 800, color: isDark ? '#F1F5F9' : '#142B4A' }}>
              {t('volunteer.emergencySupport')}
            </div>
            <p style={{ fontSize: '12.5px', color: isDark ? '#A7B3C5' : '#64748B', margin: '4px 0 0', lineHeight: 1.4 }}>
              {isHindi ? 'चिकित्सा आपातकाल, भटके बच्चे या भीड़ अवरोध की तत्काल रिपोर्ट करें।' : 'Report medical emergencies, missing pilgrims, or crowd choke points.'}
            </p>
          </div>
        </motion.a>
      </div>

      {/* ── Operational Instructions & Meaningful Empty State ── */}
      <div style={{
        background: isDark ? '#111C2E' : '#FFFFFF',
        border: `1px solid ${isDark ? '#29374B' : '#E2E8F0'}`,
        borderRadius: '16px',
        padding: '20px 24px',
        boxShadow: '0 1px 4px rgba(0,0,0,0.03)'
      }}>
        <div style={{
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          marginBottom: '14px'
        }}>
          <div style={{ fontSize: '14px', fontWeight: 800, color: isDark ? '#F1F5F9' : '#142B4A', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Compass size={17} color="#0D9488" />
            <span>{t('volunteer.instructionTitle')}</span>
          </div>
          <span style={{ fontSize: '12px', color: '#0D9488', fontWeight: 600 }}>
            {dutyInfo.supervisorContact}
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {[
            t('volunteer.instruction1'),
            t('volunteer.instruction2'),
            t('volunteer.instruction3'),
          ].map((inst, idx) => (
            <div key={idx} style={{
              display: 'flex', alignItems: 'flex-start', gap: '10px',
              fontSize: '13px', color: isDark ? '#A7B3C5' : '#475569', lineHeight: 1.5
            }}>
              <span style={{
                width: '18px', height: '18px', borderRadius: '50%',
                background: isDark ? '#17243A' : '#EFF6FF', color: '#2563EB',
                display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '11px', fontWeight: 800, flexShrink: 0, marginTop: '2px'
              }}>
                {idx + 1}
              </span>
              <span>{inst}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ── Recent Checkpoint Scans ── */}
      <div style={{
        background: isDark ? '#111C2E' : '#FFFFFF',
        border: `1px solid ${isDark ? '#29374B' : '#E2E8F0'}`,
        borderRadius: '16px',
        padding: '20px 24px',
        boxShadow: '0 1px 4px rgba(0,0,0,0.03)'
      }}>
        <div style={{
          fontSize: '14px', fontWeight: 800,
          color: isDark ? '#F1F5F9' : '#142B4A',
          marginBottom: '14px'
        }}>
          {isHindi ? 'हालिया चेकपॉइंट स्कैन रिकॉर्ड' : 'Recent Checkpoint Activity'}
        </div>

        {recent.length === 0 ? (
          <div style={{
            textAlign: 'center', padding: '36px 16px',
            color: isDark ? '#76859B' : '#94A3B8', fontSize: '13px'
          }}>
            <Scan size={32} style={{ margin: '0 auto 8px', opacity: 0.4 }} />
            <div>{t('volunteer.noTasks')}</div>
            <div style={{ fontSize: '11.5px', marginTop: '4px' }}>
              {isHindi ? 'श्रद्धालु पास स्कैन करने के लिए "QR स्कैनर खोलें" पर क्लिक करें।' : 'Use the QR scanner tool to log new pilgrim passes.'}
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {recent.map((s, idx) => (
              <div key={s.id || idx} style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                padding: '10px 14px', borderRadius: '10px',
                background: isDark ? '#17243A' : '#F8FAFC',
                border: `1px solid ${isDark ? '#29374B' : '#F1F5F9'}`
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span style={{
                    fontSize: '11px', fontWeight: 800, padding: '3px 8px', borderRadius: '6px',
                    background: s.scan_type === 'ENTRY' ? '#DCFCE7' : '#FEF3C7',
                    color: s.scan_type === 'ENTRY' ? '#15803D' : '#B45309'
                  }}>
                    {s.scan_type}
                  </span>
                  <span style={{ fontSize: '13px', fontWeight: 700, color: isDark ? '#F1F5F9' : '#172033' }}>
                    {s.visitors?.full_name || s.visitor_id}
                  </span>
                </div>
                <span style={{ fontSize: '12px', color: isDark ? '#A7B3C5' : '#64748B', fontFamily: 'monospace' }}>
                  {new Date(s.scanned_at).toLocaleTimeString(isHindi ? 'hi-IN' : 'en-IN')}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
