import { useState, useEffect } from 'react'
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom'
import { Home, QrCode, Users, Clock, HelpCircle, LogOut, MapPin, Sparkles, UserPlus, X, Lock } from 'lucide-react'
import VisitorChatbot from '../components/VisitorChatbot'
import HeaderControls from '../components/HeaderControls'
import { useLanguage } from '../contexts/LanguageContext'
import { useTheme } from '../contexts/ThemeContext'

export default function VisitorLayout() {
  const { t, isHindi } = useLanguage()
  const { isDark, tokens: tm } = useTheme()
  const navigate = useNavigate()
  const location = useLocation()
  const [isGuest, setIsGuest] = useState(false)
  const [showAuthGateModal, setShowAuthGateModal] = useState(false)
  const [blockedFeatureName, setBlockedFeatureName] = useState('')

  const NAV = [
    { path: '/visitor',         icon: Home,       label: t('nav.myDashboard') },
    { path: '/visitor/map',     icon: MapPin,     label: t('nav.interactiveMap') },
    { path: '/visitor/pass',    icon: QrCode,     label: t('nav.myQRPass'),     requiresAuth: true },
    { path: '/visitor/family',  icon: Users,      label: t('nav.myFamily'),      requiresAuth: true },
    { path: '/visitor/history', icon: Clock,      label: t('nav.visitHistory'),  requiresAuth: true },
    { path: '/visitor/help',    icon: HelpCircle, label: t('nav.helpEmergency') },
  ]

  useEffect(() => {
    const guestFlag = localStorage.getItem('simhastha_guest') === 'true'
    setIsGuest(guestFlag)
  }, [location.pathname])

  const handleNavClick = (e, item) => {
    if (isGuest && item.requiresAuth) {
      e.preventDefault()
      setBlockedFeatureName(item.label)
      setShowAuthGateModal(true)
    }
  }

  const handleSignOut = () => {
    localStorage.removeItem('simhastha_guest')
    localStorage.removeItem('simhastha_session')
    navigate('/auth/login')
  }

  return (
    <div style={{ minHeight:'100vh', background: tm.bg, color: tm.textPrimary, transition: 'background-color 0.2s ease' }}>

      {/* Guest Mode Accessibility Banner (Part 9) */}
      {isGuest && (
        <div style={{
          background: 'linear-gradient(90deg, #142B4A 0%, #2563EB 100%)',
          color: '#FFFFFF', padding: '10px 24px', fontSize: '12px', fontWeight: 600,
          display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Sparkles size={14} className="text-teal-300" />
            <span>
              <strong>{isHindi ? 'श्रद्धालु अतिथि मोड: ' : 'Pilgrim Guest Mode: '}</strong>
              {t('visitor.guestNotice')}
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <button
              onClick={() => navigate('/visitor/register')}
              style={{
                background: '#0D9488', color: '#FFF', border: 'none', borderRadius: '6px',
                padding: '5px 12px', fontSize: '11px', fontWeight: 800, cursor: 'pointer'
              }}
            >
              {t('visitor.getOfficialPass')}
            </button>
            <button
              onClick={() => navigate('/auth/login')}
              style={{
                background: 'rgba(255,255,255,0.15)', color: '#FFF', border: '1px solid rgba(255,255,255,0.3)',
                borderRadius: '6px', padding: '5px 12px', fontSize: '11px', fontWeight: 700, cursor: 'pointer'
              }}
            >
              {t('common.login')}
            </button>
          </div>
        </div>
      )}

      {/* Top nav */}
      <nav style={{
        background: tm.sidebarBg,
        borderBottom: `1px solid ${tm.border}`,
        position: 'sticky', top: 0, zIndex: 50, height: '62px',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 24px',
        transition: 'background-color 0.2s ease'
      }}>
        <div style={{ display:'flex', alignItems:'center', gap:'10px' }}>
          <div style={{ width:'34px', height:'34px', background:'linear-gradient(135deg,#142B4A,#2563EB)', borderRadius:'9px', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'16px' }}>🏛️</div>
          <div>
            <div style={{ fontWeight:800, fontSize:'13px', color: tm.textPrimary }}>
              {isHindi ? 'सिंहस्थ स्मार्ट' : 'SIMHASTHA SMART'}
            </div>
            <div style={{ fontSize:'10px', color:'#0D9488', fontWeight: 700 }}>
              {isGuest ? (isHindi ? 'श्रद्धालु अतिथि' : 'PILGRIM GUEST') : (isHindi ? 'श्रद्धालु पोर्टल' : 'VISITOR PORTAL')}
            </div>
          </div>
        </div>

        <div style={{ display:'flex', gap:'4px', overflowX: 'auto' }}>
          {NAV.map(item => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path==='/visitor'}
                onClick={e => handleNavClick(e, item)}
                style={({ isActive }) => ({
                  display:'flex', alignItems:'center', gap:'6px', padding:'7px 12px',
                  borderRadius:'8px', textDecoration:'none', fontSize:'13px', fontWeight:600,
                  color: isActive ? (isDark ? '#60A5FA' : '#2563EB') : tm.textSecondary,
                  background: isActive ? (isDark ? 'rgba(37,99,235,0.2)' : 'rgba(37,99,235,0.08)') : 'transparent',
                  transition: 'all 0.15s ease'
                })}
              >
                <Icon size={14} /> {item.label}
              </NavLink>
            )
          })}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          {/* Header Controls (Bilingual + Theme Toggle) */}
          <HeaderControls />

          <button
            onClick={handleSignOut}
            style={{
              display:'flex', alignItems:'center', gap:'6px', padding:'7px 12px',
              background: tm.cardSubtle, border: `1px solid ${tm.border}`, borderRadius:'8px',
              color: tm.textSecondary, fontSize:'13px', cursor:'pointer', fontFamily:'inherit', fontWeight:600
            }}
          >
            <LogOut size={13} /> {isGuest ? t('common.exitGuest') : t('common.signOut')}
          </button>
        </div>
      </nav>

      <main style={{ padding:'32px 24px', maxWidth:'1100px', margin:'0 auto' }}>
        <Outlet />
      </main>

      <VisitorChatbot />

      {/* ── Auth Gate Modal for Guest trying to access private pass features ── */}
      {showAuthGateModal && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 9999,
          background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px'
        }}>
          <div style={{
            background: '#FFFFFF', borderRadius: '20px', padding: '28px',
            maxWidth: '440px', width: '100%', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)',
            display: 'flex', flexDirection: 'column', gap: '16px'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: 'rgba(249,115,22,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Lock size={18} color="#F97316" />
                </div>
                <div>
                  <h3 style={{ fontSize: '16px', fontWeight: 800, color: '#0F172A', margin: 0 }}>
                    {blockedFeatureName} Requires Account
                  </h3>
                  <p style={{ fontSize: '12px', color: '#64748B', margin: '2px 0 0' }}>
                    Generate your verified QR pass in 30 seconds
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowAuthGateModal(false)}
                style={{ background: 'none', border: 'none', color: '#94A3B8', cursor: 'pointer', padding: '4px' }}
              >
                <X size={18} />
              </button>
            </div>

            <p style={{ fontSize: '13px', color: '#475569', lineHeight: 1.5, margin: 0 }}>
              As a <strong>Pilgrim Guest</strong>, you can freely use the Interactive Map, view crowd alerts, check temple timings, and chat with the AI assistant. To issue your official QR entrance pass or manage family members, please create a free visitor account or sign in.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '4px' }}>
              <button
                onClick={() => { setShowAuthGateModal(false); navigate('/auth/login') }}
                style={{
                  padding: '11px', borderRadius: '10px', fontSize: '13px', fontWeight: 800,
                  background: '#F97316', color: '#FFF', border: 'none', cursor: 'pointer'
                }}
              >
                Sign in with Google or Email
              </button>
              <button
                onClick={() => { setShowAuthGateModal(false); navigate('/visitor/register') }}
                style={{
                  padding: '11px', borderRadius: '10px', fontSize: '13px', fontWeight: 700,
                  background: '#F8FAFC', color: '#1E293B', border: '1px solid #CBD5E1', cursor: 'pointer'
                }}
              >
                Register New Visitor Pass (Free)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
