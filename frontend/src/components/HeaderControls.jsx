import { useLanguage } from '../contexts/LanguageContext'
import { useTheme } from '../contexts/ThemeContext'
import { Sun, Moon, Languages } from 'lucide-react'

export default function HeaderControls({ variant = 'default' }) {
  const { language, setLanguage, isHindi } = useLanguage()
  const { theme, toggleTheme, isDark, tokens: t } = useTheme()

  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
      {/* ── Language Switcher (English / हिंदी) ── */}
      <div style={{
        display: 'inline-flex',
        alignItems: 'center',
        background: isDark ? '#17243A' : '#F1F5F9',
        border: `1px solid ${isDark ? '#29374B' : '#E2E8F0'}`,
        borderRadius: '8px',
        padding: '2px',
        fontSize: '12px',
        fontWeight: 700
      }}>
        <button
          type="button"
          onClick={() => setLanguage('en')}
          title="Switch to English"
          style={{
            padding: '4px 8px',
            borderRadius: '6px',
            border: 'none',
            background: language === 'en' ? (isDark ? '#2563EB' : '#FFFFFF') : 'transparent',
            color: language === 'en' ? (isDark ? '#FFFFFF' : '#142B4A') : (isDark ? '#A7B3C5' : '#64748B'),
            boxShadow: language === 'en' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
            cursor: 'pointer',
            transition: 'all 0.15s ease'
          }}
        >
          EN
        </button>
        <button
          type="button"
          onClick={() => setLanguage('hi')}
          title="हिंदी में बदलें"
          style={{
            padding: '4px 8px',
            borderRadius: '6px',
            border: 'none',
            background: language === 'hi' ? (isDark ? '#2563EB' : '#FFFFFF') : 'transparent',
            color: language === 'hi' ? (isDark ? '#FFFFFF' : '#142B4A') : (isDark ? '#A7B3C5' : '#64748B'),
            boxShadow: language === 'hi' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
            cursor: 'pointer',
            transition: 'all 0.15s ease'
          }}
        >
          हिं
        </button>
      </div>

      {/* ── Theme Switcher (Light / Dark) ── */}
      <button
        type="button"
        onClick={toggleTheme}
        title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        style={{
          width: '32px',
          height: '32px',
          borderRadius: '8px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: isDark ? '#17243A' : '#F1F5F9',
          border: `1px solid ${isDark ? '#29374B' : '#E2E8F0'}`,
          color: isDark ? '#FBBF24' : '#142B4A',
          cursor: 'pointer',
          transition: 'all 0.15s ease'
        }}
      >
        {isDark ? <Sun size={15} /> : <Moon size={15} />}
      </button>
    </div>
  )
}
