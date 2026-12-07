import { useState, useEffect } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Eye, EyeOff, Mail, Lock, ArrowRight, AlertCircle, X, KeyRound, CheckCircle2, RefreshCw } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import UpcomingEventsSection from '../../components/UpcomingEventsSection'
import toast from 'react-hot-toast'

export default function LoginPage() {
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // Forgot Password Modal State
  const [showForgotModal, setShowForgotModal] = useState(false)
  const [forgotEmail, setForgotEmail] = useState('')
  const [forgotLoading, setForgotLoading] = useState(false)
  const [forgotMsg, setForgotMsg] = useState('')
  const [forgotError, setForgotError] = useState('')
  const [lastResetTime, setLastResetTime] = useState(0)

  const handleForgotPassword = async (e) => {
    e.preventDefault()
    setForgotError('')
    setForgotMsg('')

    const cleanEmail = forgotEmail.trim()
    if (!cleanEmail) {
      setForgotError('Please enter your registered email address.')
      return
    }

    // Rate limiting: 60-second cooldown
    const now = Date.now()
    if (now - lastResetTime < 60000) {
      const waitSec = Math.ceil((60000 - (now - lastResetTime)) / 1000)
      setForgotError(`Please wait ${waitSec} seconds before requesting another reset email.`)
      return
    }

    setForgotLoading(true)
    try {
      const redirectUrl = `${window.location.origin}/auth/reset-password`
      const { error: resetErr } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo: redirectUrl
      })

      if (resetErr) {
        // If email service / SMTP error occurs, clearly report it
        if (resetErr.message?.toLowerCase().includes('rate') || resetErr.status === 429) {
          setForgotError('Rate limit exceeded: Please wait a few minutes before trying again.')
        } else {
          setForgotError(`Email service notice: ${resetErr.message}. Ensure SMTP or email provider is configured in Supabase settings.`)
        }
      } else {
        setLastResetTime(Date.now())
        // Security requirement: do not reveal whether email is registered
        setForgotMsg('If an account is associated with this email address, a secure, time-limited reset link has been dispatched. Please check your inbox and spam folder.')
        toast.success('Password reset request submitted')
      }
    } catch (err) {
      setForgotError(err.message || 'Failed to process request. Please try again later.')
    } finally {
      setForgotLoading(false)
    }
  }

  // Google Sign-In & Guest Mode State
  const [googleLoading, setGoogleLoading] = useState(false)
  const [showGoogleSetupModal, setShowGoogleSetupModal] = useState(false)
  const [gsiLoaded, setGsiLoaded] = useState(false)

  const handleGuestLogin = () => {
    localStorage.setItem('simhastha_guest', 'true')
    localStorage.removeItem('simhastha_session')
    toast.success('🌟 Welcome! Continuing as Pilgrim Guest')
    navigate('/visitor')
  }

  // Handle verified Google credential token from Google Identity Services
  const handleGoogleCredentialResponse = async (response) => {
    if (!response?.credential) {
      toast.error('Did not receive Google credential token')
      return
    }

    setGoogleLoading(true)
    try {
      const res = await fetch('http://localhost:8000/auth/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ credential: response.credential })
      })
      const data = await res.json()
      if (data.success) {
        localStorage.removeItem('simhastha_guest')
        localStorage.setItem('simhastha_session', JSON.stringify(data))
        if (data.visitor?.visitor_id) {
          localStorage.setItem('visitor_id', data.visitor.visitor_id)
        }
        toast.success(`✅ Welcome, ${data.user?.name || 'Visitor'}! Logged in with Google.`)
        navigate('/visitor')
      } else {
        toast.error(data.error || 'Google verification failed')
      }
    } catch (err) {
      toast.error('Google sign-in server error: ' + err.message)
    } finally {
      setGoogleLoading(false)
    }
  }

  // Initialize official Google Identity Services button
  useEffect(() => {
    const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID
    if (!googleClientId) return

    const initGsi = () => {
      if (window.google?.accounts?.id) {
        try {
          window.google.accounts.id.initialize({
            client_id: googleClientId,
            callback: handleGoogleCredentialResponse,
            auto_select: false,
            cancel_on_tap_outside: true
          })

          const container = document.getElementById('googleBtnContainer')
          if (container) {
            container.innerHTML = ''
            window.google.accounts.id.renderButton(container, {
              theme: 'outline',
              size: 'large',
              type: 'standard',
              text: 'continue_with',
              shape: 'rectangular',
              logo_alignment: 'left',
              width: 376
            })
            setGsiLoaded(true)
          }
        } catch (err) {
          console.warn('GSI renderButton error:', err)
        }
      }
    }

    initGsi()
    const timer = setInterval(() => {
      if (window.google?.accounts?.id) {
        initGsi()
        clearInterval(timer)
      }
    }, 400)
    return () => clearInterval(timer)
  }, [])

  const handleGoogleSignIn = () => {
    const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID
    if (!googleClientId) {
      setShowGoogleSetupModal(true)
      return
    }

    if (window.google?.accounts?.id) {
      window.google.accounts.id.prompt((notification) => {
        if (notification.isNotDisplayed() || notification.isSkippedMoment()) {
          const reason = notification.getNotDisplayedReason?.() || notification.getSkippedReason?.()
          console.warn('Google One Tap suppressed:', reason)
          setShowGoogleSetupModal(true)
        }
      })
    } else {
      setShowGoogleSetupModal(true)
    }
  }

  const handleLogin = async (e) => {
    e.preventDefault()
    setError(''); setLoading(true)

    // Demo Visitor shortcut
    if (email === 'demo.visitor@simhastha.in' && password === 'Simhastha@2028') {
      localStorage.removeItem('simhastha_guest')
      localStorage.setItem('simhastha_session', JSON.stringify({
        token: 'session_demo_visitor_' + Date.now(),
        user: { email: 'demo.visitor@simhastha.in', name: 'Demo Visitor', role: 'visitor' },
        visitor: { visitor_id: 'SIMHASTHA-DEMO01', full_name: 'Demo Visitor', city: 'Ujjain' }
      }))
      localStorage.setItem('visitor_id', 'SIMHASTHA-DEMO01')
      toast.success('✅ Logged in as Demo Visitor')
      navigate('/visitor')
      setLoading(false)
      return
    }

    try {
      const backendRes = await fetch('http://localhost:8000/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      })
      const loginData = await backendRes.json()
      if (loginData.success) {
        localStorage.removeItem('simhastha_guest')
        localStorage.setItem('simhastha_session', JSON.stringify(loginData))
        if (loginData.visitor?.visitor_id) {
          localStorage.setItem('visitor_id', loginData.visitor.visitor_id)
        }
        toast.success('✅ Welcome back! Logged in successfully.')
        navigate('/visitor')
        setLoading(false)
        return
      } else if (loginData.error) {
        setError(loginData.error)
        setLoading(false)
        return
      }
    } catch {
      // Fallback to client Supabase Auth
    }

    const { data: authData, error: err } = await supabase.auth.signInWithPassword({ email, password })
    if (err) { setError(err.message); setLoading(false) }
    else {
      localStorage.removeItem('simhastha_guest')
      toast.success('✅ Logged in successfully!')
      navigate('/visitor')
    }
  }

  return (
    <div style={{ minHeight: '100vh', background: '#F8FAFC', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px' }}>

      {/* Back link */}
      <Link to="/" style={{ position: 'absolute', top: '24px', left: '24px', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', color: '#64748B', textDecoration: 'none', fontWeight: 500 }}>
        ← Back to Home
      </Link>

      <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}
        style={{ width: '100%', maxWidth: '440px' }}>

        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: '28px' }}>
          <div style={{ width: '52px', height: '52px', background: 'linear-gradient(135deg,#142B4A,#2563EB)', borderRadius: '14px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '24px', margin: '0 auto 14px' }}>🏛️</div>
          <h1 style={{ fontSize: '24px', fontWeight: 800, color: '#0A0F1E', letterSpacing: '-0.02em', marginBottom: '6px' }}>Sign in to SIMHASTHA SMART</h1>
          <p style={{ fontSize: '14px', color: '#64748B' }}>Official Pilgrim & Visitor Portal</p>
        </div>

        {/* Form */}
        <form onSubmit={handleLogin} style={{ background: '#fff', border: '1px solid #E8ECF0', borderRadius: '20px', padding: '32px', boxShadow: '0 4px 24px rgba(0,0,0,0.06)' }}>

          {/* ── 1. CONTINUE WITH GOOGLE (Primary Visitor Auth - Part 8) ── */}
          <div style={{ marginBottom: '20px' }}>
            {/* Official Google Identity Services rendered button */}
            <div
              id="googleBtnContainer"
              style={{
                minHeight: '44px',
                display: 'flex',
                justifyContent: 'center',
                width: '100%',
                marginBottom: gsiLoaded ? '0px' : '8px'
              }}
            />

            {/* Custom Google Button fallback if GSI is loading or origin requires click */}
            {!gsiLoaded && (
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={googleLoading}
                style={{
                  width: '100%', padding: '12px 16px', borderRadius: '12px',
                  border: '1.5px solid #E2E8F0', background: '#FFFFFF',
                  color: '#1E293B', fontSize: '14px', fontWeight: 700,
                  cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.05)', transition: 'all 0.15s ease'
                }}
                onMouseEnter={e => e.currentTarget.style.background = '#F8FAFC'}
                onMouseLeave={e => e.currentTarget.style.background = '#FFFFFF'}
              >
                <svg width="18" height="18" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                </svg>
                <span>{googleLoading ? 'Verifying Google Account…' : 'Continue with Google'}</span>
              </button>
            )}

            <div style={{ display: 'flex', alignItems: 'center', margin: '18px 0 16px', gap: '10px' }}>
              <div style={{ flex: 1, height: '1px', background: '#E2E8F0' }} />
              <span style={{ fontSize: '11px', color: '#94A3B8', fontWeight: 700, textTransform: 'uppercase' }}>or with email</span>
              <div style={{ flex: 1, height: '1px', background: '#E2E8F0' }} />
            </div>
          </div>

          {error && (
            <div style={{ display: 'flex', gap: '8px', background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: '10px', padding: '12px', marginBottom: '20px' }}>
              <AlertCircle size={15} color='#EF4444' style={{ flexShrink: 0, marginTop: '1px' }} />
              <span style={{ fontSize: '13px', color: '#EF4444' }}>{error}</span>
            </div>
          )}

          <div style={{ marginBottom: '18px' }}>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#374151', marginBottom: '6px' }}>Email address</label>
            <div style={{ position: 'relative' }}>
              <Mail size={15} color='#9CA3AF' style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} required placeholder="your@email.com"
                style={{ width: '100%', padding: '11px 12px 11px 36px', border: '1.5px solid #E5E7EB', borderRadius: '10px', fontSize: '14px', outline: 'none', fontFamily: 'inherit', transition: 'border-color 0.15s' }}
                onFocus={e => e.target.style.borderColor = '#F97316'}
                onBlur={e => e.target.style.borderColor = '#E5E7EB'} />
            </div>
          </div>

          <div style={{ marginBottom: '24px' }}>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#374151', marginBottom: '6px' }}>Password</label>
            <div style={{ position: 'relative' }}>
              <Lock size={15} color='#9CA3AF' style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
              <input type={showPw ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} required placeholder="••••••••"
                style={{ width: '100%', padding: '11px 40px 11px 36px', border: '1.5px solid #E5E7EB', borderRadius: '10px', fontSize: '14px', outline: 'none', fontFamily: 'inherit', transition: 'border-color 0.15s' }}
                onFocus={e => e.target.style.borderColor = '#F97316'}
                onBlur={e => e.target.style.borderColor = '#E5E7EB'} />
              <button type="button" onClick={() => setShowPw(!showPw)} style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: 'transparent', border: 'none', cursor: 'pointer', color: '#9CA3AF', padding: '2px' }}>
                {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {/* Directly below password field */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '8px' }}>
              <button
                type="button"
                onClick={() => { setShowForgotModal(true); setForgotMsg(''); setForgotError('') }}
                style={{ background: 'none', border: 'none', color: '#F97316', fontSize: '12px', fontWeight: 600, cursor: 'pointer', padding: 0 }}
              >
                Forgot Password?
              </button>
            </div>
          </div>

          <button type="submit" disabled={loading} className="btn btn-primary"
            style={{ width: '100%', padding: '13px', fontSize: '15px', borderRadius: '12px', justifyContent: 'center' }}>
            {loading ? 'Signing in…' : 'Sign In'}
            {!loading && <ArrowRight size={16} />}
          </button>

          {/* ── 2. CONTINUE AS GUEST (Part 9) ── */}
          <div style={{ marginTop: '16px', paddingTop: '16px', borderTop: '1px solid #E2E8F0' }}>
            <button
              type="button"
              onClick={handleGuestLogin}
              style={{
                width: '100%', padding: '11px', borderRadius: '12px',
                border: '1.5px dashed #CBD5E1', background: '#F8FAFC',
                color: '#475569', fontSize: '13px', fontWeight: 700,
                cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                transition: 'all 0.15s ease'
              }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = '#F97316'; e.currentTarget.style.color = '#F97316' }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = '#CBD5E1'; e.currentTarget.style.color = '#475569' }}
            >
              <span>🌟 Continue as Guest (No Registration Required)</span>
            </button>
            <p style={{ fontSize: '11px', color: '#94A3B8', textAlign: 'center', margin: '6px 0 0' }}>
              Free instant access to Interactive Map, Ghats, Facilities, Events & AI Chatbot
            </p>
          </div>

          <div style={{ marginTop: '16px', textAlign: 'center', fontSize: '13px', color: '#64748B' }}>
            Don't have an account?{' '}
            <Link to="/visitor/register" style={{ color: '#F97316', fontWeight: 600, textDecoration: 'none' }}>Register as Visitor</Link>
          </div>
        </form>

        {/* Upcoming Events Section (Compact & Clean) */}
        <UpcomingEventsSection compact={true} />

        {/* Demo credentials (Including Official Demo Visitor - Part 12) */}
        <div style={{ marginTop: '16px', background: 'rgba(249,115,22,0.05)', border: '1px solid rgba(249,115,22,0.15)', borderRadius: '12px', padding: '16px', fontSize: '12px', color: '#92400E' }}>
          <div style={{ fontWeight: 700, marginBottom: '8px' }}>🧪 Development & Demo Credentials</div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <strong>Demo Visitor: </strong>
              <code style={{ background: 'rgba(37,99,235,0.08)', color: '#2563EB', padding: '2px 6px', borderRadius: '4px' }}>demo.visitor@simhastha.in</code> / <code style={{ background: 'rgba(37,99,235,0.08)', color: '#2563EB', padding: '2px 6px', borderRadius: '4px' }}>Simhastha@2028</code>
            </div>
            <button
              type="button"
              onClick={() => { setEmail('demo.visitor@simhastha.in'); setPassword('Simhastha@2028') }}
              style={{ padding: '3px 10px', borderRadius: '6px', fontSize: '11px', fontWeight: 700, background: '#2563EB', color: '#FFF', border: 'none', cursor: 'pointer' }}
            >
              Fill
            </button>
          </div>
        </div>

        {/* Private Staff Access Links (Subtle footer) */}
        <div style={{ marginTop: '20px', textAlign: 'center', fontSize: '11.5px', color: '#94A3B8', borderTop: '1px solid #E2E8F0', paddingTop: '14px' }}>
          <span>Event Personnel or Officials? </span>
          <Link to="/admin/login" style={{ color: '#142B4A', fontWeight: 600, textDecoration: 'none', marginRight: '8px' }}>Admin Portal</Link>
          <span>·</span>
          <Link to="/volunteer/login" style={{ color: '#0D9488', fontWeight: 600, textDecoration: 'none', marginLeft: '8px' }}>Volunteer Portal</Link>
        </div>

        {/* ── Google Cloud Configuration Modal ── */}
        {showGoogleSetupModal && (
          <div style={{
            position: 'fixed', inset: 0, zIndex: 9999,
            background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px'
          }}>
            <div style={{
              background: '#FFFFFF', borderRadius: '20px', padding: '28px',
              maxWidth: '520px', width: '100%', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)',
              display: 'flex', flexDirection: 'column', gap: '16px'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: 'rgba(66,133,244,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <svg width="22" height="22" viewBox="0 0 24 24">
                      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                    </svg>
                  </div>
                  <div>
                    <h3 style={{ fontSize: '16px', fontWeight: 800, color: '#0F172A', margin: 0 }}>Google Sign-In Activation Guide</h3>
                    <p style={{ fontSize: '12px', color: '#64748B', margin: '2px 0 0' }}>Google requires your local URL to be authorized</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowGoogleSetupModal(false)}
                  style={{ background: 'none', border: 'none', color: '#94A3B8', cursor: 'pointer', padding: '4px' }}
                >
                  <X size={18} />
                </button>
              </div>

              {/* Status Badge */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 14px', borderRadius: '10px', background: '#F0FDF4', border: '1px solid #BBF7D0', fontSize: '12px', color: '#166534' }}>
                <CheckCircle2 size={16} color="#16A34A" />
                <span><strong>Client ID Loaded:</strong> <code style={{ fontSize: '11px', background: '#DCFCE7', padding: '1px 5px', borderRadius: '4px' }}>349914...apps.googleusercontent.com</code></span>
              </div>

              <div style={{ background: '#F8FAFC', borderRadius: '12px', padding: '16px', border: '1px solid #E2E8F0', fontSize: '12.5px', color: '#334155', display: 'flex', flexDirection: 'column', gap: '10px', lineHeight: 1.55 }}>
                <div>
                  <strong>Why does Google Sign-In not open?</strong><br />
                  Google Identity Services blocks sign-in popup requests if the current domain (<code>{window.location.origin}</code>) is not registered in Google Cloud Console under <em>Authorized JavaScript Origins</em>.
                </div>

                <div style={{ borderTop: '1px dashed #CBD5E1', paddingTop: '10px' }}>
                  <strong>How to fix in 1 minute:</strong>
                  <ol style={{ margin: '6px 0 0', paddingLeft: '20px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <li>Open <a href="https://console.cloud.google.com/apis/credentials" target="_blank" rel="noreferrer" style={{ color: '#2563EB', fontWeight: 600 }}>Google Cloud Console &rarr; Credentials</a>.</li>
                    <li>Click on your <strong>Web client</strong> (Client ID ending in <code>...b0n8f28kpd151gj1ci1gpfu5ll772oq1</code>).</li>
                    <li>Under <strong>Authorized JavaScript origins</strong>, click <em>+ ADD URI</em> and paste:
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px' }}>
                        <code style={{ background: '#E2E8F0', padding: '3px 8px', borderRadius: '6px', fontWeight: 700, color: '#0F172A', fontSize: '12px' }}>
                          http://localhost:5173
                        </code>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText('http://localhost:5173')
                            toast.success('Copied http://localhost:5173 to clipboard!')
                          }}
                          style={{ fontSize: '11px', padding: '3px 8px', borderRadius: '6px', border: '1px solid #CBD5E1', background: '#FFF', cursor: 'pointer', fontWeight: 600 }}
                        >
                          📋 Copy
                        </button>
                      </div>
                    </li>
                    <li style={{ marginTop: '4px' }}>Click <strong>Save</strong> at the bottom. <em>(Google takes 2–5 minutes to propagate the origin change)</em>.</li>
                  </ol>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                <button
                  type="button"
                  onClick={() => {
                    setEmail('demo.visitor@simhastha.in')
                    setPassword('Simhastha@2028')
                    setShowGoogleSetupModal(false)
                    toast.success('Demo Visitor credentials filled!')
                  }}
                  style={{ padding: '8px 12px', borderRadius: '8px', fontSize: '12px', fontWeight: 700, background: '#FEF3C7', border: '1px solid #FDE68A', color: '#92400E', cursor: 'pointer' }}
                >
                  ⚡ Use Demo Visitor Instead
                </button>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    type="button"
                    onClick={handleGuestLogin}
                    style={{ padding: '8px 14px', borderRadius: '8px', fontSize: '12px', fontWeight: 700, background: '#F8FAFC', border: '1px solid #CBD5E1', color: '#475569', cursor: 'pointer' }}
                  >
                    Guest Mode
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowGoogleSetupModal(false)}
                    style={{ padding: '8px 16px', borderRadius: '8px', fontSize: '12px', fontWeight: 700, background: '#F97316', color: '#FFF', border: 'none', cursor: 'pointer' }}
                  >
                    Got It
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── Forgot Password Modal ── */}
        {showForgotModal && (
          <div style={{
            position: 'fixed', inset: 0, zIndex: 9999,
            background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px'
          }}>
            <div style={{
              background: '#FFFFFF', borderRadius: '20px', padding: '28px',
              maxWidth: '440px', width: '100%', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)',
              display: 'flex', flexDirection: 'column', gap: '16px'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div style={{
                    width: '36px', height: '36px', borderRadius: '10px',
                    background: 'rgba(249,115,22,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center'
                  }}>
                    <KeyRound size={18} color="#F97316" />
                  </div>
                  <div>
                    <h3 style={{ fontSize: '16px', fontWeight: 800, color: '#0F172A', margin: 0 }}>Reset Your Password</h3>
                    <p style={{ fontSize: '12px', color: '#64748B', margin: '2px 0 0' }}>We will send a secure, single-use reset link</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowForgotModal(false)}
                  style={{ background: 'none', border: 'none', color: '#94A3B8', cursor: 'pointer', padding: '4px' }}
                >
                  <X size={18} />
                </button>
              </div>

              {forgotError && (
                <div style={{
                  display: 'flex', gap: '8px', background: 'rgba(239,68,68,0.06)',
                  border: '1px solid rgba(239,68,68,0.2)', borderRadius: '10px', padding: '10px 12px', fontSize: '12px', color: '#EF4444'
                }}>
                  <AlertCircle size={15} style={{ flexShrink: 0, marginTop: '1px' }} />
                  <span>{forgotError}</span>
                </div>
              )}

              {forgotMsg ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', textAlign: 'center', padding: '10px 0' }}>
                  <div style={{
                    width: '44px', height: '44px', borderRadius: '50%',
                    background: 'rgba(16,185,129,0.1)', color: '#10B981',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto'
                  }}>
                    <CheckCircle2 size={24} />
                  </div>
                  <p style={{ fontSize: '13px', color: '#334155', lineHeight: 1.5, margin: 0 }}>
                    {forgotMsg}
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowForgotModal(false)}
                    style={{
                      marginTop: '8px', padding: '10px', borderRadius: '10px',
                      background: '#F1F5F9', color: '#334155', border: 'none',
                      fontSize: '12px', fontWeight: 700, cursor: 'pointer'
                    }}
                  >
                    Return to Sign In
                  </button>
                </div>
              ) : (
                <form onSubmit={handleForgotPassword} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#374151', marginBottom: '6px' }}>
                      Registered Email Address
                    </label>
                    <div style={{ position: 'relative' }}>
                      <Mail size={15} color="#9CA3AF" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
                      <input
                        type="email"
                        value={forgotEmail}
                        onChange={e => setForgotEmail(e.target.value)}
                        required
                        placeholder="your@email.com"
                        style={{
                          width: '100%', padding: '10px 12px 10px 36px',
                          border: '1.5px solid #E5E7EB', borderRadius: '10px',
                          fontSize: '13px', outline: 'none'
                        }}
                      />
                    </div>
                  </div>

                  <div style={{ fontSize: '11px', color: '#64748B', lineHeight: 1.4 }}>
                    • Reset links expire automatically within 1 hour.<br />
                    • Each token can be used only once.<br />
                    • Password will be updated with PBKDF2 / SHA-256 encryption.
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '6px' }}>
                    <button
                      type="button"
                      onClick={() => setShowForgotModal(false)}
                      style={{
                        padding: '9px 14px', borderRadius: '10px',
                        background: '#F1F5F9', color: '#475569', border: 'none',
                        fontSize: '12px', fontWeight: 600, cursor: 'pointer'
                      }}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={forgotLoading}
                      style={{
                        padding: '9px 18px', borderRadius: '10px',
                        background: 'linear-gradient(135deg, #F97316 0%, #EA580C 100%)',
                        color: '#FFFFFF', border: 'none', fontSize: '12px', fontWeight: 700,
                        cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px'
                      }}
                    >
                      {forgotLoading ? <RefreshCw size={13} className="animate-spin" /> : null}
                      {forgotLoading ? 'Dispatching…' : 'Send Reset Link'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}
      </motion.div>
    </div>
  )
}
