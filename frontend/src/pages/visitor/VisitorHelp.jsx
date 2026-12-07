import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Phone, AlertTriangle, Search, Send, CheckCircle2, ChevronDown, ChevronUp,
  MapPin, Shield, HeartPulse, Briefcase, HelpCircle, Navigation, Upload, Clock, User
} from 'lucide-react'
import toast from 'react-hot-toast'
import { useLanguage } from '../../contexts/LanguageContext'
import { useTheme } from '../../contexts/ThemeContext'

const QUICK_LOCATIONS = [
  'Ram Ghat',
  'Triveni Ghat',
  'Mahakal Temple Gate 1',
  'Dutt Akhara Ghat',
  'Ujjain Railway Station',
  'Nanakheda Bus Stand'
]

export default function VisitorHelp() {
  const { isHindi } = useLanguage()
  const { isDark, tokens: tm } = useTheme()

  const [selectedOption, setSelectedOption] = useState('missing')
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [confirmation, setConfirmation] = useState(null)
  const [openFaq, setOpenFaq] = useState(null)

  // Missing Person Form State
  const [mpForm, setMpForm] = useState({
    complainant_name: '',
    contact_number: '',
    missing_person_name: '',
    age: '',
    description: '',
    last_seen_location: '',
    last_seen_datetime: '',
    additional_details: '',
  })
  const [photoFile, setPhotoFile] = useState(null)
  const [gpsCoords, setGpsCoords] = useState(null)
  const [gpsStatus, setGpsStatus] = useState('idle') // 'idle' | 'loading' | 'captured' | 'denied'

  // General / Medical / Police / Belongings Form State
  const [helpForm, setHelpForm] = useState({
    complainant_name: '',
    contact_number: '',
    location_name: '',
    description: ''
  })

  const OPTIONS = [
    {
      id: 'medical',
      icon: HeartPulse,
      color: '#DC2626',
      title: isHindi ? 'चिकित्सा आपातकाल' : 'Medical Emergency',
      sub: isHindi ? 'तुरंत एम्बुलेंस या प्राथमिक उपचार' : 'Urgent ambulance or first aid'
    },
    {
      id: 'police',
      icon: Shield,
      color: '#1D4ED8',
      title: isHindi ? 'पुलिस सहायता' : 'Police Assistance',
      sub: isHindi ? 'सुरक्षा, भीड़ नियंत्रण या विवाद सहायता' : 'Security or immediate police help'
    },
    {
      id: 'missing',
      icon: Search,
      color: '#EA580C',
      badge: isHindi ? 'उच्च प्राथमिकता' : 'HIGH PRIORITY',
      title: isHindi ? 'लापता व्यक्ति / गुमशुदा' : 'Missing / Lost Person',
      sub: isHindi ? 'बिछड़े परिजन की तत्काल रिपोर्ट दर्ज करें' : 'Urgent missing person alert to Admin'
    },
    {
      id: 'lost_belongings',
      icon: Briefcase,
      color: '#0D9488',
      title: isHindi ? 'खोया हुआ सामान' : 'Lost Belongings',
      sub: isHindi ? 'बैग, मोबाइल या दस्तावेज की सूचना' : 'Report lost bag, phone or items'
    },
    {
      id: 'general',
      icon: HelpCircle,
      color: '#4F46E5',
      title: isHindi ? 'सामान्य सहायता' : 'General Help',
      sub: isHindi ? 'मार्ग, जल, व्हीलचेयर या अन्य मदद' : 'Directions, wheelchair or info'
    }
  ]

  const faqs = [
    {
      q: isHindi ? 'लापता व्यक्ति की रिपोर्ट दर्ज करने के बाद क्या होता है?' : 'What happens after I submit a Missing Person report?',
      a: isHindi
        ? 'आपकी शिकायत को उच्च प्राथमिकता के साथ तुरंत कमांड सेंटर एडमिन और संबंधित फील्ड स्वयंसेवक टीम को भेजा जाता है। आपको एक संदर्भ आईडी (Reference ID) मिलती है।'
        : 'Your complaint is immediately flagged as High Priority and forwarded to the Admin Command Centre with a unique Reference ID for urgent review and volunteer dispatch.'
    },
    {
      q: isHindi ? 'क्या मुझे जीपीएस (GPS) चालू करना अनिवार्य है?' : 'Is turning on GPS location mandatory?',
      a: isHindi
        ? 'नहीं। आप जीपीएस स्थान साझा कर सकते हैं या आसानी से नजदीकी घाट/द्वार का नाम टाइप या चुन सकते हैं।'
        : 'No. GPS permission is completely optional. You can tap a nearby landmark or type your location manually.'
    },
    {
      q: isHindi ? 'क्या मेरी संपर्क जानकारी सुरक्षित रहती है?' : 'Is my contact number kept private?',
      a: isHindi
        ? 'हाँ। आपकी संपर्क जानकारी और फोटो केवल अधिकृत एडमिन और सहायता टीम के लिए सुरक्षित रखी जाती है, सार्वजनिक नहीं की जाती।'
        : 'Yes. Your phone number and any uploaded photo are accessible only to authorized administrators for responding to your case.'
    }
  ]

  const captureOptionalGps = () => {
    if (!navigator.geolocation) {
      setGpsStatus('denied')
      toast.error(isHindi ? 'ब्राउज़र में जीपीएस उपलब्ध नहीं है, कृपया स्थान लिखें।' : 'GPS unavailable. Please enter location manually.')
      return
    }
    setGpsStatus('loading')
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(5))
        const lng = Number(pos.coords.longitude.toFixed(5))
        setGpsCoords({ lat, lng })
        setGpsStatus('captured')
        if (selectedOption === 'missing' && !mpForm.last_seen_location) {
          setMpForm(p => ({ ...p, last_seen_location: `GPS (${lat}, ${lng})` }))
        } else if (selectedOption !== 'missing' && !helpForm.location_name) {
          setHelpForm(p => ({ ...p, location_name: `GPS (${lat}, ${lng})` }))
        }
        toast.success(isHindi ? '📍 जीपीएस स्थान जुड़ गया!' : '📍 Current GPS coordinates added!')
      },
      () => {
        setGpsStatus('denied')
        toast(isHindi ? 'जीपीएस अनुमति नहीं मिली — कृपया स्थान का नाम लिखें।' : 'GPS declined — please select or type location manually.')
      },
      { enableHighAccuracy: true, timeout: 8000 }
    )
  }

  const handleMissingSubmit = async (e) => {
    e.preventDefault()
    setErrorMsg('')

    const cleanPhone = mpForm.contact_number.replace(/\D/g, '')
    if (!mpForm.complainant_name.trim()) {
      setErrorMsg(isHindi ? 'कृपया शिकायतकर्ता का नाम लिखें।' : 'Please enter complainant name.')
      return
    }
    if (cleanPhone.length < 10) {
      setErrorMsg(isHindi ? 'कृपया सही 10-अंकीय संपर्क नंबर दर्ज करें।' : 'Please enter a valid 10-digit contact number.')
      return
    }
    if (!mpForm.description.trim()) {
      setErrorMsg(isHindi ? 'कृपया लापता व्यक्ति का विवरण (कपड़े, हुलिया आदि) लिखें।' : 'Please enter a description of the missing person.')
      return
    }
    if (!mpForm.last_seen_location.trim()) {
      setErrorMsg(isHindi ? 'कृपया अंतिम बार देखे जाने का स्थान दर्ज करें।' : 'Please enter the last seen location.')
      return
    }

    setLoading(true)
    try {
      const formData = new FormData()
      formData.append('complainant_name', mpForm.complainant_name.trim())
      formData.append('contact_number', cleanPhone)
      formData.append('missing_person_name', mpForm.missing_person_name.trim())
      formData.append('age', mpForm.age.trim())
      formData.append('description', mpForm.description.trim())
      formData.append('last_seen_location', mpForm.last_seen_location.trim())
      formData.append('last_seen_datetime', mpForm.last_seen_datetime.trim())
      formData.append('additional_details', mpForm.additional_details.trim())
      formData.append('current_location_mode', gpsCoords ? 'gps' : 'manual')
      formData.append('visitor_id', localStorage.getItem('visitor_id') || '')
      if (gpsCoords) {
        formData.append('latitude', String(gpsCoords.lat))
        formData.append('longitude', String(gpsCoords.lng))
      }
      if (photoFile) {
        formData.append('photo', photoFile)
      }

      const res = await fetch('http://localhost:8000/emergency/missing-person', {
        method: 'POST',
        body: formData
      })
      const data = await res.json().catch(() => ({}))

      if (!res.ok || !data.success || !data.reference_id) {
        throw new Error(data.error || (isHindi ? 'शिकायत दर्ज करने में त्रुटि हुई।' : 'Failed to submit complaint to server.'))
      }

      setConfirmation({
        reference_id: data.reference_id,
        category: 'missing',
        created_at: data.case?.created_at || new Date().toISOString()
      })
      toast.success(isHindi ? `🚨 उच्च प्राथमिकता रिपोर्ट दर्ज: ${data.reference_id}` : `🚨 High-priority report submitted: ${data.reference_id}`)
    } catch (err) {
      setErrorMsg(err.message)
      toast.error(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleOtherHelpSubmit = async (e) => {
    e.preventDefault()
    setErrorMsg('')

    const cleanPhone = helpForm.contact_number.replace(/\D/g, '')
    if (!helpForm.complainant_name.trim() || cleanPhone.length < 10 || !helpForm.location_name.trim() || !helpForm.description.trim()) {
      setErrorMsg(isHindi ? 'कृपया सभी आवश्यक जानकारी (नाम, 10-अंकीय फोन, स्थान और विवरण) भरें।' : 'Please fill in your name, 10-digit contact number, location, and description.')
      return
    }

    setLoading(true)
    try {
      const res = await fetch('http://localhost:8000/emergency/visitor-request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: selectedOption,
          complainant_name: helpForm.complainant_name.trim(),
          contact_number: cleanPhone,
          location_name: helpForm.location_name.trim(),
          description: helpForm.description.trim(),
          latitude: gpsCoords?.lat || null,
          longitude: gpsCoords?.lng || null,
          visitor_id: localStorage.getItem('visitor_id') || ''
        })
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data.success || !data.reference_id) {
        throw new Error(data.error || 'Failed to submit help request')
      }

      setConfirmation({
        reference_id: data.reference_id,
        category: selectedOption,
        created_at: data.case?.created_at || new Date().toISOString()
      })
      toast.success(isHindi ? `सहायता अनुरोध दर्ज: ${data.reference_id}` : `Help request submitted: ${data.reference_id}`)
    } catch (err) {
      setErrorMsg(err.message)
      toast.error(err.message)
    } finally {
      setLoading(false)
    }
  }

  const resetAll = () => {
    setConfirmation(null)
    setErrorMsg('')
    setMpForm({
      complainant_name: '', contact_number: '', missing_person_name: '', age: '',
      description: '', last_seen_location: '', last_seen_datetime: '', additional_details: ''
    })
    setHelpForm({ complainant_name: '', contact_number: '', location_name: '', description: '' })
    setPhotoFile(null)
  }

  const inputStyle = {
    width: '100%',
    padding: '12px 14px',
    borderRadius: '12px',
    border: `1.5px solid ${isDark ? '#29374B' : '#CBD5E1'}`,
    background: isDark ? '#17243A' : '#F8FAFC',
    color: tm.textPrimary,
    fontSize: '14.5px',
    outline: 'none'
  }

  const labelStyle = {
    display: 'block',
    fontSize: '13px',
    fontWeight: 700,
    color: tm.textPrimary,
    marginBottom: '6px'
  }

  const activeOpt = OPTIONS.find(o => o.id === selectedOption) || OPTIONS[2]

  return (
    <div style={{ maxWidth: '820px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '20px' }}>

      {/* ── Header & Immediate Support Contact ── */}
      <div style={{
        background: isDark ? '#111C2E' : '#FFFFFF',
        border: `1px solid ${tm.border}`,
        borderRadius: '20px',
        padding: '22px',
        boxShadow: tm.shadow,
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '14px'
      }}>
        <div>
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: '6px',
            padding: '4px 12px', borderRadius: '999px',
            background: 'rgba(220,38,38,0.12)', color: '#DC2626',
            fontSize: '11.5px', fontWeight: 800, marginBottom: '8px'
          }}>
            <AlertTriangle size={14} />
            <span>{isHindi ? '24/7 यात्री सहायता एवं आपातकाल' : '24/7 Pilgrim Help & Emergency'}</span>
          </div>
          <h1 style={{ fontSize: '24px', fontWeight: 900, color: tm.textPrimary, margin: 0 }}>
            {isHindi ? 'तुरंत सहायता प्राप्त करें' : 'How Can We Help You Right Now?'}
          </h1>
          <p style={{ fontSize: '13.5px', color: tm.textSecondary, margin: '4px 0 0' }}>
            {isHindi ? 'नीचे दिए गए विकल्पों में से अपनी समस्या चुनें — सीधा नियंत्रण कक्ष को सूचना मिलेगी।' : 'Tap an option below to send an immediate request to the response team.'}
          </p>
        </div>

        <a
          href="tel:7987368044"
          style={{
            display: 'inline-flex', alignItems: 'center', gap: '10px',
            padding: '12px 18px', borderRadius: '14px',
            background: '#DC2626', color: '#FFFFFF', textDecoration: 'none',
            fontWeight: 800, fontSize: '14px', boxShadow: '0 6px 18px rgba(220,38,38,0.28)'
          }}
        >
          <Phone size={18} />
          <div>
            <div style={{ fontSize: '10px', opacity: 0.9, fontWeight: 600 }}>
              {isHindi ? 'सीधा कॉल करें' : 'Call Support'}
            </div>
            <div>7987368044</div>
          </div>
        </a>
      </div>

      {/* ── 5 Large Accessible Help Options ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '12px' }}>
        {OPTIONS.map(opt => {
          const Icon = opt.icon
          const active = selectedOption === opt.id
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                setSelectedOption(opt.id)
                setConfirmation(null)
                setErrorMsg('')
              }}
              style={{
                textAlign: 'left',
                padding: '16px 14px',
                borderRadius: '16px',
                cursor: 'pointer',
                position: 'relative',
                background: active ? (isDark ? `${opt.color}24` : `${opt.color}10`) : tm.card,
                border: `2px solid ${active ? opt.color : tm.border}`,
                boxShadow: active ? `0 6px 20px ${opt.color}22` : tm.shadow,
                transition: 'all 0.15s ease',
                display: 'flex', flexDirection: 'column', gap: '8px'
              }}
            >
              {opt.badge && (
                <span style={{
                  alignSelf: 'flex-start', fontSize: '9px', fontWeight: 900,
                  padding: '2px 7px', borderRadius: '999px',
                  background: '#EA580C', color: '#FFFFFF', letterSpacing: '0.04em'
                }}>
                  {opt.badge}
                </span>
              )}
              <div style={{
                width: '38px', height: '38px', borderRadius: '11px',
                background: `${opt.color}1C`, color: opt.color,
                display: 'flex', alignItems: 'center', justifyContent: 'center'
              }}>
                <Icon size={20} />
              </div>
              <div style={{ fontSize: '14px', fontWeight: 800, color: tm.textPrimary, lineHeight: 1.25 }}>
                {opt.title}
              </div>
              <div style={{ fontSize: '11.5px', color: tm.textSecondary, lineHeight: 1.35 }}>
                {opt.sub}
              </div>
            </button>
          )
        })}
      </div>

      {/* ── Submission Form or Verified Confirmation Card ── */}
      <AnimatePresence mode="wait">
        {confirmation ? (
          <motion.div
            key="confirmed"
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            style={{
              background: isDark ? '#111C2E' : '#FFFFFF',
              border: '2px solid #16A34A',
              borderRadius: '20px',
              padding: '28px',
              textAlign: 'center',
              boxShadow: tm.shadow
            }}
          >
            <CheckCircle2 size={52} color="#16A34A" style={{ margin: '0 auto 12px' }} />
            <h2 style={{ fontSize: '20px', fontWeight: 900, color: tm.textPrimary, margin: '0 0 8px' }}>
              {isHindi ? 'शिकायत सफलतापूर्वक दर्ज हो गई है!' : 'Report Forwarded for Administrative Review'}
            </h2>
            <p style={{ fontSize: '13.5px', color: tm.textSecondary, maxWidth: '520px', margin: '0 auto 16px', lineHeight: 1.55 }}>
              {confirmation.category === 'missing'
                ? (isHindi
                  ? 'आपकी लापता व्यक्ति की रिपोर्ट को उच्च प्राथमिकता (HIGH PRIORITY) के रूप में प्रशासनिक नियंत्रण कक्ष को तुरंत भेज दिया गया है।'
                  : 'Your Missing Person complaint has been saved and immediately forwarded as a HIGH-PRIORITY alert to the Admin Command Centre.')
                : (isHindi
                  ? 'आपका सहायता अनुरोध सफलतापूर्वक दर्ज कर लिया गया है और समीक्षा के लिए भेज दिया गया है।'
                  : 'Your request has been saved and forwarded to the administrative team for review.')
              }
            </p>

            <div style={{
              display: 'inline-block',
              padding: '12px 22px',
              borderRadius: '14px',
              background: isDark ? '#17243A' : '#F0FDF4',
              border: `1px solid ${isDark ? '#29374B' : '#BBF7D0'}`,
              marginBottom: '18px'
            }}>
              <div style={{ fontSize: '11px', fontWeight: 700, color: tm.textSecondary, textTransform: 'uppercase' }}>
                {isHindi ? 'शिकायत संदर्भ संख्या (Reference ID)' : 'Complaint Reference ID'}
              </div>
              <div style={{ fontSize: '20px', fontWeight: 900, color: '#16A34A', fontFamily: 'monospace', marginTop: '2px' }}>
                {confirmation.reference_id}
              </div>
            </div>

            <div>
              <button
                type="button"
                onClick={resetAll}
                style={{
                  padding: '11px 22px', borderRadius: '12px', fontSize: '13.5px', fontWeight: 700,
                  background: '#2563EB', color: '#FFFFFF', border: 'none', cursor: 'pointer'
                }}
              >
                {isHindi ? 'नई रिपोर्ट दर्ज करें' : 'Submit Another Request'}
              </button>
            </div>
          </motion.div>
        ) : selectedOption === 'missing' ? (
          <motion.form
            key="missing-form"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            onSubmit={handleMissingSubmit}
            style={{
              background: tm.card,
              border: `2px solid ${isDark ? 'rgba(234,88,12,0.5)' : '#FDBA74'}`,
              borderRadius: '20px',
              padding: '24px',
              boxShadow: tm.shadow,
              display: 'flex',
              flexDirection: 'column',
              gap: '16px'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
              <div>
                <div style={{ fontSize: '11px', fontWeight: 900, color: '#EA580C', letterSpacing: '0.05em' }}>
                  🚨 {isHindi ? 'उच्च प्राथमिकता आपातकालीन रिपोर्ट' : 'MISSING PERSON – HIGH PRIORITY EMERGENCY'}
                </div>
                <h2 style={{ fontSize: '19px', fontWeight: 900, color: tm.textPrimary, margin: '2px 0 0' }}>
                  {isHindi ? 'लापता व्यक्ति की शिकायत दर्ज करें' : 'Submit Missing / Lost Person Report'}
                </h2>
              </div>
              <button
                type="button"
                onClick={captureOptionalGps}
                style={{
                  padding: '8px 14px', borderRadius: '10px', fontSize: '12px', fontWeight: 700,
                  background: gpsStatus === 'captured' ? 'rgba(22,163,74,0.12)' : (isDark ? '#17243A' : '#F1F5F9'),
                  color: gpsStatus === 'captured' ? '#16A34A' : tm.textPrimary,
                  border: `1px solid ${gpsStatus === 'captured' ? '#86EFAC' : tm.border}`,
                  cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px'
                }}
              >
                <Navigation size={14} color={gpsStatus === 'captured' ? '#16A34A' : '#2563EB'} />
                <span>
                  {gpsStatus === 'loading'
                    ? (isHindi ? 'स्थान खोज रहे हैं…' : 'Getting GPS…')
                    : gpsStatus === 'captured'
                      ? (isHindi ? 'जीपीएस स्थान जुड़ा ✓' : 'GPS Added ✓')
                      : (isHindi ? 'मेरा वर्तमान जीपीएस जोड़ें (वैकल्पिक)' : 'Share Current GPS (Optional)')}
                </span>
              </button>
            </div>

            {errorMsg && (
              <div style={{
                padding: '10px 14px', borderRadius: '10px',
                background: 'rgba(220,38,38,0.1)', border: '1px solid rgba(220,38,38,0.35)',
                color: '#DC2626', fontSize: '13px', fontWeight: 700
              }}>
                {errorMsg}
              </div>
            )}

            {/* Complainant Name & Contact */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px' }}>
              <div>
                <label style={labelStyle}>{isHindi ? 'शिकायतकर्ता का नाम *' : 'Complainant Name *'}</label>
                <input
                  type="text"
                  required
                  value={mpForm.complainant_name}
                  onChange={e => setMpForm(p => ({ ...p, complainant_name: e.target.value }))}
                  placeholder={isHindi ? 'आपका पूरा नाम' : 'Your full name'}
                  style={inputStyle}
                />
              </div>
              <div>
                <label style={labelStyle}>{isHindi ? 'संपर्क मोबाइल नंबर *' : 'Contact Number *'}</label>
                <input
                  type="tel"
                  required
                  maxLength={13}
                  value={mpForm.contact_number}
                  onChange={e => setMpForm(p => ({ ...p, contact_number: e.target.value }))}
                  placeholder={isHindi ? '10 अंकों का मोबाइल नंबर' : '10-digit mobile number'}
                  style={inputStyle}
                />
              </div>
            </div>

            {/* Missing Person Name & Age */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px' }}>
              <div>
                <label style={labelStyle}>{isHindi ? 'लापता व्यक्ति का नाम (यदि ज्ञात हो)' : "Missing Person's Name (if known)"}</label>
                <input
                  type="text"
                  value={mpForm.missing_person_name}
                  onChange={e => setMpForm(p => ({ ...p, missing_person_name: e.target.value }))}
                  placeholder={isHindi ? 'व्यक्ति का नाम' : 'Person name or leave blank if unknown'}
                  style={inputStyle}
                />
              </div>
              <div>
                <label style={labelStyle}>{isHindi ? 'आयु / अनुमानित आयु' : 'Age / Approximate Age'}</label>
                <input
                  type="text"
                  value={mpForm.age}
                  onChange={e => setMpForm(p => ({ ...p, age: e.target.value }))}
                  placeholder={isHindi ? 'उदा. 8 वर्ष या ~65' : 'e.g. 8 or ~65'}
                  style={inputStyle}
                />
              </div>
            </div>

            {/* Last Seen Location + Quick Chips */}
            <div>
              <label style={labelStyle}>{isHindi ? 'अंतिम बार देखे जाने का स्थान *' : 'Last Seen Location *'}</label>
              <input
                type="text"
                required
                value={mpForm.last_seen_location}
                onChange={e => setMpForm(p => ({ ...p, last_seen_location: e.target.value }))}
                placeholder={isHindi ? 'उदा. राम घाट मुख्य सीढ़ियां, गेट 1' : 'e.g. Ram Ghat main steps, Gate 1'}
                style={inputStyle}
              />
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '8px' }}>
                {QUICK_LOCATIONS.map(loc => (
                  <button
                    key={loc}
                    type="button"
                    onClick={() => setMpForm(p => ({ ...p, last_seen_location: loc }))}
                    style={{
                      padding: '4px 10px', borderRadius: '999px', fontSize: '11.5px', fontWeight: 600,
                      cursor: 'pointer',
                      background: mpForm.last_seen_location === loc ? '#EA580C' : (isDark ? '#17243A' : '#F1F5F9'),
                      color: mpForm.last_seen_location === loc ? '#FFFFFF' : tm.textSecondary,
                      border: `1px solid ${mpForm.last_seen_location === loc ? '#EA580C' : tm.border}`
                    }}
                  >
                    📍 {loc}
                  </button>
                ))}
              </div>
            </div>

            {/* Last Seen Date & Time + Optional Photo */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px' }}>
              <div>
                <label style={labelStyle}>{isHindi ? 'अंतिम बार देखे जाने की तिथि व समय' : 'Last Seen Date & Time'}</label>
                <input
                  type="datetime-local"
                  value={mpForm.last_seen_datetime}
                  onChange={e => setMpForm(p => ({ ...p, last_seen_datetime: e.target.value }))}
                  style={inputStyle}
                />
              </div>
              <div>
                <label style={labelStyle}>{isHindi ? 'व्यक्ति का फोटो (वैकल्पिक, सुरक्षित)' : 'Optional Photograph (Protected)'}</label>
                <label style={{
                  ...inputStyle,
                  display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer',
                  fontSize: '13px', color: photoFile ? '#16A34A' : tm.textSecondary
                }}>
                  <Upload size={16} />
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {photoFile ? photoFile.name : (isHindi ? 'फोटो चुनें (अधिकतम 5MB)' : 'Upload photo (max 5MB)')}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={e => setPhotoFile(e.target.files?.[0] || null)}
                  />
                </label>
              </div>
            </div>

            {/* Description */}
            <div>
              <label style={labelStyle}>{isHindi ? 'व्यक्ति का हुलिया व कपड़ों का विवरण *' : 'Description of the Person *'}</label>
              <textarea
                required
                rows={3}
                value={mpForm.description}
                onChange={e => setMpForm(p => ({ ...p, description: e.target.value }))}
                placeholder={isHindi ? 'कपड़ों का रंग, कद, भाषा, कोई विशेष पहचान...' : 'Clothing color, height, language spoken, identifying marks...'}
                style={{ ...inputStyle, resize: 'vertical' }}
              />
            </div>

            {/* Additional Details */}
            <div>
              <label style={labelStyle}>{isHindi ? 'अतिरिक्त जानकारी (वैकल्पिक)' : 'Additional Details (Optional)'}</label>
              <input
                type="text"
                value={mpForm.additional_details}
                onChange={e => setMpForm(p => ({ ...p, additional_details: e.target.value }))}
                placeholder={isHindi ? 'स्वास्थ्य स्थिति, परिवार आईडी, या अन्य सूचना' : 'Medical needs, Family ID, or helpful context'}
                style={inputStyle}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              style={{
                width: '100%',
                padding: '14px 20px',
                borderRadius: '14px',
                border: 'none',
                background: 'linear-gradient(135deg, #EA580C 0%, #DC2626 100%)',
                color: '#FFFFFF',
                fontSize: '15px',
                fontWeight: 800,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                boxShadow: '0 6px 18px rgba(220,38,38,0.28)'
              }}
            >
              <Send size={17} />
              <span>
                {loading
                  ? (isHindi ? 'रिपोर्ट भेजी जा रही है…' : 'Submitting High-Priority Report…')
                  : (isHindi ? 'तत्काल उच्च प्राथमिकता रिपोर्ट भेजें' : 'Submit High-Priority Missing Person Report')}
              </span>
            </button>
          </motion.form>
        ) : (
          <motion.form
            key="other-help-form"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            onSubmit={handleOtherHelpSubmit}
            style={{
              background: tm.card,
              border: `1.5px solid ${activeOpt.color}`,
              borderRadius: '20px',
              padding: '24px',
              boxShadow: tm.shadow,
              display: 'flex',
              flexDirection: 'column',
              gap: '16px'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
              <h2 style={{ fontSize: '19px', fontWeight: 900, color: tm.textPrimary, margin: 0 }}>
                {activeOpt.title}
              </h2>
              <button
                type="button"
                onClick={captureOptionalGps}
                style={{
                  padding: '8px 14px', borderRadius: '10px', fontSize: '12px', fontWeight: 700,
                  background: gpsStatus === 'captured' ? 'rgba(22,163,74,0.12)' : (isDark ? '#17243A' : '#F1F5F9'),
                  color: gpsStatus === 'captured' ? '#16A34A' : tm.textPrimary,
                  border: `1px solid ${gpsStatus === 'captured' ? '#86EFAC' : tm.border}`,
                  cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px'
                }}
              >
                <Navigation size={14} color={gpsStatus === 'captured' ? '#16A34A' : '#2563EB'} />
                <span>{gpsStatus === 'captured' ? (isHindi ? 'जीपीएस जुड़ा ✓' : 'GPS Added ✓') : (isHindi ? 'मेरा जीपीएस जोड़ें (वैकल्पिक)' : 'Use GPS (Optional)')}</span>
              </button>
            </div>

            {errorMsg && (
              <div style={{
                padding: '10px 14px', borderRadius: '10px',
                background: 'rgba(220,38,38,0.1)', border: '1px solid rgba(220,38,38,0.35)',
                color: '#DC2626', fontSize: '13px', fontWeight: 700
              }}>
                {errorMsg}
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px' }}>
              <div>
                <label style={labelStyle}>{isHindi ? 'आपका नाम *' : 'Your Name *'}</label>
                <input
                  type="text"
                  required
                  value={helpForm.complainant_name}
                  onChange={e => setHelpForm(p => ({ ...p, complainant_name: e.target.value }))}
                  placeholder={isHindi ? 'पूरा नाम' : 'Full name'}
                  style={inputStyle}
                />
              </div>
              <div>
                <label style={labelStyle}>{isHindi ? 'संपर्क नंबर *' : 'Contact Number *'}</label>
                <input
                  type="tel"
                  required
                  maxLength={13}
                  value={helpForm.contact_number}
                  onChange={e => setHelpForm(p => ({ ...p, contact_number: e.target.value }))}
                  placeholder={isHindi ? '10 अंकों का मोबाइल नंबर' : '10-digit phone number'}
                  style={inputStyle}
                />
              </div>
            </div>

            <div>
              <label style={labelStyle}>{isHindi ? 'आपका वर्तमान स्थान *' : 'Your Location *'}</label>
              <input
                type="text"
                required
                value={helpForm.location_name}
                onChange={e => setHelpForm(p => ({ ...p, location_name: e.target.value }))}
                placeholder={isHindi ? 'घाट, मंदिर द्वार या पार्किंग का नाम' : 'e.g. Ram Ghat, Gate 2, Parking'}
                style={inputStyle}
              />
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '8px' }}>
                {QUICK_LOCATIONS.map(loc => (
                  <button
                    key={loc}
                    type="button"
                    onClick={() => setHelpForm(p => ({ ...p, location_name: loc }))}
                    style={{
                      padding: '4px 10px', borderRadius: '999px', fontSize: '11.5px', fontWeight: 600,
                      cursor: 'pointer',
                      background: helpForm.location_name === loc ? activeOpt.color : (isDark ? '#17243A' : '#F1F5F9'),
                      color: helpForm.location_name === loc ? '#FFFFFF' : tm.textSecondary,
                      border: `1px solid ${helpForm.location_name === loc ? activeOpt.color : tm.border}`
                    }}
                  >
                    📍 {loc}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label style={labelStyle}>{isHindi ? 'सहायता का विवरण *' : 'Briefly Describe What You Need *'}</label>
              <textarea
                required
                rows={3}
                value={helpForm.description}
                onChange={e => setHelpForm(p => ({ ...p, description: e.target.value }))}
                placeholder={isHindi ? 'कृपया स्थिति संक्षेप में लिखें…' : 'Describe the situation briefly...'}
                style={{ ...inputStyle, resize: 'vertical' }}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              style={{
                width: '100%', padding: '14px 20px', borderRadius: '14px', border: 'none',
                background: activeOpt.color, color: '#FFFFFF', fontSize: '15px', fontWeight: 800,
                cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px'
              }}
            >
              <Send size={17} />
              <span>{loading ? (isHindi ? 'भेजा जा रहा है…' : 'Submitting…') : (isHindi ? 'सहायता अनुरोध भेजें' : 'Submit Help Request')}</span>
            </button>
          </motion.form>
        )}
      </AnimatePresence>

      {/* ── Accessible FAQs ── */}
      <div style={{
        background: tm.card,
        border: `1px solid ${tm.border}`,
        borderRadius: '20px',
        padding: '20px'
      }}>
        <h3 style={{ fontSize: '16px', fontWeight: 800, color: tm.textPrimary, margin: '0 0 12px' }}>
          {isHindi ? 'अक्सर पूछे जाने वाले प्रश्न' : 'Frequently Asked Questions'}
        </h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {faqs.map((f, i) => (
            <div key={i} style={{
              border: `1px solid ${tm.border}`, borderRadius: '12px',
              background: isDark ? '#17243A' : '#F8FAFC', overflow: 'hidden'
            }}>
              <button
                type="button"
                onClick={() => setOpenFaq(openFaq === i ? null : i)}
                style={{
                  width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  padding: '12px 14px', background: 'transparent', border: 'none', cursor: 'pointer', textAlign: 'left',
                  color: tm.textPrimary, fontSize: '13.5px', fontWeight: 700
                }}
              >
                <span>{f.q}</span>
                {openFaq === i ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
              </button>
              {openFaq === i && (
                <div style={{ padding: '0 14px 12px', fontSize: '13px', color: tm.textSecondary, lineHeight: 1.55 }}>
                  {f.a}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
