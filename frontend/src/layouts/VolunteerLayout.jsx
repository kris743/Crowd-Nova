import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard, QrCode, Users, Search, AlertTriangle, LogOut,
  Shield, Menu, X, CheckCircle2, Bell, Compass
} from 'lucide-react'
import { useLanguage } from '../contexts/LanguageContext'
import { useTheme } from '../contexts/ThemeContext'
import HeaderControls from '../components/HeaderControls'

export default function VolunteerLayout() {
  const navigate = useNavigate()
  const { t, isHindi } = useLanguage()
  const { isDark, tokens: tm } = useTheme()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const NAV = [
    { path: '/volunteer',           icon: LayoutDashboard, label: t('nav.myDashboard') },
    { path: '/volunteer/scanner',   icon: QrCode,          label: t('nav.qrScanner') },
    { path: '/volunteer/crowd',     icon: Users,           label: t('common.crowdStatus') },
    { path: '/volunteer/lost',      icon: Search,          label: isHindi ? 'गुमशुदा सहायता' : 'Lost & Found' },
    { path: '/volunteer/emergency', icon: AlertTriangle,   label: t('common.safety') },
  ]

  const handleLogout = () => {
    localStorage.removeItem('simhastha_volunteer_session')
    if (localStorage.getItem('simhastha_role') === 'volunteer') {
      localStorage.removeItem('simhastha_role')
    }
    navigate('/volunteer/login')
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: isDark ? '#0B1220' : '#F8FAFC',
      color: isDark ? '#F1F5F9' : '#172033',
      fontFamily: 'Inter, sans-serif',
      transition: 'background-color 0.2s ease'
    }}>
      {/* ── Top Header Navigation ── */}
      <header style={{
        position: 'sticky', top: 0, zIndex: 100,
        background: isDark ? '#111C2E' : '#FFFFFF',
        borderBottom: `1px solid ${isDark ? '#29374B' : '#E2E8F0'}`,
        boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
        height: '64px',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '0 20px',
        transition: 'all 0.2s ease'
      }}>
        {/* Left Brand */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{
            width: '36px', height: '36px',
            background: 'linear-gradient(135deg, #0D9488, #2563EB)',
            borderRadius: '10px',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '18px'
          }}>
            🦺
          </div>
          <div>
            <div style={{ fontWeight: 800, fontSize: '14px', color: isDark ? '#F1F5F9' : '#142B4A', letterSpacing: '-0.01em' }}>
              {isHindi ? 'सिंहस्थ सेवा दल' : 'SIMHASTHA SEVA'}
            </div>
            <div style={{ fontSize: '10px', color: '#0D9488', fontWeight: 700, letterSpacing: '0.05em' }}>
              {isHindi ? 'मैदानी स्वयंसेवक पोर्टल' : 'FIELD VOLUNTEER CORPS'}
            </div>
          </div>
        </div>

        {/* Desktop Navigation Links */}
        <nav style={{ display: 'flex', alignItems: 'center', gap: '6px' }} className="hidden md:flex">
          {NAV.map(item => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === '/volunteer'}
                style={({ isActive }) => ({
                  display: 'flex', alignItems: 'center', gap: '6px',
                  padding: '7px 12px', borderRadius: '8px',
                  fontSize: '13px', fontWeight: isActive ? 700 : 500,
                  textDecoration: 'none',
                  color: isActive ? '#0D9488' : (isDark ? '#A7B3C5' : '#64748B'),
                  background: isActive ? (isDark ? 'rgba(13,148,136,0.15)' : 'rgba(13,148,136,0.08)') : 'transparent',
                  border: `1px solid ${isActive ? (isDark ? 'rgba(13,148,136,0.3)' : 'rgba(13,148,136,0.2)') : 'transparent'}`,
                  transition: 'all 0.15s ease'
                })}
              >
                <Icon size={15} />
                <span>{item.label}</span>
              </NavLink>
            )
          })}
        </nav>

        {/* Right Controls & Logout */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <HeaderControls />

          <button
            onClick={handleLogout}
            style={{
              display: 'flex', alignItems: 'center', gap: '6px',
              padding: '6px 12px', borderRadius: '8px',
              fontSize: '12px', fontWeight: 600,
              background: isDark ? '#17243A' : '#F1F5F9',
              border: `1px solid ${isDark ? '#29374B' : '#E2E8F0'}`,
              color: '#EF4444',
              cursor: 'pointer',
              transition: 'all 0.15s ease'
            }}
          >
            <LogOut size={13} />
            <span className="hidden sm:inline">{t('common.signOut')}</span>
          </button>

          {/* Mobile hamburger */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden"
            style={{
              padding: '6px', background: 'transparent',
              border: 'none', cursor: 'pointer',
              color: isDark ? '#F1F5F9' : '#142B4A'
            }}
          >
            {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </header>

      {/* Mobile Menu Dropdown */}
      {mobileMenuOpen && (
        <div style={{
          background: isDark ? '#111C2E' : '#FFFFFF',
          borderBottom: `1px solid ${isDark ? '#29374B' : '#E2E8F0'}`,
          padding: '12px 16px',
          display: 'flex', flexDirection: 'column', gap: '6px'
        }} className="md:hidden">
          {NAV.map(item => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === '/volunteer'}
                onClick={() => setMobileMenuOpen(false)}
                style={({ isActive }) => ({
                  display: 'flex', alignItems: 'center', gap: '10px',
                  padding: '10px 14px', borderRadius: '8px',
                  fontSize: '14px', fontWeight: 600,
                  textDecoration: 'none',
                  color: isActive ? '#0D9488' : (isDark ? '#F1F5F9' : '#172033'),
                  background: isActive ? (isDark ? 'rgba(13,148,136,0.18)' : 'rgba(13,148,136,0.08)') : 'transparent'
                })}
              >
                <Icon size={16} />
                <span>{item.label}</span>
              </NavLink>
            )
          })}
        </div>
      )}

      {/* Main Content Container */}
      <main style={{ maxWidth: '1100px', margin: '0 auto', padding: '24px 16px 60px' }}>
        <Outlet />
      </main>
    </div>
  )
}
