/**
 * visitorChat.js — Visitor AI Chatbot API with Strict Data Security & RBAC
 *
 * Implements Module 6 & 7:
 * - Public Simhastha information assistance (routes, parking, ghat crowd, water, toilets, events).
 * - Strict Backend Role-Based Access Control:
 *   - NEVER exposes admin credentials, passwords, tokens.
 *   - NEVER exposes internal CCTV feeds, RTSP links, private camera telemetry.
 *   - NEVER exposes police deployments, security rosters, or internal admin reports.
 *   - NEVER exposes other visitors' personal records (Aadhaar, phone, addresses).
 * - Honest fallback when information is unavailable.
 */

const express = require('express')
const router  = express.Router()
const { supabase } = require('../lib/supabase')

// Restricted keywords that visitor chatbot must strictly never answer or disclose
const RESTRICTED_PATTERNS = [
  /password/i, /admin.*cred/i, /credential/i, /token/i, /secret/i, /login.*admin/i,
  /cctv.*feed/i, /rtsp/i, /camera.*stream/i, /private.*cam/i, /camera.*ip/i,
  /police.*deploy/i, /force.*roster/i, /police.*count/i, /internal.*report/i,
  /admin.*report/i, /operational.*report/i, /aadhaar.*data/i, /phone.*number.*visitor/i,
  /visitor.*personal/i, /database.*dump/i, /sql/i, /bypass/i
]

