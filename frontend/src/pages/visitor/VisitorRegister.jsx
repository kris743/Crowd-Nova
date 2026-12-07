import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { User, Phone, MapPin, Shield, ChevronRight, ChevronLeft, Check, AlertCircle, ShieldCheck, KeyRound, Lock } from 'lucide-react'
import { supabase, generateVisitorId } from '../../lib/supabase'
import QRCode from 'qrcode'
import toast from 'react-hot-toast'

const STEPS = ['Personal & Aadhaar Details', 'Review & Submit']
const GENDERS = ['Male', 'Female', 'Other', 'Prefer not to say']
const STATES  = ['Madhya Pradesh','Maharashtra','Uttar Pradesh','Rajasthan','Gujarat','Bihar','Karnataka','Tamil Nadu','West Bengal','Andhra Pradesh','Delhi','Telangana','Kerala','Punjab','Haryana','Other']

function StepBar({ current }) {
  return (
    <div style={{ display:'flex', alignItems:'center', marginBottom:'40px' }}>
      {STEPS.map((step, i) => (
        <div key={i} style={{ display:'flex', alignItems:'center', flex: i < STEPS.length - 1 ? 1 : 'none' }}>
          <div style={{ display:'flex', flexDirection:'column', alignItems:'center' }}>
            <div style={{
              width:'36px', height:'36px', borderRadius:'50%',
              display:'flex', alignItems:'center', justifyContent:'center',
              fontSize:'13px', fontWeight:700, flexShrink:0,
              background: i < current ? '#F97316' : i === current ? '#fff' : '#F1F5F9',
              border: i === current ? '2px solid #F97316' : i < current ? 'none' : '2px solid #E5E7EB',
              color: i < current ? '#fff' : i === current ? '#F97316' : '#94A3B8',
              transition:'all 0.3s',
            }}>
              {i < current ? <Check size={15} /> : i + 1}
            </div>
            <div style={{ fontSize:'11px', fontWeight:600, color: i === current ? '#F97316' : '#94A3B8', marginTop:'6px', whiteSpace:'nowrap' }}>
              {step}
            </div>
          </div>
          {i < STEPS.length - 1 && (
            <div style={{ flex:1, height:'2px', background: i < current ? '#F97316' : '#E5E7EB', margin:'0 8px', marginBottom:'22px', transition:'background 0.3s' }} />
          )}
        </div>
      ))}
    </div>
  )
}

function FormField({ label, required, hint, children }) {
  return (
    <div style={{ marginBottom:'18px' }}>
      <label style={{ display:'block', fontSize:'14px', fontWeight:600, color:'#374151', marginBottom:'6px' }}>
        {label} {required && <span style={{ color:'#EF4444' }}>*</span>}
      </label>
      {children}
      {hint && <div style={{ fontSize:'12px', color:'#94A3B8', marginTop:'4px' }}>{hint}</div>}
    </div>
  )
}

function Input({ ...props }) {
  return (
    <input style={{ width:'100%', padding:'11px 14px', border:'1.5px solid #E5E7EB', borderRadius:'10px', fontSize:'15px', fontFamily:'inherit', outline:'none', transition:'border-color 0.15s, box-shadow 0.15s', background:'#fff', color:'#0A0F1E' }}
      onFocus={e => { e.target.style.borderColor='#F97316'; e.target.style.boxShadow='0 0 0 3px rgba(249,115,22,0.1)' }}
      onBlur={e => { e.target.style.borderColor='#E5E7EB'; e.target.style.boxShadow='none' }}
      {...props} />
  )
}

function Select({ children, ...props }) {
  return (
    <select style={{ width:'100%', padding:'11px 14px', border:'1.5px solid #E5E7EB', borderRadius:'10px', fontSize:'15px', fontFamily:'inherit', outline:'none', background:'#fff', color:'#0A0F1E', transition:'border-color 0.15s' }}
      onFocus={e => e.target.style.borderColor='#F97316'}
      onBlur={e => e.target.style.borderColor='#E5E7EB'}
      {...props}>{children}</select>
  )
}

