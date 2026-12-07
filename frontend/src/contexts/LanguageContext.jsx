import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import en from '../locales/en'
import hi from '../locales/hi'

const dictionaries = { en, hi }

const LanguageContext = createContext()

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(() => {
    return localStorage.getItem('app_language') || 'en'
  })

  const setLanguage = useCallback((lang) => {
    const valid = lang === 'hi' ? 'hi' : 'en'
    setLanguageState(valid)
    localStorage.setItem('app_language', valid)
    document.documentElement.setAttribute('lang', valid)
  }, [])

  useEffect(() => {
    document.documentElement.setAttribute('lang', language)
  }, [language])

  // Dotted key resolver: t('visitor.welcomeTitle')
  const t = useCallback((path, fallback = '') => {
    if (!path) return fallback
    const dict = dictionaries[language] || dictionaries.en
    const parts = path.split('.')
    let current = dict
    for (const part of parts) {
      if (current && typeof current === 'object' && part in current) {
        current = current[part]
      } else {
        // Fallback to English dictionary if missing in target
        let enCurrent = dictionaries.en
        for (const ep of parts) {
          if (enCurrent && typeof enCurrent === 'object' && ep in enCurrent) {
            enCurrent = enCurrent[ep]
          } else {
            return fallback || path
          }
        }
        return enCurrent || fallback || path
      }
    }
    return typeof current === 'string' ? current : (fallback || path)
  }, [language])

  const formatNumber = useCallback((val) => {
    if (val === undefined || val === null) return ''
    return val.toLocaleString(language === 'hi' ? 'hi-IN' : 'en-IN')
  }, [language])

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t, isHindi: language === 'hi', formatNumber }}>
      {children}
    </LanguageContext.Provider>
  )
}

export function useLanguage() {
  const context = useContext(LanguageContext)
  if (!context) {
    return {
      language: 'en',
      setLanguage: () => {},
      t: (k, fb) => fb || k,
      isHindi: false,
      formatNumber: (n) => String(n || '')
    }
  }
  return context
}
