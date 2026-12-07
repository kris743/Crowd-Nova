import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Menu, X, ChevronDown } from 'lucide-react'
import { useLanguage } from '../../contexts/LanguageContext'
import { useTheme } from '../../contexts/ThemeContext'
import HeaderControls from '../HeaderControls'

export default function PublicNav() {
  const { t, isHindi } = useLanguage()
  const { isDark, tokens: tm } = useTheme()
  const [scrolled,     setScrolled]     = useState(false)
  const [mobileOpen,   setMobileOpen]   = useState(false)
  const navigate = useNavigate()

  const NAV_LINKS = [
    { label: t('common.home'),           href: '/' },
    { label: t('common.about'),          href: '/about' },
    { label: t('common.guide'),          href: '/guide' },
    { label: t('common.facilities'),     href: '/facilities' },
    { label: t('common.safety'),         href: '/safety' },
    { label: t('common.crowdStatus'),     href: '/crowd-status', badge: 'LIVE' },
  ]

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20)
    window.addEventListener('scroll', onScroll)
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <>
      <nav style={{
        position: 'fixed', top: 0, left: 0, right: 0, zIndex: 1000,
        background: isDark
          ? (scrolled ? 'rgba(11, 18, 32, 0.95)' : 'rgba(11, 18, 32, 0.85)')
          : (scrolled ? 'rgba(255, 255, 255, 0.95)' : 'rgba(255, 255, 255, 0.85)'),
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        borderBottom: `1px solid ${isDark ? '#29374B' : (scrolled ? '#E2E8F0' : 'transparent')}`,
        height: '64px',
        transition: 'all 0.3s ease',
      }}>
        <div className="section-container" style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>

          {/* Logo */}
          <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: '10px', textDecoration: 'none' }}>
            <div style={{
              width: '36px', height: '36px',
              background: 'linear-gradient(135deg, #142B4A, #2563EB)',
              borderRadius: '10px',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '18px', flexShrink: 0,
            }}>🏛️</div>
            <div>
              <div style={{ fontWeight: 800, fontSize: '15px', color: isDark ? '#F1F5F9' : '#172033', letterSpacing: '-0.01em' }}>
                {isHindi ? 'सिंहस्थ 2028' : 'SIMHASTHA'}
              </div>
              <div style={{ fontWeight: 600, fontSize: '10px', color: '#0D9488', letterSpacing: '0.08em' }}>
                {isHindi ? 'स्मार्ट सिस्टम' : 'SMART SYSTEM'}
              </div>
            </div>
          </Link>

          {/* Desktop nav */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }} className="desktop-nav">
            {NAV_LINKS.map(link => (
              <NavLink key={link.href} to={link.href}
                style={({ isActive }) => ({
                  display: 'flex', alignItems: 'center', gap: '5px',
                  padding: '6px 12px', borderRadius: '8px',
                  textDecoration: 'none', fontSize: '13px', fontWeight: 500,
                  color: isActive ? '#2563EB' : (isDark ? '#A7B3C5' : '#475569'),
                  background: isActive ? (isDark ? 'rgba(37,99,235,0.2)' : 'rgba(37,99,235,0.08)') : 'transparent',
                  transition: 'all 0.15s ease',
                })}>
                {link.label}
                {link.badge && (
                  <span style={{ fontSize: '9px', fontWeight: 700, background: '#16A34A', color: '#fff', padding: '1px 5px', borderRadius: '99px' }}>
                    {link.badge}
                  </span>
                )}
              </NavLink>
            ))}
          </div>

          {/* Controls & CTA buttons */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            {/* Bilingual and Theme Toggles */}
            <HeaderControls />

            <Link to="/auth/login" style={{
              padding: '7px 14px', borderRadius: '8px',
              fontSize: '13px', fontWeight: 600,
              color: isDark ? '#F1F5F9' : '#172033', textDecoration: 'none',
              border: `1px solid ${isDark ? '#29374B' : '#CBD5E1'}`,
              background: isDark ? '#17243A' : '#fff',
              transition: 'all 0.15s',
            }}>
              {t('common.login')}
            </Link>
            <Link to="/visitor/register" style={{
              padding: '8px 16px', borderRadius: '8px',
              fontSize: '13px', fontWeight: 700,
              color: '#FFFFFF', textDecoration: 'none',
              background: '#2563EB',
              boxShadow: '0 2px 8px rgba(37,99,235,0.25)',
              transition: 'all 0.15s ease'
            }}>
              {t('common.register')}
            </Link>
            <button onClick={() => setMobileOpen(!mobileOpen)}
              style={{ display: 'none', padding: '6px', background: 'transparent', border: 'none', cursor: 'pointer', color: isDark ? '#F1F5F9' : '#374151' }}
              className="mobile-menu-btn">
              {mobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile menu */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            style={{
              position: 'fixed', top: '64px', left: 0, right: 0, zIndex: 999,
              background: '#fff', borderBottom: '1px solid #E5E7EB',
              padding: '12px 24px',
            }}>
            {NAV_LINKS.map(link => (
              <Link key={link.href} to={link.href}
                onClick={() => setMobileOpen(false)}
                style={{ display: 'block', padding: '10px 0', fontSize: '15px', color: '#374151', textDecoration: 'none', borderBottom: '1px solid #F3F4F6' }}>
                {link.label}
              </Link>
            ))}
            <div style={{ paddingTop: '12px', display: 'flex', gap: '8px' }}>
              <Link to="/auth/login" onClick={() => setMobileOpen(false)} style={{ flex: 1, textAlign: 'center', padding: '10px', border: '1px solid #E5E7EB', borderRadius: '8px', color: '#374151', textDecoration: 'none', fontWeight: 600, fontSize: '14px' }}>Login</Link>
              <Link to="/visitor/register" onClick={() => setMobileOpen(false)} style={{ flex: 1, textAlign: 'center', padding: '10px', background: '#F97316', borderRadius: '8px', color: '#fff', textDecoration: 'none', fontWeight: 600, fontSize: '14px' }}>Register</Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <style>{`
        @media (max-width: 768px) {
          .desktop-nav { display: none !important; }
          .mobile-menu-btn { display: flex !important; }
        }
      `}</style>
    </>
  )
}
