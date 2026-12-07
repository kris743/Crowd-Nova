import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Users, Shield, MapPin, Phone, PlusCircle, X, CheckCircle } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { useTheme } from '../../contexts/ThemeContext'

// Seed volunteers
const SEED_VOLUNTEERS = [
  { id: 'VOL-001', name: 'Rahul Sharma', zone: 'Main Ghat', checkpoint: 'Gate 1', shift: 'Morning', phone: '9876543210', status: 'On Duty' },
  { id: 'VOL-002', name: 'Priya Patel', zone: 'Zone A', checkpoint: 'Gate 3', shift: 'Morning', phone: '9876543211', status: 'On Duty' },
  { id: 'VOL-003', name: 'Amit Kumar', zone: 'Zone B', checkpoint: 'Gate 5', shift: 'Evening', phone: '9876543212', status: 'Available' },
  { id: 'VOL-004', name: 'Sneha Verma', zone: 'Food Court', checkpoint: 'FC-01', shift: 'Evening', phone: '9876543213', status: 'Off Duty' },
  { id: 'VOL-005', name: 'Deepak Singh', zone: 'Parking', checkpoint: 'P-Gate', shift: 'Night', phone: '9876543214', status: 'Available' },
  { id: 'VOL-006', name: 'Meera Joshi', zone: 'Zone C', checkpoint: 'Gate 7', shift: 'Morning', phone: '9876543215', status: 'On Duty' },
]

