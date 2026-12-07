import { useEffect, useState, useRef } from 'react'
import { Link } from 'react-router-dom'
import { motion, useInView } from 'framer-motion'
import {
  QrCode, Brain, Search, AlertTriangle, Ambulance, Users,
  Map, Bell, Shield, ArrowRight, ChevronDown, Zap,
  CheckCircle, Star
} from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { useLanguage } from '../../contexts/LanguageContext'
import { useTheme } from '../../contexts/ThemeContext'

// ─── Animated counter ─────────────────────────────────────────────────────────
function Counter({ target, suffix = '' }) {
  const [count, setCount] = useState(0)
  const ref = useRef(null)
  const isInView = useInView(ref, { once: true })

  useEffect(() => {
    if (!isInView) return
    let start = 0
    const duration = 1800
    const step = Math.max(1, target / (duration / 16))
    const timer = setInterval(() => {
      start += step
      if (start >= target) { setCount(target); clearInterval(timer) }
      else setCount(Math.floor(start))
    }, 16)
    return () => clearInterval(timer)
  }, [isInView, target])

  return <span ref={ref}>{count.toLocaleString()}{suffix}</span>
}

// ─── Zone status card ──────────────────────────────────────────────────────────
function ZoneCard({ zone, loading, tm, isHindi }) {
  if (loading) {
    return (
      <div style={{ background: tm.card, border: `1px solid ${tm.border}`, borderRadius: '14px', padding: '18px' }}>
        <div style={{ height: '14px', width: '60%', background: tm.surface, borderRadius: '4px', marginBottom: '10px' }} />
        <div style={{ height: '8px', width: '100%', background: tm.surface, borderRadius: '4px', marginBottom: '8px' }} />
        <div style={{ height: '11px', width: '40%', background: tm.surface, borderRadius: '4px' }} />
      </div>
    )
  }
  const pct = Math.min(100, Math.round(((zone.count || 0) / (zone.capacity || 1000)) * 100))
  const status = pct >= 90 ? { label: isHindi ? 'अति-संवेदनशील' : 'Critical', color: '#EF4444', bg: 'rgba(239,68,68,0.1)' }
    : pct >= 70 ? { label: isHindi ? 'सतर्कता' : 'Warning', color: '#EAB308', bg: 'rgba(234,179,8,0.1)' }
      : { label: isHindi ? 'सामान्य / सुगम' : 'Normal', color: '#22C55E', bg: 'rgba(34,197,94,0.1)' }

  return (
    <motion.div whileHover={{ y: -2, boxShadow: '0 8px 24px rgba(0,0,0,0.06)' }}
      style={{ background: tm.card, border: `1px solid ${tm.border}`, borderRadius: '14px', padding: '18px', transition: 'all 0.2s' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
        <div style={{ fontSize: '14px', fontWeight: 700, color: tm.text }}>{zone.zone || 'Sector Ghat'}</div>
        <span style={{ fontSize: '10px', fontWeight: 700, color: status.color, background: status.bg, padding: '2px 8px', borderRadius: '99px' }}>
          {status.label}
        </span>
      </div>
      <div style={{ background: tm.surface, borderRadius: '99px', height: '6px', marginBottom: '8px', overflow: 'hidden' }}>
        <div style={{ width: `${pct}%`, height: '100%', background: status.color, borderRadius: '99px', transition: 'width 0.6s ease' }} />
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: tm.textMuted }}>
        <span>{(zone.count || 0).toLocaleString()} / {(zone.capacity || 1000).toLocaleString()}</span>
        <span style={{ fontWeight: 700, color: status.color }}>{pct}% {isHindi ? 'भरी' : 'capacity'}</span>
      </div>
    </motion.div>
  )
}

