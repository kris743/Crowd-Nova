import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Shield, MapPin, HeartPulse, PhoneCall, HelpCircle, AlertTriangle,
  QrCode, Navigation, Clock, CheckCircle2, FileText, ArrowRight,
  ExternalLink, Search, Droplet, UserCheck, Flame, Compass, Info
} from 'lucide-react'
import { useLanguage } from '../../contexts/LanguageContext'
import { useTheme } from '../../contexts/ThemeContext'
import { SIMHASTHA_LOCATIONS, SHAHI_SNAN_DATES } from '../../lib/simhasthaDirectory'

// ─────────────────────────────────────────────────────────────────────────────
// Shared Section Header Helper
// ─────────────────────────────────────────────────────────────────────────────
function PageHeader({ badge, title, subtitle, icon }) {
  const { tokens: tm } = useTheme()
  return (
    <div style={{ textAlign: 'center', marginBottom: '48px' }}>
      <div style={{
        display: 'inline-flex', alignItems: 'center', gap: '8px',
        padding: '6px 16px', borderRadius: '999px',
        background: 'rgba(37, 99, 235, 0.1)', border: '1px solid rgba(37, 99, 235, 0.2)',
        color: '#2563EB', fontSize: '13px', fontWeight: 600, marginBottom: '16px'
      }}>
        {icon}
        <span>{badge}</span>
      </div>
      <h1 style={{ fontSize: 'clamp(28px, 4vw, 42px)', fontWeight: 800, color: tm.text, letterSpacing: '-0.02em', marginBottom: '12px' }}>
        {title}
      </h1>
      <p style={{ fontSize: '16px', color: tm.textMuted, maxWidth: '680px', margin: '0 auto', lineHeight: 1.6 }}>
        {subtitle}
      </p>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// 1. ABOUT PAGE
// ─────────────────────────────────────────────────────────────────────────────
export function AboutPage() {
  const { isHindi } = useLanguage()
  const { tokens: tm } = useTheme()

  return (
    <div style={{ padding: '60px 24px', maxWidth: '1000px', margin: '0 auto' }}>
      <PageHeader
        badge={isHindi ? "परियोजना परिचय · सिंहस्थ 2028" : "Platform Overview · Simhastha 2028"}
        title={isHindi ? "स्मार्ट सिंहस्थ 2028 डिजिटल ईकोसिस्टम" : "Smart Simhastha 2028 Digital Ecosystem"}
        subtitle={isHindi
          ? "उज्जैन महाकुंभ में लाखों श्रद्धालुओं की सुरक्षा, सुगम दर्शन और वास्तविक समय भीड़ प्रबंधन हेतु एक अत्याधुनिक पहल।"
          : "An intelligent digital ecosystem engineered to assist millions of pilgrims through AI crowd monitoring, GIS navigation, and integrated emergency coordination in Ujjain."
        }
        icon={<Compass size={16} />}
      />

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '24px', marginBottom: '48px' }}>
        {[
          {
            title: isHindi ? "एआई भीड़ निगरानी (YOLOv8)" : "AI Crowd Monitoring (YOLOv8)",
            desc: isHindi ? "उच्च-सटीक कंप्यूटर विज़न द्वारा प्रमुख घाटों एवं द्वारों पर भीड़ घनत्व एवं प्रवाह का वास्तविक समय में आकलन।" : "Edge computer vision models computing real-time occupancy, density (persons/m²), and automated bottleneck detection.",
            icon: "👁️"
          },
          {
            title: isHindi ? "डिजिटल क्यूआर पास व चेकपॉइंट" : "Digital QR Passes & Checkpoints",
            desc: isHindi ? "त्वरित तीर्थयात्री पंजीकरण, परिवार लिंकिंग, एवं स्वयंसेवकों द्वारा बिना इंटरनेट के भी सुरक्षित सत्यापन।" : "Instant digital pilgrimage pass generation with zero personal data leakage, family linking, and checkpoint scan audits.",
            icon: "🎫"
          },
          {
            title: isHindi ? "भू-स्थानिक जीआईएस नेविगेशन" : "Intelligent GIS Navigation",
            desc: isHindi ? "30+ सत्यापित घाटों, पार्किंग स्थलों, चिकित्सा शिविरों एवं जल सेवा केंद्रों हेतु लाइव पैदल व वाहन रूटिंग।" : "Interactive Simhastha GIS directory covering 30+ holy ghats, holding areas, satellite transit parking, and OSRM pedestrian paths.",
            icon: "🗺️"
          },
          {
            title: isHindi ? "समन्वित आपातकालीन प्रतिक्रिया" : "Integrated Emergency Command",
            desc: isHindi ? "चिकित्सा दल, एम्बुलेंस जीपीएस ट्रैकिंग, खोया-पाया सहायता एवं 5-मिनट त्वरित प्रतिक्रिया प्रोटोकॉल।" : "Real-time dispatch connecting police control rooms, on-duty volunteer squads, and geo-located ambulance tracking.",
            icon: "🚨"
          }
        ].map((item, i) => (
          <div key={i} style={{
            background: tm.card, border: `1px solid ${tm.border}`, borderRadius: '16px',
            padding: '24px', boxShadow: '0 4px 16px rgba(0,0,0,0.03)'
          }}>
            <div style={{ fontSize: '32px', marginBottom: '14px' }}>{item.icon}</div>
            <h3 style={{ fontSize: '18px', fontWeight: 700, color: tm.text, marginBottom: '8px' }}>{item.title}</h3>
            <p style={{ fontSize: '14px', color: tm.textMuted, lineHeight: 1.6 }}>{item.desc}</p>
          </div>
        ))}
      </div>

      <div style={{
        background: tm.surface, border: `1px solid ${tm.border}`, borderRadius: '20px',
        padding: '36px', textAlign: 'center'
      }}>
        <h2 style={{ fontSize: '24px', fontWeight: 800, color: tm.text, marginBottom: '12px' }}>
          {isHindi ? "पवित्र शिप्रा तट पर सुरक्षा और आस्था का संगम" : "Safety & Devotion on the Holy Banks of Shipra"}
        </h2>
        <p style={{ fontSize: '15px', color: tm.textMuted, maxWidth: '720px', margin: '0 auto 24px', lineHeight: 1.7 }}>
          {isHindi
            ? "सिंहस्थ 2028 मध्य प्रदेश शासन एवं जन-सहयोग की एक ऐतिहासिक घटना है। यह प्लेटफॉर्म 'क्राउड नोवा' द्वारा अंतिम वर्ष के नवाचार के रूप में विकसित किया गया है।"
            : "Simhastha 2028 in Ujjain represents one of humanity's largest peaceful gatherings. This technology platform was engineered by Crowd Nova as an advanced civic-tech initiative for mass gathering safety."
          }
        </p>
        <Link to="/visitor/register" style={{
          display: 'inline-flex', alignItems: 'center', gap: '8px',
          background: '#2563EB', color: '#fff', padding: '12px 28px',
          borderRadius: '12px', fontWeight: 600, textDecoration: 'none', fontSize: '14px'
        }}>
          {isHindi ? "निःशुल्क डिजिटल पास प्राप्त करें" : "Get Free Visitor Pass"} <ArrowRight size={16} />
        </Link>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. VISITOR GUIDE
// ─────────────────────────────────────────────────────────────────────────────
export function GuidePage() {
  const { isHindi } = useLanguage()
  const { tokens: tm } = useTheme()

  const steps = [
    {
      num: "01",
      title: isHindi ? "ऑनलाइन पंजीकरण एवं डिजिटल पास" : "Digital Registration & Pass",
      desc: isHindi ? "पोर्टल पर अपना 10-अंकीय मोबाइल नंबर और विवरण दर्ज करें। तुरंत अपना डिजिटल क्यूआर पास डाउनलोड या सेव करें।" : "Enter your mobile number and origin city. Download or screenshot your personalized QR entrance pass."
    },
    {
      num: "02",
      title: isHindi ? "परिवार के सदस्यों को जोड़ें" : "Link Family Members",
      desc: isHindi ? "वृद्धजनों व बच्चों को एक ही पारिवारिक आईडी से जोड़ें ताकि भीड़ में किसी भी अप्रिय स्थिति में तत्काल खोज संभव हो सके।" : "Attach children and elders under a single Family ID so volunteer helpdesks can locate lost members in seconds."
    },
    {
      num: "03",
      title: isHindi ? "चेकपॉइंट पर क्यूआर स्कैन करवाएं" : "Scan at Entry Checkpoints",
      desc: isHindi ? "रामघाट, दत्त अखाड़ा या महाकाल कॉरिडोर में प्रवेश करते समय स्वयंसेवकों को अपना पास दिखाएं।" : "Show your pass at outer holding zones and temple gates to maintain accurate safety counts and prevent stampedes."
    },
    {
      num: "04",
      title: isHindi ? "लाइव भीड़ मानचित्र का उपयोग करें" : "Use Real-Time Route Guidance",
      desc: isHindi ? "इंटरैक्टिव मैप पर देखें कि कौन से घाट सुगम हैं और कहाँ अत्यधिक भीड़ है। वैकल्पिक मार्गों का पालन करें।" : "Inspect the GIS map before heading to snan ghats. Choose low-density holding routes recommended by AI."
    }
  ]

  return (
    <div style={{ padding: '60px 24px', maxWidth: '1000px', margin: '0 auto' }}>
      <PageHeader
        badge={isHindi ? "मार्गदर्शिका · सिंहस्थ 2028" : "Pilgrim Guide · Simhastha 2028"}
        title={isHindi ? "तीर्थयात्री सुगम दर्शन एवं स्नान मार्गदर्शिका" : "Simhastha 2028 Pilgrim Safety & Visit Guide"}
        subtitle={isHindi
          ? "पवित्र स्नान, मंदिर दर्शन और सुरक्षित आवागमन हेतु आवश्यक निर्देश एवं महत्वपूर्ण तिथियां।"
          : "Complete step-by-step instructions for a peaceful, organized and safe holy dip during Simhastha Mahakumbh."
        }
        icon={<Info size={16} />}
      />

      {/* Process Steps */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '20px', marginBottom: '48px' }}>
        {steps.map((st, i) => (
          <div key={i} style={{
            background: tm.card, border: `1px solid ${tm.border}`, borderRadius: '16px',
            padding: '24px', position: 'relative'
          }}>
            <div style={{ fontSize: '28px', fontWeight: 900, color: '#2563EB', opacity: 0.3, marginBottom: '8px' }}>{st.num}</div>
            <h3 style={{ fontSize: '16px', fontWeight: 700, color: tm.text, marginBottom: '8px' }}>{st.title}</h3>
            <p style={{ fontSize: '13px', color: tm.textMuted, lineHeight: 1.6 }}>{st.desc}</p>
          </div>
        ))}
      </div>

      {/* Shahi Snan Dates */}
      <div style={{ background: tm.surface, border: `1px solid ${tm.border}`, borderRadius: '20px', padding: '32px', marginBottom: '40px' }}>
        <h2 style={{ fontSize: '20px', fontWeight: 800, color: tm.text, marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span>📅</span> {isHindi ? "प्रमुख शाही स्नान तिथियां (सिंहस्थ 2028)" : "Official Shahi Snan Dates (Simhastha 2028)"}
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px' }}>
          {SHAHI_SNAN_DATES.map((snan, idx) => (
            <div key={idx} style={{
              background: tm.card, border: `1px solid ${tm.border}`, borderRadius: '12px',
              padding: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center'
            }}>
              <div>
                <div style={{ fontSize: '14px', fontWeight: 700, color: tm.text }}>
                  {isHindi ? snan.nameHi : snan.nameEn}
                </div>
                <div style={{ fontSize: '12px', color: '#2563EB', fontWeight: 600, marginTop: '2px' }}>
                  {snan.date}
                </div>
              </div>
              <span style={{ fontSize: '11px', fontWeight: 700, background: 'rgba(239, 68, 68, 0.1)', color: '#DC2626', padding: '3px 8px', borderRadius: '6px' }}>
                {isHindi ? "उच्च भीड़" : "Peak Crowd"}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// 3. FACILITIES & SERVICES
// ─────────────────────────────────────────────────────────────────────────────
export function FacilitiesPage() {
  const { isHindi } = useLanguage()
  const { tokens: tm } = useTheme()

  const facilityCategories = [
    {
      category: isHindi ? "प्राथमिक चिकित्सा एवं अस्पताल" : "Medical Camps & First Aid",
      icon: "🏥",
      items: [
        { name: isHindi ? "रामघाट आपातकालीन चिकित्सा केंद्र" : "Ram Ghat Emergency Trauma Camp", loc: "Ram Ghat Sector 1", phone: "108 / 0734-2525108" },
        { name: isHindi ? "महाकाल मंदिर बेस हॉस्पिटल" : "Mahakal Corridor Base Clinic", loc: "Gate No. 4 Complex", phone: "108" },
        { name: isHindi ? "नानाखेड़ा सेटेलाइट हॉस्पिटल" : "Nanakheda Satellite Triage", loc: "Bus Stand Terminal", phone: "108" }
      ]
    },
    {
      category: isHindi ? "स्वच्छ पेयजल (जल सेवा)" : "Safe Drinking Water Points",
      icon: "💧",
      items: [
        { name: isHindi ? "दत्त अखाड़ा आरओ वाटर एटीएम" : "Dutt Akhada RO Water ATM", loc: "Zone B Ghat Entrance", phone: "24x7 Free" },
        { name: isHindi ? "भूखी माता कोल्ड वाटर बूथ" : "Bhukhi Mata Cold Water Booth", loc: "River Bank Footpath", phone: "24x7 Free" },
        { name: isHindi ? "चारधाम मंदिर शीतल जल सेवा" : "Chardham Jal Seva Hub", loc: "Opposite Temple Gate", phone: "24x7 Free" }
      ]
    },
    {
      category: isHindi ? "सहायता एवं खोया-पाया केंद्र" : "Lost & Found / Helpdesks",
      icon: "🔍",
      items: [
        { name: isHindi ? "मुख्य पुलिस नियंत्रण कक्ष खोया-पाया" : "Central Police Lost & Found", loc: "Ram Ghat Chowki", phone: "0734-2522100" },
        { name: isHindi ? "रेल्वे स्टेशन सहायता केंद्र" : "Ujjain Junction Pilgrim Desk", loc: "Platform 1 Exit", phone: "139 / 1800-233" },
        { name: isHindi ? "हरसिद्धि स्वयंसेवक सहायता केंद्र" : "Harsiddhi Volunteer Station", loc: "Gate 2 Near Pind Daan", phone: "Trained Squads" }
      ]
    },
    {
      category: isHindi ? "विश्राम गृह एवं रेन बसेरा" : "Rest Shelters & Cloakrooms",
      icon: "⛺",
      items: [
        { name: isHindi ? "कालभैरव विश्राम धाम" : "Kalbhairav Pilgrim Rain Basera", loc: "Bhairavgarh Sector 5", phone: "Capacity: 12,000" },
        { name: isHindi ? "मंगतराम धर्मशाला क्लॉक रूम" : "Mangatram Free Cloakroom", loc: "Near Kot Mohalla", phone: "Luggage Deposit" },
        { name: isHindi ? "उज्जैन सेटेलाइट पार्किंग शेल्टर" : "Maksi Road Holding Shelter", loc: "Outer Transit Zone", phone: "Rest, Washroom & Food" }
      ]
    }
  ]

  return (
    <div style={{ padding: '60px 24px', maxWidth: '1000px', margin: '0 auto' }}>
      <PageHeader
        badge={isHindi ? "नागरिक सुविधाएं · सिंहस्थ 2028" : "Civic Facilities · Simhastha 2028"}
        title={isHindi ? "तीर्थयात्री जन-सुविधाएं एवं सहायता केंद्र" : "Pilgrim Amenities, Medical & Civic Services"}
        subtitle={isHindi
          ? "उज्जैन महाकुंभ क्षेत्र में उपलब्ध 24/7 चिकित्सा, पेयजल, विश्राम और आपातकालीन सुविधाएं।"
          : "Verified field facilities deployed across Ujjain to ensure pilgrim comfort, hydration, and emergency care."
        }
        icon={<Droplet size={16} />}
      />

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '24px' }}>
        {facilityCategories.map((cat, i) => (
          <div key={i} style={{
            background: tm.card, border: `1px solid ${tm.border}`, borderRadius: '16px',
            padding: '24px', boxShadow: '0 4px 16px rgba(0,0,0,0.03)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
              <span style={{ fontSize: '24px' }}>{cat.icon}</span>
              <h2 style={{ fontSize: '18px', fontWeight: 700, color: tm.text }}>{cat.category}</h2>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {cat.items.map((it, idx) => (
                <div key={idx} style={{
                  padding: '12px', background: tm.surface, borderRadius: '10px',
                  border: `1px solid ${tm.border}`
                }}>
                  <div style={{ fontSize: '14px', fontWeight: 600, color: tm.text }}>{it.name}</div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: tm.textMuted, marginTop: '4px' }}>
                    <span>📍 {it.loc}</span>
                    <span style={{ color: '#2563EB', fontWeight: 600 }}>{it.phone}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div style={{ textAlign: 'center', marginTop: '40px' }}>
        <Link to="/visitor/map" style={{
          display: 'inline-flex', alignItems: 'center', gap: '8px',
          background: '#2563EB', color: '#fff', padding: '12px 24px',
          borderRadius: '12px', fontWeight: 600, textDecoration: 'none', fontSize: '14px'
        }}>
          {isHindi ? "मानचित्र पर सभी सुविधाएं देखें" : "View All Facilities on GIS Map"} <Navigation size={16} />
        </Link>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// 4. SAFETY & EMERGENCY
// ─────────────────────────────────────────────────────────────────────────────
export function SafetyPage() {
  const { isHindi } = useLanguage()
  const { tokens: tm } = useTheme()

  const emergencyContacts = [
    { title: isHindi ? "आपातकालीन पुलिस" : "Emergency Police", number: "100 / 112", icon: "👮" },
    { title: isHindi ? "एम्बुलेंस व चिकित्सा" : "Ambulance & Medical", number: "108", icon: "🚑" },
    { title: isHindi ? "सिंहस्थ हेल्पलाइन" : "Simhastha Official Helpline", number: "1800-233-0000", icon: "📞" },
    { title: isHindi ? "अग्निशमन दल" : "Fire Service", number: "101", icon: "🚒" },
    { title: isHindi ? "महिला हेल्पलाइन" : "Women Safety Helpline", number: "1090", icon: "🛡️" },
    { title: isHindi ? "बाल सहायता (चाइल्डलाइन)" : "Lost Child Assistance", number: "1098", icon: "👶" }
  ]

  const safetyGuidelines = [
    {
      title: isHindi ? "भीड़ में भगदड़ से बचाव" : "Stampede Prevention Protocol",
      text: isHindi
        ? "कभी भी भीड़ के विपरीत दिशा में न चलें। यदि गति रुक जाए तो अपने हाथों को छाती के पास रखकर सांस लेने के लिए स्थान बनाएं। लावारिस वस्तुओं की सूचना तुरंत पुलिस को दें।"
        : "Never resist sudden crowd surges directly. Keep elbows flexed near your chest to create breathing space. Move diagonally towards the perimeter."
    },
    {
      title: isHindi ? "खोए परिजनों की त्वरित रिपोर्टिंग" : "Lost Family Protocol",
      text: isHindi
        ? "यदि परिवार का कोई सदस्य बिछड़ जाए, तो तुरंत किसी भी स्वयंसेवक कियोस्क पर जाएं और अपना फैमिली आईडी या मोबाइल नंबर बताएं। अंतिम स्कैन हुए चेकपॉइंट से तत्काल खोज शुरू होगी।"
        : "Proceed immediately to the nearest volunteer desk. Present your Family Pass ID to review their last checkpoint scan and trigger field patrol broadcast."
    },
    {
      title: isHindi ? "नदी स्नान सुरक्षा निर्देश" : "River Bathing Safety",
      text: isHindi
        ? "केवल लोहे की सुरक्षा जंजीरों और निर्दिष्ट घाटों के भीतर ही स्नान करें। गहरे पानी में तैरने का प्रयास न करें। जल पुलिस और गोताखोर 24 घंटे तैनात हैं।"
        : "Bathe strictly within iron barrier chains and life-jacket monitored zones. Do not venture beyond the marked red float lines into deep currents."
    }
  ]

  return (
    <div style={{ padding: '60px 24px', maxWidth: '1000px', margin: '0 auto' }}>
      <PageHeader
        badge={isHindi ? "सुरक्षा एवं आपातकाल · 24/7" : "Safety & Emergency · 24/7"}
        title={isHindi ? "आपातकालीन सेवाएं एवं सुरक्षा दिशानिर्देश" : "Simhastha Emergency Assistance & Safety Protocols"}
        subtitle={isHindi
          ? "किसी भी आपात स्थिति में तत्काल सहायता प्राप्त करने के लिए टोल-फ्री हेल्पलाइन एवं महत्वपूर्ण निर्देश।"
          : "24/7 emergency contact lines, quick ambulance dispatch, and public crowd safety guidance."
        }
        icon={<AlertTriangle size={16} />}
      />

      {/* Emergency Phone Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px', marginBottom: '40px' }}>
        {emergencyContacts.map((c, i) => (
          <div key={i} style={{
            background: tm.card, border: `1px solid ${tm.border}`, borderRadius: '14px',
            padding: '18px', display: 'flex', alignItems: 'center', gap: '14px',
            boxShadow: '0 2px 10px rgba(0,0,0,0.02)'
          }}>
            <div style={{ fontSize: '28px' }}>{c.icon}</div>
            <div>
              <div style={{ fontSize: '13px', color: tm.textMuted }}>{c.title}</div>
              <div style={{ fontSize: '18px', fontWeight: 800, color: '#DC2626', letterSpacing: '0.02em' }}>{c.number}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Guidelines */}
      <div style={{ background: tm.surface, border: `1px solid ${tm.border}`, borderRadius: '20px', padding: '32px' }}>
        <h2 style={{ fontSize: '20px', fontWeight: 800, color: tm.text, marginBottom: '20px' }}>
          {isHindi ? "महत्वपूर्ण तीर्थयात्री सुरक्षा नियम" : "Mandatory Crowd Safety Rules"}
        </h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {safetyGuidelines.map((g, i) => (
            <div key={i} style={{
              padding: '18px', background: tm.card, border: `1px solid ${tm.border}`,
              borderRadius: '12px'
            }}>
              <h3 style={{ fontSize: '16px', fontWeight: 700, color: tm.text, marginBottom: '6px' }}>{g.title}</h3>
              <p style={{ fontSize: '14px', color: tm.textMuted, lineHeight: 1.6 }}>{g.text}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// 5. LIVE CROWD STATUS
// ─────────────────────────────────────────────────────────────────────────────
export function CrowdStatusPage() {
  const { isHindi } = useLanguage()
  const { tokens: tm } = useTheme()

  // Sample verified locations for public status display
  const monitoredGhats = SIMHASTHA_LOCATIONS.filter(l => l.category === 'ghat' || l.category === 'temple').slice(0, 8)

  return (
    <div style={{ padding: '60px 24px', maxWidth: '1000px', margin: '0 auto' }}>
      <PageHeader
        badge={isHindi ? "वास्तविक समय स्थिति" : "Real-Time Intelligence"}
        title={isHindi ? "सार्वजनिक भीड़ घनत्व एवं घाट स्थिति" : "Public Crowd Density & Sector Advisories"}
        subtitle={isHindi
          ? "उज्जैन के प्रमुख घाटों एवं मंदिरों की लाइव व सामान्यतः भीड़भाड़ वाली स्थिति। अपनी यात्रा की योजना बुद्धिमानी से बनाएं।"
          : "Pre-Simhastha usual peak-rush benchmarks and live capacity indicators for pilgrimage planning."
        }
        icon={<UserCheck size={16} />}
      />

      {/* Advisory Banner */}
      <div style={{
        background: 'rgba(37, 99, 235, 0.08)', border: '1px solid rgba(37, 99, 235, 0.2)',
        borderRadius: '16px', padding: '20px', marginBottom: '32px', display: 'flex', gap: '14px', alignItems: 'flex-start'
      }}>
        <div style={{ fontSize: '24px' }}>ℹ️</div>
        <div>
          <div style={{ fontSize: '15px', fontWeight: 700, color: '#2563EB', marginBottom: '4px' }}>
            {isHindi ? "सिंहस्थ 2028 पूर्व-आयोजन योजना चरण" : "Simhastha 2028 Advance Planning Phase"}
          </div>
          <p style={{ fontSize: '13px', color: tm.textMuted, lineHeight: 1.6, margin: 0 }}>
            {isHindi
              ? "यह आंकड़े पिछले महाकुंभ एवं वर्तमान ट्रायल फीड पर आधारित हैं। शाही स्नान के दिनों में रामघाट के स्थान पर त्रिवेणी व नृसिंह घाट का उपयोग करने की सलाह दी जाती है।"
              : "Crowd metrics below display empirical pre-event baselines and live AI sensor trials. During peak Shahi Snan dates, diversion to Triveni and Dutt Akhada is advised."
            }
          </p>
        </div>
      </div>

      {/* Ghat Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px', marginBottom: '40px' }}>
        {monitoredGhats.map((loc, i) => {
          return (
            <div key={i} style={{
              background: tm.card, border: `1px solid ${tm.border}`, borderRadius: '16px',
              padding: '20px', boxShadow: '0 4px 14px rgba(0,0,0,0.02)'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                <div>
                  <h3 style={{ fontSize: '16px', fontWeight: 700, color: tm.text }}>
                    {isHindi ? loc.nameHi : loc.nameEn}
                  </h3>
                  <div style={{ fontSize: '12px', color: tm.textMuted }}>
                    {loc.category.toUpperCase()} · Ujjain
                  </div>
                </div>
                <span style={{
                  fontSize: '10px', fontWeight: 700, padding: '3px 8px', borderRadius: '6px',
                  background: 'rgba(22, 163, 74, 0.1)', color: '#16A34A'
                }}>
                  {isHindi ? "सुगम / सुरक्षित" : "NORMAL"}
                </span>
              </div>

              <div style={{ background: tm.surface, borderRadius: '8px', padding: '10px', fontSize: '12px', marginBottom: '12px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                  <span style={{ color: tm.textMuted }}>{isHindi ? "सुरक्षित क्षमता" : "Safe Capacity"}:</span>
                  <span style={{ fontWeight: 600, color: tm.text }}>{loc.safeCapacity.toLocaleString()}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: tm.textMuted }}>{isHindi ? "डेटा स्रोत" : "Source"}:</span>
                  <span style={{ fontWeight: 700, color: '#2563EB', fontSize: '10px' }}>USUAL RUSH / TRIAL</span>
                </div>
              </div>

              <Link to="/visitor/map" style={{
                display: 'block', textAlign: 'center', fontSize: '12px', fontWeight: 600,
                color: '#2563EB', textDecoration: 'none', padding: '8px',
                background: 'rgba(37, 99, 235, 0.06)', borderRadius: '8px'
              }}>
                {isHindi ? "मानचित्र पर मार्ग देखें" : "View Route on Map"} →
              </Link>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// 6. CONTACT & FAQ
// ─────────────────────────────────────────────────────────────────────────────
export function ContactPage() {
  const { isHindi } = useLanguage()
  const { tokens: tm } = useTheme()
  const [openFaq, setOpenFaq] = useState(null)

  const faqs = [
    {
      q: isHindi ? "क्या सिंहस्थ 2028 में पंजीकरण अनिवार्य है?" : "Is digital registration mandatory to visit Simhastha 2028?",
      a: isHindi ? "पंजीकरण पूरी तरह निःशुल्क है। यह अनिवार्य नहीं है परंतु त्वरित दर्शन, आपातकालीन सुरक्षा और खोए परिजनों की खोज के लिए अत्यधिक अनुशंसित है।" : "Registration is 100% free and voluntary. However, carrying an official digital QR pass ensures rapid checkpoint access and instant missing-person tracking."
    },
    {
      q: isHindi ? "क्या मेरे व्यक्तिगत विवरण सुरक्षित हैं?" : "How is my personal information protected?",
      a: isHindi ? "हाँ, क्यूआर कोड में कोई भी संवेदनशील निजी जानकारी नहीं होती। इसमें केवल एक सुरक्षित विशिष्ट पहचान संख्या होती है जिसे केवल अधिकृत चेकपॉइंट ही स्कैन कर सकते हैं।" : "Your data is encrypted at rest and in transit. The digital QR pass encodes only an opaque token without exposing your phone number or identity to unauthorized third parties."
    },
    {
      q: isHindi ? "यदि मेरा फोन खो जाए या डिस्चार्ज हो जाए तो क्या होगा?" : "What happens if my smartphone battery dies or I lose my phone?",
      a: isHindi ? "आप किसी भी स्वयंसेवक सहायता केंद्र पर जाकर अपना पंजीकृत मोबाइल नंबर बता सकते हैं। स्वयंसेवक तुरंत आपका पास पुनः प्रिंट या सत्यापित कर देंगे।" : "Any of the 50+ on-ground volunteer kiosks can retrieve and print a physical copy of your pass instantly using your registered mobile number."
    }
  ]

  return (
    <div style={{ padding: '60px 24px', maxWidth: '900px', margin: '0 auto' }}>
      <PageHeader
        badge={isHindi ? "संपर्क एवं सहायता" : "Contact & Support"}
        title={isHindi ? "सिंहस्थ महाकुंभ नियंत्रण कक्ष एवं संपर्क सूत्र" : "Official Simhastha Control Room & Support"}
        subtitle={isHindi
          ? "किसी भी प्रश्न, सुझाव या सहायता के लिए हमारी सहायता टीम से 24/7 संपर्क करें।"
          : "Get in touch with the Simhastha administrative desk, nodal officers, and civic assistance squads."
        }
        icon={<PhoneCall size={16} />}
      />

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '20px', marginBottom: '48px' }}>
        <div style={{ background: tm.card, border: `1px solid ${tm.border}`, borderRadius: '16px', padding: '24px', textAlign: 'center' }}>
          <div style={{ fontSize: '32px', marginBottom: '8px' }}>📍</div>
          <h3 style={{ fontSize: '16px', fontWeight: 700, color: tm.text }}>{isHindi ? "केंद्रीय मेला नियंत्रण कक्ष" : "Central Mela Office"}</h3>
          <p style={{ fontSize: '13px', color: tm.textMuted, marginTop: '6px' }}>Kothi Palace, Ujjain, Madhya Pradesh 456010</p>
        </div>
        <div style={{ background: tm.card, border: `1px solid ${tm.border}`, borderRadius: '16px', padding: '24px', textAlign: 'center' }}>
          <div style={{ fontSize: '32px', marginBottom: '8px' }}>📞</div>
          <h3 style={{ fontSize: '16px', fontWeight: 700, color: tm.text }}>{isHindi ? "सहायता फ़ोन" : "Support Phone"}</h3>
          <a href="tel:7987368044" style={{ display: 'inline-block', fontSize: '16px', fontWeight: 800, color: '#2563EB', marginTop: '6px', textDecoration: 'none' }}>7987368044</a>
        </div>
        <div style={{ background: tm.card, border: `1px solid ${tm.border}`, borderRadius: '16px', padding: '24px', textAlign: 'center' }}>
          <div style={{ fontSize: '32px', marginBottom: '8px' }}>✉️</div>
          <h3 style={{ fontSize: '16px', fontWeight: 700, color: tm.text }}>{isHindi ? "आधिकारिक ईमेल" : "Support Email"}</h3>
          <a href="mailto:workkris03@gmail.com" style={{ display: 'inline-block', fontSize: '13.5px', fontWeight: 700, color: '#2563EB', marginTop: '6px', textDecoration: 'none', wordBreak: 'break-word' }}>workkris03@gmail.com</a>
        </div>
      </div>

      {/* FAQs */}
      <div style={{ background: tm.surface, border: `1px solid ${tm.border}`, borderRadius: '20px', padding: '32px' }}>
        <h2 style={{ fontSize: '20px', fontWeight: 800, color: tm.text, marginBottom: '20px' }}>
          {isHindi ? "अक्सर पूछे जाने वाले प्रश्न (FAQ)" : "Frequently Asked Questions"}
        </h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {faqs.map((f, i) => (
            <div key={i} style={{
              background: tm.card, border: `1px solid ${tm.border}`, borderRadius: '12px',
              overflow: 'hidden'
            }}>
              <button
                onClick={() => setOpenFaq(openFaq === i ? null : i)}
                style={{
                  width: '100%', textAlign: 'left', padding: '16px 20px',
                  background: 'transparent', border: 'none', cursor: 'pointer',
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center'
                }}
              >
                <span style={{ fontSize: '15px', fontWeight: 600, color: tm.text }}>{f.q}</span>
                <span style={{ fontSize: '18px', color: tm.textMuted }}>{openFaq === i ? '−' : '+'}</span>
              </button>
              {openFaq === i && (
                <div style={{ padding: '0 20px 16px', fontSize: '14px', color: tm.textMuted, lineHeight: 1.6 }}>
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

// ─────────────────────────────────────────────────────────────────────────────
// 7. PRIVACY POLICY
// ─────────────────────────────────────────────────────────────────────────────
export function PrivacyPage() {
  const { isHindi } = useLanguage()
  const { tokens: tm } = useTheme()

  return (
    <div style={{ padding: '60px 24px', maxWidth: '850px', margin: '0 auto' }}>
      <PageHeader
        badge={isHindi ? "डेटा सुरक्षा एवं गोपनीयता" : "Data Protection & Privacy"}
        title={isHindi ? "गोपनीयता नीति (Privacy Policy)" : "Privacy Policy & Pilgrim Data Protection"}
        subtitle={isHindi
          ? "सिंहस्थ 2028 डिजिटल ईकोसिस्टम में आपके व्यक्तिगत डेटा की सुरक्षा हमारी सर्वोच्च प्राथमिकता है।"
          : "Our legal and technical commitments to safeguarding pilgrim data privacy in accordance with IT Act 2000."
        }
        icon={<Shield size={16} />}
      />

      <div style={{
        background: tm.card, border: `1px solid ${tm.border}`, borderRadius: '16px',
        padding: '32px', display: 'flex', flexDirection: 'column', gap: '24px', lineHeight: 1.7,
        color: tm.textMuted, fontSize: '15px'
      }}>
        <div>
          <h2 style={{ fontSize: '18px', fontWeight: 700, color: tm.text, marginBottom: '8px' }}>
            {isHindi ? "1. एकत्रित की जाने वाली जानकारी" : "1. Information We Collect"}
          </h2>
          <p>
            {isHindi
              ? "हम केवल वही आवश्यक जानकारी एकत्र करते हैं जो तीर्थयात्री सुरक्षा, प्रवेश द्वार सत्यापन और आपातकालीन खोया-पाया सेवाओं के लिए आवश्यक है: आपका नाम, 10-अंकीय मोबाइल नंबर, मूल शहर और पारिवारिक संबंध।"
              : "We collect only minimal necessary attributes for crowd safety and missing person identification: Full Name, 10-digit mobile number, Origin City, Age, Gender, and Family Links."
            }
          </p>
        </div>

        <div>
          <h2 style={{ fontSize: '18px', fontWeight: 700, color: tm.text, marginBottom: '8px' }}>
            {isHindi ? "2. क्यूआर कोड सुरक्षा" : "2. QR Pass Security"}
          </h2>
          <p>
            {isHindi
              ? "आपके डिजिटल क्यूआर पास में कोई भी व्यक्तिगत विवरण सीधे खुला नहीं रहता। इसमें केवल एक एन्क्रिप्टेड आईडी होती है जिसे केवल अधिकृत चेकिंग टर्मिनल्स द्वारा ही पढ़ा जा सकता है।"
              : "Your public QR code string contains an opaque cryptographic identifier. No personally identifiable data (mobile number, address) is embedded in plain text inside the QR matrix."
            }
          </p>
        </div>

        <div>
          <h2 style={{ fontSize: '18px', fontWeight: 700, color: tm.text, marginBottom: '8px' }}>
            {isHindi ? "3. डेटा का गैर-व्यावसायिक उपयोग" : "3. Zero Commercialization Commitment"}
          </h2>
          <p>
            {isHindi
              ? "तीर्थयात्री डेटा को कभी भी किसी तीसरे पक्ष को विज्ञापन या व्यावसायिक उद्देश्यों के लिए नहीं बेचा जाता। यह डेटा केवल सिंहस्थ मेला प्रशासन एवं अधिकृत सुरक्षा बलों तक ही सीमित है।"
              : "Pilgrim data is strictly non-commercial. It is never sold, leased, or transmitted to third-party ad networks. Access is restricted to vetted Simhastha security and administrative personnel."
            }
          </p>
        </div>
      </div>
    </div>
  )
}
