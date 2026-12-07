import { createContext, useContext, useState, useEffect } from 'react'

export function getThemeTokens(theme) {
  const isLight = theme === 'light'
  return {
    theme: isLight ? 'light' : 'dark',
    isLight,
    isDark: !isLight,
    isNavy: false, // Legacy compatibility flag mapped to dark mode

    // ── LIGHT PALETTE ──
    // Background: #F8FAFC | Surface: #FFFFFF | Text: #172033 | Secondary: #64748B | Border: #E2E8F0
    // ── DARK PALETTE ──
    // Background: #0B1220 | Surface: #111C2E | Sec Surface: #17243A | Text: #F1F5F9 | Sec: #A7B3C5 | Border: #29374B

    bg: isLight ? '#F8FAFC' : '#0B1220',
    sidebarBg: isLight ? '#FFFFFF' : '#111C2E',
    card: isLight ? '#FFFFFF' : '#111C2E',
    cardSubtle: isLight ? '#F1F5F9' : '#17243A',
    cardHover: isLight ? '#F8FAFC' : '#1E2D44',
    border: isLight ? '#E2E8F0' : '#29374B',
    borderSoft: isLight ? '#F1F5F9' : '#1E2D44',
    textPrimary: isLight ? '#172033' : '#F1F5F9',
    textSecondary: isLight ? '#64748B' : '#A7B3C5',
    textMuted: isLight ? '#94A3B8' : '#76859B',
    inputBg: isLight ? '#FFFFFF' : '#17243A',
    inputBorder: isLight ? '#CBD5E1' : '#29374B',
    shadow: isLight
      ? '0 1px 3px 0 rgba(0, 0, 0, 0.05), 0 1px 2px -1px rgba(0, 0, 0, 0.05)'
      : '0 4px 20px rgba(0, 0, 0, 0.45)',
    accent: isLight ? '#2563EB' : '#60A5FA',
    accentTeal: isLight ? '#0D9488' : '#2DD4BF',
    primaryNavy: '#142B4A',
    heroBg: isLight
      ? 'linear-gradient(135deg, #142B4A 0%, #2563EB 100%)'
      : 'linear-gradient(135deg, #0B1220 0%, #17243A 100%)',
    heroBorder: isLight ? '#E2E8F0' : '#29374B',
    chartGrid: isLight ? '#F1F5F9' : '#1E2D44',
    tableHeaderBg: isLight ? '#F8FAFC' : '#17243A',
    tableRowHover: isLight ? '#F8FAFC' : 'rgba(255,255,255,0.03)',
  }
}

const ThemeContext = createContext()

export function ThemeProvider({ children }) {
  // Exactly TWO themes: 'light' | 'dark'
  const [theme, setThemeState] = useState(() => {
    const saved = localStorage.getItem('app_theme')
    if (saved === 'dark' || saved === 'light') return saved
    // Respect system preference
    if (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark'
    }
    return 'light'
  })

  const setTheme = (nextTheme) => {
    const valid = nextTheme === 'dark' ? 'dark' : 'light'
    setThemeState(valid)
    localStorage.setItem('app_theme', valid)
  }

  const toggleTheme = () => {
    setTheme(theme === 'light' ? 'dark' : 'light')
  }

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    if (theme === 'dark') {
      document.documentElement.classList.add('dark')
    } else {
      document.documentElement.classList.remove('dark')
    }
  }, [theme])

  const tokens = getThemeTokens(theme)

  return (
    <ThemeContext.Provider value={{
      theme,
      setTheme,
      toggleTheme,
      isDark: theme === 'dark',
      isLight: theme === 'light',
      tokens
    }}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  const context = useContext(ThemeContext)
  if (!context) {
    const fallbackTheme = 'light'
    return {
      theme: fallbackTheme,
      setTheme: () => {},
      toggleTheme: () => {},
      isDark: false,
      isLight: true,
      tokens: getThemeTokens(fallbackTheme)
    }
  }
  return context
}
