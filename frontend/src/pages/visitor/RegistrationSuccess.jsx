import { useLocation, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { CheckCircle, Download, Printer, ArrowRight, QrCode } from 'lucide-react'

function downloadStyledPass(visitor) {
  const html = `<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"><title>SIMHASTHA SMART Pass – ${visitor.visitor_id}</title>
<style>
*{margin:0;padding:0;box-sizing:border-box}
body{font-family:Arial,sans-serif;background:#F8FAFC;display:flex;align-items:center;justify-content:center;min-height:100vh;padding:20px;print-color-adjust:exact;-webkit-print-color-adjust:exact}
.pass{width:400px;background:#fff;border-radius:20px;overflow:hidden;box-shadow:0 12px 48px rgba(0,0,0,0.15)}
.header{background:linear-gradient(135deg,#0D3A8F 0%,#1A5FD4 100%);padding:24px;color:#fff}
.saffron-bar{height:4px;background:linear-gradient(90deg,#F97316,#FBBF24);border-radius:2px;margin-bottom:18px}
.logo-row{display:flex;align-items:center;gap:12px;margin-bottom:4px}
.logo-icon{width:40px;height:40px;background:linear-gradient(135deg,#0D3A8F,#F97316);border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:20px;border:2px solid rgba(255,255,255,0.2)}
.title{font-size:18px;font-weight:900;letter-spacing:0.02em}
.sub{font-size:11px;color:rgba(255,255,255,0.6);letter-spacing:0.1em;margin-top:2px}
.id-box{background:rgba(249,115,22,0.2);border:1px solid rgba(249,115,22,0.4);border-radius:10px;padding:10px 16px;margin-top:16px;display:inline-block}
.id-label{font-size:10px;color:rgba(255,255,255,0.5);text-transform:uppercase;letter-spacing:0.1em}
.id-value{font-size:18px;font-weight:900;color:#F97316;letter-spacing:0.04em}
.body{padding:24px}
.qr-wrap{text-align:center;margin-bottom:20px}
.qr-wrap img{width:160px;height:160px;border:3px solid #0D3A8F;border-radius:12px;padding:4px}
.qr-label{font-size:11px;color:#94A3B8;margin-top:8px}
.info-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:16px}
.info-item{background:#F8FAFC;border:1px solid #E8ECF0;border-radius:10px;padding:10px}
.info-label{font-size:10px;color:#94A3B8;text-transform:uppercase;letter-spacing:0.08em;font-weight:600}
.info-value{font-size:13px;font-weight:700;color:#0A0F1E;margin-top:2px}
.emergency-box{background:#FEF2F2;border:1px solid #FECACA;border-radius:10px;padding:12px;text-align:center;font-size:12px;color:#DC2626}
.footer{background:#0A0F1E;padding:14px 24px;display:flex;justify-content:space-between;align-items:center}
.footer-left{font-size:10px;color:rgba(255,255,255,0.3)}
.verified{background:rgba(34,197,94,0.15);border:1px solid rgba(34,197,94,0.3);border-radius:99px;padding:4px 12px;font-size:11px;color:#22C55E;font-weight:700}
@media print{body{background:#fff}.pass{box-shadow:none}}
</style></head>
<body>
<div class="pass">
  <div class="header">
    <div class="saffron-bar"></div>
    <div class="logo-row">
      <div class="logo-icon">🏛️</div>
      <div>
        <div class="title">SIMHASTHA SMART</div>
        <div class="sub">OFFICIAL VISITOR PASS · 2028</div>
      </div>
    </div>
    <div class="id-box">
      <div class="id-label">Visitor ID</div>
      <div class="id-value">${visitor.visitor_id}</div>
    </div>
  </div>
  <div class="body">
    <div class="qr-wrap">
      <img src="${visitor.qr_code_data}" alt="QR Code"/>
      <div class="qr-label">📷 Scan this code at every checkpoint</div>
    </div>
    <div class="info-grid">
      <div class="info-item"><div class="info-label">Full Name</div><div class="info-value">${visitor.full_name}</div></div>
      <div class="info-item"><div class="info-label">Age / Gender</div><div class="info-value">${visitor.age} / ${visitor.gender || 'N/A'}</div></div>
      <div class="info-item"><div class="info-label">Phone</div><div class="info-value">${visitor.phone}</div></div>
      <div class="info-item"><div class="info-label">City, State</div><div class="info-value">${visitor.city || '—'}, ${visitor.state || '—'}</div></div>
      <div class="info-item" style="grid-column:1/-1"><div class="info-label">Family ID</div><div class="info-value" style="font-size:11px;word-break:break-all">${visitor.family_id}</div></div>
    </div>
    <div class="emergency-box">🚨 Lost or need help? Show this pass to any volunteer.<br/>Helpline: <strong>1800-XXX-SIMHA</strong> (Toll Free, 24/7)</div>
  </div>
  <div class="footer">
    <div class="footer-left">Simhastha Mela Authority, Ujjain 2028</div>
    <div class="verified">✓ VERIFIED</div>
  </div>
</div>
<script>window.onload=()=>window.print()</script>
</body></html>`
  const blob = new Blob([html], { type:'text/html' })
  const url  = URL.createObjectURL(blob)
  const win  = window.open(url, '_blank')
  if (!win) { const a=document.createElement('a'); a.href=url; a.download=`${visitor.visitor_id}-pass.html`; a.click() }
  setTimeout(()=>URL.revokeObjectURL(url), 5000)
}

export default function RegistrationSuccess() {
  const { state } = useLocation()
  const visitor   = state?.visitor

  if (!visitor) {
    return (
      <div style={{ textAlign:'center', padding:'80px 24px' }}>
        <div style={{ fontSize:'48px', marginBottom:'16px' }}>❓</div>
        <h2 style={{ fontSize:'24px', fontWeight:800, color:'#0A0F1E', marginBottom:'12px' }}>No registration found</h2>
        <Link to="/visitor/register" className="btn btn-primary" style={{ marginTop:'16px' }}>Register Now</Link>
      </div>
    )
  }

  return (
    <div style={{ minHeight:'calc(100vh - 64px)', display:'flex', alignItems:'center', justifyContent:'center', padding:'40px 24px' }}>
      <motion.div initial={{ opacity:0, scale:0.95 }} animate={{ opacity:1, scale:1 }} transition={{ duration:0.4 }}
        style={{ width:'100%', maxWidth:'600px', textAlign:'center' }}>

        {/* Success badge */}
        <motion.div initial={{ scale:0 }} animate={{ scale:1 }} transition={{ delay:0.2, type:'spring', stiffness:200 }}
          style={{ width:'72px', height:'72px', background:'linear-gradient(135deg,#22C55E,#16A34A)', borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center', margin:'0 auto 24px', boxShadow:'0 8px 32px rgba(34,197,94,0.3)' }}>
          <CheckCircle size={36} color='#fff' />
        </motion.div>

        <h1 style={{ fontSize:'36px', fontWeight:900, color:'#0A0F1E', letterSpacing:'-0.02em', marginBottom:'10px' }}>Registration Complete!</h1>
        <p style={{ fontSize:'17px', color:'#64748B', marginBottom:'40px' }}>Your Visitor ID and QR Pass are ready.</p>

        {/* Pass preview */}
        <div style={{ background:'#fff', border:'2px solid #22C55E', borderRadius:'24px', padding:'32px', marginBottom:'28px', boxShadow:'0 8px 32px rgba(34,197,94,0.1)' }}>
          <div style={{ display:'flex', justifyContent:'center', marginBottom:'20px' }}>
            <img src={visitor.qr_code_data} alt="QR" style={{ width:'160px', height:'160px', borderRadius:'12px', border:'3px solid #0D3A8F', padding:'4px' }} />
          </div>
          <div style={{ background:'rgba(249,115,22,0.07)', border:'1px solid rgba(249,115,22,0.15)', borderRadius:'12px', padding:'12px 20px', marginBottom:'20px', display:'inline-block' }}>
            <div style={{ fontSize:'11px', color:'#F97316', fontWeight:700, letterSpacing:'0.08em', textTransform:'uppercase' }}>Your Visitor ID</div>
            <div style={{ fontSize:'24px', fontWeight:900, color:'#0A0F1E', letterSpacing:'0.03em' }}>{visitor.visitor_id}</div>
          </div>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'10px', textAlign:'left' }}>
            {[['Name', visitor.full_name],['Age/Gender',`${visitor.age} / ${visitor.gender||'N/A'}`],['Phone',visitor.phone],['City',visitor.city||'—'],['Family ID',visitor.family_id]].map(([k,v])=>(
              <div key={k} style={{ background:'#F8FAFC', border:'1px solid #E8ECF0', borderRadius:'10px', padding:'10px' }}>
                <div style={{ fontSize:'10px', color:'#94A3B8', fontWeight:700, textTransform:'uppercase', letterSpacing:'0.08em' }}>{k}</div>
                <div style={{ fontSize:'13px', fontWeight:700, color:'#0A0F1E', marginTop:'2px', wordBreak:'break-all' }}>{v}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Action buttons */}
        <div style={{ display:'flex', gap:'10px', justifyContent:'center', marginBottom:'24px', flexWrap:'wrap' }}>
          <button onClick={() => downloadStyledPass(visitor)} className="btn btn-primary" style={{ gap:'8px', padding:'12px 22px', fontSize:'14px' }}>
            <Printer size={16} /> Print / Download Pass
          </button>
          <Link to="/visitor" className="btn btn-secondary" style={{ gap:'8px', padding:'12px 22px', fontSize:'14px' }}>
            <QrCode size={16} /> Go to Visitor Portal
          </Link>
        </div>

        <div style={{ background:'rgba(59,130,246,0.06)', border:'1px solid rgba(59,130,246,0.15)', borderRadius:'12px', padding:'16px', fontSize:'13px', color:'#1D4ED8', textAlign:'left', lineHeight:1.65 }}>
          <strong>✅ Next steps:</strong>
          <ol style={{ paddingLeft:'18px', marginTop:'8px', display:'flex', flexDirection:'column', gap:'4px' }}>
            <li>Download and print your QR pass, or save it on your phone</li>
            <li>At every checkpoint, show your QR code for scanning</li>
            <li>If you need help, show this ID to any volunteer</li>
            <li>Register family members and link them to your Family ID: <strong>{visitor.family_id}</strong></li>
          </ol>
        </div>
      </motion.div>
    </div>
  )
}
