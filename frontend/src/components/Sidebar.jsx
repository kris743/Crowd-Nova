import { NavLink } from 'react-router-dom'

const navItems = [
  { path: '/dashboard',    icon: '📊', label: 'Dashboard',      sublabel: 'Command Centre' },
  { path: '/visitors',     icon: '👤', label: 'Visitors',        sublabel: 'Register & QR' },
  { path: '/scanner',      icon: '📷', label: 'QR Scanner',      sublabel: 'Entry / Exit' },
  { path: '/crowd-ai',     icon: '🤖', label: 'AI Crowd',        sublabel: 'TF.js Detection' },
  { path: '/lost-found',   icon: '🔍', label: 'Lost & Found',    sublabel: 'Missing Persons' },
  { path: '/emergency',    icon: '🚨', label: 'Emergency',       sublabel: 'Alert System' },
  { path: '/ambulance',    icon: '🚑', label: 'Ambulance',       sublabel: 'GPS Tracking' },
]

export default function Sidebar() {
  return (
    <aside style={{
      width: '220px',
      minHeight: '100vh',
      background: '#0a1628',
      borderRight: '1px solid #1e3460',
      display: 'flex',
      flexDirection: 'column',
      flexShrink: 0,
    }}>
      {/* Logo Area */}
      <div style={{ padding: '20px 16px', borderBottom: '1px solid #1e3460' }}>
        <div style={{ height: '3px', background: 'linear-gradient(90deg, #FF9933, #FFB347)', borderRadius: '2px', marginBottom: '14px' }} />
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{
            width: '36px', height: '36px',
            background: 'linear-gradient(135deg, #0d3a8f, #FF9933)',
            borderRadius: '8px',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '18px',
          }}>🏛️</div>
          <div>
            <div style={{ fontWeight: 800, fontSize: '13px', color: '#f0f4ff', letterSpacing: '0.02em' }}>SIMHASTHA</div>
            <div style={{ fontWeight: 400, fontSize: '10px', color: '#FF9933', letterSpacing: '0.08em' }}>SMART SYSTEM</div>
          </div>
        </div>
      </div>

      {/* Navigation Links */}
      <nav style={{ flex: 1, padding: '12px 8px', overflowY: 'auto' }}>
        <div style={{ fontSize: '10px', fontWeight: 600, color: '#4a6080', letterSpacing: '0.1em', padding: '8px 8px 4px', marginBottom: '4px' }}>
          MODULES
        </div>

        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            style={({ isActive }) => ({
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              padding: '10px 10px',
              borderRadius: '8px',
              marginBottom: '2px',
              textDecoration: 'none',
              transition: 'all 0.15s ease',
              background: isActive ? 'rgba(255, 153, 51, 0.12)' : 'transparent',
              borderLeft: isActive ? '3px solid #FF9933' : '3px solid transparent',
            })}
          >
            {({ isActive }) => (
              <>
                <span style={{ fontSize: '18px', flexShrink: 0 }}>{item.icon}</span>
                <div>
                  <div style={{ fontSize: '12px', fontWeight: isActive ? 700 : 500, color: isActive ? '#FF9933' : '#c8d8f0', lineHeight: 1.2 }}>
                    {item.label}
                  </div>
                  <div style={{ fontSize: '10px', color: '#4a6080', marginTop: '1px' }}>{item.sublabel}</div>
                </div>
              </>
            )}
          </NavLink>
        ))}

        {/* Demo Tools Section */}
        <div style={{ fontSize: '10px', fontWeight: 600, color: '#4a6080', letterSpacing: '0.1em', padding: '12px 8px 4px', marginTop: '8px', borderTop:'1px solid #1e3460' }}>
          DEMO TOOLS
        </div>
        <NavLink
          to="/demo-seeder"
          style={({ isActive }) => ({
            display: 'flex', alignItems: 'center', gap: '10px',
            padding: '10px 10px', borderRadius: '8px', marginBottom: '2px',
            textDecoration: 'none', transition: 'all 0.15s ease',
            background: isActive ? 'rgba(34,197,94,0.12)' : 'transparent',
            borderLeft: isActive ? '3px solid #22c55e' : '3px solid transparent',
          })}
        >
          {({ isActive }) => (
            <>
              <span style={{ fontSize: '18px', flexShrink: 0 }}>🌱</span>
              <div>
                <div style={{ fontSize: '12px', fontWeight: isActive ? 700 : 500, color: isActive ? '#22c55e' : '#c8d8f0', lineHeight: 1.2 }}>
                  Demo Seeder
                </div>
                <div style={{ fontSize: '10px', color: '#4a6080', marginTop: '1px' }}>Seed test data</div>
              </div>
            </>
          )}
        </NavLink>
      </nav>

      {/* Footer */}
      <div style={{ padding: '14px 16px', borderTop: '1px solid #1e3460', fontSize: '10px', color: '#4a6080', lineHeight: 1.5 }}>
        <div style={{ fontWeight: 600, color: '#6a85b0', marginBottom: '2px' }}>SIMHASTHA SMART v1.0</div>
        <div>Final Year Project</div>
        <div style={{ color: '#FF9933', marginTop: '4px' }}>● System Online</div>
      </div>
    </aside>
  )
}
