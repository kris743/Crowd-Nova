import { useState, useEffect, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import {
  MapPin, Navigation, Compass, AlertTriangle, CheckCircle2,
  Clock, Shield, Sparkles, Filter, ChevronRight, RefreshCw,
  Search, ArrowRight, X, Calendar, Layers, Eye, ShieldCheck,
  Building2, Users, Info, ExternalLink, Phone
} from 'lucide-react'
import toast from 'react-hot-toast'
import { SIMHASTHA_LOCATIONS, HISTORICAL_SIMHASTHA_EVENTS } from '../../lib/simhasthaDirectory'
import { useLanguage } from '../../contexts/LanguageContext'
import { useTheme } from '../../contexts/ThemeContext'

// Fix Leaflet default icon resolution
delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png'
})

// Fallback origins when GPS permission is denied or pending
const DEFAULT_ORIGINS = [
  { id: 'origin-railway', name: 'Ujjain Junction Railway Station', nameHi: 'उज्जैन रेलवे स्टेशन', lat: 23.1780, lng: 75.7865 },
  { id: 'origin-nanakheda', name: 'Nanakheda Central Bus Stand', nameHi: 'नानाखेड़ा बस स्टैंड', lat: 23.1530, lng: 75.7850 },
  { id: 'origin-north-park', name: 'North Satellite Parking (Mangalnath)', nameHi: 'उत्तरी पार्किंग (मंगलनाथ)', lat: 23.2130, lng: 75.7690 },
  { id: 'origin-south-park', name: 'South Satellite Parking (Triveni)', nameHi: 'दक्षिणी पार्किंग (त्रिवेणी)', lat: 23.1510, lng: 75.7760 },
]

// Helper component to smoothly center map
function MapCenterController({ center, zoom }) {
  const map = useMap()
  useEffect(() => {
    if (center) {
      map.flyTo(center, zoom || 15, { duration: 1.2 })
    }
  }, [center, zoom, map])
  return null
}

