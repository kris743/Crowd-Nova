import { Link } from 'react-router-dom'
import { Mail, Phone, MapPin, ExternalLink } from 'lucide-react'

const COLS = [
  {
    title: 'Platform',
    links: [
      { label: 'About SIMHASTHA SMART', href: '/about' },
      { label: 'Visitor Registration',  href: '/visitor/register' },
      { label: 'Visitor Guide',         href: '/guide' },
      { label: 'Live Crowd Status',     href: '/crowd-status' },
    ],
  },
  {
    title: 'Services',
    links: [
      { label: 'Facilities & Services', href: '/facilities' },
      { label: 'Safety & Emergency',    href: '/safety' },
      { label: 'Lost & Found',          href: '/safety#lost-found' },
      { label: 'Contact & FAQ',         href: '/contact' },
    ],
  },
  {
    title: 'Portals',
    links: [
      { label: 'Visitor Login',         href: '/auth/login' },
      { label: 'Volunteer Portal',      href: '/volunteer/login' },
      { label: 'Admin Command Centre',  href: '/admin/login' },
    ],
  },
  {
    title: 'Legal',
    links: [
      { label: 'Privacy Policy',    href: '/privacy' },
      { label: 'Terms of Service',  href: '/terms' },
      { label: 'Data Protection',   href: '/privacy#data' },
    ],
  },
]

export default function PublicFooter() {
  return (
    <footer className="pub-footer" style={{ background: '#142B4A', color: 'rgba(255,255,255,0.65)' }}>
      {/* Top */}
      <div className="section-container" style={{ padding: '60px 24px 40px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr 1fr', gap: '40px' }}>

          {/* Brand col */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
              <div style={{ width:'36px', height:'36px', background:'linear-gradient(135deg,#2563EB,#0D9488)', borderRadius:'10px', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'18px' }}>🏛️</div>
              <div>
                <div style={{ fontWeight:800, fontSize:'15px', color:'#fff' }}>SIMHASTHA SMART</div>
                <div style={{ fontSize:'10px', color:'#0D9488', letterSpacing:'0.08em', fontWeight: 700 }}>GOVERNMENT PLATFORM 2028</div>
              </div>
            </div>
            <p style={{ fontSize:'13px', lineHeight:1.7, maxWidth:'260px', marginBottom:'20px', color: 'rgba(255,255,255,0.65)' }}>
              An intelligent digital ecosystem for visitor assistance, crowd awareness and public safety during Simhastha 2028.
            </p>
            <div style={{ display:'flex', flexDirection:'column', gap:'8px', fontSize:'12px' }}>
              <div style={{ display:'flex', alignItems:'center', gap:'8px' }}><Mail size={13} style={{color:'#2DD4BF'}} /><span>help@simhastha.smart</span></div>
              <div style={{ display:'flex', alignItems:'center', gap:'8px' }}><Phone size={13} style={{color:'#2DD4BF'}} /><span>1800-XXX-SIMHA (Helpline)</span></div>
              <div style={{ display:'flex', alignItems:'center', gap:'8px' }}><MapPin size={13} style={{color:'#2DD4BF'}} /><span>Ujjain, Madhya Pradesh, India</span></div>
            </div>
          </div>

          {/* Nav cols */}
          {COLS.map(col => (
            <div key={col.title}>
              <div style={{ fontSize:'11px', fontWeight:700, letterSpacing:'0.1em', textTransform:'uppercase', color:'rgba(255,255,255,0.3)', marginBottom:'14px' }}>{col.title}</div>
              <div style={{ display:'flex', flexDirection:'column', gap:'10px' }}>
                {col.links.map(link => (
                  <Link key={link.label} to={link.href} style={{ fontSize:'13px', color:'rgba(255,255,255,0.55)', textDecoration:'none', transition:'color 0.15s' }}
                    onMouseEnter={e => e.target.style.color='#F97316'}
                    onMouseLeave={e => e.target.style.color='rgba(255,255,255,0.55)'}>
                    {link.label}
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom bar */}
      <div style={{ borderTop:'1px solid rgba(255,255,255,0.08)', padding:'20px 24px' }}>
        <div className="section-container" style={{ display:'flex', justifyContent:'space-between', alignItems:'center', fontSize:'12px' }}>
          <span>© 2026 Crowd Nova. Final Year College Project — SIMHASTHA SMART.</span>
          <span style={{ display:'flex', alignItems:'center', gap:'4px', color:'rgba(255,255,255,0.3)' }}>
            <span style={{ color:'#22C55E', fontSize:'8px' }}>●</span> System Operational
          </span>
        </div>
      </div>
    </footer>
  )
}