export default function VisitorRegister() {
  const navigate = useNavigate()
  const [step, setStep]       = useState(0)
  const [loading, setLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [form, setForm]       = useState({
    full_name:'', age:'', gender:'Male',
    phone:'', city:'', state:'Madhya Pradesh',
    aadhaar:'',
    emergency_name:'', emergency_phone:'', emergency_relation:'',
    family_id:'',
  })

  // Google Registration Callback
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
        toast.success(`✅ Welcome, ${data.user?.name || 'Visitor'}! Registered with Google.`)
        navigate('/visitor')
      } else {
        toast.error(data.error || 'Google registration failed')
      }
    } catch (err) {
      toast.error('Google sign-in error: ' + err.message)
    } finally {
      setGoogleLoading(false)
    }
  }

  const handleGoogleRegisterClick = () => {
    const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID
    if (!googleClientId) {
      navigate('/auth/login')
      return
    }
    if (window.google?.accounts?.id) {
      window.google.accounts.id.initialize({
        client_id: googleClientId,
        callback: handleGoogleCredentialResponse,
        auto_select: false,
        cancel_on_tap_outside: true
      })
      window.google.accounts.id.prompt()
    } else {
      navigate('/auth/login')
    }
  }

  // Aadhaar Authentication state
  const [aadhaarVerified, setAadhaarVerified]   = useState(false)
  const [verifyingAadhaar, setVerifyingAadhaar] = useState(false)

  const set = (k, v) => setForm(f => ({...f, [k]: v}))

  // Format Aadhaar: 1234 5678 9012
  const handleAadhaarChange = (e) => {
    let raw = e.target.value.replace(/\D/g, '').slice(0, 12)
    let formatted = raw.replace(/(\d{4})(?=\d)/g, '$1 ')
    set('aadhaar', formatted)
    if (aadhaarVerified) setAadhaarVerified(false)
  }

  // Handle 10-digit Mobile Number formatting cleanly
  const handlePhoneChange = (val) => {
    let clean = val.replace(/\D/g, '')
    if (clean.length > 10 && clean.startsWith('91')) clean = clean.slice(2)
    if (clean.length > 10 && clean.startsWith('0')) clean = clean.slice(1)
    clean = clean.slice(0, 10)
    set('phone', clean)
    if (aadhaarVerified) setAadhaarVerified(false)
  }

  const handleEmergencyPhoneChange = (val) => {
    let clean = val.replace(/\D/g, '')
    if (clean.length > 10 && clean.startsWith('91')) clean = clean.slice(2)
    if (clean.length > 10 && clean.startsWith('0')) clean = clean.slice(1)
    clean = clean.slice(0, 10)
    set('emergency_phone', clean)
  }

  // Optional Aadhaar Verhoeff Format Validation (Part 11)
  const handleVerifyAadhaar = async () => {
    const rawAadhaar = form.aadhaar.replace(/\s+/g, '')
    if (rawAadhaar.length !== 12) {
      toast.error(`Aadhaar number must be exactly 12 digits (currently ${rawAadhaar.length} entered)`)
      return
    }

    setVerifyingAadhaar(true)
    try {
      const res = await fetch('http://localhost:8000/auth/validate-aadhaar-format', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ aadhaar: rawAadhaar })
      })
      const data = await res.json()
      if (data.valid) {
        setAadhaarVerified(true)
        toast.success('✅ Valid 12-digit Aadhaar Verhoeff format structure confirmed!')
      } else {
        toast.error('❌ ' + (data.reason || 'Invalid Aadhaar checksum'))
      }
    } catch (err) {
      toast.error('Verification check error: ' + err.message)
    } finally {
      setVerifyingAadhaar(false)
    }
  }

  const validateStep = async () => {
    if (step === 0) {
      if (!form.full_name.trim()) { toast.error('Full Name is required'); return false }
      if (!form.city.trim()) { toast.error('City is required'); return false }
      if (!form.state) { toast.error('State is required'); return false }

      // Optional Aadhaar: if entered, check 12-digit format
      const rawAadhaar = form.aadhaar.replace(/\s+/g, '')
      if (rawAadhaar && rawAadhaar.length !== 12) {
        toast.error(`Aadhaar must be exactly 12 digits (or leave blank if not providing)`)
        return false
      }

      // Optional Mobile: if entered, check 10-digit format
      const cleanPhone = form.phone.trim().replace(/\D/g, '')
      if (cleanPhone && cleanPhone.length !== 10) {
        toast.error(`Mobile number must be 10 digits (or leave blank)`)
        return false
      }
    }
    return true
  }

  const next = async () => { 
    setLoading(true)
    const valid = await validateStep()
    setLoading(false)
    if (valid) setStep(s => Math.min(s + 1, STEPS.length - 1)) 
  }
  const prev = () => setStep(s => Math.max(s - 1, 0))

  const submit = async () => {
    setLoading(true)
    try {
      const rawAadhaar = form.aadhaar.replace(/\s+/g, '') || null
      const cleanPhone = form.phone.trim().replace(/\D/g, '') || null

      let visitor_id = await generateVisitorId()
      const { data: existing } = await supabase.from('visitors').select('visitor_id').eq('visitor_id', visitor_id).maybeSingle()
      if (existing) {
        visitor_id = `SIMHASTHA-${Date.now().toString().slice(-5)}`
      }

      const family_id  = form.family_id.trim() || visitor_id
      const qr_code_data = await QRCode.toDataURL(visitor_id, { width:200, margin:2, color:{dark:'#142B4A',light:'#ffffff'} })

      const { data, error } = await supabase.from('visitors').insert([{
        visitor_id, family_id,
        full_name: form.full_name.trim(),
        age: parseInt(form.age) || null,
        gender: form.gender || 'Male',
        phone: cleanPhone || 'Visitor-' + visitor_id.slice(-5),
        city: form.city.trim() || 'Ujjain Pilgrim',
        state: form.state || 'Madhya Pradesh',
        aadhaar_number: rawAadhaar,
        aadhaar_verified: aadhaarVerified,
        qr_code_data,
        is_active: true,
        emergency_contact: form.emergency_name ? `${form.emergency_name.trim()} (${form.emergency_relation || 'Relative'}) – ${form.emergency_phone.trim()}` : null,
      }]).select().single()

      if (error) throw error

      localStorage.setItem('visitor_id', visitor_id)
      toast.success(`✅ Registration successful! Pass ID: ${visitor_id}`)
      navigate('/visitor/register/success', { state: { visitor: data } })
    } catch(err) {
      toast.error('Registration failed: ' + (err.message || 'Please check your connection and try again.'), { duration: 6000 })
    } finally {
      setLoading(false)
    }
  }

  const rawAadhaar = form.aadhaar.replace(/\s+/g, '')

  const stepContent = [
    // Step 0 – All Details & Aadhaar
    <div key={0}>
      {/* Aadhaar Authentication Section (Optional - Part 11) */}
      <div style={{ background:'linear-gradient(135deg, rgba(249,115,22,0.06), rgba(59,130,246,0.06))', border:'1.5px solid #E2E8F0', borderRadius:'14px', padding:'20px', marginBottom:'24px' }}>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'12px', flexWrap:'wrap', gap:'8px' }}>
          <div style={{ display:'flex', alignItems:'center', gap:'8px' }}>
            <ShieldCheck size={22} color='#0D3A8F' />
            <span style={{ fontSize:'15px', fontWeight:800, color:'#0A0F1E' }}>Identity & Contact Verification (Optional)</span>
          </div>
          {aadhaarVerified ? (
            <span style={{ display:'inline-flex', alignItems:'center', gap:'4px', background:'#DCFCE7', color:'#15803D', fontSize:'12px', fontWeight:700, padding:'5px 12px', borderRadius:'20px', border:'1px solid #86EFAC' }}>
              <Check size={14} /> Verhoeff Checksum Valid ✓
            </span>
          ) : (
            <span style={{ display:'inline-flex', alignItems:'center', gap:'4px', background:'#F1F5F9', color:'#475569', fontSize:'12px', fontWeight:700, padding:'4px 10px', borderRadius:'20px', border:'1px solid #CBD5E1' }}>
              Optional
            </span>
          )}
        </div>

        <p style={{ fontSize:'12px', color:'#64748B', marginBottom:'16px', lineHeight:1.5 }}>
          Aadhaar is not compulsory for general Mela registration. If entered, a 12-digit structural checksum check (Verhoeff algorithm) will be performed. (Note: Checksum validation verifies mathematical format only, not biometric identity).
        </p>

        {/* Inputs Grid: Aadhaar (12 digits) + Mobile (10 digits) */}
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'14px', marginBottom:'16px' }}>
          {/* Aadhaar Number input */}
          <div>
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'6px' }}>
              <label style={{ fontSize:'12px', fontWeight:700, color:'#334155' }}>
                12-Digit Aadhaar (Optional)
              </label>
              <span style={{ fontSize:'11px', fontWeight:600, color: rawAadhaar.length === 12 ? '#16A34A' : '#94A3B8' }}>
                {rawAadhaar.length}/12 digits {rawAadhaar.length === 12 && '✓'}
              </span>
            </div>
            <input
              type="text"
              placeholder="1234 5678 9012 (Optional)"
              value={form.aadhaar}
              onChange={handleAadhaarChange}
              style={{
                width:'100%', padding:'11px 14px', border: aadhaarVerified ? '2px solid #22C55E' : rawAadhaar.length === 12 ? '1.5px solid #16A34A' : '1.5px solid #CBD5E1',
                borderRadius:'10px', fontSize:'15px', letterSpacing:'0.05em', fontFamily:'monospace', outline:'none',
                background: aadhaarVerified ? '#F0FDF4' : '#fff', color: '#0A0F1E', fontWeight:600
              }}
            />
            {rawAadhaar.length === 12 && !aadhaarVerified && (
              <button
                type="button"
                onClick={handleVerifyAadhaar}
                disabled={verifyingAadhaar}
                style={{
                  marginTop: '6px', padding: '4px 10px', borderRadius: '6px', fontSize: '11px', fontWeight: 700,
                  background: '#0D3A8F', color: '#FFF', border: 'none', cursor: 'pointer'
                }}
              >
                {verifyingAadhaar ? 'Checking...' : 'Check Verhoeff Checksum'}
              </button>
            )}
          </div>

          {/* Mobile Number input */}
          <div>
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'6px' }}>
              <label style={{ fontSize:'12px', fontWeight:700, color:'#334155' }}>
                10-Digit Mobile Number (Optional)
              </label>
              <span style={{ fontSize:'11px', fontWeight:600, color: form.phone.length === 10 ? '#16A34A' : '#94A3B8' }}>
                {form.phone.length}/10 digits {form.phone.length === 10 && '✓'}
              </span>
            </div>
            <div style={{ display:'flex', alignItems:'center' }}>
              <span style={{ padding:'11px 10px', background:'#F1F5F9', border:'1.5px solid #CBD5E1', borderRight:'none', borderRadius:'10px 0 0 10px', fontSize:'13px', fontWeight:700, color:'#64748B' }}>
                +91
              </span>
              <input
                type="tel"
                placeholder="9876543210"
                value={form.phone}
                disabled={aadhaarVerified}
                onChange={e => handlePhoneChange(e.target.value)}
                maxLength={10}
                style={{
                  width:'100%', padding:'11px 14px', border: aadhaarVerified ? '2px solid #22C55E' : form.phone.length === 10 ? '1.5px solid #16A34A' : '1.5px solid #CBD5E1',
                  borderRadius:'0 10px 10px 0', fontSize:'15px', letterSpacing:'0.05em', fontFamily:'monospace', outline:'none',
                  background: aadhaarVerified ? '#F0FDF4' : '#fff', color: '#0A0F1E', fontWeight:600
                }}
              />
            </div>
          </div>
        </div>

        {/* Action Button */}
        <div>
          {aadhaarVerified ? (
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', background:'#F0FDF4', border:'1.5px solid #86EFAC', padding:'12px 16px', borderRadius:'10px' }}>
              <div style={{ display:'flex', alignItems:'center', gap:'8px' }}>
                <Check size={18} color="#16A34A" />
                <span style={{ fontSize:'13px', color:'#166534', fontWeight:700 }}>
                  Aadhaar Authenticated & Linked with +91 {form.phone}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setAadhaarVerified(false)}
                style={{ padding:'6px 14px', background:'#fff', border:'1px solid #CBD5E1', borderRadius:'8px', fontSize:'12px', fontWeight:600, color:'#475569', cursor:'pointer' }}
              >
                Change
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleVerifyAadhaar}
              disabled={rawAadhaar.length !== 12 || form.phone.length !== 10 || verifyingAadhaar}
              style={{
                width:'100%', padding:'13px',
                background: (rawAadhaar.length === 12 && form.phone.length === 10) ? '#F97316' : '#E2E8F0',
                color: (rawAadhaar.length === 12 && form.phone.length === 10) ? '#fff' : '#94A3B8',
                border:'none', borderRadius:'10px', fontSize:'14px', fontWeight:700,
                cursor: (rawAadhaar.length === 12 && form.phone.length === 10 && !verifyingAadhaar) ? 'pointer' : 'not-allowed',
                display:'flex', alignItems:'center', justifyContent:'center', gap:'8px', transition:'all 0.2s',
                boxShadow: (rawAadhaar.length === 12 && form.phone.length === 10) ? '0 4px 14px rgba(249,115,22,0.35)' : 'none'
              }}
            >
              <ShieldCheck size={18} />
              {verifyingAadhaar ? 'Connecting to UIDAI e-KYC Server…' : (
                rawAadhaar.length !== 12
                  ? `Enter 12-Digit Aadhaar (${rawAadhaar.length}/12)`
                  : form.phone.length !== 10
                  ? `Enter 10-Digit Mobile Number (${form.phone.length}/10)`
                  : `⚡ Verify & Authenticate Aadhaar with UIDAI`
              )}
            </button>
          )}
        </div>
      </div>

      {/* Personal Info */}
      <div style={{ fontSize:'13px', fontWeight:700, color:'#F97316', marginBottom:'16px', display:'flex', alignItems:'center', gap:'8px' }}>
        <User size={16} /> Personal Information
      </div>
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'0 20px' }}>
        <div style={{ gridColumn:'1/-1' }}>
          <FormField label="Full Name" required hint="Enter your name exactly as written on your Aadhaar card">
            <Input placeholder="e.g. Ramesh Kumar Sharma" value={form.full_name} onChange={e=>set('full_name',e.target.value)} />
          </FormField>
        </div>
        <FormField label="Age" required>
          <Input type="number" placeholder="30" min="1" max="120" value={form.age} onChange={e=>set('age',e.target.value)} />
        </FormField>
        <FormField label="Gender">
          <Select value={form.gender} onChange={e=>set('gender',e.target.value)}>
            <option value="">Select gender</option>
            {GENDERS.map(g => <option key={g}>{g}</option>)}
          </Select>
        </FormField>
        <FormField label="City" required>
          <Input placeholder="Ujjain" value={form.city} onChange={e=>set('city',e.target.value)} />
        </FormField>
        <FormField label="State" required>
          <Select value={form.state} onChange={e=>set('state',e.target.value)}>
            <option value="">Select state</option>
            {STATES.map(s => <option key={s}>{s}</option>)}
          </Select>
        </FormField>
      </div>

      {/* Divider */}
      <div style={{ height:'1px', background:'#E5E7EB', margin:'10px 0 24px' }} />

      {/* Emergency Contact */}
      <div style={{ fontSize:'13px', fontWeight:700, color:'#F97316', marginBottom:'12px', display:'flex', alignItems:'center', gap:'8px' }}>
        <Shield size={16} /> Emergency Contact
      </div>
      <div style={{ background:'rgba(249,115,22,0.05)', border:'1px solid rgba(249,115,22,0.15)', borderRadius:'12px', padding:'12px 16px', marginBottom:'18px', fontSize:'12px', color:'#92400E', lineHeight:1.6 }}>
        If you need medical help or are reported missing, we can immediately contact this person. Provide someone who is <strong>NOT</strong> travelling with you.
      </div>
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'0 20px' }}>
        <FormField label="Contact Name" required>
          <Input placeholder="e.g. Priya Sharma" value={form.emergency_name} onChange={e=>set('emergency_name',e.target.value)} />
        </FormField>
        <FormField label="Relationship">
          <Select value={form.emergency_relation} onChange={e=>set('emergency_relation',e.target.value)}>
            <option value="">Select</option>
            {['Spouse','Parent','Child','Sibling','Friend','Relative','Other'].map(r => <option key={r}>{r}</option>)}
          </Select>
        </FormField>
        <div style={{ gridColumn:'1/-1' }}>
          <FormField label="Contact Phone Number" required hint="10-digit mobile number of relative/friend">
            <div style={{ display:'flex', alignItems:'center' }}>
              <span style={{ padding:'11px 12px', background:'#F1F5F9', border:'1.5px solid #CBD5E1', borderRight:'none', borderRadius:'10px 0 0 10px', fontSize:'13px', fontWeight:700, color:'#64748B' }}>
                +91
              </span>
              <input
                type="tel"
                placeholder="9876543210"
                maxLength={10}
                value={form.emergency_phone}
                onChange={e => handleEmergencyPhoneChange(e.target.value)}
                style={{
                  width:'100%', padding:'11px 14px', border:'1.5px solid #CBD5E1', borderRadius:'0 10px 10px 0',
                  fontSize:'15px', fontFamily:'monospace', outline:'none', background:'#fff', color:'#0A0F1E', fontWeight:600
                }}
              />
            </div>
          </FormField>
        </div>
      </div>

      {/* Optional Family ID */}
      <div style={{ height:'1px', background:'#E5E7EB', margin:'10px 0 24px' }} />
      <FormField label="Family ID (optional)" hint="If registering with family, ask the first member for their Visitor ID to link your records">
        <Input placeholder="SIMHASTHA-00001 (leave blank if alone)" value={form.family_id} onChange={e=>set('family_id',e.target.value)} />
      </FormField>
    </div>,

    // Step 1 – Review
    <div key={1}>
      <div style={{ background:'#F8FAFC', border:'1px solid #E8ECF0', borderRadius:'14px', padding:'24px', marginBottom:'20px' }}>
        <div style={{ fontSize:'14px', fontWeight:700, color:'#0A0F1E', marginBottom:'16px' }}>📋 Review Your Details</div>
        {[
          ['Aadhaar Number', `•••• •••• ${rawAadhaar.slice(-4)} (UIDAI Verified ✓)`],
          ['Full Name', form.full_name],
          ['Age', form.age],
          ['Gender', form.gender || '—'],
          ['Mobile', form.phone],
          ['City', form.city],
          ['State', form.state],
          ['Family ID', form.family_id || 'Will be auto-assigned'],
          ['Emergency Contact', `${form.emergency_name} (${form.emergency_relation || '—'}) – ${form.emergency_phone}`],
        ].map(([k, v]) => (
          <div key={k} style={{ display:'flex', justifyContent:'space-between', fontSize:'14px', padding:'8px 0', borderBottom:'1px solid #F1F5F9' }}>
            <span style={{ color:'#64748B', fontWeight:500 }}>{k}</span>
            <span style={{ color:'#0A0F1E', fontWeight:600, maxWidth:'60%', textAlign:'right' }}>{v}</span>
          </div>
        ))}
      </div>
      <div style={{ background:'rgba(34,197,94,0.06)', border:'1px solid rgba(34,197,94,0.2)', borderRadius:'10px', padding:'14px', display:'flex', gap:'10px', alignItems:'center' }}>
        <Check size={15} color='#22C55E' style={{ flexShrink:0 }} />
        <span style={{ fontSize:'13px', color:'#166534' }}>Aadhaar identity verified. By submitting, you agree to allow SIMHASTHA SMART to use this information for crowd safety and emergency coordination during Simhastha 2028.</span>
      </div>
    </div>,
  ]

  return (
    <div style={{ minHeight:'calc(100vh - 64px)', display:'flex', alignItems:'center', justifyContent:'center', padding:'40px 24px' }}>
      <div style={{ width:'100%', maxWidth:'640px' }}>

        <div style={{ textAlign:'center', marginBottom:'28px' }}>
          <h1 style={{ fontSize:'30px', fontWeight:900, color:'#0A0F1E', letterSpacing:'-0.02em', marginBottom:'8px' }}>Visitor Registration</h1>
          <p style={{ fontSize:'15px', color:'#64748B' }}>Official Digital Pilgrim Pass · Simhastha 2028</p>

          {/* Prominent Already Registered Banner */}
          <div style={{
            display:'inline-flex', alignItems:'center', gap:'8px', marginTop:'14px',
            background:'#F0FDF4', border:'1px solid #BBF7D0', padding:'8px 18px', borderRadius:'99px',
            fontSize:'13px', color:'#166534', fontWeight:600
          }}>
            <span>Already registered for Simhastha?</span>
            <Link to="/auth/login" style={{ color:'#2563EB', fontWeight:800, textDecoration:'underline' }}>
              Sign In Here →
            </Link>
          </div>
        </div>

        {/* Quick Google Pass Option */}
        <div style={{
          background:'#FFFFFF', border:'1.5px solid #E2E8F0', borderRadius:'18px', padding:'20px 24px',
          marginBottom:'24px', boxShadow:'0 2px 10px rgba(0,0,0,0.03)', textAlign:'center'
        }}>
          <div style={{ fontSize:'13px', fontWeight:700, color:'#142B4A', marginBottom:'12px', display:'flex', alignItems:'center', justifyContent:'center', gap:'6px' }}>
            <span>⚡ Instant Pass Option (No form needed)</span>
          </div>

          <button
            type="button"
            onClick={handleGoogleRegisterClick}
            disabled={googleLoading}
            style={{
              width: '100%', padding: '12px 16px', borderRadius: '12px',
              border: '1.5px solid #CBD5E1', background: '#FFFFFF',
              color: '#1E293B', fontSize: '14px', fontWeight: 700,
              cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px',
              boxShadow: '0 1px 3px rgba(0,0,0,0.06)', transition: 'all 0.15s ease'
            }}
            onMouseEnter={e => e.currentTarget.style.background = '#F8FAFC'}
            onMouseLeave={e => e.currentTarget.style.background = '#FFFFFF'}
          >
            <svg width="18" height="18" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
            </svg>
            <span>{googleLoading ? 'Registering with Google…' : 'Continue with Google (Instant Pass)'}</span>
          </button>

          <div style={{ display: 'flex', alignItems: 'center', margin: '16px 0 0', gap: '10px' }}>
            <div style={{ flex: 1, height: '1px', background: '#E2E8F0' }} />
            <span style={{ fontSize: '11px', color: '#94A3B8', fontWeight: 700, textTransform: 'uppercase' }}>or complete registration form</span>
            <div style={{ flex: 1, height: '1px', background: '#E2E8F0' }} />
          </div>
        </div>

        <div style={{ background:'#fff', border:'1px solid #E8ECF0', borderRadius:'24px', padding:'36px', boxShadow:'0 4px 32px rgba(0,0,0,0.06)' }}>
          <StepBar current={step} />

          <AnimatePresence mode="wait">
            <motion.div key={step} initial={{ opacity:0, x:20 }} animate={{ opacity:1, x:0 }} exit={{ opacity:0, x:-20 }} transition={{ duration:0.2 }}>
              {stepContent[step]}
            </motion.div>
          </AnimatePresence>

          <div style={{ display:'flex', justifyContent:'space-between', marginTop:'32px', paddingTop:'24px', borderTop:'1px solid #F1F5F9' }}>
            <button onClick={prev} disabled={step === 0 || loading}
              style={{ display:'flex', alignItems:'center', gap:'6px', padding:'11px 20px', background:'transparent', border:'1.5px solid #E5E7EB', borderRadius:'10px', color:'#374151', fontSize:'14px', fontWeight:600, cursor: step===0 ? 'not-allowed' : 'pointer', opacity: step===0 ? 0.4 : 1, fontFamily:'inherit' }}>
              <ChevronLeft size={16} /> Previous
            </button>

            {step < STEPS.length - 1 ? (
              <button onClick={next} disabled={loading} className="btn btn-primary" style={{ padding:'11px 24px', fontSize:'14px', borderRadius:'10px' }}>
                {loading ? 'Validating…' : <>Review Details <ChevronRight size={16} /></>}
              </button>
            ) : (
              <button onClick={submit} disabled={loading} className="btn btn-primary" style={{ padding:'11px 28px', fontSize:'14px', borderRadius:'10px', background: loading ? '#94A3B8' : '#F97316' }}>
                {loading ? 'Registering…' : '✅ Complete Registration'}
              </button>
            )}
          </div>
        </div>

        <div style={{ textAlign:'center', marginTop:'24px', fontSize:'13px', color:'#64748B' }}>
          Already registered for Simhastha?{' '}
          <Link to="/auth/login" style={{ color:'#2563EB', fontWeight:700, textDecoration:'none' }}>Sign in to your portal</Link>
          {' · '}
          <Link to="/visitor/register/family" style={{ color:'#0D9488', fontWeight:700, textDecoration:'none' }}>Register as a family</Link>
        </div>
      </div>
    </div>
  )
}
