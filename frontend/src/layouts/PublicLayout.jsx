import PublicNav from '../components/public/PublicNav'
import PublicFooter from '../components/public/PublicFooter'
import { useTheme } from '../contexts/ThemeContext'

export default function PublicLayout({ children }) {
  const { tokens: tm } = useTheme()

  return (
    <div className="theme-public" style={{ background: tm.bg, color: tm.text, minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <PublicNav />
      <main style={{ paddingTop: '64px', flex: 1 }}>
        {children}
      </main>
      <PublicFooter />
    </div>
  )
}