// ─── FAQ Component ────────────────────────────────────────────────────────────
function FAQItem({ q, a, tm }) {
  const [open, setOpen] = useState(false)
  return (
    <div style={{ border: `1px solid ${tm.border}`, borderRadius: '12px', overflow: 'hidden', marginBottom: '10px', background: tm.card }}>
      <button onClick={() => setOpen(!open)}
        style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '18px 20px', background: 'transparent', border: 'none', cursor: 'pointer', textAlign: 'left' }}>
        <span style={{ fontSize: '15px', fontWeight: 600, color: tm.text, paddingRight: '16px' }}>{q}</span>
        <ChevronDown size={18} color={tm.textMuted} style={{ transform: open ? 'rotate(180deg)' : 'rotate(0)', transition: 'transform 0.2s', flexShrink: 0 }} />
      </button>
      <motion.div animate={{ height: open ? 'auto' : 0, opacity: open ? 1 : 0 }} initial={{ height: 0, opacity: 0 }}
        style={{ overflow: 'hidden' }}>
        <div style={{ padding: '0 20px 18px', fontSize: '14px', color: tm.textMuted, lineHeight: 1.7 }}>{a}</div>
      </motion.div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
export default function LandingPage() {
  const { t, isHindi, formatNumber } = useLanguage()
  const { isDark, tokens: tm } = useTheme()
  const [zones, setZones] = useState([])
  const [zonesLoading, setZonesLoading] = useState(true)
  const [stats, setStats] = useState({ registered: 0, volunteers: 48, zones: 6, emergencies: 0 })

  useEffect(() => {
    // Fetch crowd zones
    supabase.from('crowd_counts').select('zone, count, capacity, recorded_at')
      .order('recorded_at', { ascending: false })
      .limit(30)
      .then(({ data }) => {
        const map = {}
        ;(data || []).forEach(z => { if (!map[z.zone]) map[z.zone] = z })
        setZones(Object.values(map).slice(0, 6))
        setZonesLoading(false)
      })
      .catch(() => setZonesLoading(false))

    // Fetch stats
    Promise.all([
      supabase.from('visitors').select('*', { count: 'exact', head: true }),
      supabase.from('emergencies').select('*', { count: 'exact', head: true }).neq('status', 'resolved'),
    ]).then(([{ count: reg }, { count: emg }]) => {
      setStats({ registered: reg || 0, volunteers: 48, zones: 6, emergencies: emg || 0 })
    }).catch(() => {})
  }, [])

  const fadeUp = { hidden: { opacity: 0, y: 30 }, show: { opacity: 1, y: 0 } }
  const stagger = { show: { transition: { staggerChildren: 0.1 } } }

  const FEATURES = [
    {
      icon: Users, color: '#3B82F6', bg: 'rgba(59,130,246,0.08)',
      title: isHindi ? 'डिजिटल तीर्थयात्री पंजीकरण' : 'Digital Visitor Registration',
      desc: isHindi ? 'सरल पंजीकरण, परिवार लिंकिंग, आपातकालीन संपर्क और तत्काल क्यूआर पास जेनरेशन।' : 'Simple multi-step registration with family linking, emergency contacts and instant QR pass generation.'
    },
    {
      icon: QrCode, color: '#8B5CF6', bg: 'rgba(139,92,246,0.08)',
      title: isHindi ? 'क्यूआर-आधारित तीर्थ पास' : 'QR-Based Visitor Pass',
      desc: isHindi ? 'डाउनलोड करने योग्य डिजिटल पास, चेकपॉइंट स्कैनिंग और सुरक्षित पहचान कोड।' : 'Beautiful downloadable digital passes with secure unique identifiers for checkpoint scanning.'
    },
    {
      icon: Brain, color: '#2563EB', bg: 'rgba(37,99,235,0.08)',
      title: isHindi ? 'एआई भीड़ निगरानी (YOLOv8)' : 'AI Crowd Monitoring',
      desc: isHindi ? 'रियल-टाइम पर्सन डिटेक्शन, घनत्व आकलन (व्यक्ति/वर्ग मीटर) और अत्यधिक भीड़ अलर्ट।' : 'Real-time computer vision detection with bounding boxes, FPS monitor and overcrowding alerts.'
    },
    {
      icon: Search, color: '#EF4444', bg: 'rgba(239,68,68,0.08)',
      title: isHindi ? 'खोया-पाया त्वरित सहायता' : 'Lost & Found Assistance',
      desc: isHindi ? 'लापता परिजनों की रिपोर्ट, अंतिम स्कैन चेकपॉइंट लुकअप और स्वयंसेवक समन्वय।' : 'Report missing family members with automatic last-checkpoint lookup and real-time case tracking.'
    },
    {
      icon: AlertTriangle, color: '#EAB308', bg: 'rgba(234,179,8,0.08)',
      title: isHindi ? 'आपातकालीन सहायता रिपोर्टिंग' : 'Emergency Reporting',
      desc: isHindi ? 'जीपीएस लोकेशन के साथ आपातकालीन रिपोर्ट, टीम असाइनमेंट और त्वरित एम्बुलेंस कॉल।' : 'Instant multi-category emergency alerts with GPS capture, team assignment and status tracking.'
    },
    {
      icon: Ambulance, color: '#22C55E', bg: 'rgba(34,197,94,0.08)',
      title: isHindi ? 'लाइव एम्बुलेंस बेड़ा ट्रैकिंग' : 'Ambulance Tracking',
      desc: isHindi ? 'लाइव जीपीएस एम्बुलेंस फ्लीट ट्रैकिंग, ड्राइवर मोड और वास्तविक समय मानचित्र विज़ुअलाइज़ेशन।' : 'Live GPS-based ambulance fleet tracking with driver mode and real-time map visualization.'
    },
    {
      icon: Map, color: '#06B6D4', bg: 'rgba(6,182,212,0.08)',
      title: isHindi ? 'भीड़-जागरूक जीआईएस मानचित्र' : 'Crowd Zone GIS Map',
      desc: isHindi ? '30+ पवित्र घाट, मंदिर, पार्किंग और ओएसआरएम टर्न-बाय-टर्न सुगम नेविगेशन।' : 'Interactive map covering 30+ holy ghats, satellite parking, holding areas and turn-by-turn routing.'
    },
    {
      icon: Bell, color: '#EC4899', bg: 'rgba(236,72,153,0.08)',
      title: isHindi ? 'सार्वजनिक सुरक्षा सलाह एवं सूचनाएं' : 'Safety Notifications',
      desc: isHindi ? 'घाटों की स्थिति, सुरक्षित वैकल्पिक मार्ग और समय पर आधिकारिक नागरिक सलाह।' : 'Instant crowd advisories, emergency alerts and safety instructions pushed to all portals.'
    },
  ]

  const STEPS = [
    {
      step: '01',
      title: isHindi ? 'ऑनलाइन पंजीकरण करें' : 'Register Online',
      desc: isHindi ? 'अपने मोबाइल नंबर और मूल शहर के साथ एक मिनट में सरल पंजीकरण पूरा करें।' : 'Complete a simple registration form with your details and emergency contacts in minutes.',
      icon: '📱'
    },
    {
      step: '02',
      title: isHindi ? 'डिजिटल क्यूआर पास प्राप्त करें' : 'Receive Digital QR Pass',
      desc: isHindi ? 'तत्काल अपना अद्वितीय क्यूआर पास प्राप्त करें — डाउनलोड करें, प्रिंट करें या फोन में रखें।' : 'Get your unique QR pass instantly — download, print or save it on your phone.',
      icon: '🎫'
    },
    {
      step: '03',
      title: isHindi ? 'चेकपॉइंट पर स्कैन करवाएं' : 'Scan at Checkpoints',
      desc: isHindi ? 'प्रत्येक प्रवेश द्वार पर स्वयंसेवक आपका पास स्कैन कर सुरक्षित गिनती दर्ज करेंगे।' : 'At every entry/exit gate, your QR is scanned to record movement safely across all zones.',
      icon: '📷'
    },
    {
      step: '04',
      title: isHindi ? 'सहायता एवं सुगम दर्शन पाएं' : 'Access Assistance',
      desc: isHindi ? 'किसी भी स्वयंसेवक केंद्र से आपातकालीन सहायता, जल सेवा या खोया-पाया मदद प्राप्त करें।' : 'Report emergencies, find lost family members or request help through any volunteer terminal.',
      icon: '🛡️'
    },
  ]

  const FAQS = [
    {
      q: isHindi ? 'क्या सिंहस्थ 2028 में शामिल होने के लिए पंजीकरण अनिवार्य है?' : 'Is registration mandatory to attend Simhastha 2028?',
      a: isHindi ? 'पंजीकरण पूरी तरह निःशुल्क है और अत्यधिक अनुशंसित है। पंजीकृत तीर्थयात्रियों को चेकपॉइंट पर त्वरित प्रवेश और आपातकालीन सहायता मिलती है।' : 'Registration is highly recommended but free and voluntary. Registered visitors receive a QR pass for faster checkpoint entry, emergency assistance, and lost-family-member services.'
    },
    {
      q: isHindi ? 'क्या मेरा व्यक्तिगत डेटा सुरक्षित है?' : 'Is my personal data safe?',
      a: isHindi ? 'हाँ, सभी डेटा एन्क्रिप्टेड है। क्यूआर कोड में केवल एक सुरक्षित यादृच्छिक पहचान संख्या होती है — कोई भी निजी जानकारी सीधे प्रदर्शित नहीं होती।' : 'Yes. All data is encrypted in transit and at rest. QR codes contain only a secure unique ID — no personal information is embedded. We do not share data with third parties.'
    },
    {
      q: isHindi ? 'क्या मैं पूरे परिवार को एक साथ पंजीकृत कर सकता हूँ?' : 'Can I register my entire family together?',
      a: isHindi ? 'हाँ। "फैमिली रजिस्ट्रेशन" विकल्प का उपयोग करके सभी परिजनों को एक ही फैमिली आईडी से जोड़ें। इससे बिछड़े परिजनों को तुरंत खोजना संभव होता है।' : 'Yes. Use the Family Registration option to link all family members under one Family ID. This makes it easier to locate missing members and coordinate at checkpoints.'
    },
    {
      q: isHindi ? 'यदि मेरा क्यूआर पास खो जाए तो क्या करूँ?' : 'What happens if I lose my QR pass?',
      a: isHindi ? 'विजिटर पोर्टल पर अपने पंजीकृत मोबाइल नंबर से लॉगिन करें और कभी भी पास दोबारा डाउनलोड करें। किसी भी स्वयंसेवक केंद्र से भी सहायता मिल सकती है।' : 'Log into the Visitor Portal with your registered mobile number and re-download your pass anytime. Volunteers at any help center can also retrieve it for you.'
    },
    {
      q: isHindi ? 'एआई भीड़ निगरानी कैसे कार्य करती है?' : 'How does the AI crowd monitoring work?',
      a: isHindi ? 'हम अत्याधुनिक कंप्यूटर विज़न मॉडल का उपयोग करके कैमरा फीड से प्रति वर्ग मीटर भीड़ घनत्व का आकलन करते हैं, जिससे भगदड़ की स्थिति बनने से पहले ही अलर्ट जारी हो जाता है।' : 'We use computer vision models to count people from CCTV camera feeds at key zones. This helps staff manage crowd density and trigger alerts before overcrowding occurs.'
    },
    {
      q: isHindi ? 'लापता परिजन की रिपोर्ट कैसे करें?' : 'How do I report a missing family member?',
      a: isHindi ? 'किसी भी स्वयंसेवक कियोस्क पर जाएं या ऐप के "खोया-पाया" अनुभाग में रिपोर्ट करें। यदि व्यक्ति पंजीकृत था, तो हम तुरंत उनके अंतिम स्कैन किए गए चेकपॉइंट का पता लगा सकते हैं।' : 'Go to any volunteer terminal or the Lost & Found section in the app. If the missing person was registered, we can instantly look up their last scanned checkpoint.'
    },
  ]

  return (
    <div style={{ background: tm.bg, color: tm.text, minHeight: '100vh', transition: 'background 0.3s, color 0.3s' }}>

      {/* ═══════════════════════════════════════════════════════════
          HERO SECTION
      ═══════════════════════════════════════════════════════════ */}
      <section style={{
        minHeight: '85vh',
        display: 'flex', flexDirection: 'column', justifyContent: 'center',
        background: isDark
          ? 'radial-gradient(ellipse 90% 70% at 50% -10%, rgba(37,99,235,0.18) 0%, transparent 65%), #0B1220'
          : 'radial-gradient(ellipse 90% 70% at 50% -10%, rgba(37,99,235,0.08) 0%, transparent 65%), #F8FAFC',
        padding: '60px 24px',
        position: 'relative', overflow: 'hidden',
      }}>
        <div style={{
          position: 'absolute', inset: 0, opacity: isDark ? 0.04 : 0.025,
          backgroundImage: `linear-gradient(${tm.text} 1px, transparent 1px), linear-gradient(90deg, ${tm.text} 1px, transparent 1px)`,
          backgroundSize: '48px 48px',
        }} />

        <div className="section-container" style={{ position: 'relative', textAlign: 'center', maxWidth: '920px', margin: '0 auto' }}>

          {/* Top badge */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: '8px',
              background: 'rgba(37,99,235,0.1)', border: '1px solid rgba(37,99,235,0.25)',
              borderRadius: '99px', padding: '6px 18px', marginBottom: '28px'
            }}>
            <Zap size={14} color='#2563EB' />
            <span style={{ fontSize: '12px', fontWeight: 700, color: '#2563EB', letterSpacing: '0.04em' }}>
              {isHindi ? 'एआई-संचालित महाकुंभ सुरक्षा मंच · सिंहस्थ 2028' : 'AI-Powered Smart Platform · Simhastha 2028'}
            </span>
          </motion.div>

          {/* Headline */}
          <motion.h1 initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.1 }}
            style={{ fontSize: 'clamp(34px, 5.5vw, 68px)', fontWeight: 900, lineHeight: 1.12, letterSpacing: '-0.03em', color: tm.text, marginBottom: '20px' }}>
            {isHindi ? (
              <>
                अनुभव करें पावन सिंहस्थ।<br />
                <span style={{ background: 'linear-gradient(135deg, #2563EB, #0D9488)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
                  सुरक्षित रहें।
                </span>{' '}
                सुगम दर्शन पाएं।
              </>
            ) : (
              <>
                Experience Simhastha.<br />
                <span style={{ background: 'linear-gradient(135deg, #2563EB, #0D9488)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
                  Stay Safe.
                </span>{' '}
                Stay Connected.
              </>
            )}
          </motion.h1>

          {/* Subheading */}
          <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.2 }}
            style={{ fontSize: 'clamp(15px, 2vw, 19px)', color: tm.textMuted, maxWidth: '700px', margin: '0 auto 36px', lineHeight: 1.65, fontWeight: 400 }}>
            {isHindi
              ? 'उज्जैन महाकुंभ 2028 में लाखों श्रद्धालुओं की सुरक्षा, सुगम घाट आवागमन और आपदा प्रबंधन हेतु वास्तविक समय डिजिटल तंत्र।'
              : 'An intelligent digital ecosystem for pilgrim assistance, AI crowd awareness, and integrated public safety during Simhastha 2028 in Ujjain.'
            }
          </motion.p>

          {/* CTA buttons */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.3 }}
            style={{ display: 'flex', gap: '14px', justifyContent: 'center', flexWrap: 'wrap', marginBottom: '50px' }}>
            <Link to="/visitor/register" style={{
              display: 'inline-flex', alignItems: 'center', gap: '8px',
              padding: '14px 30px', background: '#2563EB', color: '#fff',
              borderRadius: '12px', fontWeight: 700, fontSize: '15px', textDecoration: 'none',
              boxShadow: '0 4px 16px rgba(37,99,235,0.3)', transition: 'all 0.2s'
            }}>
              {isHindi ? 'निःशुल्क तीर्थ पास प्राप्त करें' : 'Get Free Visitor Pass'} <ArrowRight size={18} />
            </Link>
            <Link to="/visitor/map" style={{
              display: 'inline-flex', alignItems: 'center', gap: '8px',
              padding: '14px 26px', borderRadius: '12px', fontSize: '15px', fontWeight: 600,
              color: tm.text, border: `1.5px solid ${tm.border}`, background: tm.card,
              textDecoration: 'none', transition: 'all 0.2s',
            }}>
              <Map size={18} color='#2563EB' /> {isHindi ? 'इंटरैक्टिव जीआईएस मानचित्र' : 'Explore Interactive Map'}
            </Link>
          </motion.div>

          {/* Stats */}
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5, duration: 0.6 }}
            style={{ display: 'flex', justifyContent: 'center', gap: '36px', flexWrap: 'wrap' }}>
            {[
              { value: stats.registered || 0, suffix: '', label: isHindi ? 'पंजीकृत तीर्थयात्री' : 'Pilgrims Registered' },
              { value: 30, suffix: '+', label: isHindi ? 'सत्यापित पवित्र स्थल' : 'Verified Locations' },
              { value: 48, suffix: '+', label: isHindi ? 'फील्ड स्वयंसेवक' : 'Active Volunteers' },
              { value: 24, suffix: '/7', label: isHindi ? 'आपातकालीन सहायता' : 'Emergency Response' },
            ].map(s => (
              <div key={s.label} style={{ textAlign: 'center', minWidth: '120px' }}>
                <div style={{ fontSize: '28px', fontWeight: 900, color: tm.text, letterSpacing: '-0.02em', lineHeight: 1 }}>
                  <Counter target={s.value} suffix={s.suffix} />
                </div>
                <div style={{ fontSize: '12px', color: tm.textMuted, marginTop: '6px', fontWeight: 500 }}>{s.label}</div>
              </div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
          FEATURES SECTION
      ═══════════════════════════════════════════════════════════ */}
      <section style={{ padding: '80px 24px', background: tm.surface }}>
        <div className="section-container" style={{ maxWidth: '1100px', margin: '0 auto' }}>
          <motion.div variants={fadeUp} initial="hidden" whileInView="show" viewport={{ once: true }}
            style={{ textAlign: 'center', marginBottom: '56px' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: 'rgba(37,99,235,0.08)', border: '1px solid rgba(37,99,235,0.2)', borderRadius: '99px', padding: '5px 14px', marginBottom: '16px' }}>
              <Star size={12} color='#2563EB' fill='#2563EB' />
              <span style={{ fontSize: '11px', fontWeight: 700, color: '#2563EB', letterSpacing: '0.05em' }}>
                {isHindi ? 'प्लेटफॉर्म विशेषताएं' : 'PLATFORM CAPABILITIES'}
              </span>
            </div>
            <h2 style={{ fontSize: 'clamp(26px, 3.5vw, 42px)', fontWeight: 800, color: tm.text, letterSpacing: '-0.02em', marginBottom: '14px' }}>
              {isHindi ? 'सुरक्षित एवं सुगम दर्शन हेतु आवश्यक सुविधाएं' : 'Everything You Need for a Safe Pilgrimage'}
            </h2>
            <p style={{ fontSize: '16px', color: tm.textMuted, maxWidth: '620px', margin: '0 auto', lineHeight: 1.6 }}>
              {isHindi
                ? 'सिंहस्थ 2028 को अधिक सुरक्षित, सुव्यवस्थित एवं तकनीक-युक्त बनाने वाले 8 प्रमुख मॉड्यूल।'
                : 'Eight intelligent modules working seamlessly to make Simhastha 2028 safer, smarter, and crowd-resilient.'
              }
            </p>
          </motion.div>

          <motion.div variants={stagger} initial="hidden" whileInView="show" viewport={{ once: true }}
            style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px,1fr))', gap: '20px' }}>
            {FEATURES.map((f, i) => {
              const Icon = f.icon
              return (
                <motion.div key={i} variants={fadeUp} style={{
                  background: tm.card, border: `1px solid ${tm.border}`, borderRadius: '16px',
                  padding: '24px', boxShadow: '0 4px 16px rgba(0,0,0,0.02)'
                }}>
                  <div style={{ width: '42px', height: '42px', borderRadius: '10px', background: f.bg, border: `1px solid ${f.color}22`, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '16px' }}>
                    <Icon size={20} color={f.color} />
                  </div>
                  <h3 style={{ fontSize: '16px', fontWeight: 700, color: tm.text, marginBottom: '8px' }}>{f.title}</h3>
                  <p style={{ fontSize: '13px', color: tm.textMuted, lineHeight: 1.6 }}>{f.desc}</p>
                </motion.div>
              )
            })}
          </motion.div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
          HOW IT WORKS
      ═══════════════════════════════════════════════════════════ */}
      <section style={{ padding: '80px 24px', background: tm.bg }}>
        <div className="section-container" style={{ maxWidth: '1100px', margin: '0 auto' }}>
          <motion.div variants={fadeUp} initial="hidden" whileInView="show" viewport={{ once: true }}
            style={{ textAlign: 'center', marginBottom: '56px' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: 'rgba(13,148,136,0.08)', border: '1px solid rgba(13,148,136,0.2)', borderRadius: '99px', padding: '5px 14px', marginBottom: '16px' }}>
              <CheckCircle size={12} color='#0D9488' />
              <span style={{ fontSize: '11px', fontWeight: 700, color: '#0D9488', letterSpacing: '0.05em' }}>
                {isHindi ? 'कार्यप्रणाली' : 'HOW IT WORKS'}
              </span>
            </div>
            <h2 style={{ fontSize: 'clamp(26px, 3.5vw, 42px)', fontWeight: 800, color: tm.text, letterSpacing: '-0.02em', marginBottom: '14px' }}>
              {isHindi ? 'सुरक्षित यात्रा के 4 सरल चरण' : 'Simple Steps to a Safe Experience'}
            </h2>
          </motion.div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: '20px' }}>
            {STEPS.map((s, i) => (
              <motion.div key={i} variants={fadeUp} initial="hidden" whileInView="show" viewport={{ once: true }} transition={{ delay: i * 0.1 }}>
                <div style={{ background: tm.card, border: `1px solid ${tm.border}`, borderRadius: '18px', padding: '26px', textAlign: 'center', position: 'relative' }}>
                  <div style={{ position: 'absolute', top: '14px', right: '16px', fontSize: '11px', fontWeight: 800, color: '#2563EB', opacity: 0.35 }}>
                    {s.step}
                  </div>
                  <div style={{ fontSize: '36px', marginBottom: '14px' }}>{s.icon}</div>
                  <h3 style={{ fontSize: '16px', fontWeight: 700, color: tm.text, marginBottom: '8px' }}>{s.title}</h3>
                  <p style={{ fontSize: '13px', color: tm.textMuted, lineHeight: 1.6 }}>{s.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
          LIVE CROWD STATUS BANNER
      ═══════════════════════════════════════════════════════════ */}
      <section style={{ padding: '80px 24px', background: isDark ? '#070C16' : '#142B4A', color: '#fff' }}>
        <div className="section-container" style={{ maxWidth: '1000px', margin: '0 auto' }}>
          <motion.div variants={fadeUp} initial="hidden" whileInView="show" viewport={{ once: true }}
            style={{ textAlign: 'center', marginBottom: '48px' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
              <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#22C55E', boxShadow: '0 0 8px #22C55E' }} />
              <span style={{ fontSize: '12px', fontWeight: 700, color: '#22C55E', letterSpacing: '0.08em' }}>
                {isHindi ? 'लाइव भीड़ निगरानी' : 'LIVE CROWD STATUS'}
              </span>
            </div>
            <h2 style={{ fontSize: 'clamp(26px, 3.5vw, 42px)', fontWeight: 800, letterSpacing: '-0.02em', marginBottom: '12px' }}>
              {isHindi ? 'घाट एवं सेक्टर भीड़ नियंत्रण' : 'Sector Crowd Density Monitor'}
            </h2>
            <p style={{ fontSize: '15px', color: 'rgba(255,255,255,0.65)', maxWidth: '540px', margin: '0 auto' }}>
              {isHindi
                ? 'उज्जैन के मुख्य स्नान घाटों एवं दर्शन द्वारों की वास्तविक क्षमता व प्रवाह स्थिति।'
                : 'Real-time and empirical crowd density indicators across all monitored Simhastha zones.'
              }
            </p>
          </motion.div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px,1fr))', gap: '16px' }}>
            {zonesLoading
              ? Array(4).fill(0).map((_, i) => <ZoneCard key={i} loading tm={tm} isHindi={isHindi} />)
              : (zones.length > 0 ? zones.slice(0, 4) : [
                  { zone: 'Ram Ghat Main', count: 1240, capacity: 5000 },
                  { zone: 'Dutt Akhada Ghat', count: 850, capacity: 3500 },
                  { zone: 'Mahakal Corridor Gate 1', count: 2100, capacity: 6000 },
                  { zone: 'Triveni Snan Ghat', count: 420, capacity: 2500 },
                ]).map((z, i) => (
                  <motion.div key={i} variants={fadeUp} initial="hidden" whileInView="show" viewport={{ once: true }} transition={{ delay: i * 0.08 }}>
                    <ZoneCard zone={z} loading={false} tm={tm} isHindi={isHindi} />
                  </motion.div>
                ))
            }
          </div>

          <div style={{ textAlign: 'center', marginTop: '36px' }}>
            <Link to="/crowd-status" style={{
              display: 'inline-flex', alignItems: 'center', gap: '8px',
              padding: '12px 24px', background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.2)',
              borderRadius: '10px', color: '#fff', textDecoration: 'none', fontSize: '13px', fontWeight: 600,
              transition: 'all 0.2s',
            }}>
              {isHindi ? 'पूर्ण भीड़ स्थिति देखें' : 'View Full Crowd Advisories'} <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
          FAQ SECTION
      ═══════════════════════════════════════════════════════════ */}
      <section style={{ padding: '80px 24px', background: tm.surface }}>
        <div className="section-container" style={{ maxWidth: '780px', margin: '0 auto' }}>
          <motion.div variants={fadeUp} initial="hidden" whileInView="show" viewport={{ once: true }}
            style={{ textAlign: 'center', marginBottom: '48px' }}>
            <h2 style={{ fontSize: 'clamp(26px, 3.5vw, 38px)', fontWeight: 800, color: tm.text, letterSpacing: '-0.02em', marginBottom: '12px' }}>
              {isHindi ? 'अक्सर पूछे जाने वाले प्रश्न' : 'Frequently Asked Questions'}
            </h2>
            <p style={{ fontSize: '15px', color: tm.textMuted }}>
              {isHindi ? 'सिंहस्थ 2028 डिजिटल पास एवं सेवाओं से संबंधित मुख्य उत्तर।' : 'Everything you need to know about the Simhastha digital pass and services.'}
            </p>
          </motion.div>

          {FAQS.map((faq, i) => <FAQItem key={i} q={faq.q} a={faq.a} tm={tm} />)}
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
          BOTTOM CTA
      ═══════════════════════════════════════════════════════════ */}
      <section style={{
        padding: '80px 24px',
        background: 'linear-gradient(135deg, #142B4A 0%, #0B1220 100%)',
        color: '#fff', textAlign: 'center'
      }}>
        <motion.div variants={fadeUp} initial="hidden" whileInView="show" viewport={{ once: true }}
          className="section-container" style={{ maxWidth: '680px', margin: '0 auto' }}>
          <div style={{ fontSize: '36px', marginBottom: '16px' }}>🏛️</div>
          <h2 style={{ fontSize: 'clamp(26px, 3.5vw, 44px)', fontWeight: 900, letterSpacing: '-0.02em', marginBottom: '16px', lineHeight: 1.15 }}>
            {isHindi ? 'सिंहस्थ 2028 महाकुंभ के लिए तैयार हैं?' : 'Ready for Simhastha 2028?'}
          </h2>
          <p style={{ fontSize: '16px', color: 'rgba(255,255,255,0.7)', marginBottom: '36px', lineHeight: 1.6 }}>
            {isHindi
              ? 'अभी निःशुल्क डिजिटल पास प्राप्त करें, परिवार को जोड़ें और शिप्रा के पावन तट पर सुरक्षित दर्शन का आनंद लें।'
              : 'Register now to obtain your official digital QR pass, connect with family, and access real-time safety services.'
            }
          </p>
          <div style={{ display: 'flex', gap: '14px', justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link to="/visitor/register" style={{
              display: 'inline-flex', alignItems: 'center', gap: '8px',
              padding: '14px 28px', background: '#2563EB', color: '#fff',
              borderRadius: '12px', fontWeight: 700, fontSize: '15px', textDecoration: 'none'
            }}>
              {isHindi ? 'पास प्राप्त करें' : 'Get Visitor Pass'} <ArrowRight size={18} />
            </Link>
            <Link to="/contact" style={{
              display: 'inline-flex', alignItems: 'center', gap: '8px',
              padding: '14px 26px', borderRadius: '12px', fontSize: '15px', fontWeight: 600,
              color: 'rgba(255,255,255,0.85)', border: '1px solid rgba(255,255,255,0.25)',
              textDecoration: 'none', background: 'rgba(255,255,255,0.06)'
            }}>
              {isHindi ? 'सहायता केंद्र' : 'Contact Support'}
            </Link>
          </div>
        </motion.div>
      </section>

    </div>
  )
}
