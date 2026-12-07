import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { LayoutDashboard, AlertTriangle, Ambulance, LogOut } from 'lucide-react'

const NAV = [
  { path: '/medical',              icon: LayoutDashboard, label: 'Dashboard'    },
  { path: '/medical/emergencies',  icon: AlertTriangle,   label: 'Emergencies'  },
  { path: '/medical/ambulance',    icon: Ambulance,       label: 'GPS Tracking' },
]

export default function MedicalLayout() {
  const navigate = useNavigate()
  return (
    <div style={{ minHeight:'100vh', background:'#0A0F1E', color:'#F0F6FF' }}>
      <div style={{ display:'flex' }}>
        <aside style={{ width:'200px', minHeight:'100vh', background:'#0E0E20', borderRight:'1px solid #1A1A35', display:'flex', flexDirection:'column', position:'fixed', left:0, top:0, bottom:0 }}>
          <div style={{ padding:'18px 14px', borderBottom:'1px solid #1A1A35' }}>
            <div style={{ height:'2px', background:'linear-gradient(90deg,#EF4444,transparent)', borderRadius:'1px', marginBottom:'14px' }} />
            <div style={{ fontWeight:800, fontSize:'13px', color:'#F0F6FF' }}>MEDICAL TEAM</div>
            <div style={{ fontSize:'10px', color:'#EF4444', letterSpacing:'0.08em' }}>SIMHASTHA SMART</div>
          </div>
          <nav style={{ flex:1, padding:'10px 8px' }}>
            {NAV.map(item => {
              const Icon = item.icon
              return (
                <NavLink key={item.path} to={item.path} end={item.path==='/medical'}
                  style={({ isActive }) => ({
                    display:'flex', alignItems:'center', gap:'10px', padding:'9px 10px',
                    borderRadius:'8px', marginBottom:'2px', textDecoration:'none',
                    color: isActive ? '#EF4444' : '#8BA3C4', fontSize:'13px', fontWeight: isActive ? 700 : 500,
                    background: isActive ? 'rgba(239,68,68,0.1)' : 'transparent',
                    border:`1px solid ${isActive ? 'rgba(239,68,68,0.2)' : 'transparent'}`,
                  })}>
                  <Icon size={15} /> {item.label}
                </NavLink>
              )
            })}
          </nav>
          <div style={{ padding:'14px', borderTop:'1px solid #1A1A35' }}>
            <div style={{ background:'rgba(239,68,68,0.08)', border:'1px solid rgba(239,68,68,0.15)', borderRadius:'8px', padding:'10px', marginBottom:'8px', textAlign:'center' }}>
              <div style={{ fontSize:'10px', color:'#EF4444', fontWeight:700 }}>🏥 EMERGENCY RESPONSE</div>
              <div style={{ fontSize:'10px', color:'rgba(239,68,68,0.6)', marginTop:'2px' }}>Always On Duty</div>
            </div>
            <button onClick={() => navigate('/auth/login')} style={{ display:'flex', alignItems:'center', gap:'6px', width:'100%', padding:'8px', background:'rgba(239,68,68,0.08)', border:'1px solid rgba(239,68,68,0.2)', borderRadius:'7px', color:'#EF4444', fontSize:'12px', cursor:'pointer', fontFamily:'inherit', fontWeight:600 }}>
              <LogOut size={12} /> Sign Out
            </button>
          </div>
        </aside>
        <main style={{ marginLeft:'200px', flex:1, padding:'24px', minHeight:'100vh' }}>
          <Outlet />
        </main>
      </div>
    </div>
  )
}