export default function VisitorMap() {
  const { t, isHindi, formatNumber } = useLanguage()
  const { isDark, tokens: tm } = useTheme()
  const [searchParams, setSearchParams] = useSearchParams()

  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [userLocation, setUserLocation] = useState(null)
  const [gpsStatus, setGpsStatus] = useState('prompt') // 'prompt' | 'granted' | 'denied'
  const [selectedOrigin, setSelectedOrigin] = useState(DEFAULT_ORIGINS[0])
  const [selectedDestination, setSelectedDestination] = useState(SIMHASTHA_LOCATIONS[0]) // Ram Ghat
  const [mapCenter, setMapCenter] = useState([23.1824, 75.7682])
  const [routeType, setRouteType] = useState('recommended') // 'recommended' | 'alternative'

  // Path Recommendation & New-Visitor Visit Planner state
  const [showPlannerModal, setShowPlannerModal] = useState(() => searchParams.get('planner') === '1')
  const [selectedPlannerItems, setSelectedPlannerItems] = useState([
    'triveni-ghat',
    'harsiddhi-temple',
    'ram-ghat',
    'mahakal-temple'
  ])
  const [plannerResult, setPlannerResult] = useState(null)
  const [showCircuitOnMap, setShowCircuitOnMap] = useState(false)

  useEffect(() => {
    if (searchParams.get('planner') === '1') {
      setShowPlannerModal(true)
    }
  }, [searchParams])

  const closePlannerModal = () => {
    setShowPlannerModal(false)
    if (searchParams.has('planner')) {
      const next = new URLSearchParams(searchParams)
      next.delete('planner')
      setSearchParams(next, { replace: true })
    }
  }

  // Request GPS Permission explicitly
  const requestGpsLocation = () => {
    if (!navigator.geolocation) {
      toast.error(isHindi ? 'ब्राउज़र में जीपीएस समर्थित नहीं है' : 'Geolocation is not supported by your browser')
      setGpsStatus('denied')
      return
    }

    toast(isHindi ? 'जीपीएस स्थान अनुमति का अनुरोध किया जा रहा है…' : 'Requesting GPS location permission…')
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          name: isHindi ? 'आपका वर्तमान जीपीएस स्थान' : 'Your Current Live Location',
          nameHi: 'आपका वर्तमान जीपीएस स्थान',
          isLiveGps: true
        }
        setUserLocation(coords)
        setGpsStatus('granted')
        setMapCenter([coords.lat, coords.lng])
        toast.success(isHindi ? '📍 जीपीएस स्थान प्राप्त हुआ!' : '📍 Live GPS Location Acquired!')
      },
      (err) => {
        setGpsStatus('denied')
        toast(isHindi ? 'स्थान अनुमति अस्वीकृत। आप प्रारंभिक बिंदु मैन्युअल रूप से चुन सकते हैं।' : 'Location access declined. You can select your starting point manually.')
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
    )
  }

  // Real Road Routing state via OSRM
  const [routeData, setRouteData] = useState(null)
  const [routingLoading, setRoutingLoading] = useState(false)
  const [routingError, setRoutingError] = useState(null)

  // Active Origin: live GPS location if available, otherwise selected manual origin
  const activeOrigin = userLocation && gpsStatus === 'granted' ? userLocation : selectedOrigin

  // Calculate Haversine distance in km for itinerary planning
  const calculateDistanceKm = (lat1, lon1, lat2, lon2) => {
    const R = 6371
    const dLat = (lat2 - lat1) * (Math.PI / 180)
    const dLon = (lon2 - lon1) * (Math.PI / 180)
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2)
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
    return Math.round(R * c * 100) / 100
  }

  // Parse historical peak density percentage safely (e.g. '95%' -> 95)
  const getDensityScore = (loc) => {
    const raw = parseInt(String(loc?.historicalPeakDensity || '60').replace(/\D/g, ''), 10)
    return Number.isNaN(raw) ? 60 : raw
  }

  // Build ordered Path Recommendation Plan starting from activeOrigin
  const generatePlan = (overrideIds = null) => {
    const targetIds = Array.isArray(overrideIds) ? overrideIds : selectedPlannerItems
    const items = SIMHASTHA_LOCATIONS.filter(l => targetIds.includes(l.id))
    if (items.length === 0) {
      toast.error(isHindi ? 'कृपया कम से कम एक पवित्र स्थल चुनें' : 'Please select at least one sacred spot to plan your visit')
      return
    }

    // Greedy crowd-balanced + proximity ordering:
    // Balances historical crowd score (lower first) and distance from current stop
    const remaining = [...items]
    const ordered = []
    let cursor = { lat: activeOrigin.lat, lng: activeOrigin.lng }

    while (remaining.length > 0) {
      remaining.sort((a, b) => {
        const distA = calculateDistanceKm(cursor.lat, cursor.lng, a.lat, a.lng)
        const distB = calculateDistanceKm(cursor.lat, cursor.lng, b.lat, b.lng)
        const scoreA = distA + (getDensityScore(a) / 25)
        const scoreB = distB + (getDensityScore(b) / 25)
        return scoreA - scoreB
      })
      const nextStop = remaining.shift()
      const legDistanceKm = calculateDistanceKm(cursor.lat, cursor.lng, nextStop.lat, nextStop.lng)
      const legWalkMins = Math.max(4, Math.round((legDistanceKm / 4.2) * 60))
      ordered.push({
        ...nextStop,
        legDistanceKm,
        legWalkMins
      })
      cursor = { lat: nextStop.lat, lng: nextStop.lng }
    }

    const totalDistance = Math.round(ordered.reduce((s, x) => s + x.legDistanceKm, 0) * 10) / 10
    const totalWalkMins = ordered.reduce((s, x) => s + x.legWalkMins, 0)
    const totalEstMins = totalWalkMins + ordered.length * 35

    setPlannerResult({
      originName: isHindi ? (activeOrigin.nameHi || activeOrigin.name) : activeOrigin.name,
      itinerary: ordered,
      totalDistance,
      totalWalkMins,
      totalEstMins,
      generatedAt: new Date().toLocaleTimeString(isHindi ? 'hi-IN' : 'en-IN')
    })
    toast.success(isHindi ? '✨ आपकी यात्रा योजना तैयार है!' : '✨ Personalized Visit Path Generated!')
  }

  const applyPresetPlan = (presetKey) => {
    const presets = {
      first_time: ['triveni-ghat', 'harsiddhi-temple', 'ram-ghat', 'mahakal-temple'],
      peaceful: ['mangalnath-ghat', 'siddhwat-ghat', 'chintaman-ganesh', 'triveni-ghat'],
      grand: ['triveni-ghat', 'harsiddhi-temple', 'ram-ghat', 'mahakal-temple', 'kal-bhairav', 'mangalnath-ghat']
    }
    const ids = presets[presetKey] || presets.first_time
    setSelectedPlannerItems(ids)
    generatePlan(ids)
  }

  // Filtered locations with search query + category
  const filteredLocations = useMemo(() => {
    return SIMHASTHA_LOCATIONS.filter(loc => {
      const matchesCategory = selectedCategory === 'all' || loc.category === selectedCategory
      const query = searchQuery.trim().toLowerCase()
      if (!query) return matchesCategory

      const matchesSearch =
        loc.name.toLowerCase().includes(query) ||
        (loc.nameHi && loc.nameHi.includes(query)) ||
        loc.desc.toLowerCase().includes(query) ||
        (loc.descHi && loc.descHi.includes(query)) ||
        loc.category.toLowerCase().includes(query)

      return matchesCategory && matchesSearch
    })
  }, [selectedCategory, searchQuery])

  // Fetch real road route from OSRM Navigation API
  useEffect(() => {
    if (!activeOrigin || !selectedDestination) return

    let isMounted = true
    setRoutingLoading(true)
    setRoutingError(null)

    const fetchRoute = async () => {
      try {
        const res = await fetch('http://localhost:8000/navigation/route', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            origin: { lat: activeOrigin.lat, lng: activeOrigin.lng },
            destination: { lat: selectedDestination.lat, lng: selectedDestination.lng }
          })
        })

        if (!res.ok) throw new Error(`Routing service returned HTTP ${res.status}`)

        const data = await res.json()
        if (isMounted) {
          if (data.success && data.primary_route) {
            setRouteData(data)
          } else {
            throw new Error(data.error || 'Failed to calculate road route')
          }
        }
      } catch (err) {
        if (isMounted) setRoutingError(err.message)
      } finally {
        if (isMounted) setRoutingLoading(false)
      }
    }

    fetchRoute()
    return () => { isMounted = false }
  }, [activeOrigin?.lat, activeOrigin?.lng, selectedDestination?.lat, selectedDestination?.lng])

  // Real OSRM Road Polyline coordinates
  const activePolyline = useMemo(() => {
    if (!routeData) return []
    if (routeType === 'alternative' && routeData.alternative_route) {
      return routeData.alternative_route.coordinates
    }
    return routeData.primary_route?.coordinates || []
  }, [routeData, routeType])

  const altPolyline = useMemo(() => {
    if (!routeData || !routeData.alternative_route) return []
    if (routeType === 'recommended') {
      return routeData.alternative_route.coordinates
    }
    return routeData.primary_route?.coordinates || []
  }, [routeData, routeType])

  const distanceKm = routeType === 'alternative' && routeData?.alternative_route
    ? routeData.alternative_route.distance_km
    : (routeData?.primary_route?.distance_km ?? 1.8)

  const estimatedWalkingMins = routeType === 'alternative' && routeData?.alternative_route
    ? routeData.alternative_route.duration_mins
    : (routeData?.primary_route?.total_duration_mins ?? 22)

  const routingEngine = routeData?.engine ?? 'OSRM Pedestrian Engine'
  const isSimulated = routeData?.is_simulated ?? false

  // Unified Category Visual Metadata (consistent SVG icons, colors, and legend)
  const CATEGORY_META = {
    ghats: {
      color: '#0284C7',
      label: t('map.ghats'),
      svg: '<path d="M2 6c.6.5 1.2 1 2.5 1C7 7 7 5 9.5 5c2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/><path d="M2 12c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/><path d="M2 18c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/>'
    },
    temples: {
      color: '#D97706',
      label: t('map.temples'),
      svg: '<path d="M12 2v3"/><path d="M7 9l5-4 5 4"/><path d="M5 21V11h14v10"/><path d="M9 21v-5a3 3 0 0 1 6 0v5"/><path d="M3 21h18"/>'
    },
    gates: {
      color: '#2563EB',
      label: t('map.gates'),
      svg: '<path d="M4 21V7a8 8 0 0 1 16 0v14"/><path d="M9 21v-8a3 3 0 0 1 6 0v8"/><path d="M2 21h20"/>'
    },
    transit: {
      color: '#475569',
      label: t('map.transit'),
      svg: '<rect x="4" y="3" width="16" height="18" rx="3"/><path d="M9 17V7h4a3 3 0 0 1 0 6H9"/>'
    },
    medical: {
      color: '#DC2626',
      label: t('map.medical'),
      svg: '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12 8v8"/><path d="M8 12h8"/>'
    },
    police: {
      color: '#1E3A8A',
      label: t('map.police'),
      svg: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/>'
    },
    facilities: {
      color: '#0D9488',
      label: t('map.facilities'),
      svg: '<path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/>'
    },
    volunteerPoints: {
      color: '#16A34A',
      label: t('map.volunteerPoints'),
      svg: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M17 11l2 2 4-4"/>'
    },
    evacuation: {
      color: '#EA580C',
      label: t('map.evacuation'),
      svg: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M12 8v4"/><path d="M12 16h.01"/>'
    }
  }

  // Create modern vector SVG Leaflet markers with consistent hierarchy & dark/light contrast
  const createMarkerIcon = (loc, isSelected) => {
    const meta = CATEGORY_META[loc.category] || { color: '#2563EB', svg: '<circle cx="12" cy="10" r="3"/><path d="M12 2a8 8 0 0 0-8 8c0 5 8 12 8 12s8-7 8-12a8 8 0 0 0-8-8z"/>' }
    const size = isSelected ? 40 : 32
    const borderColor = isSelected ? '#FACC15' : '#FFFFFF'
    const ringBg = isDark ? '#0F172A' : '#FFFFFF'

    return L.divIcon({
      className: 'custom-leaflet-marker',
      html: `
        <div class="cn-map-pin ${isSelected ? 'cn-map-pin-selected' : ''}" style="
          width: ${size}px; height: ${size}px; border-radius: 50%;
          background: ${meta.color};
          border: ${isSelected ? '3px' : '2.5px'} solid ${borderColor};
          outline: 2px solid ${ringBg};
          display: flex; align-items: center; justify-content: center;
          color: #FFFFFF;
          box-shadow: 0 4px 12px rgba(15,23,42,0.32);
        ">
          <svg width="${isSelected ? 20 : 16}" height="${isSelected ? 20 : 16}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            ${meta.svg}
          </svg>
        </div>
      `,
      iconSize: [size, size],
      iconAnchor: [size / 2, size / 2],
      popupAnchor: [0, -(size / 2 + 4)]
    })
  }

  const userMarkerIcon = L.divIcon({
    className: 'user-live-marker',
    html: `
      <div style="
        width: 30px; height: 30px; border-radius: 50%;
        background: #2563EB; border: 3px solid #FFFFFF;
        display: flex; align-items: center; justify-content: center;
        box-shadow: 0 0 0 6px rgba(37,99,235,0.35);
      ">
        <span style="width: 10px; height: 10px; border-radius: 50%; background: #FFFFFF;"></span>
      </div>
    `,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
  })

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* ── 1. Pre-Simhastha 2028 Advance Intelligence Banner ── */}
      <div style={{
        background: isDark ? 'rgba(13,148,136,0.12)' : '#F0FDFA',
        border: `1.5px solid ${isDark ? '#1E375B' : '#99F6E4'}`,
        borderRadius: '16px', padding: '14px 20px',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        flexWrap: 'wrap', gap: '12px'
      }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
          <Sparkles size={20} color="#0D9488" style={{ marginTop: '2px', flexShrink: 0 }} />
          <div>
            <div style={{ fontSize: '13.5px', fontWeight: 800, color: isDark ? '#2DD4BF' : '#0F766E' }}>
              {t('historical.bannerTitle')}
            </div>
            <p style={{ fontSize: '12px', color: isDark ? '#A7B3C5' : '#475569', margin: '3px 0 0', lineHeight: 1.5 }}>
              {t('historical.bannerNotice')}
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{
            fontSize: '11px', fontWeight: 800, padding: '4px 10px', borderRadius: '6px',
            background: isDark ? '#17243A' : '#CCFBF1', color: isDark ? '#2DD4BF' : '#0F766E',
            border: `1px solid ${isDark ? '#29374B' : '#99F6E4'}`
          }}>
            {t('sources.historical')} · {isHindi ? 'सत्यापित भौगोलिक जीआईएस' : 'Verified GIS'}
          </span>
        </div>
      </div>

      {/* ── 2. Top Header & Search / Controls Bar ── */}
      <div style={{
        background: isDark ? '#111C2E' : '#FFFFFF',
        border: `1px solid ${isDark ? '#29374B' : '#E2E8F0'}`,
        borderRadius: '20px', padding: '18px 22px',
        boxShadow: '0 2px 10px rgba(0,0,0,0.03)',
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        flexWrap: 'wrap', gap: '16px'
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '20px' }}>🗺️</span>
            <h1 style={{
              fontSize: '20px', fontWeight: 900,
              color: isDark ? '#F1F5F9' : '#142B4A',
              margin: 0, letterSpacing: '-0.01em'
            }}>
              {t('map.title')}
            </h1>
          </div>
          <p style={{ fontSize: '12.5px', color: isDark ? '#A7B3C5' : '#64748B', margin: '3px 0 0' }}>
            {t('map.sub')}
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          {/* Path Recommendation / Visit Planner Button */}
          <button
            type="button"
            onClick={() => setShowPlannerModal(true)}
            style={{
              padding: '9px 16px', borderRadius: '10px', fontSize: '12px', fontWeight: 800,
              background: 'linear-gradient(135deg, #F97316 0%, #EA580C 100%)',
              color: '#FFFFFF', border: 'none', cursor: 'pointer',
              display: 'flex', alignItems: 'center', gap: '6px',
              boxShadow: '0 4px 12px rgba(249,115,22,0.28)'
            }}
          >
            <Compass size={14} />
            <span>{t('map.planVisitBtn')}</span>
          </button>

          {/* GPS Location Permission Button */}
          <button
            type="button"
            onClick={requestGpsLocation}
            style={{
              padding: '9px 14px', borderRadius: '10px', fontSize: '12px', fontWeight: 700,
              background: gpsStatus === 'granted' ? 'rgba(22,163,74,0.12)' : (isDark ? '#17243A' : '#F1F5F9'),
              color: gpsStatus === 'granted' ? '#16A34A' : (isDark ? '#F1F5F9' : '#172033'),
              border: `1px solid ${gpsStatus === 'granted' ? '#86EFAC' : (isDark ? '#29374B' : '#CBD5E1')}`,
              cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px'
            }}
          >
            <Navigation size={13} color={gpsStatus === 'granted' ? '#16A34A' : '#2563EB'} />
            <span>{gpsStatus === 'granted' ? (isHindi ? 'जीपीएस सक्रिय' : 'GPS Active') : t('map.myLocation')}</span>
          </button>
        </div>
      </div>

      {/* ── 3. Search Bar & Category Filters ── */}
      <div style={{
        background: isDark ? '#111C2E' : '#FFFFFF',
        border: `1px solid ${isDark ? '#29374B' : '#E2E8F0'}`,
        borderRadius: '16px', padding: '14px 18px',
        display: 'flex', flexDirection: 'column', gap: '12px'
      }}>
        {/* Search input */}
        <div style={{ position: 'relative', width: '100%' }}>
          <Search size={16} color={isDark ? '#A7B3C5' : '#94A3B8'} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)' }} />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder={t('map.searchPlaceholder')}
            style={{
              width: '100%', padding: '11px 14px 11px 40px',
              borderRadius: '10px', border: `1px solid ${isDark ? '#29374B' : '#CBD5E1'}`,
              background: isDark ? '#17243A' : '#F8FAFC',
              color: isDark ? '#F1F5F9' : '#172033',
              fontSize: '13.5px', outline: 'none'
            }}
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              style={{
                position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)',
                background: 'none', border: 'none', color: '#94A3B8', cursor: 'pointer', padding: '2px'
              }}
            >
              <X size={15} />
            </button>
          )}
        </div>

        {/* Category Filter Chips */}
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', overflowX: 'auto' }}>
          {[
            { id: 'all', label: t('map.allCategories'), icon: '📍' },
            { id: 'ghats', label: t('map.ghats'), icon: '🌊' },
            { id: 'temples', label: t('map.temples'), icon: '🛕' },
            { id: 'gates', label: t('map.gates'), icon: '🚪' },
            { id: 'transit', label: t('map.transit'), icon: '🅿️' },
            { id: 'medical', label: t('map.medical'), icon: '🏥' },
            { id: 'police', label: t('map.police'), icon: '👮' },
            { id: 'facilities', label: t('map.facilities'), icon: '💧' },
            { id: 'volunteerPoints', label: t('map.volunteerPoints'), icon: '🦺' },
            { id: 'evacuation', label: t('map.evacuation'), icon: '🛡️' },
          ].map(cat => {
            const active = selectedCategory === cat.id
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: '5px',
                  padding: '6px 12px', borderRadius: '8px', fontSize: '12px', fontWeight: active ? 700 : 500,
                  cursor: 'pointer', transition: 'all 0.15s ease',
                  background: active ? '#2563EB' : (isDark ? '#17243A' : '#F1F5F9'),
                  color: active ? '#FFFFFF' : (isDark ? '#A7B3C5' : '#475569'),
                  border: `1px solid ${active ? '#2563EB' : (isDark ? '#29374B' : '#E2E8F0')}`
                }}
              >
                <span>{cat.icon}</span>
                <span>{cat.label}</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* ── 4. Main Interactive Map & Route Guidance Grid ── */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
        gap: '20px', alignItems: 'start'
      }}>
        {/* Left Column: Leaflet Map */}
        <div style={{
          gridColumn: 'span 2',
          background: isDark ? '#111C2E' : '#FFFFFF',
          border: `1px solid ${isDark ? '#29374B' : '#E2E8F0'}`,
          borderRadius: '20px',
          overflow: 'hidden', height: '560px', position: 'relative',
          boxShadow: '0 4px 20px -2px rgba(0,0,0,0.06)'
        }}>
          <MapContainer
            center={mapCenter}
            zoom={14}
            style={{ width: '100%', height: '100%' }}
            scrollWheelZoom={true}
          >
            {/* Standard OpenStreetMap TileLayer — 100% Free, No API Key Required */}
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              className={isDark ? 'leaflet-tile-dark' : ''}
            />

            <MapCenterController center={mapCenter} />

            {/* User Live GPS Marker */}
            {activeOrigin && (
              <Marker position={[activeOrigin.lat, activeOrigin.lng]} icon={userMarkerIcon}>
                <Popup>
                  <div style={{ fontSize: '12px', fontWeight: 700, padding: '4px' }}>
                    <div>📍 {isHindi ? (activeOrigin.nameHi || activeOrigin.name) : activeOrigin.name}</div>
                    {gpsStatus === 'granted' && (
                      <div style={{ color: '#16A34A', fontSize: '11px', marginTop: '2px' }}>
                        ✓ {isHindi ? 'प्रमाणित लाइव जीपीएस' : 'Verified GPS Location'}
                      </div>
                    )}
                  </div>
                </Popup>
              </Marker>
            )}

            {/* Simhastha POI Markers */}
            {filteredLocations.map(loc => {
              const isSelected = selectedDestination?.id === loc.id
              const catMeta = CATEGORY_META[loc.category] || { color: '#2563EB', label: loc.category }
              const gpsDistKm = gpsStatus === 'granted' && userLocation
                ? calculateDistanceKm(userLocation.lat, userLocation.lng, loc.lat, loc.lng)
                : null
              return (
                <Marker
                  key={loc.id}
                  position={[loc.lat, loc.lng]}
                  icon={createMarkerIcon(loc, isSelected)}
                  eventHandlers={{
                    click: () => {
                      setSelectedDestination(loc)
                      setMapCenter([loc.lat, loc.lng])
                    }
                  }}
                >
                  <Popup>
                    <div style={{ minWidth: '220px', padding: '4px', fontFamily: 'Inter, sans-serif' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px', marginBottom: '4px' }}>
                        <span style={{
                          fontSize: '10px', fontWeight: 800, padding: '2px 7px', borderRadius: '999px',
                          background: `${catMeta.color}1A`, color: catMeta.color, textTransform: 'uppercase'
                        }}>
                          {catMeta.label}
                        </span>
                        {loc.verified && (
                          <span style={{ fontSize: '10px', fontWeight: 700, color: '#16A34A' }}>
                            ✓ {t('common.verified')}
                          </span>
                        )}
                      </div>

                      <div style={{ fontSize: '13.5px', fontWeight: 800, color: '#0F172A', lineHeight: 1.25 }}>
                        {isHindi ? (loc.nameHi || loc.name) : loc.name}
                      </div>
                      <div style={{ fontSize: '11px', color: '#475569', margin: '4px 0 8px', lineHeight: 1.35 }}>
                        {isHindi ? (loc.descHi || loc.desc) : loc.desc}
                      </div>

                      <div style={{
                        display: 'flex', flexDirection: 'column', gap: '4px',
                        fontSize: '11px', padding: '6px 8px', borderRadius: '8px',
                        background: '#F8FAFC', border: '1px solid #E2E8F0'
                      }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ color: '#64748B', fontWeight: 600 }}>{t('sources.historical')}:</span>
                          <span style={{ color: '#0D9488', fontWeight: 800 }}>
                            {loc.historicalPeakDensity || (isHindi ? 'उपलब्ध नहीं' : 'N/A')}
                          </span>
                        </div>
                        {gpsDistKm !== null && (
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={{ color: '#64748B', fontWeight: 600 }}>{isHindi ? 'आपकी दूरी (GPS):' : 'GPS Distance:'}</span>
                            <span style={{ color: '#2563EB', fontWeight: 800 }}>{gpsDistKm} km</span>
                          </div>
                        )}
                      </div>

                      <button
                        onClick={() => {
                          setSelectedDestination(loc)
                          setMapCenter([loc.lat, loc.lng])
                          toast.success(`${isHindi ? 'गंतव्य चुना गया: ' : 'Destination: '}${isHindi ? loc.nameHi : loc.name}`)
                        }}
                        style={{
                          width: '100%', marginTop: '8px', padding: '7px 10px',
                          background: '#2563EB', color: '#FFF', border: 'none',
                          borderRadius: '7px', fontSize: '11.5px', fontWeight: 700, cursor: 'pointer'
                        }}
                      >
                        {t('map.directions')}
                      </button>
                    </div>
                  </Popup>
                </Marker>
              )
            })}

            {/* Alternative Route Polyline (Dashed) */}
            {altPolyline.length > 0 && (
              <Polyline
                positions={altPolyline}
                color="#64748B"
                weight={4}
                opacity={0.65}
                dashArray="6, 8"
              />
            )}

            {/* Active Route Polyline (Solid Turn-by-Turn Geometry) */}
            {activePolyline.length > 0 && (
              <Polyline
                positions={activePolyline}
                color={routeType === 'recommended' ? '#2563EB' : '#0D9488'}
                weight={6}
                opacity={0.9}
              />
            )}

            {/* Multi-Stop Recommended Yatra Circuit Overlay */}
            {showCircuitOnMap && plannerResult?.itinerary?.length > 0 && (
              <>
                <Polyline
                  positions={[
                    [activeOrigin.lat, activeOrigin.lng],
                    ...plannerResult.itinerary.map(stop => [stop.lat, stop.lng])
                  ]}
                  color="#F97316"
                  weight={5}
                  dashArray="8, 8"
                  opacity={0.95}
                />
                {plannerResult.itinerary.map((stop, idx) => (
                  <Marker
                    key={`plan-stop-${stop.id}`}
                    position={[stop.lat, stop.lng]}
                    icon={L.divIcon({
                      className: 'planner-step-badge',
                      html: `<div style="width:26px;height:26px;border-radius:50%;background:#F97316;border:2px solid #FFFFFF;color:#FFFFFF;font-size:12px;font-weight:900;display:flex;align-items:center;justify-content:center;box-shadow:0 3px 10px rgba(249,115,22,0.5);">${idx + 1}</div>`,
                      iconSize: [26, 26],
                      iconAnchor: [13, -10]
                    })}
                    eventHandlers={{
                      click: () => {
                        setSelectedDestination(stop)
                        setMapCenter([stop.lat, stop.lng])
                      }
                    }}
                  />
                ))}
              </>
            )}
          </MapContainer>

          {/* Map Overlay Badge */}
          <div style={{
            position: 'absolute', bottom: '16px', left: '16px', zIndex: 1000,
            background: isDark ? 'rgba(17,28,46,0.92)' : 'rgba(255,255,255,0.92)',
            backdropFilter: 'blur(8px)',
            borderRadius: '10px', padding: '7px 12px',
            border: `1px solid ${isDark ? '#29374B' : '#E2E8F0'}`,
            fontSize: '11px', fontWeight: 700,
            color: isDark ? '#F1F5F9' : '#334155',
            boxShadow: '0 4px 12px rgba(0,0,0,0.1)', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap'
          }}>
            <span>{filteredLocations.length} {isHindi ? 'प्रमाणित स्थल' : 'Verified Locations'}</span>
            <span>·</span>
            <span style={{ color: '#16A34A' }}>
              ● {routingEngine}
            </span>
          </div>
        </div>

        {/* Clean Responsive Map Legend Bar (spans full map column width on desktop) */}
        <div style={{
          gridColumn: '1 / -1',
          background: isDark ? '#111C2E' : '#FFFFFF',
          border: `1px solid ${isDark ? '#29374B' : '#E2E8F0'}`,
          borderRadius: '16px', padding: '12px 16px',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          flexWrap: 'wrap', gap: '12px', order: 3
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '11px', fontWeight: 800, color: isDark ? '#94A3B8' : '#64748B', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              {isHindi ? 'मानचित्र संकेत:' : 'Map Legend:'}
            </span>
            {Object.entries(CATEGORY_META).map(([key, meta]) => (
              <button
                key={key}
                type="button"
                onClick={() => setSelectedCategory(prev => prev === key ? 'all' : key)}
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: '6px',
                  padding: '4px 9px', borderRadius: '999px', fontSize: '11px', fontWeight: 600,
                  cursor: 'pointer',
                  background: selectedCategory === key ? `${meta.color}22` : (isDark ? '#17243A' : '#F8FAFC'),
                  color: isDark ? '#E2E8F0' : '#334155',
                  border: `1px solid ${selectedCategory === key ? meta.color : (isDark ? '#29374B' : '#E2E8F0')}`
                }}
              >
                <span style={{ width: '9px', height: '9px', borderRadius: '50%', background: meta.color, display: 'inline-block', flexShrink: 0 }} />
                <span>{meta.label}</span>
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '11px', fontWeight: 600, color: isDark ? '#A7B3C5' : '#475569', flexWrap: 'wrap' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
              <span style={{ width: '16px', height: '3px', background: '#2563EB', borderRadius: '2px', display: 'inline-block' }} />
              {t('map.normalRoute')}
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
              <span style={{ width: '16px', height: '3px', background: '#0D9488', borderRadius: '2px', display: 'inline-block' }} />
              {t('map.alternativeRoute')}
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
              <span style={{ width: '16px', borderTop: '2px dashed #F97316', display: 'inline-block' }} />
              {isHindi ? 'यात्रा पथ' : 'Yatra Plan'}
            </span>
          </div>
        </div>

        {/* Right Column: Smart Path Recommendation & Route Corner */}
        <div style={{
          background: isDark ? '#111C2E' : '#FFFFFF',
          border: `1px solid ${isDark ? '#29374B' : '#E2E8F0'}`,
          borderRadius: '20px', padding: '22px',
          boxShadow: '0 2px 10px rgba(0,0,0,0.03)',
          display: 'flex', flexDirection: 'column', gap: '16px'
        }}>
          {/* Path Recommendation Corner Header + New Visitor Visit Planner */}
          <div style={{
            background: isDark ? 'rgba(249,115,22,0.10)' : '#FFF7ED',
            border: `1px solid ${isDark ? 'rgba(249,115,22,0.3)' : '#FED7AA'}`,
            borderRadius: '14px', padding: '14px',
            display: 'flex', flexDirection: 'column', gap: '10px'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
              <div>
                <div style={{ fontSize: '10.5px', fontWeight: 900, color: '#EA580C', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  🧭 {t('map.smartRouteHeader')}
                </div>
                <div style={{ fontSize: '13px', fontWeight: 800, color: isDark ? '#F1F5F9' : '#142B4A', marginTop: '2px' }}>
                  {isHindi ? 'नए यात्रियों के लिए भ्रमण योजना' : 'New Visitor Yatra Plan'}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowPlannerModal(true)}
                style={{
                  padding: '7px 12px', borderRadius: '9px', fontSize: '11.5px', fontWeight: 800,
                  background: '#F97316', color: '#FFFFFF', border: 'none', cursor: 'pointer',
                  display: 'flex', alignItems: 'center', gap: '5px', flexShrink: 0
                }}
              >
                <Sparkles size={13} />
                <span>{t('map.planVisitBtn')}</span>
              </button>
            </div>

            {plannerResult ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', paddingTop: '6px', borderTop: `1px solid ${isDark ? 'rgba(249,115,22,0.22)' : '#FFEDD5'}` }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11px', fontWeight: 700, color: isDark ? '#FDBA74' : '#9A3412' }}>
                  <span>
                    {plannerResult.itinerary.length} {t('map.stopsCount')} · {plannerResult.totalDistance} km · ~{plannerResult.totalEstMins} {isHindi ? 'मि.' : 'mins'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowCircuitOnMap(v => !v)}
                    style={{
                      background: 'none', border: 'none', padding: 0, cursor: 'pointer',
                      fontSize: '11px', fontWeight: 800, textDecoration: 'underline',
                      color: showCircuitOnMap ? '#0D9488' : '#2563EB'
                    }}
                  >
                    {showCircuitOnMap ? t('map.clearCircuit') : t('map.showCircuitOnMap')}
                  </button>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                  {plannerResult.itinerary.map((stop, idx) => (
                    <button
                      key={`mini-${stop.id}`}
                      type="button"
                      onClick={() => {
                        setSelectedDestination(stop)
                        setMapCenter([stop.lat, stop.lng])
                      }}
                      style={{
                        fontSize: '10.5px', fontWeight: 700, padding: '3px 8px', borderRadius: '6px',
                        border: `1px solid ${selectedDestination?.id === stop.id ? '#F97316' : (isDark ? '#29374B' : '#FDBA74')}`,
                        background: selectedDestination?.id === stop.id ? '#F97316' : (isDark ? '#17243A' : '#FFFFFF'),
                        color: selectedDestination?.id === stop.id ? '#FFFFFF' : (isDark ? '#F1F5F9' : '#7C2D12'),
                        cursor: 'pointer'
                      }}
                    >
                      {idx + 1}. {isHindi ? (stop.nameHi || stop.name).split('(')[0].trim() : stop.name.split('(')[0].trim()}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div style={{ fontSize: '11.5px', color: isDark ? '#CBD5E1' : '#7C2D12', lineHeight: 1.4 }}>
                {isHindi
                  ? 'कहाँ-कहाँ और किस क्रम में जाएं? 1-क्लिक में सुरक्षित, कम भीड़ वाला दर्शन पथ पाएं।'
                  : 'Not sure where to go first? Generate a step-by-step crowd-balanced path plan in 1 click.'}
              </div>
            )}
          </div>

          {/* Starting Point & Destination Selectors */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div>
              <label style={{ fontSize: '11px', fontWeight: 800, color: isDark ? '#A7B3C5' : '#64748B', display: 'block', marginBottom: '4px', textTransform: 'uppercase' }}>
                {t('map.fromLocation')}
              </label>
              {gpsStatus === 'granted' ? (
                <div style={{
                  background: isDark ? 'rgba(37,99,235,0.16)' : '#EFF6FF',
                  border: `1px solid ${isDark ? '#1E40AF' : '#BFDBFE'}`,
                  borderRadius: '10px', padding: '8px 12px', fontSize: '12px',
                  color: isDark ? '#93C5FD' : '#1E40AF', fontWeight: 700,
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center'
                }}>
                  <span>📍 {isHindi ? 'लाइव जीपीएस स्थान' : 'Live GPS Location'}</span>
                  <button
                    type="button"
                    onClick={() => setGpsStatus('denied')}
                    style={{ background: 'none', border: 'none', color: isDark ? '#CBD5E1' : '#475569', fontSize: '10.5px', cursor: 'pointer', textDecoration: 'underline' }}
                  >
                    {t('map.switchToManual')}
                  </button>
                </div>
              ) : (
                <select
                  value={selectedOrigin.id}
                  onChange={e => {
                    const o = DEFAULT_ORIGINS.find(item => item.id === e.target.value)
                    if (o) setSelectedOrigin(o)
                  }}
                  style={{
                    width: '100%', padding: '9px 12px', borderRadius: '10px',
                    border: `1px solid ${isDark ? '#29374B' : '#CBD5E1'}`,
                    background: isDark ? '#17243A' : '#F8FAFC',
                    color: isDark ? '#F1F5F9' : '#172033',
                    fontSize: '12px', fontWeight: 700, outline: 'none'
                  }}
                >
                  {DEFAULT_ORIGINS.map(o => (
                    <option key={o.id} value={o.id}>{isHindi ? o.nameHi : o.name}</option>
                  ))}
                </select>
              )}
            </div>

            <div>
              <label style={{ fontSize: '11px', fontWeight: 800, color: isDark ? '#A7B3C5' : '#64748B', display: 'block', marginBottom: '4px', textTransform: 'uppercase' }}>
                {t('map.toLocation')}
              </label>
              <select
                value={selectedDestination?.id || ''}
                onChange={e => {
                  const d = SIMHASTHA_LOCATIONS.find(item => item.id === e.target.value)
                  if (d) {
                    setSelectedDestination(d)
                    setMapCenter([d.lat, d.lng])
                  }
                }}
                style={{
                  width: '100%', padding: '9px 12px', borderRadius: '10px',
                  border: `1px solid ${isDark ? '#29374B' : '#CBD5E1'}`,
                  background: isDark ? '#17243A' : '#F8FAFC',
                  color: isDark ? '#F1F5F9' : '#172033',
                  fontSize: '12px', fontWeight: 700, outline: 'none'
                }}
              >
                {SIMHASTHA_LOCATIONS.map(loc => (
                  <option key={loc.id} value={loc.id}>
                    {isHindi ? (loc.nameHi || loc.name) : loc.name} ({loc.historicalPeakDensity || '60%'})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div style={{ height: '1px', background: isDark ? '#29374B' : '#E2E8F0' }} />

          {/* Selected Location Details Card */}
          {selectedDestination ? (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{
                      fontSize: '10px', fontWeight: 800, padding: '2px 8px', borderRadius: '4px',
                      background: isDark ? 'rgba(37,99,235,0.2)' : '#EFF6FF',
                      color: isDark ? '#60A5FA' : '#2563EB',
                      textTransform: 'uppercase'
                    }}>
                      {selectedDestination.category}
                    </span>
                    <span style={{
                      display: 'inline-flex', alignItems: 'center', gap: '3px',
                      fontSize: '10px', fontWeight: 700, color: '#16A34A',
                      background: isDark ? 'rgba(22,163,74,0.15)' : '#DCFCE7',
                      padding: '2px 6px', borderRadius: '4px'
                    }}>
                      <CheckCircle2 size={11} /> {t('common.verified')}
                    </span>
                  </div>
                  <h3 style={{
                    fontSize: '17px', fontWeight: 900,
                    color: isDark ? '#F1F5F9' : '#142B4A',
                    margin: '6px 0 2px'
                  }}>
                    {isHindi ? (selectedDestination.nameHi || selectedDestination.name) : selectedDestination.name}
                  </h3>
                  <p style={{ fontSize: '12px', color: isDark ? '#A7B3C5' : '#64748B', margin: 0, lineHeight: 1.4 }}>
                    {isHindi ? (selectedDestination.descHi || selectedDestination.desc) : selectedDestination.desc}
                  </p>
                </div>
              </div>

              {/* Verified Metrics: Capacity, Usual Rush & GPS Distance */}
              <div style={{
                display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px',
                marginTop: '14px', padding: '12px',
                background: isDark ? '#17243A' : '#F8FAFC',
                borderRadius: '12px', border: `1px solid ${isDark ? '#29374B' : '#E2E8F0'}`
              }}>
                <div>
                  <div style={{ fontSize: '11px', color: isDark ? '#A7B3C5' : '#64748B', fontWeight: 600 }}>
                    {t('map.capacityOverview')}
                  </div>
                  <div style={{ fontSize: '15px', fontWeight: 800, color: isDark ? '#F1F5F9' : '#142B4A', marginTop: '2px' }}>
                    {selectedDestination.safeCapacity ? formatNumber(selectedDestination.safeCapacity) + ' ' + (isHindi ? 'व्यक्ति' : 'Pilgrims') : (isHindi ? 'अग्रिम योजना' : 'Planning')}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '11px', color: isDark ? '#A7B3C5' : '#64748B', fontWeight: 600 }}>
                    {isHindi ? 'सामान्यतः भीड़ (स्रोत)' : 'Usual Rush (Source)'}
                  </div>
                  <div style={{ fontSize: '15px', fontWeight: 800, color: '#0D9488', marginTop: '2px' }}>
                    {selectedDestination.historicalPeakDensity || '60%'} · <span style={{ fontSize: '11px', fontWeight: 700 }}>{t('sources.historical')}</span>
                  </div>
                </div>
                {gpsStatus === 'granted' && userLocation && (
                  <div style={{ gridColumn: '1 / -1', paddingTop: '6px', borderTop: `1px solid ${isDark ? '#29374B' : '#E2E8F0'}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '11px', color: isDark ? '#A7B3C5' : '#64748B', fontWeight: 600 }}>
                      {isHindi ? 'आपकी वर्तमान जीपीएस दूरी:' : 'Distance from Your GPS:'}
                    </span>
                    <span style={{ fontSize: '13px', fontWeight: 800, color: '#2563EB' }}>
                      {calculateDistanceKm(userLocation.lat, userLocation.lng, selectedDestination.lat, selectedDestination.lng)} km
                    </span>
                  </div>
                )}
              </div>

              {/* Historical Empirical Insight */}
              {selectedDestination.historicalInsight && (
                <div style={{
                  marginTop: '10px', padding: '10px 12px',
                  background: isDark ? 'rgba(13,148,136,0.1)' : '#F0FDFA',
                  borderRadius: '10px', border: `1px solid ${isDark ? '#1E375B' : '#CCFBF1'}`,
                  fontSize: '11.5px', color: isDark ? '#2DD4BF' : '#0F766E', lineHeight: 1.4
                }}>
                  <strong>{t('historical.historicalAdvicePrefix')}</strong>
                  {isHindi ? selectedDestination.historicalInsightHi : selectedDestination.historicalInsight}
                </div>
              )}
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '20px', color: '#94A3B8', fontSize: '13px' }}>
              {isHindi ? 'विवरण देखने के लिए मानचित्र पर किसी भी स्थल पर क्लिक करें।' : 'Click any location marker on the map to inspect verified details.'}
            </div>
          )}

          <div style={{ height: '1px', background: isDark ? '#29374B' : '#E2E8F0' }} />

          {/* Route Options & Walk Estimation */}
          <div>
            <div style={{ fontSize: '13px', fontWeight: 800, color: isDark ? '#F1F5F9' : '#142B4A', marginBottom: '8px' }}>
              {t('map.routeOptions')}
            </div>

            {/* Toggle Primary Route vs Low-Density Alternative */}
            <div style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
              <button
                type="button"
                onClick={() => setRouteType('recommended')}
                style={{
                  flex: 1, padding: '9px', borderRadius: '10px', fontSize: '12px', fontWeight: 700,
                  cursor: 'pointer', transition: 'all 0.15s ease',
                  background: routeType === 'recommended' ? '#2563EB' : (isDark ? '#17243A' : '#F1F5F9'),
                  color: routeType === 'recommended' ? '#FFFFFF' : (isDark ? '#A7B3C5' : '#475569'),
                  border: `1px solid ${routeType === 'recommended' ? '#2563EB' : (isDark ? '#29374B' : '#E2E8F0')}`
                }}
              >
                {t('map.normalRoute')}
              </button>
              <button
                type="button"
                onClick={() => setRouteType('alternative')}
                style={{
                  flex: 1, padding: '9px', borderRadius: '10px', fontSize: '12px', fontWeight: 700,
                  cursor: 'pointer', transition: 'all 0.15s ease',
                  background: routeType === 'alternative' ? '#0D9488' : (isDark ? '#17243A' : '#F1F5F9'),
                  color: routeType === 'alternative' ? '#FFFFFF' : (isDark ? '#A7B3C5' : '#475569'),
                  border: `1px solid ${routeType === 'alternative' ? '#0D9488' : (isDark ? '#29374B' : '#E2E8F0')}`
                }}
              >
                {t('map.alternativeRoute')}
              </button>
            </div>

            {/* Walking Stats */}
            <div style={{
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              padding: '12px 14px', borderRadius: '12px',
              background: isDark ? '#17243A' : '#F8FAFC',
              border: `1px solid ${isDark ? '#29374B' : '#E2E8F0'}`
            }}>
              <div>
                <div style={{ fontSize: '11px', color: isDark ? '#A7B3C5' : '#64748B' }}>
                  {isHindi ? 'पैदल दूरी' : 'Walking Distance'}
                </div>
                <div style={{ fontSize: '16px', fontWeight: 900, color: isDark ? '#F1F5F9' : '#142B4A', marginTop: '2px' }}>
                  {distanceKm} km
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '11px', color: isDark ? '#A7B3C5' : '#64748B' }}>
                  {isHindi ? 'अनुमानित समय' : 'Estimated Time'}
                </div>
                <div style={{ fontSize: '16px', fontWeight: 900, color: '#2563EB', marginTop: '2px' }}>
                  ~{estimatedWalkingMins} {isHindi ? 'मिनट' : 'mins'}
                </div>
              </div>
            </div>

            <p style={{ fontSize: '11px', color: isDark ? '#76859B' : '#94A3B8', marginTop: '8px', lineHeight: 1.4 }}>
              {t('map.disclaimerRoute')}
            </p>
          </div>
        </div>
      </div>

      {/* ── 5. PATH RECOMMENDATION & NEW VISITOR VISIT PLANNER MODAL ── */}
      {showPlannerModal && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 9999,
          background: 'rgba(2, 6, 23, 0.65)', backdropFilter: 'blur(5px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px'
        }}>
          <div style={{
            background: isDark ? '#111C2E' : '#FFFFFF',
            border: `1px solid ${isDark ? '#29374B' : '#E2E8F0'}`,
            borderRadius: '24px', padding: '26px',
            maxWidth: '680px', width: '100%', maxHeight: '90vh', overflowY: 'auto',
            boxShadow: '0 25px 50px -12px rgba(0,0,0,0.35)',
            display: 'flex', flexDirection: 'column', gap: '18px'
          }}>
            {/* Modal Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{
                  width: '42px', height: '42px', borderRadius: '12px',
                  background: 'linear-gradient(135deg, #F97316 0%, #EA580C 100%)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#FFFFFF', flexShrink: 0
                }}>
                  <Compass size={22} />
                </div>
                <div>
                  <h3 style={{ fontSize: '18px', fontWeight: 900, color: isDark ? '#F1F5F9' : '#142B4A', margin: 0 }}>
                    {t('map.plannerTitle')}
                  </h3>
                  <p style={{ fontSize: '12px', color: isDark ? '#A7B3C5' : '#64748B', margin: '2px 0 0' }}>
                    {t('map.plannerSub')}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closePlannerModal}
                style={{
                  background: isDark ? '#17243A' : '#F1F5F9',
                  border: `1px solid ${isDark ? '#29374B' : '#E2E8F0'}`,
                  borderRadius: '8px', padding: '6px', color: isDark ? '#A7B3C5' : '#64748B', cursor: 'pointer'
                }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Quick 1-Click Presets for First-Time Visitors */}
            <div>
              <div style={{ fontSize: '11.5px', fontWeight: 800, color: isDark ? '#A7B3C5' : '#475569', marginBottom: '8px', textTransform: 'uppercase' }}>
                {t('map.quickPresets')}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: '8px' }}>
                {[
                  { key: 'first_time', icon: '🙏', label: t('map.presetFirstTime'), color: '#2563EB' },
                  { key: 'peaceful', icon: '🌿', label: t('map.presetPeaceful'), color: '#0D9488' },
                  { key: 'grand', icon: '🛕', label: t('map.presetGrand'), color: '#F97316' }
                ].map(p => (
                  <button
                    key={p.key}
                    type="button"
                    onClick={() => applyPresetPlan(p.key)}
                    style={{
                      padding: '10px 12px', borderRadius: '12px', fontSize: '12px', fontWeight: 700,
                      background: isDark ? '#17243A' : '#F8FAFC',
                      color: isDark ? '#F1F5F9' : '#142B4A',
                      border: `1px solid ${isDark ? '#29374B' : '#CBD5E1'}`,
                      cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px',
                      textAlign: 'left', transition: 'all 0.15s ease'
                    }}
                  >
                    <span style={{ fontSize: '16px' }}>{p.icon}</span>
                    <span>{p.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Custom Sacred Spot Checkboxes */}
            <div>
              <label style={{ fontSize: '12px', fontWeight: 800, color: isDark ? '#CBD5E1' : '#334155', display: 'block', marginBottom: '8px' }}>
                {t('map.selectSpotsLabel')}
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '8px' }}>
                {SIMHASTHA_LOCATIONS.filter(l => l.category === 'ghats' || l.category === 'temples').map(loc => {
                  const isChecked = selectedPlannerItems.includes(loc.id)
                  const score = getDensityScore(loc)
                  const badgeColor = score >= 85 ? '#EF4444' : score >= 65 ? '#D97706' : '#10B981'
                  const badgeLabel = score >= 85
                    ? (isHindi ? 'अधिक भीड़ (सामान्यतः)' : 'Mostly Crowded')
                    : score >= 65
                      ? (isHindi ? 'मध्यम भीड़' : 'Normally Moderate')
                      : (isHindi ? 'कम भीड़ / शांत' : 'Normally Calm')
                  return (
                    <label
                      key={loc.id}
                      style={{
                        padding: '10px 12px', borderRadius: '10px',
                        border: isChecked ? '1.5px solid #F97316' : `1px solid ${isDark ? '#29374B' : '#E2E8F0'}`,
                        background: isChecked
                          ? (isDark ? 'rgba(249,115,22,0.12)' : 'rgba(249,115,22,0.06)')
                          : (isDark ? '#17243A' : '#F8FAFC'),
                        display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px',
                        cursor: 'pointer', fontSize: '12px', fontWeight: 600,
                        color: isDark ? '#F1F5F9' : '#0F172A'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={e => {
                            if (e.target.checked) {
                              setSelectedPlannerItems(prev => [...prev, loc.id])
                            } else {
                              setSelectedPlannerItems(prev => prev.filter(id => id !== loc.id))
                            }
                          }}
                        />
                        <span>{isHindi ? (loc.nameHi || loc.name) : loc.name}</span>
                      </div>
                      <span style={{
                        fontSize: '10px', fontWeight: 800, padding: '2px 7px', borderRadius: '5px',
                        color: badgeColor, background: `${badgeColor}1A`, whiteSpace: 'nowrap'
                      }}>
                        {badgeLabel}
                      </span>
                    </label>
                  )
                })}
              </div>
            </div>

            {/* Generate Plan Button */}
            <button
              type="button"
              onClick={() => generatePlan()}
              style={{
                padding: '12px 20px', borderRadius: '12px', fontSize: '13.5px', fontWeight: 800,
                background: 'linear-gradient(135deg, #F97316 0%, #EA580C 100%)',
                color: '#FFFFFF', border: 'none', cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                boxShadow: '0 4px 14px rgba(249,115,22,0.28)'
              }}
            >
              <Sparkles size={16} />
              <span>{t('map.generatePlanBtn')}</span>
            </button>

            {/* Generated Itinerary Output */}
            {plannerResult && (
              <div style={{
                background: isDark ? '#17243A' : '#F8FAFC',
                border: `1px solid ${isDark ? '#29374B' : '#E2E8F0'}`,
                borderRadius: '16px', padding: '16px',
                display: 'flex', flexDirection: 'column', gap: '12px'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                  <div>
                    <div style={{ fontSize: '12.5px', fontWeight: 800, color: '#10B981', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <CheckCircle2 size={15} /> {t('map.planReadyTitle')}
                    </div>
                    <div style={{ fontSize: '11px', color: isDark ? '#A7B3C5' : '#64748B', marginTop: '2px' }}>
                      {isHindi ? 'प्रारंभ: ' : 'Start: '}<strong>{plannerResult.originName}</strong> · {plannerResult.totalDistance} km · ~{plannerResult.totalEstMins} {isHindi ? 'मिनट' : 'mins'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setShowCircuitOnMap(true)
                      closePlannerModal()
                      if (plannerResult.itinerary[0]) {
                        setSelectedDestination(plannerResult.itinerary[0])
                        setMapCenter([plannerResult.itinerary[0].lat, plannerResult.itinerary[0].lng])
                      }
                      toast.success(isHindi ? 'मानचित्र पर पूरा यात्रा मार्ग दर्शाया गया है!' : 'Full recommended circuit shown on map!')
                    }}
                    style={{
                      padding: '7px 14px', borderRadius: '9px', fontSize: '11.5px', fontWeight: 800,
                      background: '#2563EB', color: '#FFFFFF', border: 'none', cursor: 'pointer',
                      display: 'flex', alignItems: 'center', gap: '5px'
                    }}
                  >
                    <Navigation size={13} />
                    <span>{t('map.showCircuitOnMap')}</span>
                  </button>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {plannerResult.itinerary.map((spot, idx) => {
                    const score = getDensityScore(spot)
                    const densityColor = score >= 85 ? '#EF4444' : score >= 65 ? '#D97706' : '#10B981'
                    return (
                      <div
                        key={spot.id}
                        style={{
                          padding: '12px 14px', borderRadius: '12px',
                          background: isDark ? '#111C2E' : '#FFFFFF',
                          border: `1px solid ${isDark ? '#29374B' : '#E2E8F0'}`,
                          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                          flexWrap: 'wrap', gap: '10px'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', flex: '1 1 240px' }}>
                          <span style={{
                            width: '24px', height: '24px', borderRadius: '50%', background: '#F97316',
                            color: '#FFF', fontSize: '12px', fontWeight: 900,
                            display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: '2px'
                          }}>
                            {idx + 1}
                          </span>
                          <div>
                            <div style={{ fontSize: '13px', fontWeight: 800, color: isDark ? '#F1F5F9' : '#0F172A' }}>
                              {isHindi ? (spot.nameHi || spot.name) : spot.name}
                            </div>
                            <div style={{ fontSize: '11px', color: isDark ? '#A7B3C5' : '#64748B', marginTop: '2px' }}>
                              {spot.legDistanceKm} km ({spot.legWalkMins} {isHindi ? 'मिनट पैदल' : 'min walk'}) ·{' '}
                              <span style={{ color: densityColor, fontWeight: 700 }}>
                                {spot.historicalPeakDensity || '60%'} {isHindi ? 'सामान्यतः भीड़' : 'Usual Rush'}
                              </span>
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setSelectedDestination(spot)
                            setMapCenter([spot.lat, spot.lng])
                            closePlannerModal()
                            toast.success(`${isHindi ? 'पड़ाव #' + (idx + 1) + ': ' : 'Stop #' + (idx + 1) + ': '}${isHindi ? (spot.nameHi || spot.name) : spot.name}`)
                          }}
                          style={{
                            padding: '6px 12px', borderRadius: '8px', fontSize: '11px', fontWeight: 700,
                            background: isDark ? 'rgba(37,99,235,0.2)' : '#EFF6FF',
                            color: isDark ? '#60A5FA' : '#2563EB',
                            border: `1px solid ${isDark ? '#1D4ED8' : '#BFDBFE'}`,
                            cursor: 'pointer'
                          }}
                        >
                          {t('map.navigateStop')} →
                        </button>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