export default function AdminVolunteers() {
  const { tokens: t, isLight } = useTheme()
  const [volunteers, setVolunteers] = useState(SEED_VOLUNTEERS)
  const [showAdd, setShowAdd] = useState(false)
  const [form, setForm] = useState({ name: '', zone: 'Main Ghat', checkpoint: '', shift: 'Morning', phone: '', status: 'Available' })
  const [saved, setSaved] = useState(false)
  const [scanStats, setScanStats] = useState({})

  useEffect(() => {
    supabase.from('scan_logs').select('checkpoint').then(({ data }) => {
      const counts = {}
      ;(data || []).forEach(s => { counts[s.checkpoint] = (counts[s.checkpoint] || 0) + 1 })
      setScanStats(counts)
    })
  }, [])

  const addVolunteer = (e) => {
    e.preventDefault()
    const newVol = { ...form, id: `VOL-${String(volunteers.length + 1).padStart(3, '0')}` }
    setVolunteers(prev => [newVol, ...prev])
    setShowAdd(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 3000)
    setForm({ name: '', zone: 'Main Ghat', checkpoint: '', shift: 'Morning', phone: '', status: 'Available' })
  }

  const removeVolunteer = (id) => setVolunteers(prev => prev.filter(v => v.id !== id))

  const statSummary = [
    { label: 'Total Volunteers', val: volunteers.length, color: '#3B82F6' },
    { label: 'On Duty', val: volunteers.filter(v => v.status === 'On Duty').length, color: '#10B981' },
    { label: 'Available', val: volunteers.filter(v => v.status === 'Available').length, color: '#06B6D4' },
    { label: 'Off Duty', val: volunteers.filter(v => v.status === 'Off Duty').length, color: '#94A3B8' },
  ]

  return (
    <div style={{ maxWidth: '1500px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 900, color: t.textPrimary, margin: 0, letterSpacing: '-0.02em' }}>
            Volunteer Deployment & Shift Roster
          </h1>
          <p style={{ color: t.textSecondary, fontSize: '13px', margin: '4px 0 0' }}>
            Manage on-ground field personnel assignments, gates, and duty status
          </p>
        </div>
        <button
          onClick={() => setShowAdd(true)}
          style={{
            display: 'flex', alignItems: 'center', gap: '8px',
            padding: '9px 18px', borderRadius: '12px',
            background: 'linear-gradient(135deg, #F97316 0%, #EA580C 100%)',
            color: '#FFFFFF', fontWeight: 700, fontSize: '13px',
            border: 'none', cursor: 'pointer',
            boxShadow: '0 4px 14px rgba(249,115,22,0.25)',
            transition: 'all 0.15s ease'
          }}
        >
          <PlusCircle size={16} /> Add Volunteer
        </button>
      </div>

      {saved && (
        <div style={{
          background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.3)',
          borderRadius: '14px', padding: '12px 16px', display: 'flex', alignItems: 'center', gap: '8px',
          color: '#10B981', fontSize: '13px', fontWeight: 700
        }}>
          <CheckCircle size={16} /> Volunteer assigned successfully!
        </div>
      )}

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
        {statSummary.map(s => (
          <div
            key={s.label}
            style={{
              background: t.card, border: `1px solid ${t.border}`,
              borderRadius: '16px', padding: '18px 20px', textAlign: 'center',
              boxShadow: t.shadow
            }}
          >
            <div style={{ fontSize: '32px', fontWeight: 900, fontFamily: 'monospace', color: s.color }}>{s.val}</div>
            <div style={{ fontSize: '12px', fontWeight: 700, color: t.textSecondary, marginTop: '4px' }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Volunteer Table */}
      <div style={{
        background: t.card,
        border: `1px solid ${t.border}`,
        borderRadius: '20px',
        overflow: 'hidden',
        boxShadow: t.shadow
      }}>
        <div style={{ padding: '18px 24px', borderBottom: `1px solid ${t.border}` }}>
          <div style={{ fontSize: '15px', fontWeight: 800, color: t.textPrimary }}>All Deployed Volunteers</div>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ background: t.tableHeaderBg, borderBottom: `1px solid ${t.border}` }}>
                {['ID', 'Name', 'Assigned Zone', 'Checkpoint Gate', 'Shift Slot', 'Phone Number', 'Duty Status', 'Actions'].map(h => (
                  <th key={h} style={{
                    padding: '14px 16px', fontSize: '11px', color: t.textSecondary,
                    fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.04em'
                  }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody style={{ fontSize: '13px' }}>
              {volunteers.map((v, i) => (
                <motion.tr
                  key={v.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: i * 0.02 }}
                  style={{ borderBottom: `1px solid ${t.borderSoft}`, transition: 'background 0.15s ease' }}
                  onMouseEnter={(e) => e.currentTarget.style.background = t.tableRowHover}
                  onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                >
                  <td style={{ padding: '14px 16px', fontSize: '12px', fontFamily: 'monospace', fontWeight: 800, color: '#F97316' }}>{v.id}</td>
                  <td style={{ padding: '14px 16px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div style={{
                        width: '32px', height: '32px', borderRadius: '50%',
                        background: 'rgba(249,115,22,0.12)', border: '1px solid rgba(249,115,22,0.25)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        color: '#EA580C', fontSize: '12px', fontWeight: 800
                      }}>
                        {v.name.charAt(0)}
                      </div>
                      <span style={{ fontWeight: 700, color: t.textPrimary }}>{v.name}</span>
                    </div>
                  </td>
                  <td style={{ padding: '14px 16px', color: t.textPrimary, fontWeight: 600 }}>{v.zone}</td>
                  <td style={{ padding: '14px 16px', color: t.textSecondary }}>{v.checkpoint}</td>
                  <td style={{ padding: '14px 16px', color: t.textSecondary }}>{v.shift}</td>
                  <td style={{ padding: '14px 16px', color: t.textSecondary, fontFamily: 'monospace' }}>{v.phone}</td>
                  <td style={{ padding: '14px 16px' }}>
                    <span style={{
                      fontSize: '11px', fontWeight: 800, padding: '4px 10px', borderRadius: '999px',
                      color: v.status === 'On Duty' ? '#10B981' : v.status === 'Available' ? '#06B6D4' : t.textMuted,
                      background: v.status === 'On Duty' ? 'rgba(16,185,129,0.1)' : v.status === 'Available' ? 'rgba(6,182,212,0.1)' : t.cardSubtle,
                      border: v.status === 'On Duty' ? '1px solid rgba(16,185,129,0.25)' : v.status === 'Available' ? '1px solid rgba(6,182,212,0.25)' : `1px solid ${t.border}`
                    }}>
                      {v.status}
                    </span>
                  </td>
                  <td style={{ padding: '14px 16px' }}>
                    <button
                      onClick={() => removeVolunteer(v.id)}
                      style={{ background: 'transparent', border: 'none', color: t.textMuted, cursor: 'pointer', padding: '4px' }}
                      title="Remove volunteer"
                    >
                      <X size={15} />
                    </button>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Volunteer Modal */}
      {showAdd && (
        <div
          style={{
            position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.65)',
            zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center',
            padding: '16px', backdropFilter: 'blur(4px)'
          }}
          onClick={() => setShowAdd(false)}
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
              <h3 style={{ fontSize: '18px', fontWeight: 800, color: t.textPrimary, margin: 0 }}>Register New Volunteer</h3>
              <button
                onClick={() => setShowAdd(false)}
                style={{ background: 'transparent', border: 'none', color: t.textMuted, cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={addVolunteer} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ fontSize: '12px', fontWeight: 700, color: t.textSecondary, display: 'block', marginBottom: '6px' }}>Full Name *</label>
                <input
                  required
                  placeholder="e.g. Vikas Upadhyay"
                  value={form.name}
                  onChange={e => setForm({ ...form, name: e.target.value })}
                  style={{
                    width: '100%', background: t.inputBg, border: `1px solid ${t.inputBorder}`,
                    borderRadius: '12px', padding: '10px 14px', fontSize: '13px', color: t.textPrimary, outline: 'none'
                  }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ fontSize: '12px', fontWeight: 700, color: t.textSecondary, display: 'block', marginBottom: '6px' }}>Zone</label>
                  <select
                    value={form.zone}
                    onChange={e => setForm({ ...form, zone: e.target.value })}
                    style={{
                      width: '100%', background: t.inputBg, border: `1px solid ${t.inputBorder}`,
                      borderRadius: '12px', padding: '10px 14px', fontSize: '13px', color: t.textPrimary, outline: 'none'
                    }}
                  >
                    {['Main Ghat', 'Zone A', 'Zone B', 'Zone C', 'Food Court', 'Parking'].map(z => <option key={z}>{z}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: '12px', fontWeight: 700, color: t.textSecondary, display: 'block', marginBottom: '6px' }}>Checkpoint</label>
                  <input
                    placeholder="e.g. Gate 1"
                    value={form.checkpoint}
                    onChange={e => setForm({ ...form, checkpoint: e.target.value })}
                    style={{
                      width: '100%', background: t.inputBg, border: `1px solid ${t.inputBorder}`,
                      borderRadius: '12px', padding: '10px 14px', fontSize: '13px', color: t.textPrimary, outline: 'none'
                    }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ fontSize: '12px', fontWeight: 700, color: t.textSecondary, display: 'block', marginBottom: '6px' }}>Shift Slot</label>
                  <select
                    value={form.shift}
                    onChange={e => setForm({ ...form, shift: e.target.value })}
                    style={{
                      width: '100%', background: t.inputBg, border: `1px solid ${t.inputBorder}`,
                      borderRadius: '12px', padding: '10px 14px', fontSize: '13px', color: t.textPrimary, outline: 'none'
                    }}
                  >
                    {['Morning', 'Evening', 'Night'].map(s => <option key={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: '12px', fontWeight: 700, color: t.textSecondary, display: 'block', marginBottom: '6px' }}>Phone</label>
                  <input
                    placeholder="10-digit mobile"
                    value={form.phone}
                    onChange={e => setForm({ ...form, phone: e.target.value })}
                    style={{
                      width: '100%', background: t.inputBg, border: `1px solid ${t.inputBorder}`,
                      borderRadius: '12px', padding: '10px 14px', fontSize: '13px', color: t.textPrimary, outline: 'none'
                    }}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
                <button
                  type="button"
                  onClick={() => setShowAdd(false)}
                  style={{ padding: '8px 16px', borderRadius: '12px', background: 'transparent', border: 'none', color: t.textSecondary, cursor: 'pointer', fontSize: '13px', fontWeight: 700 }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{
                    padding: '9px 20px', borderRadius: '12px', background: 'linear-gradient(135deg, #F97316 0%, #EA580C 100%)',
                    color: '#FFFFFF', border: 'none', cursor: 'pointer', fontSize: '13px', fontWeight: 800,
                    boxShadow: '0 4px 14px rgba(249,115,22,0.25)'
                  }}
                >
                  Save Volunteer
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  )
}
