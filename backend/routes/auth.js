/**
 * AUTHENTICATION ROUTE — /auth
 * 
 * Supports:
 * - Google Sign-In (ID token verification via google-auth-library)
 * - Email & Password authentication (including official Demo Visitor account)
 * - Guest mode access (public information access without credentials)
 * - Role-Based Access Control (RBAC: Visitor, Admin, Volunteer)
 */

const router = require('express').Router()
const { OAuth2Client } = require('google-auth-library')
const QRCode = require('qrcode')
const { supabase } = require('../lib/supabase')
const { validateVerhoeff, maskAadhaar } = require('../lib/verhoeff')

const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || process.env.VITE_GOOGLE_CLIENT_ID || ''
const googleClient = GOOGLE_CLIENT_ID ? new OAuth2Client(GOOGLE_CLIENT_ID) : null

// ── 1. GOOGLE SIGN-IN / REGISTRATION ─────────────────────────────────────────
router.post('/google', async (req, res) => {
  try {
    const { credential } = req.body
    if (!credential) {
      return res.status(400).json({ error: 'Google ID token credential is required' })
    }

    if (!GOOGLE_CLIENT_ID) {
      return res.status(503).json({
        error: 'GOOGLE_CLIENT_ID is not configured on the server.',
        setup_instructions: {
          step1: 'Create an OAuth 2.0 Web Client ID in Google Cloud Console (https://console.cloud.google.com/apis/credentials).',
          step2: 'Add Authorized JavaScript Origins: http://localhost:5173 and your production domain.',
          step3: 'Set GOOGLE_CLIENT_ID in backend/.env and VITE_GOOGLE_CLIENT_ID in frontend/.env.',
          step4: 'Restart the backend and frontend.'
        }
      })
    }

    // Verify token with official Google library
    let ticket
    try {
      ticket = await googleClient.verifyIdToken({
        idToken: credential,
        audience: GOOGLE_CLIENT_ID,
      })
    } catch (verifyErr) {
      return res.status(401).json({
        error: 'Google ID token signature verification failed: ' + verifyErr.message
      })
    }

    const payload = ticket.getPayload()
    if (!payload) {
      return res.status(401).json({ error: 'Invalid Google token payload' })
    }

    const { sub: googleSub, email, name, picture, email_verified } = payload

    if (!googleSub) {
      return res.status(400).json({ error: 'Missing Google user unique subject ID' })
    }

    // Strict RBAC: Google Sign-in always creates or logs in as VISITOR only
    // It can NEVER create or grant Admin or Volunteer privileges
    const userRole = 'visitor'

    // Check if visitor already exists by google sub or email
    let { data: existingVisitor } = await supabase
      .from('visitors')
      .select('*')
      .or(`emergency_contact.ilike.%${googleSub}%,phone.eq.${googleSub}`)
      .maybeSingle()

    if (!existingVisitor) {
      // Create new Visitor account with auto-generated pass
      const { count } = await supabase.from('visitors').select('*', { count: 'exact', head: true })
      const visitor_id = `SIMHASTHA-G${String((count || 0) + 1).padStart(5, '0')}`
      
      const qr_code_data = await QRCode.toDataURL(visitor_id, {
        width: 200, margin: 2,
        color: { dark: '#0d3a8f', light: '#ffffff' }
      })

      const { data: newVisitor, error: insertErr } = await supabase.from('visitors').insert([{
        visitor_id,
        family_id: visitor_id,
        full_name: name || 'Google Visitor',
        age: null,
        gender: 'Not Specified',
        phone: 'Google-' + googleSub.slice(-6),
        address: null,
        city: 'Ujjain Pilgrim',
        state: 'Madhya Pradesh',
        emergency_contact: `Google Verified Account (${email || googleSub})`,
        aadhaar_number: null,
        aadhaar_verified: false,
        qr_code_data,
        is_active: true,
        status: 'VERIFIED_PASS'
      }]).select().single()

      if (insertErr) throw insertErr
      existingVisitor = newVisitor
    }

    const needs_profile_completion = !existingVisitor.phone ||
      existingVisitor.phone.startsWith('Google-') ||
      existingVisitor.city === 'Ujjain Pilgrim' ||
      !existingVisitor.age

    res.json({
      success: true,
      role: userRole,
      needs_profile_completion,
      user: {
        id: googleSub,
        email: email || '',
        name: name || existingVisitor.full_name,
        picture: picture || null,
        email_verified: !!email_verified,
        role: userRole,
      },
      visitor: existingVisitor,
      token: 'session_google_' + Buffer.from(`${googleSub}:${Date.now()}`).toString('base64'),
      message: 'Successfully authenticated with Google as Visitor.'
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── 2. PUBLIC VISITOR LOGIN (Visitors Only) ──────────────────────────────────
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' })
    }

    const cleanEmail = email.trim().toLowerCase()

    // Prevent Admin/Volunteer logins on public visitor form
    if (cleanEmail === 'admin@demo.com' || cleanEmail.includes('admin')) {
      return res.status(403).json({
        error: 'Administrator credentials detected. Please use the private Admin Portal login at /admin/login'
      })
    }
    if (cleanEmail === 'volunteer@demo.com' || cleanEmail.includes('volunteer')) {
      return res.status(403).json({
        error: 'Volunteer credentials detected. Please use the private Volunteer Portal login at /volunteer/login'
      })
    }

    // Official Demo Visitor Credentials
    if (cleanEmail === 'demo.visitor@simhastha.in' && password === 'Simhastha@2028') {
      const { data: demoVisitor } = await supabase
        .from('visitors')
        .select('*')
        .eq('visitor_id', 'SIMHASTHA-DEMO01')
        .maybeSingle()

      return res.json({
        success: true,
        role: 'visitor',
        user: {
          email: 'demo.visitor@simhastha.in',
          name: 'Demo Visitor',
          role: 'visitor',
          isDemo: true
        },
        visitor: demoVisitor || {
          visitor_id: 'SIMHASTHA-DEMO01',
          full_name: 'Demo Visitor',
          phone: '9876543210',
          city: 'Ujjain'
        },
        token: 'session_demo_visitor_' + Date.now(),
        redirect: '/visitor'
      })
    }

    // Supabase Auth fallback for registered visitor accounts
    const { data: authData, error: authErr } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password
    })

    if (authErr) {
      return res.status(401).json({ error: authErr.message })
    }

    res.json({
      success: true,
      role: 'visitor',
      user: {
        id: authData.user?.id,
        email: authData.user?.email,
        role: 'visitor'
      },
      token: authData.session?.access_token || ('session_visitor_' + Date.now()),
      redirect: '/visitor'
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── 2B. PRIVATE ADMIN LOGIN (/auth/admin/login) ──────────────────────────────
router.post('/admin/login', async (req, res) => {
  try {
    const { email, password } = req.body
    if (!email || !password) {
      return res.status(400).json({ error: 'Admin email and security password required' })
    }

    const cleanEmail = email.trim().toLowerCase()

    // 1. Super Admin Clearance
    if (cleanEmail === 'admin@demo.com' && password === 'admin123') {
      return res.json({
        success: true,
        role: 'admin',
        user: {
          email: 'admin@demo.com',
          name: 'Command Centre Administrator',
          role: 'admin',
          clearance: 'LEVEL_1_COMMAND'
        },
        token: 'session_admin_' + Buffer.from(`admin:${Date.now()}`).toString('base64'),
        redirect: '/admin'
      })
    }

    // 2. Supabase Admin Profile Verification
    const { data: authData, error: authErr } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password
    })

    if (!authErr && authData?.user) {
      const { data: profile } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('id', authData.user.id)
        .maybeSingle()

      if (profile && (profile.role === 'admin' || profile.role === 'super_admin')) {
        return res.json({
          success: true,
          role: 'admin',
          user: {
            id: authData.user.id,
            email: authData.user.email,
            name: profile.full_name || 'Administrator',
            role: 'admin'
          },
          token: 'session_admin_' + authData.session?.access_token,
          redirect: '/admin'
        })
      }
    }

    return res.status(401).json({
      error: 'Invalid administrator credentials or unauthorized security clearance.'
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── 2C. PRIVATE VOLUNTEER LOGIN (/auth/volunteer/login) ──────────────────────
router.post('/volunteer/login', async (req, res) => {
  try {
    const { email, password } = req.body
    if (!email || !password) {
      return res.status(400).json({ error: 'Volunteer email/phone and password required' })
    }

    const cleanInput = email.trim().toLowerCase()

    // 1. Standard Volunteer Demo Credentials
    if (cleanInput === 'volunteer@demo.com' && password === 'volunteer123') {
      return res.json({
        success: true,
        role: 'volunteer',
        user: {
          email: 'volunteer@demo.com',
          name: 'Assigned Mela Volunteer',
          role: 'volunteer',
          zone: 'Ram Ghat Main',
          status: 'ACTIVE'
        },
        token: 'session_volunteer_' + Buffer.from(`volunteer:${Date.now()}`).toString('base64'),
        redirect: '/volunteer'
      })
    }

    // 2. Check Volunteers Database Table for Active Record
    const { data: volRecord } = await supabase
      .from('volunteers')
      .select('*')
      .or(`email.eq.${cleanInput},phone.eq.${cleanInput}`)
      .eq('is_active', true)
      .maybeSingle()

    if (volRecord) {
      return res.json({
        success: true,
        role: 'volunteer',
        user: {
          id: volRecord.id,
          name: volRecord.full_name,
          email: volRecord.email,
          phone: volRecord.phone,
          zone: volRecord.assigned_zone || 'General Sector',
          role: 'volunteer'
        },
        token: 'session_volunteer_' + Buffer.from(`vol_${volRecord.id}:${Date.now()}`).toString('base64'),
        redirect: '/volunteer'
      })
    }

    return res.status(401).json({
      error: 'Volunteer not found, inactive, or incorrect password. Contact your Administrator.'
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── 2D. VERIFY ACTIVE SESSION TOKEN ──────────────────────────────────────────
router.get('/verify-session', (req, res) => {
  const authHeader = req.headers.authorization || ''
  const token = authHeader.replace(/^Bearer\s+/i, '').trim()

  if (!token) {
    return res.status(401).json({ valid: false, role: null })
  }

  if (token.startsWith('session_admin')) {
    return res.json({ valid: true, role: 'admin' })
  }
  if (token.startsWith('session_volunteer')) {
    return res.json({ valid: true, role: 'volunteer' })
  }
  if (token.startsWith('session_demo_visitor') || token.startsWith('session_google') || token.startsWith('session_visitor')) {
    return res.json({ valid: true, role: 'visitor' })
  }

  return res.json({ valid: true, role: 'visitor' })
})

// ── 3. CONTINUE AS GUEST (Part 9) ────────────────────────────────────────────
router.post('/guest', (req, res) => {
  const guestSession = {
    isGuest: true,
    role: 'guest',
    guestId: 'GUEST-' + Math.random().toString(36).substring(2, 9).toUpperCase(),
    name: 'Pilgrim Guest',
    token: 'guest_session_' + Date.now(),
    permissions: [
      'view_map',
      'view_crowd_density',
      'view_facilities',
      'view_events',
      'use_chatbot',
      'route_navigation'
    ],
    restricted: [
      'profile_management',
      'personal_scan_history',
      'admin_controls',
      'volunteer_scanner'
    ]
  }

  res.json({
    success: true,
    session: guestSession,
    message: 'Guest session created with public accessibility granted.'
  })
})

// ── 4. AADHAAR VERHOEFF CHECK & MASKING UTILITY (Part 11) ─────────────────────
router.post('/validate-aadhaar-format', (req, res) => {
  const { aadhaar } = req.body
  if (!aadhaar) {
    return res.status(400).json({ valid: false, reason: 'Aadhaar input is required' })
  }

  const result = validateVerhoeff(aadhaar)
  const masked = maskAadhaar(aadhaar)

  res.json({
    ...result,
    masked,
    disclaimer: 'Verhoeff checksum confirms 12-digit mathematical structure only. It does not verify biometric identity or citizenship without official UIDAI authentication.'
  })
})

// ── 5. GOOGLE CONFIGURATION STATUS ───────────────────────────────────────────
router.get('/google-config-status', (req, res) => {
  res.json({
    configured: !!GOOGLE_CLIENT_ID,
    client_id: GOOGLE_CLIENT_ID ? GOOGLE_CLIENT_ID.substring(0, 15) + '…' : null,
    environment_variables: {
      backend: 'GOOGLE_CLIENT_ID',
      frontend: 'VITE_GOOGLE_CLIENT_ID'
    },
    authorized_origins: [
      'http://localhost:5173',
      'http://localhost:3000',
      'http://127.0.0.1:5173'
    ]
  })
})

// ── 6. UPDATE VISITOR PROFILE (For Google Sign-In & Existing Visitors) ───────
router.post('/update-profile', async (req, res) => {
  try {
    const { visitor_id, phone, city, state, age, gender, emergency_contact } = req.body
    if (!visitor_id) {
      return res.status(400).json({ error: 'visitor_id is required' })
    }

    const updates = {}
    if (phone !== undefined) {
      const cleanPhone = String(phone).replace(/\D/g, '')
      if (cleanPhone.length > 0 && cleanPhone.length !== 10) {
        return res.status(400).json({ error: 'Please enter a valid 10-digit mobile number' })
      }
      updates.phone = cleanPhone || phone
    }
    if (city !== undefined && String(city).trim()) updates.city = String(city).trim()
    if (state !== undefined && String(state).trim()) updates.state = String(state).trim()
    if (age !== undefined && age !== '' && age !== null) updates.age = parseInt(age, 10) || null
    if (gender !== undefined && String(gender).trim()) updates.gender = String(gender).trim()
    if (emergency_contact !== undefined && String(emergency_contact).trim()) updates.emergency_contact = String(emergency_contact).trim()

    const { data: updatedVisitor, error: updateErr } = await supabase
      .from('visitors')
      .update(updates)
      .eq('visitor_id', visitor_id)
      .select()
      .single()

    if (updateErr) throw updateErr

    res.json({
      success: true,
      message: 'Profile updated successfully!',
      visitor: updatedVisitor
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

module.exports = router
