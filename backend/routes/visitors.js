/**
 * VISITORS ROUTE — /visitors
 * Register visitors, generate QR codes, list visitors.
 */
const router  = require('express').Router()
const QRCode  = require('qrcode')
const { supabase } = require('../lib/supabase')
const { generateAndSendOtp, verifySubmittedOtp } = require('../lib/aadhaarSmsService')

// Helper: generate visitor ID like SIMHASTHA-00001
async function makeVisitorId() {
  const { count } = await supabase.from('visitors').select('*', { count: 'exact', head: true })
  return `SIMHASTHA-${String((count || 0) + 1).padStart(5, '0')}`
}

// POST /visitors/send-aadhaar-otp
router.post('/send-aadhaar-otp', async (req, res) => {
  try {
    const { aadhaar, phone } = req.body
    if (!aadhaar || !phone) {
      return res.status(400).json({ error: 'Aadhaar number and Mobile phone number are required' })
    }

    const cleanAadhaar = aadhaar.replace(/\D/g, '')
    const cleanPhone = phone.replace(/\D/g, '').slice(-10)

    if (cleanAadhaar.length !== 12) {
      return res.status(400).json({ error: 'Aadhaar number must be exactly 12 digits' })
    }

    // Check duplicate Aadhaar
    const { data: existingAadhaar } = await supabase
      .from('visitors')
      .select('visitor_id, full_name')
      .eq('aadhaar_number', cleanAadhaar)
      .eq('is_active', true)
      .maybeSingle()

    if (existingAadhaar) {
      return res.status(400).json({
        error: `This Aadhaar is already registered under ID: ${existingAadhaar.visitor_id} (${existingAadhaar.full_name})! Duplicate registrations are strictly forbidden.`
      })
    }

    // Check duplicate Mobile
    const { data: existingPhone } = await supabase
      .from('visitors')
      .select('visitor_id, full_name')
      .eq('phone', cleanPhone)
      .eq('is_active', true)
      .maybeSingle()

    if (existingPhone) {
      return res.status(400).json({
        error: `Mobile number 91-${cleanPhone} is already registered under ID: ${existingPhone.visitor_id} (${existingPhone.full_name})! Each visitor must have their own unique mobile number.`
      })
    }

    // Send real OTP
    const result = await generateAndSendOtp(cleanAadhaar, cleanPhone)
    res.json(result)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// POST /visitors/verify-aadhaar-otp
router.post('/verify-aadhaar-otp', async (req, res) => {
  try {
    const { aadhaar, otp } = req.body
    if (!aadhaar || !otp) {
      return res.status(400).json({ error: 'Aadhaar and OTP are required' })
    }

    const result = verifySubmittedOtp(aadhaar, otp)
    if (!result.success) {
      return res.status(400).json(result)
    }

    res.json(result)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// POST /visitors/register
router.post('/register', async (req, res) => {
  try {
    const { full_name, age, gender, phone, address, city, state, family_id, aadhaar_number, aadhaar_verified, emergency_contact } = req.body

    if (!full_name || !phone) return res.status(400).json({ error: 'full_name and phone are required' })

    const visitor_id = await makeVisitorId()
    const fam_id = family_id?.trim() || visitor_id

    // Generate QR code as base64 PNG
    const qr_code_data = await QRCode.toDataURL(visitor_id, {
      width: 200, margin: 2,
      color: { dark: '#0d3a8f', light: '#ffffff' }
    })

    const { data, error } = await supabase.from('visitors').insert([{
      visitor_id, family_id: fam_id,
      full_name, age: parseInt(age) || null,
      gender, phone, address, city, state,
      aadhaar_number: aadhaar_number || null,
      aadhaar_verified: !!aadhaar_verified,
      emergency_contact: emergency_contact || null,
      qr_code_data, is_active: true,
      status: 'REGISTERED'
    }]).select().single()

    if (error) throw error
    res.json({ success: true, visitor_id, family_id: fam_id, full_name, qr_code: qr_code_data, data })
  } catch (e) {
    res.status(500).json({ error: e.message })
  }
})

// GET /visitors/
router.get('/', async (req, res) => {
  const { limit = 50, offset = 0 } = req.query
  const { data, error } = await supabase.from('visitors').select('*').order('registered_at', { ascending: false }).range(parseInt(offset), parseInt(offset) + parseInt(limit) - 1)
  if (error) return res.status(500).json({ error: error.message })
  res.json({ visitors: data })
})

// GET /visitors/:id
router.get('/:id', async (req, res) => {
  const { data, error } = await supabase.from('visitors').select('*').eq('visitor_id', req.params.id).single()
  if (error || !data) return res.status(404).json({ error: 'Visitor not found' })
  // Scan history
  const { data: scans } = await supabase.from('scan_logs').select('*').eq('visitor_id', req.params.id).order('scanned_at', { ascending: false })
  res.json({ ...data, scan_history: scans || [] })
})

// GET /visitors/family/:family_id
router.get('/family/:fid', async (req, res) => {
  const { data } = await supabase.from('visitors').select('*').eq('family_id', req.params.fid)
  res.json({ family_id: req.params.fid, members: data || [] })
})

module.exports = router
