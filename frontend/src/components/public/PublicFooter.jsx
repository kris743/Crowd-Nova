import { Link } from 'react-router-dom'
import { Mail, Phone, MapPin, ExternalLink } from 'lucide-react'

const COLS = [
  {
    title: 'Platform',
    links: [
      { label: 'About CROWD NOVA',      href: '/about' },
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
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '36px' }}>

          {/* Brand & Contact Support col */}
          <div style={{ gridColumn: 'span 1' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
              <div style={{ width:'36px', height:'36px', background:'linear-gradient(135deg,#2563EB,#0D9488)', borderRadius:'10px', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'18px' }}>🏛️</div>
              <div>
                <div style={{ fontWeight:900, fontSize:'15px', color:'#fff' }}>CROWD NOVA</div>
                <div style={{ fontSize:'10px', color:'#0D9488', letterSpacing:'0.08em', fontWeight: 700 }}>SIMHASTHA 2028</div>
              </div>
            </div>
            <p style={{ fontSize:'13px', lineHeight:1.7, maxWidth:'280px', marginBottom:'18px', color: 'rgba(255,255,255,0.65)' }}>
              An intelligent digital ecosystem for visitor assistance, crowd awareness and public safety during Simhastha 2028.
            </p>
            <div style={{ fontSize:'11px', fontWeight:700, letterSpacing:'0.08em', textTransform:'uppercase', color:'rgba(255,255,255,0.45)', marginBottom:'8px' }}>
              Contact Support
            </div>
            <div style={{ display:'flex', flexDirection:'column', gap:'8px', fontSize:'13px' }}>
              <a href="tel:7987368044" style={{ display:'inline-flex', alignItems:'center', gap:'8px', color:'#E2E8F0', textDecoration:'none', fontWeight:600 }}>
                <Phone size={14} style={{color:'#2DD4BF', flexShrink:0}} />
                <span>7987368044</span>
              </a>
              <a href="mailto:workkris03@gmail.com" style={{ display:'inline-flex', alignItems:'center', gap:'8px', color:'#E2E8F0', textDecoration:'none', fontWeight:600, wordBreak:'break-word' }}>
                <Mail size={14} style={{color:'#2DD4BF', flexShrink:0}} />
                <span>workkris03@gmail.com</span>
              </a>
              <div style={{ display:'flex', alignItems:'center', gap:'8px', fontSize:'12px' }}>
                <MapPin size={14} style={{color:'#2DD4BF', flexShrink:0}} />
                <span>Ujjain, Madhya Pradesh, India</span>
              </div>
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
        <div className="section-container" style={{ display:'flex', justifyContent:'space-between', alignItems:'center', flexWrap:'wrap', gap:'8px', fontSize:'12px' }}>
          <span>© 2026 CROWD NOVA. Smart Crowd Management Platform.</span>
          <span style={{ display:'flex', alignItems:'center', gap:'4px', color:'rgba(255,255,255,0.3)' }}>
            <span style={{ color:'#22C55E', fontSize:'8px' }}>●</span> System Operational
          </span>
        </div>
      </div>
    </footer>
  )
}
