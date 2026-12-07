import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Shield, Lock, Mail, Eye, EyeOff, ArrowRight, AlertCircle, CheckCircle2, ShieldAlert } from 'lucide-react'
import toast from 'react-hot-toast'

export default function AdminLoginPage() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleAdminLogin = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    // Demo shortcut for super admin
    if (email.trim().toLowerCase() === 'admin@demo.com' && password === 'admin123') {
      const adminSession = {
        success: true,
        role: 'admin',
        user: { email: 'admin@demo.com', name: 'Command Centre Administrator', role: 'admin' },
        token: 'session_admin_direct_' + Date.now()
      }
      localStorage.setItem('simhastha_admin_session', JSON.stringify(adminSession))
      localStorage.setItem('simhastha_role', 'admin')
      toast.success('🛡️ Clearance Level 1 Verified. Welcome, Administrator.')
      navigate('/admin')
      setLoading(false)
      return
    }

    try {
      const res = await fetch('http://localhost:8000/auth/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      })
      const data = await res.json()
      if (data.success && data.role === 'admin') {
        localStorage.setItem('simhastha_admin_session', JSON.stringify(data))
        localStorage.setItem('simhastha_role', 'admin')
        toast.success('🛡️ Clearance Level 1 Verified. Welcome, Administrator.')
        navigate('/admin')
      } else {
        setError(data.error || 'Access Denied: Invalid administrator credentials.')
      }
    } catch (err) {
      setError('Connection failure: ' + err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: 'radial-gradient(ellipse at top, #142B4A 0%, #0B1728 100%)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px',
      position: 'relative'
    }}>
      {/* Return link */}
      <Link
        to="/"
        style={{
          position: 'absolute', top: '24px', left: '24px',
          display: 'flex', alignItems: 'center', gap: '6px',
          fontSize: '13px', color: '#94A3B8', textDecoration: 'none', fontWeight: 600
        }}
      >
        ← Back to Portal
      </Link>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        style={{ width: '100%', maxWidth: '440px' }}
      >
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '28px' }}>
          <div style={{
            width: '56px', height: '56px', borderRadius: '16px',
            background: 'linear-gradient(135deg, #0D9488, #2563EB)',
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            marginBottom: '16px', boxShadow: '0 8px 24px rgba(13,148,136,0.3)'
          }}>
            <Shield size={28} color="#FFFFFF" />
          </div>
          <h1 style={{ fontSize: '24px', fontWeight: 800, color: '#F8FAFC', margin: '0 0 6px', letterSpacing: '-0.02em' }}>
            Admin Command Centre
          </h1>
          <p style={{ fontSize: '13px', color: '#94A3B8', margin: 0 }}>
            Restricted Government & Mela Administration Access
          </p>
        </div>

        {/* Form Container */}
        <div style={{
          background: '#0F1E33', border: '1px solid #1E375B',
          borderRadius: '20px', padding: '32px',
          boxShadow: '0 20px 40px rgba(0,0,0,0.4)',
          position: 'relative'
        }}>
          {/* Security Clearance Tag */}
          <div style={{
            display: 'flex', alignItems: 'center', gap: '8px',
            background: 'rgba(13,148,136,0.12)', border: '1px solid rgba(13,148,136,0.3)',
            borderRadius: '8px', padding: '8px 12px', marginBottom: '20px',
            fontSize: '12px', color: '#2DD4BF', fontWeight: 600
          }}>
            <ShieldAlert size={16} />
            <span>Authorized Personnel Only · All Access Is Logged</span>
          </div>

          {error && (
            <div style={{
              display: 'flex', gap: '8px', background: 'rgba(220,38,38,0.15)',
              border: '1px solid rgba(220,38,38,0.3)', borderRadius: '10px',
              padding: '12px', marginBottom: '20px', color: '#FCA5A5', fontSize: '13px'
            }}>
              <AlertCircle size={16} style={{ flexShrink: 0, marginTop: '2px' }} />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleAdminLogin} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#CBD5E1', marginBottom: '6px' }}>
                Administrator Email / ID
              </label>
              <div style={{ position: 'relative' }}>
                <Mail size={16} color="#64748B" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  required
                  placeholder="admin@demo.com"
                  style={{
                    width: '100%', padding: '11px 12px 11px 38px',
                    borderRadius: '10px', border: '1.5px solid #223C62',
                    background: '#091322', color: '#F8FAFC', fontSize: '14px', outline: 'none'
                  }}
                  onFocus={e => e.target.style.borderColor = '#0D9488'}
                  onBlur={e => e.target.style.borderColor = '#223C62'}
                />
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#CBD5E1', marginBottom: '6px' }}>
                Security Passkey
              </label>
              <div style={{ position: 'relative' }}>
                <Lock size={16} color="#64748B" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
                <input
                  type={showPw ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  required
                  placeholder="••••••••"
                  style={{
                    width: '100%', padding: '11px 40px 11px 38px',
                    borderRadius: '10px', border: '1.5px solid #223C62',
                    background: '#091322', color: '#F8FAFC', fontSize: '14px', outline: 'none'
                  }}
                  onFocus={e => e.target.style.borderColor = '#0D9488'}
                  onBlur={e => e.target.style.borderColor = '#223C62'}
                />
                <button
                  type="button"
                  onClick={() => setShowPw(!showPw)}
                  style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#64748B', cursor: 'pointer', padding: 0 }}
                >
                  {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              style={{
                width: '100%', padding: '12px', borderRadius: '10px',
                border: 'none', background: 'linear-gradient(135deg, #0D9488, #2563EB)',
                color: '#FFF', fontSize: '14px', fontWeight: 800, cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                boxShadow: '0 4px 14px rgba(13,148,136,0.3)', marginTop: '6px'
              }}
            >
              <span>{loading ? 'Authenticating Clearance…' : 'Enter Command Centre'}</span>
              {!loading && <ArrowRight size={16} />}
            </button>
          </form>

          {/* Development Testing Shortcut */}
          <div style={{
            marginTop: '22px', paddingTop: '16px', borderTop: '1px solid #1E375B',
            display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px', color: '#94A3B8'
          }}>
            <div>
              <span>Testing Admin: </span>
              <code style={{ color: '#2DD4BF', background: 'rgba(13,148,136,0.15)', padding: '2px 5px', borderRadius: '4px' }}>admin@demo.com</code>
            </div>
            <button
              type="button"
              onClick={() => { setEmail('admin@demo.com'); setPassword('admin123') }}
              style={{
                padding: '4px 10px', borderRadius: '6px', fontSize: '11px', fontWeight: 700,
                background: '#0D9488', color: '#FFF', border: 'none', cursor: 'pointer'
              }}
            >
              Autofill
            </button>
          </div>
        </div>

        <div style={{ textAlign: 'center', marginTop: '20px', fontSize: '12px', color: '#64748B' }}>
          <span>Not an Administrator? </span>
          <Link to="/auth/login" style={{ color: '#2DD4BF', fontWeight: 600, textDecoration: 'none' }}>Go to Visitor Login</Link>
        </div>
      </motion.div>
    </div>
  )
}
