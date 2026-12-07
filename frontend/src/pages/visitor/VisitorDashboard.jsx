// Visitor Portal Dashboard — Enhanced Bilingual & Real-Time Intelligence
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  QrCode, Users, Clock, HelpCircle, ArrowRight, Shield, Edit3, MapPin,
  Phone, User, X, Check, AlertCircle, Sparkles, Navigation, ShieldAlert,
  Info, Bell
} from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { useLanguage } from '../../contexts/LanguageContext'
import { useTheme } from '../../contexts/ThemeContext'
import UpcomingEventsSection from '../../components/UpcomingEventsSection'
import toast from 'react-hot-toast'

const INDIAN_STATES = [
  'Madhya Pradesh', 'Maharashtra', 'Uttar Pradesh', 'Rajasthan', 'Gujarat',
  'Bihar', 'Delhi', 'Karnataka', 'Tamil Nadu', 'West Bengal', 'Andhra Pradesh',
  'Telangana', 'Kerala', 'Punjab', 'Haryana', 'Odisha', 'Chhattisgarh',
  'Jharkhand', 'Uttarakhand', 'Himachal Pradesh', 'Assam', 'Goa', 'Jammu & Kashmir', 'Other'
]

export default function VisitorDashboard() {
  const { t, isHindi, formatNumber } = useLanguage()
  const { tokens: tm, isDark } = useTheme()

  const [recentScans, setRecentScans] = useState([])
  const [loading, setLoading] = useState(true)
  const [visitor, setVisitor] = useState(null)
  const isGuest = localStorage.getItem('simhastha_guest') === 'true'

  // Public crowd advisories from backend
  const [publicAdvisories, setPublicAdvisories] = useState([])

  // Profile completion & edit modal state
  const [showProfileModal, setShowProfileModal] = useState(false)
  const [profileSaving, setProfileSaving] = useState(false)
  const [editForm, setEditForm] = useState({
    full_name: '',
    phone: '',
    city: '',
    state: 'Madhya Pradesh',
    age: '',
    gender: 'Male',
    emergency_contact: ''
  })

  useEffect(() => {
    let vid = localStorage.getItem('visitor_id')
    if (!vid) {
      try {
        const sess = JSON.parse(localStorage.getItem('simhastha_session') || '{}')
        if (sess?.visitor?.visitor_id) vid = sess.visitor.visitor_id
      } catch (_) {}
    }

    // Fetch public crowd alerts
    fetch('http://localhost:8000/crowd-alerts/public-advisories')
      .then(r => r.ok ? r.json() : null)
      .then(d => {
        if (d?.advisories) setPublicAdvisories(d.advisories)
      })
      .catch(() => {})

    if (isGuest && !vid) {
      setVisitor(null)
      setLoading(false)
      return
    }

    let q = supabase.from('visitors').select('*').eq('is_active', true)
    if (vid) q = q.eq('visitor_id', vid)
    else q = q.order('registered_at', { ascending: false }).limit(1)

    q.then(({ data }) => {
      if (data && data.length > 0) {
        setVisitor(data[0])
        setEditForm({
          full_name: data[0].full_name || '',
          phone: data[0].phone?.startsWith('Google-') ? '' : (data[0].phone || ''),
          city: data[0].city === 'Ujjain Pilgrim' ? '' : (data[0].city || ''),
          state: data[0].state || 'Madhya Pradesh',
          age: data[0].age || '',
          gender: data[0].gender || 'Male',
          emergency_contact: data[0].emergency_contact?.startsWith('Google') ? '' : (data[0].emergency_contact || '')
        })

        const isGoogleIncomplete = data[0].phone?.startsWith('Google-') || data[0].city === 'Ujjain Pilgrim' || !data[0].city
        const hasDismissed = sessionStorage.getItem('dismissed_profile_prompt')
        if (isGoogleIncomplete && !hasDismissed) {
          setShowProfileModal(true)
        }

        return supabase.from('scan_logs').select('*').eq('visitor_id', data[0].visitor_id).order('scanned_at', { ascending:false }).limit(5)
      }
    })
    .then(res => { if (res) setRecentScans(res.data || []) })
    .finally(() => setLoading(false))
  }, [isGuest])

  const handleSaveProfile = async (e) => {
    e.preventDefault()
    if (!editForm.city.trim()) {
      toast.error(isHindi ? 'कृपया अपना शहर दर्ज करें' : 'Please enter your City')
      return
    }
    if (editForm.phone && editForm.phone.replace(/\D/g, '').length !== 10) {
      toast.error(isHindi ? 'मोबाइल नंबर 10 अंकों का होना आवश्यक है' : 'Mobile number must be 10 digits')
      return
    }

    setProfileSaving(true)
    try {
      const res = await fetch('http://localhost:8000/auth/update-profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          visitor_id: visitor.visitor_id,
          phone: editForm.phone,
          city: editForm.city,
          state: editForm.state,
          age: editForm.age,
          gender: editForm.gender,
          emergency_contact: editForm.emergency_contact
        })
      })
      const data = await res.json()
      if (data.success && data.visitor) {
        setVisitor(data.visitor)
        try {
          const sess = JSON.parse(localStorage.getItem('simhastha_session') || '{}')
          sess.visitor = data.visitor
          localStorage.setItem('simhastha_session', JSON.stringify(sess))
        } catch (_) {}
        toast.success(isHindi ? '✅ श्रद्धालु विवरण सफलतापूर्वक सहेजा गया!' : '✅ Pilgrim details updated successfully!')
        setShowProfileModal(false)
        sessionStorage.setItem('dismissed_profile_prompt', 'true')
      } else {
        toast.error(data.error || 'Failed to update profile')
      }
    } catch (err) {
      toast.error('Error saving profile: ' + err.message)
    } finally {
      setProfileSaving(false)
    }
  }

  const cards = [
    {
      icon: '🗺️',
      label: t('visitor.mapCardTitle'),
      desc: t('visitor.mapCardDesc'),
      href: '/visitor/map',
      color: '#0D9488'
    },
    {
      icon: '🧭',
      label: t('visitor.plannerCardTitle'),
      desc: t('visitor.plannerCardDesc'),
      href: '/visitor/map?planner=1',
      color: '#F97316'
    },
    {
      icon: '🎫',
      label: isGuest && !visitor ? t('common.register') : t('visitor.passCardTitle'),
      desc: isGuest && !visitor ? (isHindi ? 'निःशुल्क डिजिटल क्यूआर पास प्राप्त करें' : 'Get your official digital entrance pass') : t('visitor.passCardDesc'),
      href: isGuest && !visitor ? '/visitor/register' : '/visitor/pass',
      color: '#2563EB'
    },
    {
      icon: '👨‍👩‍👧',
      label: t('visitor.familyCardTitle'),
      desc: t('visitor.familyCardDesc'),
      href: '/visitor/family',
      color: '#3B82F6'
    },
    {
      icon: '📋',
      label: t('visitor.historyCardTitle'),
      desc: t('visitor.historyCardDesc'),
      href: '/visitor/history',
      color: '#0284C7'
    },
    {
      icon: '🆘',
      label: t('visitor.helpCardTitle'),
      desc: t('visitor.helpCardDesc'),
      href: '/visitor/help',
      color: '#DC2626'
    },
  ]

  if (loading) {
    return <div style={{ textAlign: 'center', padding: '60px', color: tm.textSecondary }}>{t('common.loading')}</div>
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
      {/* ── 1. Pre-Simhastha 2028 Advance Historical Notice Banner ── */}
      <div style={{
        background: isDark ? 'rgba(13,148,136,0.12)' : '#F0FDFA',
        border: `1.5px solid ${isDark ? '#1E375B' : '#99F6E4'}`,
        borderRadius: '16px', padding: '14px 20px',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        flexWrap: 'wrap', gap: '12px'
      }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
          <Sparkles size={20} color="#0D9488" style={{ marginTop: '2px', flexShrink: 0 }} />
          <div>
            <div style={{ fontSize: '13.5px', fontWeight: 800, color: isDark ? '#2DD4BF' : '#0F766E' }}>
              {t('historical.bannerTitle')}
            </div>
            <p style={{ fontSize: '12px', color: isDark ? '#A7B3C5' : '#475569', margin: '3px 0 0', lineHeight: 1.5 }}>
              {t('historical.bannerNotice')}
            </p>
          </div>
        </div>
        <span style={{
          fontSize: '11px', fontWeight: 800, padding: '4px 10px', borderRadius: '6px',
          background: isDark ? '#17243A' : '#CCFBF1', color: isDark ? '#2DD4BF' : '#0F766E',
          border: `1px solid ${isDark ? '#29374B' : '#99F6E4'}`
        }}>
          {t('sources.historical')} · {isHindi ? 'अग्रिम मार्गदर्शन' : 'Advance Guidance'}
        </span>
      </div>

      {/* ── 2. Live Public Crowd Advisory Bar (if active alerts exist) ── */}
      {publicAdvisories.length > 0 && (
        <div style={{
          background: isDark ? 'rgba(220,38,38,0.14)' : '#FEF2F2',
          border: `1.5px solid ${isDark ? '#5C1D1D' : '#FCA5A5'}`,
          borderRadius: '16px', padding: '14px 20px',
          display: 'flex', flexDirection: 'column', gap: '8px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#DC2626', fontWeight: 800, fontSize: '13px' }}>
            <Bell size={16} className="animate-bounce" />
            <span>{t('alerts.bannerLive')}</span>
          </div>
          {publicAdvisories.map(adv => (
            <div key={adv.id} style={{ fontSize: '13px', color: isDark ? '#FCA5A5' : '#991B1B', fontWeight: 600 }}>
              • {isHindi ? adv.messageHi : adv.messageEn}
            </div>
          ))}
        </div>
      )}

      {/* ── 3. Pilgrim Welcome Banner ── */}
      <motion.div
        initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
        style={{
          background: 'linear-gradient(135deg, #142B4A 0%, #2563EB 100%)',
          borderRadius: '20px', padding: '30px', color: '#FFFFFF',
          position: 'relative', overflow: 'hidden',
          boxShadow: '0 10px 30px rgba(20,43,74,0.18)'
        }}
      >
        <div style={{ position: 'absolute', right: '-20px', top: '-20px', width: '160px', height: '160px', background: 'rgba(255,255,255,0.05)', borderRadius: '50%' }} />
        <div style={{ position: 'absolute', right: '40px', bottom: '-40px', width: '100px', height: '100px', background: 'rgba(13,148,136,0.2)', borderRadius: '50%' }} />

        <div style={{ position: 'relative' }}>
          <div style={{ fontSize: '11px', fontWeight: 700, color: 'rgba(255,255,255,0.7)', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: '8px' }}>
            {t('visitor.welcomeTitle')}
          </div>
          <h1 style={{ fontSize: '26px', fontWeight: 900, marginBottom: '6px', letterSpacing: '-0.01em' }}>
            {visitor?.full_name ? `Namaste, ${String(visitor.full_name).trim().split(' ')[0]}! 🙏` : t('visitor.welcomePilgrim')}
          </h1>
          <p style={{ fontSize: '14px', color: 'rgba(255,255,255,0.8)', marginBottom: '20px' }}>
            {t('visitor.welcomeSub')}
          </p>

          {visitor ? (
            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
              <div style={{ background: 'rgba(255,255,255,0.12)', border: '1px solid rgba(255,255,255,0.25)', borderRadius: '10px', padding: '8px 14px' }}>
                <div style={{ fontSize: '10px', color: 'rgba(255,255,255,0.6)', textTransform: 'uppercase' }}>{t('visitor.visitorId')}</div>
                <div style={{ fontSize: '15px', fontWeight: 800, color: '#FDE047' }}>{visitor.visitor_id}</div>
              </div>
              <div style={{ background: 'rgba(255,255,255,0.12)', border: '1px solid rgba(255,255,255,0.25)', borderRadius: '10px', padding: '8px 14px' }}>
                <div style={{ fontSize: '10px', color: 'rgba(255,255,255,0.6)', textTransform: 'uppercase' }}>{t('visitor.originCity')}</div>
                <div style={{ fontSize: '15px', fontWeight: 800, color: '#FFFFFF' }}>
                  {visitor.city && visitor.city !== 'Ujjain Pilgrim' ? `${visitor.city}, ${visitor.state || 'MP'}` : (isHindi ? 'निर्दिष्ट नहीं' : 'Not Specified')}
                </div>
              </div>
              <div style={{ background: 'rgba(34,197,94,0.22)', border: '1px solid rgba(34,197,94,0.35)', borderRadius: '10px', padding: '8px 14px' }}>
                <div style={{ fontSize: '10px', color: '#86EFAC', textTransform: 'uppercase' }}>{t('visitor.passStatus')}</div>
                <div style={{ fontSize: '14px', fontWeight: 800, color: '#4ADE80' }}>✓ {t('visitor.activePass')}</div>
              </div>
              <button
                type="button"
                onClick={() => setShowProfileModal(true)}
                style={{
                  background: 'rgba(255,255,255,0.2)', border: '1px solid rgba(255,255,255,0.35)',
                  borderRadius: '10px', padding: '9px 14px', color: '#FFF', fontSize: '12.5px',
                  fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px'
                }}
              >
                <Edit3 size={13} />
                <span>{t('visitor.editDetails')}</span>
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
              <div style={{ background: 'rgba(255,255,255,0.12)', border: '1px solid rgba(255,255,255,0.25)', borderRadius: '10px', padding: '8px 14px' }}>
                <div style={{ fontSize: '10px', color: 'rgba(255,255,255,0.6)', textTransform: 'uppercase' }}>Mode</div>
                <div style={{ fontSize: '14px', fontWeight: 800, color: '#93C5FD' }}>{t('common.guestMode')}</div>
              </div>
              <Link
                to="/visitor/register"
                style={{
                  background: '#0D9488', color: '#FFF', textDecoration: 'none',
                  padding: '9px 16px', borderRadius: '10px', fontSize: '13px', fontWeight: 800,
                  display: 'inline-flex', alignItems: 'center', gap: '6px'
                }}
              >
                <span>🎫 {t('visitor.getOfficialPass')}</span>
              </Link>
            </div>
          )}
        </div>
      </motion.div>

      {/* ── 4. Quick Access Grid Cards ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '16px' }}>
        {cards.map((card, i) => (
          <motion.div key={i} whileHover={{ y: -3 }}>
            <Link
              to={card.href}
              style={{
                display: 'block',
                background: tm.card,
                border: `1px solid ${tm.border}`,
                borderRadius: '18px', padding: '22px',
                textDecoration: 'none',
                boxShadow: tm.shadow,
                transition: 'all 0.15s ease'
              }}
            >
              <div style={{ fontSize: '30px', marginBottom: '10px' }}>{card.icon}</div>
              <div style={{ fontSize: '15px', fontWeight: 800, color: tm.textPrimary, marginBottom: '4px' }}>
                {card.label}
              </div>
              <div style={{ fontSize: '12px', color: tm.textSecondary, marginBottom: '14px', lineHeight: 1.4 }}>
                {card.desc}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '12px', fontWeight: 700, color: card.color }}>
                <span>{isHindi ? 'खोलें' : 'Open'}</span>
                <ArrowRight size={13} />
              </div>
            </Link>
          </motion.div>
        ))}
      </div>

      {/* ── 5. Simhastha Shahi Snan Upcoming Dates ── */}
      <UpcomingEventsSection />

      {/* ── 6. Checkpoint Scan Records ── */}
      <div style={{
        background: tm.card,
        border: `1px solid ${tm.border}`,
        borderRadius: '18px', padding: '22px',
        boxShadow: tm.shadow
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
          <h3 style={{ fontSize: '15px', fontWeight: 800, color: tm.textPrimary, margin: 0 }}>
            {t('visitor.recentCheckpoints')}
          </h3>
          <Link to="/visitor/history" style={{ fontSize: '12.5px', color: '#2563EB', fontWeight: 700, textDecoration: 'none' }}>
            {isHindi ? 'सभी देखें →' : 'View all →'}
          </Link>
        </div>

        {recentScans.length === 0 ? (
          <div style={{ textAlign: 'center', color: tm.textMuted, padding: '24px 0', fontSize: '13px' }}>
            {t('visitor.noScansYet')}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {recentScans.map(s => (
              <div key={s.id} style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                padding: '10px 14px', borderRadius: '10px',
                background: tm.cardSubtle, border: `1px solid ${tm.borderSoft}`
              }}>
                <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                  <span style={{
                    background: s.scan_type === 'ENTRY' ? '#DCFCE7' : '#FEF3C7',
                    color: s.scan_type === 'ENTRY' ? '#15803D' : '#B45309',
                    padding: '3px 8px', borderRadius: '6px', fontSize: '11px', fontWeight: 800
                  }}>
                    {s.scan_type}
                  </span>
                  <span style={{ fontSize: '13px', color: tm.textPrimary, fontWeight: 700 }}>
                    {s.checkpoint}
                  </span>
                </div>
                <span style={{ fontSize: '12px', color: tm.textMuted }}>
                  {new Date(s.scanned_at).toLocaleTimeString(isHindi ? 'hi-IN' : 'en-IN')}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── 7. Profile Edit Modal ── */}
      {showProfileModal && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 9999,
          background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(4px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px'
        }}>
          <div style={{
            background: tm.card, border: `1px solid ${tm.border}`,
            borderRadius: '24px', padding: '28px', maxWidth: '500px', width: '100%',
            boxShadow: '0 25px 50px -12px rgba(0,0,0,0.3)', display: 'flex', flexDirection: 'column', gap: '16px'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <h3 style={{ fontSize: '18px', fontWeight: 800, color: tm.textPrimary, margin: 0 }}>
                  {t('visitor.completeDetails')}
                </h3>
                <p style={{ fontSize: '12px', color: tm.textSecondary, margin: '2px 0 0' }}>
                  {isHindi ? 'सत्यापित पास हेतु अपना शहर, राज्य व मोबाइल नंबर दर्ज करें' : 'Set your real City, State, and Phone number for your official pass'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowProfileModal(false)}
                style={{ background: 'none', border: 'none', color: tm.textMuted, cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ fontSize: '12px', fontWeight: 700, color: tm.textSecondary, display: 'block', marginBottom: '4px' }}>
                  {t('visitor.city')} *
                </label>
                <input
                  type="text"
                  required
                  placeholder={isHindi ? "उदा. इंदौर, भोपाल, जयपुर" : "e.g. Indore, Jaipur, Lucknow"}
                  value={editForm.city}
                  onChange={e => setEditForm({ ...editForm, city: e.target.value })}
                  style={{
                    width: '100%', padding: '10px 12px', borderRadius: '10px',
                    border: `1px solid ${tm.inputBorder}`, background: tm.inputBg,
                    color: tm.textPrimary, fontSize: '13px', outline: 'none'
                  }}
                />
              </div>

              <div>
                <label style={{ fontSize: '12px', fontWeight: 700, color: tm.textSecondary, display: 'block', marginBottom: '4px' }}>
                  {t('visitor.state')} *
                </label>
                <select
                  value={editForm.state}
                  onChange={e => setEditForm({ ...editForm, state: e.target.value })}
                  style={{
                    width: '100%', padding: '10px 12px', borderRadius: '10px',
                    border: `1px solid ${tm.inputBorder}`, background: tm.inputBg,
                    color: tm.textPrimary, fontSize: '13px', outline: 'none'
                  }}
                >
                  {INDIAN_STATES.map(st => (
                    <option key={st} value={st}>{st}</option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ fontSize: '12px', fontWeight: 700, color: tm.textSecondary, display: 'block', marginBottom: '4px' }}>
                  {t('visitor.phone10Digit')}
                </label>
                <input
                  type="tel"
                  maxLength={10}
                  placeholder="9876543210"
                  value={editForm.phone}
                  onChange={e => setEditForm({ ...editForm, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })}
                  style={{
                    width: '100%', padding: '10px 12px', borderRadius: '10px',
                    border: `1px solid ${tm.inputBorder}`, background: tm.inputBg,
                    color: tm.textPrimary, fontSize: '13px', outline: 'none', fontFamily: 'monospace'
                  }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '6px' }}>
                <button
                  type="button"
                  onClick={() => setShowProfileModal(false)}
                  style={{
                    padding: '8px 14px', borderRadius: '8px', fontSize: '12.5px', fontWeight: 600,
                    background: tm.cardSubtle, border: `1px solid ${tm.border}`, color: tm.textSecondary, cursor: 'pointer'
                  }}
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={profileSaving}
                  style={{
                    padding: '8px 18px', borderRadius: '8px', fontSize: '12.5px', fontWeight: 800,
                    background: '#2563EB', color: '#FFF', border: 'none', cursor: 'pointer'
                  }}
                >
                  {profileSaving ? t('common.loading') : t('visitor.saveDetails')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
