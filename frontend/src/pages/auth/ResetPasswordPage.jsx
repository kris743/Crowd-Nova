import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Lock, Eye, EyeOff, CheckCircle2, AlertCircle, ArrowRight, ShieldCheck, KeyRound } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import toast from 'react-hot-toast'

export default function ResetPasswordPage() {
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [showConfirmPw, setShowConfirmPw] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [isValidToken, setIsValidToken] = useState(null) // null = checking, true, false

  // Check if user reached this page via a valid recovery session
  useEffect(() => {
    async function checkRecoverySession() {
      // 1. Check if Supabase session is active
      const { data: { session } } = await supabase.auth.getSession()

      // 2. Check URL hash for access_token and type=recovery
      const hash = window.location.hash
      const isRecoveryHash = hash.includes('type=recovery') || hash.includes('access_token=')

      if (session || isRecoveryHash) {
        setIsValidToken(true)
      } else {
        // Wait briefly in case Supabase client is processing hash
        const { data: { subscription } } = supabase.auth.onAuthStateChange((event, s) => {
          if (event === 'PASSWORD_RECOVERY' || s) {
            setIsValidToken(true)
          }
        })

        setTimeout(async () => {
          const { data: { session: s2 } } = await supabase.auth.getSession()
          if (!s2 && !window.location.hash.includes('access_token')) {
            setIsValidToken(false)
          } else {
            setIsValidToken(true)
          }
        }, 1200)

        return () => subscription?.unsubscribe()
      }
    }

    checkRecoverySession()
  }, [])

  // Password validation rules
  const validations = {
    length: password.length >= 8,
    hasUpper: /[A-Z]/.test(password),
    hasLower: /[a-z]/.test(password),
    hasNumber: /[0-9]/.test(password),
    hasSpecial: /[^A-Za-z0-9]/.test(password),
    match: password.length > 0 && password === confirmPassword
  }

  const isFormValid =
    validations.length &&
    validations.hasUpper &&
    validations.hasLower &&
    validations.hasNumber &&
    validations.hasSpecial &&
    validations.match

  const handleResetPassword = async (e) => {
    e.preventDefault()
    setError('')

    if (!isFormValid) {
      setError('Please satisfy all password complexity and matching requirements.')
      return
    }

    setLoading(true)

    try {
      const { error: updateErr } = await supabase.auth.updateUser({
        password: password
      })

      if (updateErr) {
        throw updateErr
      }

      setSuccess(true)
      toast.success('🎉 Password updated successfully!')

      // Sign out so user must log in with new credentials (invalidating recovery token)
      await supabase.auth.signOut()
    } catch (err) {
      setError(err.message || 'Failed to update password. Reset token may have expired.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ minHeight: '100vh', background: '#F8FAFC', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px' }}>
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        style={{ width: '100%', maxWidth: '440px' }}
      >
        {/* Header Branding */}
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <div style={{
            width: '52px', height: '52px',
            background: 'linear-gradient(135deg,#0D3A8F,#F97316)',
            borderRadius: '14px', display: 'flex', alignItems: 'center',
            justifyContent: 'center', fontSize: '24px', margin: '0 auto 14px'
          }}>
            <KeyRound size={26} color="#FFF" />
          </div>
          <h1 style={{ fontSize: '22px', fontWeight: 800, color: '#0A0F1E', letterSpacing: '-0.02em', margin: '0 0 6px' }}>
            Set New Password
          </h1>
          <p style={{ fontSize: '13px', color: '#64748B', margin: 0 }}>
            Create a secure password for your Smart Simhastha account
          </p>
        </div>

        {/* Card Body */}
        <div style={{
          background: '#fff', border: '1px solid #E8ECF0',
          borderRadius: '20px', padding: '32px', boxShadow: '0 4px 24px rgba(0,0,0,0.06)'
        }}>
          {isValidToken === null ? (
            <div style={{ textAlign: 'center', padding: '24px 0', color: '#64748B', fontSize: '13px' }}>
              Validating recovery token credentials…
            </div>
          ) : isValidToken === false && !success ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', textAlign: 'center' }}>
              <div style={{
                width: '48px', height: '48px', borderRadius: '50%',
                background: 'rgba(239,68,68,0.1)', color: '#EF4444',
                display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto'
              }}>
                <AlertCircle size={24} />
              </div>
              <div>
                <h3 style={{ fontSize: '15px', fontWeight: 700, color: '#0F172A', margin: '0 0 6px' }}>
                  Invalid or Expired Reset Link
                </h3>
                <p style={{ fontSize: '12px', color: '#64748B', lineHeight: 1.5, margin: 0 }}>
                  This password reset link is invalid, has expired (past time limit), or has already been used. For your security, password reset tokens are single-use only.
                </p>
              </div>

              <Link
                to="/auth/login"
                style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                  padding: '11px', borderRadius: '10px',
                  background: '#F1F5F9', color: '#334155', textDecoration: 'none',
                  fontSize: '13px', fontWeight: 700, marginTop: '8px'
                }}
              >
                Return to Login Page
              </Link>
            </div>
          ) : success ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '18px', textAlign: 'center' }}>
              <div style={{
                width: '52px', height: '52px', borderRadius: '50%',
                background: 'rgba(16,185,129,0.1)', color: '#10B981',
                display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto'
              }}>
                <CheckCircle2 size={28} />
              </div>

              <div>
                <h3 style={{ fontSize: '16px', fontWeight: 800, color: '#0F172A', margin: '0 0 6px' }}>
                  Password Reset Successful!
                </h3>
                <p style={{ fontSize: '13px', color: '#64748B', lineHeight: 1.5, margin: 0 }}>
                  Your password has been securely updated and hashed. The temporary reset token has been invalidated. You can now sign in with your new credentials.
                </p>
              </div>

              <button
                onClick={() => navigate('/auth/login')}
                style={{
                  width: '100%', padding: '12px', borderRadius: '10px',
                  background: 'linear-gradient(135deg, #F97316 0%, #EA580C 100%)',
                  color: '#FFFFFF', border: 'none', fontSize: '13px', fontWeight: 800,
                  cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                  boxShadow: '0 4px 14px rgba(249,115,22,0.3)'
                }}
              >
                Sign In Now <ArrowRight size={14} />
              </button>
            </div>
          ) : (
            <form onSubmit={handleResetPassword}>
              {error && (
                <div style={{
                  display: 'flex', gap: '8px', background: 'rgba(239,68,68,0.06)',
                  border: '1px solid rgba(239,68,68,0.2)', borderRadius: '10px', padding: '12px', marginBottom: '18px'
                }}>
                  <AlertCircle size={15} color="#EF4444" style={{ flexShrink: 0, marginTop: '1px' }} />
                  <span style={{ fontSize: '12px', color: '#EF4444' }}>{error}</span>
                </div>
              )}

              {/* New Password */}
              <div style={{ marginBottom: '18px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#374151', marginBottom: '6px' }}>
                  New Password
                </label>
                <div style={{ position: 'relative' }}>
                  <Lock size={15} color="#9CA3AF" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
                  <input
                    type={showPw ? 'text' : 'password'}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    required
                    placeholder="Enter at least 8 characters"
                    style={{
                      width: '100%', padding: '10px 40px 10px 36px',
                      border: '1.5px solid #E5E7EB', borderRadius: '10px',
                      fontSize: '13px', outline: 'none'
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw(!showPw)}
                    style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: 'transparent', border: 'none', cursor: 'pointer', color: '#9CA3AF' }}
                  >
                    {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              {/* Confirm New Password */}
              <div style={{ marginBottom: '18px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#374151', marginBottom: '6px' }}>
                  Confirm New Password
                </label>
                <div style={{ position: 'relative' }}>
                  <Lock size={15} color="#9CA3AF" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
                  <input
                    type={showConfirmPw ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={e => setConfirmPassword(e.target.value)}
                    required
                    placeholder="Re-enter password"
                    style={{
                      width: '100%', padding: '10px 40px 10px 36px',
                      border: '1.5px solid #E5E7EB', borderRadius: '10px',
                      fontSize: '13px', outline: 'none'
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPw(!showConfirmPw)}
                    style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: 'transparent', border: 'none', cursor: 'pointer', color: '#9CA3AF' }}
                  >
                    {showConfirmPw ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              {/* Password Requirements Checklist */}
              <div style={{
                background: '#F8FAFC', border: '1px solid #E2E8F0',
                borderRadius: '12px', padding: '12px 14px', marginBottom: '22px', fontSize: '11px', color: '#64748B'
              }}>
                <span style={{ fontWeight: 800, color: '#334155', display: 'block', marginBottom: '6px' }}>
                  Password Strength Requirements:
                </span>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px' }}>
                  <span style={{ color: validations.length ? '#10B981' : '#94A3B8' }}>
                    {validations.length ? '✓' : '○'} Min 8 characters
                  </span>
                  <span style={{ color: validations.hasUpper ? '#10B981' : '#94A3B8' }}>
                    {validations.hasUpper ? '✓' : '○'} One uppercase letter
                  </span>
                  <span style={{ color: validations.hasLower ? '#10B981' : '#94A3B8' }}>
                    {validations.hasLower ? '✓' : '○'} One lowercase letter
                  </span>
                  <span style={{ color: validations.hasNumber ? '#10B981' : '#94A3B8' }}>
                    {validations.hasNumber ? '✓' : '○'} One number (0-9)
                  </span>
                  <span style={{ color: validations.hasSpecial ? '#10B981' : '#94A3B8' }}>
                    {validations.hasSpecial ? '✓' : '○'} One special character
                  </span>
                  <span style={{ color: validations.match ? '#10B981' : '#94A3B8' }}>
                    {validations.match ? '✓' : '○'} Passwords match
                  </span>
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading || !isFormValid}
                style={{
                  width: '100%', padding: '12px', borderRadius: '10px',
                  background: isFormValid ? 'linear-gradient(135deg, #F97316 0%, #EA580C 100%)' : '#E2E8F0',
                  color: isFormValid ? '#FFFFFF' : '#94A3B8',
                  border: 'none', fontSize: '13px', fontWeight: 800,
                  cursor: isFormValid ? 'pointer' : 'not-allowed',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px'
                }}
              >
                {loading ? 'Securing Password…' : 'Save New Password & Sign In'}
              </button>
            </form>
          )}
        </div>
      </motion.div>
    </div>
  )
}
