import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { MapPin, Users, Settings, PlusCircle, X, CheckCircle, AlertTriangle } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { useTheme } from '../../contexts/ThemeContext'

const DEFAULT_ZONES = [
  { id: 'main_ghat', name: 'Main Ghat', capacity: 500, threshold: 80, checkpoints: ['Gate 1', 'Gate 2'], description: 'Primary bathing ghats area' },
  { id: 'zone_a', name: 'Zone A', capacity: 300, threshold: 75, checkpoints: ['Gate 3'], description: 'North residential zone' },
  { id: 'zone_b', name: 'Zone B', capacity: 300, threshold: 75, checkpoints: ['Gate 5', 'Gate 6'], description: 'South visitor zone' },
  { id: 'zone_c', name: 'Zone C', capacity: 400, threshold: 80, checkpoints: ['Gate 7'], description: 'Central transit zone' },
  { id: 'parking', name: 'Parking Area', capacity: 200, threshold: 90, checkpoints: ['P-Gate'], description: 'Vehicle parking zone' },
  { id: 'food_court', name: 'Food Court', capacity: 150, threshold: 85, checkpoints: ['FC-01'], description: 'Dining and refreshments' },
]

export default function AdminZones() {
  const { tokens: t, isLight } = useTheme()
  const [zones, setZones] = useState(DEFAULT_ZONES)
  const [liveData, setLiveData] = useState({})
  const [editZone, setEditZone] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    supabase.from('crowd_counts').select('*').order('recorded_at', { ascending: false }).limit(50)
      .then(({ data }) => {
        const map = {}
        ;(data || []).forEach(c => { if (!map[c.zone]) map[c.zone] = c })
        setLiveData(map)
        setLoading(false)
      })
  }, [])

  const saveEdit = () => {
    setZones(prev => prev.map(z => z.id === editZone.id ? editZone : z))
    setEditZone(null)
    setSaved(true)
    setTimeout(() => setSaved(false), 3000)
  }

  const getStatus = (zone) => {
    const live = Object.values(liveData).find(d => d.zone?.toLowerCase() === zone.name.toLowerCase())
    if (!live) return { count: 0, pct: 0, status: 'Unknown', color: '#94a3b8' }
    const pct = Math.round((live.count / zone.capacity) * 100)
    const color = pct >= 90 ? '#ef4444' : pct >= zone.threshold ? '#eab308' : '#22c55e'
    const status = pct >= 90 ? 'Critical' : pct >= zone.threshold ? 'Warning' : 'Normal'
    return { count: live.count, pct, status, color }
  }

  return (
    <div style={{ maxWidth: '1500px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 900, color: t.textPrimary, margin: 0, letterSpacing: '-0.02em' }}>
            Zone Management & Capacity Limits
          </h1>
          <p style={{ color: t.textSecondary, fontSize: '13px', margin: '4px 0 0' }}>
            Configure sector thresholds, max capacities, and gate checkpoint associations
          </p>
        </div>
      </div>

      {saved && (
        <div style={{
          background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.3)',
          borderRadius: '14px', padding: '12px 16px', display: 'flex', alignItems: 'center', gap: '8px',
          color: '#10B981', fontSize: '13px', fontWeight: 700
        }}>
          <CheckCircle size={16} /> Zone configuration updated successfully
        </div>
      )}

      {/* Zone Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '20px' }}>
        {zones.map((zone, i) => {
          const { count, pct, status, color } = getStatus(zone)
          return (
            <motion.div
              key={zone.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              style={{
                background: t.card,
                border: `1px solid ${t.border}`,
                borderRadius: '20px',
                padding: '22px',
                boxShadow: t.shadow,
                transition: 'all 0.2s ease'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '14px' }}>
                <div>
                  <h3 style={{ fontSize: '16px', fontWeight: 800, color: t.textPrimary, margin: 0 }}>{zone.name}</h3>
                  <p style={{ fontSize: '12px', color: t.textSecondary, margin: '3px 0 0' }}>{zone.description}</p>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span style={{
                    fontSize: '11px', fontWeight: 800, padding: '3px 8px', borderRadius: '999px',
                    background: `${color}18`, color: color, border: `1px solid ${color}35`
                  }}>
                    {loading ? '...' : status}
                  </span>
                  <button
                    onClick={() => setEditZone({ ...zone })}
                    style={{ background: 'transparent', border: 'none', color: t.textMuted, cursor: 'pointer', padding: '4px' }}
                  >
                    <Settings size={15} />
                  </button>
                </div>
              </div>

              {/* Capacity bar */}
              <div style={{ marginBottom: '12px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '6px' }}>
                  <span style={{ color: t.textSecondary }}>Live Crowd Level</span>
                  <span style={{ color, fontWeight: 800, fontFamily: 'monospace' }}>{count} / {zone.capacity} ({pct}%)</span>
                </div>
                <div style={{ height: '8px', borderRadius: '999px', background: isLight ? '#E2E8F0' : 'rgba(255,255,255,0.08)', overflow: 'hidden' }}>
                  <div style={{ height: '100%', borderRadius: '999px', transition: 'width 0.5s ease', width: `${Math.min(pct, 100)}%`, background: color }} />
                </div>
              </div>

              {/* Threshold bar */}
              <div style={{ marginBottom: '14px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '6px' }}>
                  <span style={{ color: t.textSecondary }}>Alert Threshold</span>
                  <span style={{ color: t.textPrimary, fontWeight: 700, fontFamily: 'monospace' }}>{zone.threshold}%</span>
                </div>
                <div style={{ height: '6px', borderRadius: '999px', background: isLight ? '#E2E8F0' : 'rgba(255,255,255,0.08)', overflow: 'hidden' }}>
                  <div style={{ height: '100%', borderRadius: '999px', background: '#F59E0B', width: `${zone.threshold}%` }} />
                </div>
              </div>

              {/* Checkpoints */}
              <div>
                <div style={{ fontSize: '11px', color: t.textSecondary, fontWeight: 700, textTransform: 'uppercase', marginBottom: '6px' }}>Checkpoints</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {zone.checkpoints.map(cp => (
                    <span
                      key={cp}
                      style={{
                        fontSize: '11px', background: t.cardSubtle, color: t.textPrimary,
                        padding: '3px 8px', borderRadius: '8px', border: `1px solid ${t.borderSoft}`,
                        fontFamily: 'monospace', fontWeight: 600
                      }}
                    >
                      {cp}
                    </span>
                  ))}
                </div>
              </div>

              {pct >= zone.threshold && (
                <div style={{ marginTop: '14px', paddingTop: '10px', borderTop: `1px solid ${t.borderSoft}`, display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 700, color }}>
                  <AlertTriangle size={13} />
                  {pct >= 90 ? 'CRITICAL – Sector congestion response required' : 'WARNING – Approaching capacity limit'}
                </div>
              )}
            </motion.div>
          )
        })}
      </div>

      {/* Edit Modal */}
      {editZone && (
        <div
          style={{
            position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.65)',
            zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center',
            padding: '16px', backdropFilter: 'blur(4px)'
          }}
          onClick={() => setEditZone(null)}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            onClick={e => e.stopPropagation()}
            style={{
              background: t.card,
              border: `1px solid ${t.border}`,
              borderRadius: '24px',
              padding: '28px',
              width: '100%',
              maxWidth: '440px',
              boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h3 style={{ fontSize: '18px', fontWeight: 800, color: t.textPrimary, margin: 0 }}>Configure {editZone.name}</h3>
              <button
                onClick={() => setEditZone(null)}
                style={{ background: 'transparent', border: 'none', color: t.textMuted, cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ fontSize: '12px', fontWeight: 700, color: t.textSecondary, display: 'block', marginBottom: '6px' }}>Max Capacity</label>
                <input
                  type="number"
                  value={editZone.capacity}
                  onChange={e => setEditZone(prev => ({ ...prev, capacity: parseInt(e.target.value) || 0 }))}
                  style={{
                    width: '100%', background: t.inputBg, border: `1px solid ${t.inputBorder}`,
                    borderRadius: '12px', padding: '10px 14px', fontSize: '13px', color: t.textPrimary, outline: 'none'
                  }}
                />
              </div>

              <div>
                <label style={{ fontSize: '12px', fontWeight: 700, color: t.textSecondary, display: 'block', marginBottom: '6px' }}>Alert Threshold (%)</label>
                <input
                  type="number"
                  min="50"
                  max="100"
                  value={editZone.threshold}
                  onChange={e => setEditZone(prev => ({ ...prev, threshold: parseInt(e.target.value) || 0 }))}
                  style={{
                    width: '100%', background: t.inputBg, border: `1px solid ${t.inputBorder}`,
                    borderRadius: '12px', padding: '10px 14px', fontSize: '13px', color: t.textPrimary, outline: 'none'
                  }}
                />
              </div>

              <div>
                <label style={{ fontSize: '12px', fontWeight: 700, color: t.textSecondary, display: 'block', marginBottom: '6px' }}>Description</label>
                <input
                  type="text"
                  value={editZone.description}
                  onChange={e => setEditZone(prev => ({ ...prev, description: e.target.value }))}
                  style={{
                    width: '100%', background: t.inputBg, border: `1px solid ${t.inputBorder}`,
                    borderRadius: '12px', padding: '10px 14px', fontSize: '13px', color: t.textPrimary, outline: 'none'
                  }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
                <button
                  type="button"
                  onClick={() => setEditZone(null)}
                  style={{ padding: '8px 16px', borderRadius: '12px', background: 'transparent', border: 'none', color: t.textSecondary, cursor: 'pointer', fontSize: '13px', fontWeight: 700 }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={saveEdit}
                  style={{
                    padding: '9px 20px', borderRadius: '12px', background: 'linear-gradient(135deg, #F97316 0%, #EA580C 100%)',
                    color: '#FFFFFF', border: 'none', cursor: 'pointer', fontSize: '13px', fontWeight: 800,
                    boxShadow: '0 4px 14px rgba(249,115,22,0.25)'
                  }}
                >
                  Save Changes
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  )
}
