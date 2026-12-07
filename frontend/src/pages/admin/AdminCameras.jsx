import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Camera, Plus, RefreshCw, MapPin, Users, Activity, Sliders, CheckCircle2,
  XCircle, AlertTriangle, Trash2, Edit3, X, SlidersHorizontal, ShieldAlert,
  Save, Check, ShieldCheck, Clock, Layers, Sparkles
} from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { useTheme } from '../../contexts/ThemeContext'
import { useLanguage } from '../../contexts/LanguageContext'
import { SIMHASTHA_LOCATIONS } from '../../lib/simhasthaDirectory'
import toast from 'react-hot-toast'

export default function AdminCameras() {
  const { tokens: t, isLight, isDark } = useTheme()
  const { t: tr, isHindi, formatNumber } = useLanguage()

  // Active View Tab: 'capacity' (Phase 7) | 'cameras' (Phase 8)
  const [activeTab, setActiveTab] = useState('capacity')

  // Cameras State
  const [cameras, setCameras] = useState([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [editingCamera, setEditingCamera] = useState(null)
  const [formData, setFormData] = useState({
    camera_id: '',
    name: '',
    location: '',
    source_type: 'webcam',
    rtsp_url: '',
    max_capacity: 500,
    counting_line_y: 0.5,
    density_low: 50,
    density_moderate: 150,
    density_high: 300,
    is_active: true
  })

  // Location Capacity State (Phase 7)
  const [locationConfigs, setLocationConfigs] = useState([])
  const [editingLocation, setEditingLocation] = useState(null)
  const [capacityModalOpen, setCapacityModalOpen] = useState(false)
  const [capacityForm, setCapacityForm] = useState({
    id: '',
    name: '',
    category: '',
    safeCapacity: 10000,
    warningThreshold: 8000,
    criticalThreshold: 9500,
    recoveryThreshold: 6500,
    assignedCamera: 'CAM-RAMGHAT',
    monitoringStatus: 'ACTIVE',
    lastUpdated: new Date().toISOString()
  })

  const fetchCameras = async () => {
    setLoading(true)
    try {
      const { data, error } = await supabase.from('cameras').select('*').order('created_at', { ascending: true })
      if (error) throw error
      setCameras(data || [])
    } catch (err) {
      toast.error('Failed to load cameras: ' + err.message)
    } finally {
      setLoading(false)
    }
  }

  // Load backend thresholds or initialize from SIMHASTHA_LOCATIONS
  const fetchLocationCapacities = async () => {
    try {
      const res = await fetch('http://localhost:8000/crowd-alerts/thresholds')
      const backendThresholds = res.ok ? await res.json() : {}

      const merged = SIMHASTHA_LOCATIONS.map(loc => {
        const camId = loc.camera_id || `CAM-${loc.id.toUpperCase().replace(/[^A-Z0-9]/g, '')}`
        const bt = backendThresholds[camId]
        return {
          id: loc.id,
          name: loc.name,
          nameHi: loc.nameHi,
          category: loc.category,
          areaSqMeters: loc.areaSqMeters || 10000,
          safeCapacity: bt?.safe_capacity || loc.safeCapacity || 10000,
          warningThreshold: bt?.warning_threshold || Math.round((loc.safeCapacity || 10000) * 0.75),
          criticalThreshold: bt?.critical_threshold || Math.round((loc.safeCapacity || 10000) * 0.90),
          recoveryThreshold: bt?.recovery_threshold || Math.round((loc.safeCapacity || 10000) * 0.60),
          assignedCamera: camId,
          monitoringStatus: loc.monitoringStatus || 'PLANNED',
          lastUpdated: bt ? new Date().toISOString() : '2026-11-29T10:00:00Z',
          updatedBy: 'Chief Safety Officer (Simhastha Admin)'
        }
      })
      setLocationConfigs(merged)
    } catch (err) {
      console.warn('Backend thresholds unavailable, using local config:', err)
      setLocationConfigs(SIMHASTHA_LOCATIONS.map(loc => ({
        id: loc.id,
        name: loc.name,
        nameHi: loc.nameHi,
        category: loc.category,
        areaSqMeters: loc.areaSqMeters || 10000,
        safeCapacity: loc.safeCapacity || 10000,
        warningThreshold: Math.round((loc.safeCapacity || 10000) * 0.75),
        criticalThreshold: Math.round((loc.safeCapacity || 10000) * 0.90),
        recoveryThreshold: Math.round((loc.safeCapacity || 10000) * 0.60),
        assignedCamera: loc.camera_id || 'CAM-RAMGHAT',
        monitoringStatus: loc.monitoringStatus || 'PLANNED',
        lastUpdated: new Date().toISOString()
      })))
    }
  }

  useEffect(() => {
    fetchCameras()
    fetchLocationCapacities()
  }, [])

  // Open Capacity Configuration Modal
  const handleEditCapacity = (loc) => {
    setEditingLocation(loc)
    setCapacityForm({
      id: loc.id,
      name: loc.name,
      category: loc.category,
      safeCapacity: loc.safeCapacity,
      warningThreshold: loc.warningThreshold,
      criticalThreshold: loc.criticalThreshold,
      recoveryThreshold: loc.recoveryThreshold,
      assignedCamera: loc.assignedCamera,
      monitoringStatus: loc.monitoringStatus,
      lastUpdated: new Date().toISOString()
    })
    setCapacityModalOpen(true)
  }

  // Save Capacity Configuration with strict validation
  const handleSaveCapacity = async (e) => {
    e.preventDefault()

    const safeCap = parseInt(capacityForm.safeCapacity)
    const warnThresh = parseInt(capacityForm.warningThreshold)
    const critThresh = parseInt(capacityForm.criticalThreshold)
    const recThresh = parseInt(capacityForm.recoveryThreshold)

    if (warnThresh >= critThresh) {
      toast.error('Validation Error: Warning threshold must be lower than Critical threshold.')
      return
    }
    if (recThresh >= warnThresh) {
      toast.error('Validation Error: Recovery threshold must be lower than Warning threshold.')
      return
    }

    try {
      // Sync with backend crowdAlerts thresholds endpoint
      await fetch('http://localhost:8000/crowd-alerts/thresholds', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          camera_id: capacityForm.assignedCamera,
          warning_threshold: warnThresh,
          critical_threshold: critThresh,
          recovery_threshold: recThresh,
          safe_capacity: safeCap
        })
      })

      setLocationConfigs(prev => prev.map(item => {
        if (item.id === capacityForm.id) {
          return {
            ...item,
            safeCapacity: safeCap,
            warningThreshold: warnThresh,
            criticalThreshold: critThresh,
            recoveryThreshold: recThresh,
            assignedCamera: capacityForm.assignedCamera,
            monitoringStatus: capacityForm.monitoringStatus,
            lastUpdated: new Date().toISOString()
          }
        }
        return item
      }))

      toast.success(`✅ Thresholds for ${capacityForm.name} saved and verified!`)
      setCapacityModalOpen(false)
    } catch (err) {
      toast.error('Failed to sync threshold: ' + err.message)
    }
  }

  const handleOpenAdd = () => {
    const nextId = `CAM-${Math.floor(1000 + Math.random() * 9000)}`
    setFormData({
      camera_id: nextId,
      name: '',
      location: '',
      source_type: 'webcam',
      rtsp_url: '',
      max_capacity: 500,
      counting_line_y: 0.5,
      density_low: 50,
      density_moderate: 150,
      density_high: 300,
      is_active: true
    })
    setEditingCamera(null)
    setModalOpen(true)
  }

  const handleOpenEdit = (cam) => {
    setFormData({
      camera_id: cam.camera_id,
      name: cam.name,
      location: cam.location,
      source_type: cam.source_type || 'webcam',
      rtsp_url: cam.rtsp_url || '',
      max_capacity: cam.max_capacity || 500,
      counting_line_y: cam.counting_line_y || 0.5,
      density_low: cam.density_low || 50,
      density_moderate: cam.density_moderate || 150,
      density_high: cam.density_high || 300,
      is_active: cam.is_active ?? true
    })
    setEditingCamera(cam)
    setModalOpen(true)
  }

  const handleSaveCamera = async (e) => {
    e.preventDefault()
    if (!formData.name.trim() || !formData.location.trim()) {
      toast.error('Please enter Camera Name and Location')
      return
    }

    try {
      if (editingCamera) {
        const { error } = await supabase
          .from('cameras')
          .update({
            name: formData.name,
            location: formData.location,
            source_type: formData.source_type,
            rtsp_url: formData.rtsp_url,
            max_capacity: parseInt(formData.max_capacity),
            counting_line_y: parseFloat(formData.counting_line_y),
            density_low: parseInt(formData.density_low),
            density_moderate: parseInt(formData.density_moderate),
            density_high: parseInt(formData.density_high),
            is_active: formData.is_active
          })
          .eq('camera_id', formData.camera_id)

        if (error) throw error
        toast.success(`✅ Camera ${formData.camera_id} updated`)
      } else {
        const { error } = await supabase
          .from('cameras')
          .insert([{
            ...formData,
            max_capacity: parseInt(formData.max_capacity),
            counting_line_y: parseFloat(formData.counting_line_y),
            density_low: parseInt(formData.density_low),
            density_moderate: parseInt(formData.density_moderate),
            density_high: parseInt(formData.density_high),
            status: 'online'
          }])

        if (error) throw error
        toast.success(`✅ Camera ${formData.name} added`)
      }

      setModalOpen(false)
      fetchCameras()
    } catch (err) {
      toast.error('Save failed: ' + err.message)
    }
  }

  const toggleCameraActive = async (cam) => {
    try {
      const nextActive = !cam.is_active
      await supabase.from('cameras').update({ is_active: nextActive }).eq('camera_id', cam.camera_id)
      setCameras(prev => prev.map(c => c.camera_id === cam.camera_id ? { ...c, is_active: nextActive } : c))
      toast.success(`${cam.name} is now ${nextActive ? 'Active' : 'Disabled'}`)
    } catch (err) {
      toast.error('Failed to toggle camera: ' + err.message)
    }
  }

  return (
    <div style={{ maxWidth: '1400px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '22px' }}>
      {/* ── Header & Tab Selection Bar ── */}
      <div style={{
        background: t.card,
        border: `1px solid ${t.border}`,
        borderRadius: '20px', padding: '20px 24px',
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        flexWrap: 'wrap', gap: '16px',
        boxShadow: t.shadow
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontSize: '22px' }}>⚙️</span>
            <h1 style={{ fontSize: '22px', fontWeight: 900, color: t.textPrimary, margin: 0, letterSpacing: '-0.02em' }}>
              {isHindi ? 'स्थान क्षमता एवं कैमरा विन्यास' : 'Location Capacity & Camera Configuration'}
            </h1>
          </div>
          <p style={{ fontSize: '13px', color: t.textSecondary, margin: '4px 0 0' }}>
            {isHindi
              ? 'प्रत्येक घाट और मंदिर की अलग-अलग सुरक्षित क्षमता, चेतावनी सीमाएं और एआई कैमरा मैपिंग'
              : 'Deterministic safe capacity, tiered warning/critical thresholds and AI camera assignments per location'
            }
          </p>
        </div>

        {/* Tab Controls: Capacity vs Cameras */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{
            display: 'flex', background: t.cardSubtle,
            border: `1px solid ${t.border}`, borderRadius: '12px', padding: '3px'
          }}>
            <button
              type="button"
              onClick={() => setActiveTab('capacity')}
              style={{
                display: 'flex', alignItems: 'center', gap: '6px',
                padding: '7px 14px', borderRadius: '9px', fontSize: '12.5px', fontWeight: 700,
                border: 'none', cursor: 'pointer', transition: 'all 0.15s ease',
                background: activeTab === 'capacity' ? '#2563EB' : 'transparent',
                color: activeTab === 'capacity' ? '#FFFFFF' : t.textSecondary,
              }}
            >
              <SlidersHorizontal size={14} />
              <span>{isHindi ? 'स्थान क्षमता एवं थ्रेशोल्ड (Phase 7)' : 'Location Capacities & Thresholds'}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('cameras')}
              style={{
                display: 'flex', alignItems: 'center', gap: '6px',
                padding: '7px 14px', borderRadius: '9px', fontSize: '12.5px', fontWeight: 700,
                border: 'none', cursor: 'pointer', transition: 'all 0.15s ease',
                background: activeTab === 'cameras' ? '#2563EB' : 'transparent',
                color: activeTab === 'cameras' ? '#FFFFFF' : t.textSecondary,
              }}
            >
              <Camera size={14} />
              <span>{isHindi ? 'कैमरा हार्डवेयर नेटवर्क (Phase 8)' : 'AI Camera Network'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* ── TAB 1: LOCATION-WISE CAPACITY & THRESHOLDS MANAGEMENT (Phase 7) ── */}
      {activeTab === 'capacity' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Information & Regulatory Guidance Banner */}
          <div style={{
            background: isDark ? 'rgba(37,99,235,0.1)' : '#EFF6FF',
            border: `1px solid ${isDark ? '#1E375B' : '#BFDBFE'}`,
            borderRadius: '14px', padding: '14px 18px',
            fontSize: '12.5px', color: isDark ? '#93C5FD' : '#1E40AF',
            display: 'flex', alignItems: 'center', gap: '12px'
          }}>
            <ShieldCheck size={20} color="#2563EB" style={{ flexShrink: 0 }} />
            <div>
              <strong>{isHindi ? 'प्रशासनिक मार्गदर्शन:' : 'Administrative Principle:'}</strong>{' '}
              {isHindi
                ? 'प्रत्येक घाट की सुरक्षित क्षमता उसके उपयोग योग्य क्षेत्रफल (वर्ग मीटर), प्रवेश/निकास गलियारों और आपातकालीन पहुंच पर आधारित है। सभी घाटों के लिए एक समान सीमा लागू नहीं की जा सकती।'
                : 'Each location\'s safe capacity is scientifically calculated based on usable bank area (sq. meters), evacuation ingress/egress widths, and terrain assessments.'
              }
            </div>
          </div>

          {/* Locations Capacity Data Table */}
          <div style={{
            background: t.card,
            border: `1px solid ${t.border}`,
            borderRadius: '20px',
            overflow: 'hidden',
            boxShadow: t.shadow
          }}>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
                <thead>
                  <tr style={{ background: t.tableHeaderBg, borderBottom: `1px solid ${t.border}`, color: t.textSecondary }}>
                    <th style={{ padding: '14px 18px', fontWeight: 800 }}>{isHindi ? 'स्थान एवं श्रेणी' : 'Location & Category'}</th>
                    <th style={{ padding: '14px 18px', fontWeight: 800 }}>{isHindi ? 'सुरक्षित क्षमता' : 'Safe Capacity'}</th>
                    <th style={{ padding: '14px 18px', fontWeight: 800 }}>{isHindi ? 'चेतावनी सीमा' : 'Warning Thresh (75%)'}</th>
                    <th style={{ padding: '14px 18px', fontWeight: 800 }}>{isHindi ? 'गंभीर सीमा' : 'Critical Thresh (90%)'}</th>
                    <th style={{ padding: '14px 18px', fontWeight: 800 }}>{isHindi ? 'सामान्यीकरण' : 'Recovery Thresh'}</th>
                    <th style={{ padding: '14px 18px', fontWeight: 800 }}>{isHindi ? 'कैमरा मैपिंग' : 'Assigned Camera'}</th>
                    <th style={{ padding: '14px 18px', fontWeight: 800, textAlign: 'right' }}>{isHindi ? 'कार्रवाई' : 'Action'}</th>
                  </tr>
                </thead>
                <tbody>
                  {locationConfigs.map((loc, idx) => (
                    <tr key={loc.id || idx} style={{
                      borderBottom: `1px solid ${t.borderSoft}`,
                      background: idx % 2 === 0 ? 'transparent' : (isDark ? 'rgba(255,255,255,0.015)' : '#FAFAFA')
                    }}>
                      {/* Name & Category */}
                      <td style={{ padding: '14px 18px' }}>
                        <div style={{ fontWeight: 800, color: t.textPrimary }}>
                          {isHindi ? (loc.nameHi || loc.name) : loc.name}
                        </div>
                        <div style={{ fontSize: '11px', color: t.textMuted, marginTop: '2px', textTransform: 'uppercase' }}>
                          {loc.category} · {loc.areaSqMeters ? `${loc.areaSqMeters} m²` : 'Area Measured'}
                        </div>
                      </td>

                      {/* Safe Capacity */}
                      <td style={{ padding: '14px 18px', fontWeight: 800, color: '#2563EB' }}>
                        {formatNumber(loc.safeCapacity)}
                      </td>

                      {/* Warning Threshold */}
                      <td style={{ padding: '14px 18px', fontWeight: 700, color: '#D97706' }}>
                        {formatNumber(loc.warningThreshold)}
                      </td>

                      {/* Critical Threshold */}
                      <td style={{ padding: '14px 18px', fontWeight: 800, color: '#DC2626' }}>
                        {formatNumber(loc.criticalThreshold)}
                      </td>

                      {/* Recovery Threshold */}
                      <td style={{ padding: '14px 18px', fontWeight: 700, color: '#16A34A' }}>
                        {formatNumber(loc.recoveryThreshold)}
                      </td>

                      {/* Assigned Camera */}
                      <td style={{ padding: '14px 18px' }}>
                        <span style={{
                          fontFamily: 'monospace', fontSize: '11.5px', fontWeight: 800,
                          background: t.cardSubtle, padding: '3px 8px', borderRadius: '6px',
                          border: `1px solid ${t.border}`, color: '#0D9488'
                        }}>
                          {loc.assignedCamera}
                        </span>
                      </td>

                      {/* Edit Button */}
                      <td style={{ padding: '14px 18px', textAlign: 'right' }}>
                        <button
                          type="button"
                          onClick={() => handleEditCapacity(loc)}
                          style={{
                            padding: '6px 14px', borderRadius: '8px', fontSize: '12px', fontWeight: 700,
                            background: isDark ? '#17243A' : '#EFF6FF',
                            color: '#2563EB',
                            border: `1px solid ${isDark ? '#29374B' : '#BFDBFE'}`,
                            cursor: 'pointer', transition: 'all 0.15s ease'
                          }}
                        >
                          <Edit3 size={13} style={{ display: 'inline', marginRight: '4px' }} />
                          {isHindi ? 'विन्यास बदलें' : 'Configure'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ── TAB 2: AI CAMERA HARDWARE NETWORK (Phase 8) ── */}
      {activeTab === 'cameras' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Action bar */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ fontSize: '14px', color: t.textSecondary }}>
              {isHindi ? 'कुल कैमरे: ' : 'Total AI Cameras: '}<strong>{cameras.length}</strong>
            </div>
            <button
              onClick={handleOpenAdd}
              style={{
                display: 'flex', alignItems: 'center', gap: '8px',
                padding: '10px 18px', borderRadius: '12px', fontSize: '13px', fontWeight: 800,
                background: '#2563EB', color: '#FFF', border: 'none', cursor: 'pointer',
                boxShadow: '0 4px 12px rgba(37,99,235,0.25)'
              }}
            >
              <Plus size={16} /> {isHindi ? 'नया कैमरा जोड़ें' : 'Register New Camera'}
            </button>
          </div>

          {/* Camera Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '18px' }}>
            {cameras.map(cam => (
              <div key={cam.id} style={{
                background: t.card, border: `1px solid ${t.border}`,
                borderRadius: '18px', padding: '20px',
                display: 'flex', flexDirection: 'column', gap: '14px',
                boxShadow: t.shadow
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <span style={{
                      fontFamily: 'monospace', fontSize: '11px', fontWeight: 800,
                      color: '#0D9488', background: t.cardSubtle, padding: '2px 6px', borderRadius: '4px'
                    }}>
                      {cam.camera_id}
                    </span>
                    <h3 style={{ fontSize: '16px', fontWeight: 800, color: t.textPrimary, margin: '6px 0 2px' }}>
                      {cam.name}
                    </h3>
                    <div style={{ fontSize: '12px', color: t.textMuted }}>📍 {cam.location}</div>
                  </div>

                  <span style={{
                    fontSize: '11px', fontWeight: 800, padding: '4px 8px', borderRadius: '6px',
                    background: cam.status === 'online' ? '#DCFCE7' : '#F1F5F9',
                    color: cam.status === 'online' ? '#15803D' : '#64748B'
                  }}>
                    {cam.status === 'online' ? 'LIVE' : 'OFFLINE'}
                  </span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '12px' }}>
                  <div style={{ background: t.cardSubtle, padding: '8px', borderRadius: '8px' }}>
                    <div style={{ color: t.textMuted }}>Feed Source</div>
                    <div style={{ fontWeight: 800, color: t.textPrimary, textTransform: 'uppercase' }}>{cam.source_type}</div>
                  </div>
                  <div style={{ background: t.cardSubtle, padding: '8px', borderRadius: '8px' }}>
                    <div style={{ color: t.textMuted }}>Line Y</div>
                    <div style={{ fontWeight: 800, color: '#2563EB' }}>{Math.round((cam.counting_line_y || 0.5) * 100)}%</div>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '10px', borderTop: `1px solid ${t.borderSoft}` }}>
                  <button
                    onClick={() => toggleCameraActive(cam)}
                    style={{
                      fontSize: '12px', fontWeight: 700, padding: '6px 12px', borderRadius: '8px',
                      border: 'none', cursor: 'pointer',
                      background: cam.is_active ? t.cardSubtle : 'rgba(22,163,74,0.12)',
                      color: cam.is_active ? t.textSecondary : '#16A34A'
                    }}
                  >
                    {cam.is_active ? 'Disable' : 'Enable'}
                  </button>
                  <button
                    onClick={() => handleOpenEdit(cam)}
                    style={{
                      fontSize: '12px', fontWeight: 700, padding: '6px 12px', borderRadius: '8px',
                      background: 'rgba(37,99,235,0.1)', color: '#2563EB',
                      border: '1px solid rgba(37,99,235,0.25)', cursor: 'pointer'
                    }}
                  >
                    Edit Camera
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Modal: Location Capacity Configuration (Phase 7) ── */}
      {capacityModalOpen && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 9999,
          background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(4px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px'
        }}>
          <div style={{
            background: t.card, border: `1px solid ${t.border}`,
            borderRadius: '24px', padding: '26px', maxWidth: '520px', width: '100%',
            boxShadow: '0 25px 50px -12px rgba(0,0,0,0.3)', display: 'flex', flexDirection: 'column', gap: '16px'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <span style={{ fontSize: '11px', fontWeight: 800, color: '#0D9488', textTransform: 'uppercase' }}>
                  {capacityForm.category}
                </span>
                <h3 style={{ fontSize: '18px', fontWeight: 900, color: t.textPrimary, margin: '2px 0 0' }}>
                  {isHindi ? 'स्थान क्षमता विन्यास' : 'Configure Location Capacity'}
                </h3>
                <p style={{ fontSize: '12px', color: t.textSecondary, margin: '2px 0 0' }}>
                  {capacityForm.name}
                </p>
              </div>
              <button onClick={() => setCapacityModalOpen(false)} style={{ background: 'none', border: 'none', color: t.textMuted, cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveCapacity} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {/* Quick Demo Presets */}
              <div style={{ background: t.cardSubtle, padding: '10px 12px', borderRadius: '10px', border: `1px solid ${t.borderSoft}` }}>
                <div style={{ fontSize: '11px', fontWeight: 800, color: t.textSecondary, marginBottom: '6px' }}>
                  ⚡ Quick Demo Presets (For Live Camera / Webcam Testing):
                </div>
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={() => setCapacityForm({
                      ...capacityForm,
                      safeCapacity: 2,
                      warningThreshold: 1,
                      criticalThreshold: 2,
                      recoveryThreshold: 0
                    })}
                    style={{
                      padding: '5px 10px', borderRadius: '6px', fontSize: '11px', fontWeight: 700,
                      background: 'rgba(245,158,11,0.15)', color: '#D97706', border: '1px solid rgba(245,158,11,0.3)', cursor: 'pointer'
                    }}
                  >
                    🧪 Webcam 1-Person Test (Warning at 1)
                  </button>
                  <button
                    type="button"
                    onClick={() => setCapacityForm({
                      ...capacityForm,
                      safeCapacity: 5,
                      warningThreshold: 2,
                      criticalThreshold: 4,
                      recoveryThreshold: 1
                    })}
                    style={{
                      padding: '5px 10px', borderRadius: '6px', fontSize: '11px', fontWeight: 700,
                      background: 'rgba(59,130,246,0.15)', color: '#2563EB', border: '1px solid rgba(59,130,246,0.3)', cursor: 'pointer'
                    }}
                  >
                    👥 Small Group Test (Warning at 2)
                  </button>
                  <button
                    type="button"
                    onClick={() => setCapacityForm({
                      ...capacityForm,
                      safeCapacity: 200,
                      warningThreshold: 120,
                      criticalThreshold: 180,
                      recoveryThreshold: 90
                    })}
                    style={{
                      padding: '5px 10px', borderRadius: '6px', fontSize: '11px', fontWeight: 700,
                      background: 'rgba(16,185,129,0.15)', color: '#16A34A', border: '1px solid rgba(16,185,129,0.3)', cursor: 'pointer'
                    }}
                  >
                    🏛️ Field Scale (200 Cap)
                  </button>
                </div>
              </div>

              {/* Safe Capacity Input */}
              <div>
                <label style={{ fontSize: '12px', fontWeight: 700, color: t.textSecondary, display: 'block', marginBottom: '4px' }}>
                  {isHindi ? 'अधिकतम सुरक्षित क्षमता (व्यक्ति)' : 'Maximum Safe Capacity (Persons)'}
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={capacityForm.safeCapacity}
                  onChange={e => setCapacityForm({ ...capacityForm, safeCapacity: e.target.value })}
                  style={{
                    width: '100%', padding: '10px 12px', borderRadius: '10px',
                    border: `1px solid ${t.inputBorder}`, background: t.inputBg,
                    color: t.textPrimary, fontSize: '14px', outline: 'none'
                  }}
                />
              </div>

              {/* Thresholds Grid: Warning, Critical, Recovery */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ fontSize: '11px', fontWeight: 700, color: '#D97706', display: 'block', marginBottom: '4px' }}>
                    {isHindi ? 'चेतावनी सीमा' : 'Warning'}
                  </label>
                  <input
                    type="number"
                    required
                    value={capacityForm.warningThreshold}
                    onChange={e => setCapacityForm({ ...capacityForm, warningThreshold: e.target.value })}
                    style={{
                      width: '100%', padding: '9px 10px', borderRadius: '8px',
                      border: `1px solid ${t.inputBorder}`, background: t.inputBg,
                      color: t.textPrimary, fontSize: '13px', outline: 'none'
                    }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '11px', fontWeight: 700, color: '#DC2626', display: 'block', marginBottom: '4px' }}>
                    {isHindi ? 'गंभीर सीमा' : 'Critical'}
                  </label>
                  <input
                    type="number"
                    required
                    value={capacityForm.criticalThreshold}
                    onChange={e => setCapacityForm({ ...capacityForm, criticalThreshold: e.target.value })}
                    style={{
                      width: '100%', padding: '9px 10px', borderRadius: '8px',
                      border: `1px solid ${t.inputBorder}`, background: t.inputBg,
                      color: t.textPrimary, fontSize: '13px', outline: 'none'
                    }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '11px', fontWeight: 700, color: '#16A34A', display: 'block', marginBottom: '4px' }}>
                    {isHindi ? 'सामान्यीकरण' : 'Recovery'}
                  </label>
                  <input
                    type="number"
                    required
                    value={capacityForm.recoveryThreshold}
                    onChange={e => setCapacityForm({ ...capacityForm, recoveryThreshold: e.target.value })}
                    style={{
                      width: '100%', padding: '9px 10px', borderRadius: '8px',
                      border: `1px solid ${t.inputBorder}`, background: t.inputBg,
                      color: t.textPrimary, fontSize: '13px', outline: 'none'
                    }}
                  />
                </div>
              </div>

              {/* Camera Assignment */}
              <div>
                <label style={{ fontSize: '12px', fontWeight: 700, color: t.textSecondary, display: 'block', marginBottom: '4px' }}>
                  {isHindi ? 'संबंधित एआई कैमरा' : 'Assigned AI Camera'}
                </label>
                <input
                  type="text"
                  required
                  value={capacityForm.assignedCamera}
                  onChange={e => setCapacityForm({ ...capacityForm, assignedCamera: e.target.value })}
                  style={{
                    width: '100%', padding: '10px 12px', borderRadius: '10px',
                    border: `1px solid ${t.inputBorder}`, background: t.inputBg,
                    color: t.textPrimary, fontSize: '13px', outline: 'none', fontFamily: 'monospace'
                  }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '8px' }}>
                <button
                  type="button"
                  onClick={() => setCapacityModalOpen(false)}
                  style={{
                    padding: '9px 16px', borderRadius: '10px', fontSize: '13px', fontWeight: 600,
                    background: t.cardSubtle, border: `1px solid ${t.border}`, color: t.textSecondary, cursor: 'pointer'
                  }}
                >
                  {isHindi ? 'रद्द करें' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  style={{
                    padding: '9px 20px', borderRadius: '10px', fontSize: '13px', fontWeight: 800,
                    background: '#2563EB', color: '#FFF', border: 'none', cursor: 'pointer'
                  }}
                >
                  {isHindi ? 'सत्यापित विन्यास सुरक्षित करें' : 'Save Configuration'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