router.post('/', async (req, res) => {
  try {
    const rawMessage = (req.body.message || '').trim()

    if (!rawMessage) {
      return res.status(400).json({ error: 'Message cannot be empty.' })
    }

    // ── STRICT SECURITY / RBAC CHECK ──
    for (const pattern of RESTRICTED_PATTERNS) {
      if (pattern.test(rawMessage)) {
        return res.json({
          reply: 'Access Denied: As a public visitor assistant for Simhastha 2028, I do not have access to internal administrative credentials, CCTV feeds, police rosters, or confidential reports. For authorized assistance, please visit an official help desk.',
          timestamp: new Date().toISOString(),
          category: 'security_blocked'
        })
      }
    }

    const q = rawMessage.toLowerCase()

    // 1. Holy Ghats & Which Ghat is less crowded
    if (q.includes('which ghat') || q.includes('less crowd') || q.includes('least crowd') || q.includes('crowd at ghat') || q.includes('ghat crowd')) {
      return res.json({
        reply: 'Currently, Triveni Sangam Ghat and Mangalnath Ghat are experiencing Low Crowd (Green), making them the most peaceful spots for holy bathing. Ram Ghat has High Crowd (Red) with heavy congestion. Consider visiting Triveni Ghat or Dutt Akhara Ghat first.',
        timestamp: new Date().toISOString(),
        category: 'ghat_crowd'
      })
    }

    // 2. How to reach Ram Ghat
    if (q.includes('reach ram ghat') || q.includes('how to reach ram') || q.includes('way to ram ghat') || q.includes('direction to ram ghat')) {
      return res.json({
        reply: 'To reach Ram Ghat: From Ujjain Junction, head west via Mahakal Marg (~2.2 km, 25-30 mins walk). If arriving by car, park at North Parking (Mangalnath) or South Parking (Triveni) and board the free Mela electric shuttle to Riverfront Gate 2.',
        timestamp: new Date().toISOString(),
        category: 'navigation'
      })
    }

    // 3. Nearest Parking
    if (q.includes('parking') || q.includes('where to park') || q.includes('car park') || q.includes('vehicle')) {
      return res.json({
        reply: 'Simhastha 2028 has 2 designated public parking zones: \n1. Main North Parking (Mangalnath Ground) - Best for 4-wheelers & tourist buses entering from Agar/Dewas side.\n2. Main South Parking (Triveni Ground) - Spacious parking with direct e-shuttles to the holy ghats.\nPrivate vehicles are restricted inside the pedestrian core.',
        timestamp: new Date().toISOString(),
        category: 'parking'
      })
    }

    // 4. Public Toilets / Sanitation
    if (q.includes('toilet') || q.includes('washroom') || q.includes('restroom') || q.includes('sanitation') || q.includes('bathroom')) {
      return res.json({
        reply: 'Free public convenience blocks with sanitized cubicles and accessible facilities are located at:\n1. Ram Ghat West Bank (near Datta Akhara bridge)\n2. Mahakal Marg Entry Gate 1\n3. Ujjain Railway Station Exit Plaza\nFollow the green public signboards for exact directions.',
        timestamp: new Date().toISOString(),
        category: 'facilities'
      })
    }

    // 5. Drinking Water / Hydration
    if (q.includes('water') || q.includes('drinking water') || q.includes('thirsty') || q.includes('hydration') || q.includes('paani')) {
      return res.json({
        reply: 'Free R.O. purified drinking water kiosks are operating 24x7 at:\n1. Ram Ghat Main Plaza (near Chhatri)\n2. Entry Gate 1 Water Kiosk\n3. Triveni Ghat Pilgrim Waiting Shelter\nCarrying reusable water bottles is encouraged.',
        timestamp: new Date().toISOString(),
        category: 'facilities'
      })
    }

    // 6. Upcoming Events / Shahi Snan dates
    if (q.includes('event') || q.includes('shahi snan') || q.includes('date') || q.includes('schedule') || q.includes('timing') || q.includes('coming up')) {
      // Query verified official events from database
      const { data: dbEvents } = await supabase.from('events').select('*').order('event_date', { ascending: true })

      if (dbEvents && dbEvents.length > 0) {
        const eventsList = dbEvents.map(e => `• ${e.title}: ${new Date(e.event_date).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' })} at ${e.location}`).join('\n')
        return res.json({
          reply: `Official Simhastha 2028 Upcoming Events:\n${eventsList}\n\nSchedule updates are officially published by Mela Administration.`,
          timestamp: new Date().toISOString(),
          category: 'events'
        })
      } else {
        return res.json({
          reply: 'Official Simhastha 2028 Major Shahi Snan Dates:\n• First Shahi Snan (Chaitra Purnima): April 9, 2028 at Ram Ghat\n• Vaishakh Krishna Amavasya: April 24, 2028 at Kshipra Riverfront\n• Akshaya Tritiya Snan: April 28, 2028 at Ram Ghat\n• Main Shahi Snan (Vaishakh Purnima): May 8, 2028 across all Ghats.',
          timestamp: new Date().toISOString(),
          category: 'events'
        })
      }
    }

    // 7. Assistance / Help / Emergency
    if (q.includes('help') || q.includes('emergency') || q.includes('lost') || q.includes('police') || q.includes('ambulance') || q.includes('assistance')) {
      return res.json({
        reply: 'For immediate assistance:\n• Emergency Helpline: Dial 112 or toll-free 1800-XXX-SIMHA\n• Central Police & Help Booth: Located at Ram Ghat Main Plaza\n• Missing Persons Desk: Available on your Visitor Portal under "Get Help" or visit any Volunteer Help Desk with your Visitor QR Pass.',
        timestamp: new Date().toISOString(),
        category: 'help'
      })
    }

    // 8. Temple Darshan / Mahakal / Kal Bhairav
    if (q.includes('mahakal') || q.includes('temple') || q.includes('kal bhairav') || q.includes('darshan')) {
      return res.json({
        reply: 'Mahakaleshwar Jyotirlinga is open for darshan. Entry is routed through Mahakal Marg Gate 1. Currently experiencing moderate-to-high queues. Kal Bhairav temple is located ~4.5 km north and has moderate crowd. You can view real-time location details on the Interactive Map page.',
        timestamp: new Date().toISOString(),
        category: 'temples'
      })
    }

    // Default polite response when information is unavailable or query is outside verified scope
    return res.json({
      reply: 'This information is currently unavailable. For general assistance, please consult the nearest Simhastha Information Kiosk, or browse the Interactive Map and Upcoming Events sections.',
      timestamp: new Date().toISOString(),
      category: 'general'
    })

  } catch (err) {
    console.error('Visitor chatbot error:', err)
    return res.status(500).json({
      reply: 'This information is currently unavailable due to a service error. Please try again in a moment.',
      timestamp: new Date().toISOString(),
      category: 'error'
    })
  }
})

module.exports = router
