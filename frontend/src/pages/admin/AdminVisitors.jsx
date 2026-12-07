import { useState, useEffect, useCallback } from 'react'
import { motion } from 'framer-motion'
import { Users, Search, Download, RefreshCw, Eye, LogOut, LogIn, X } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { useTheme } from '../../contexts/ThemeContext'
import toast from 'react-hot-toast'

export default function AdminVisitors() {
  const { tokens: t, isLight } = useTheme()
  const [visitors, setVisitors] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [total, setTotal] = useState(0)
  const [selected, setSelected] = useState(null)
  const [actionLoading, setActionLoading] = useState(false)

  const fetchVisitors = useCallback(async () => {
    setLoading(true)
    let q = supabase.from('visitors').select('*', { count: 'exact' }).eq('is_active', true).order('registered_at', { ascending: false }).limit(100)
    if (search.trim()) {
      q = supabase.from('visitors').select('*', { count: 'exact' }).eq('is_active', true)
        .or(`full_name.ilike.%${search}%,visitor_id.ilike.%${search}%,phone.ilike.%${search}%,city.ilike.%${search}%,family_id.ilike.%${search}%,aadhaar_number.ilike.%${search}%`)
        .order('registered_at', { ascending: false }).limit(100)
    }
    const { data, count } = await q
    setVisitors(data || [])
    setTotal(count || 0)
    setLoading(false)
  }, [search])

  useEffect(() => { fetchVisitors() }, [fetchVisitors])

  // Direct 1-Click Check-Out or Check-In
  const handleToggleCheckOut = async (visitor, e) => {
    if (e) e.stopPropagation()
    setActionLoading(true)
    try {
      const isCurrentlyInside = visitor.status === 'INSIDE'
      const nextStatus = isCurrentlyInside ? 'CHECKED_OUT' : 'INSIDE'
      const scanType = isCurrentlyInside ? 'EXIT' : 'ENTRY'

      // 1. Update visitor status
      const { error: vErr } = await supabase.from('visitors').update({ status: nextStatus }).eq('visitor_id', visitor.visitor_id)
      if (vErr) throw vErr

      // 2. Add scan log
      await supabase.from('scan_logs').insert([{
        visitor_id: visitor.visitor_id,
        scan_type: scanType,
        checkpoint: 'Admin Command Center',
        operator_note: `Manual ${scanType === 'EXIT' ? 'Checkout' : 'Check-In'} by Administrator`
      }])

      toast.success(isCurrentlyInside ? `🔴 ${visitor.full_name} marked as CHECKED OUT` : `🟢 ${visitor.full_name} marked as CHECKED IN`)
      if (selected && selected.visitor_id === visitor.visitor_id) {
        setSelected(prev => ({ ...prev, status: nextStatus }))
      }
      fetchVisitors()
    } catch (err) {
      toast.error('Action failed: ' + err.message)
    } finally {
      setActionLoading(false)
    }
  }

  const exportCSV = () => {
    const header = 'Visitor ID,Name,Age,Gender,Phone,Aadhaar,Status,City,State,Family ID,Emergency Contact,Registered At\n'
    const rows = visitors.map(v => [v.visitor_id, v.full_name, v.age, v.gender, v.phone, v.aadhaar_number || '', v.status || 'REGISTERED', v.city, v.state, v.family_id, v.emergency_contact, v.registered_at].join(',')).join('\n')
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([header + rows])); a.download = 'visitors.csv'; a.click()
  }

  return (
    <div style={{ maxWidth: '1500px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 900, color: t.textPrimary, margin: 0, letterSpacing: '-0.02em' }}>
            Visitor Directory & KYC Verification
          </h1>
          <p style={{ color: t.textSecondary, fontSize: '13px', margin: '4px 0 0' }}>
            Real-time biometric & Aadhaar-verified pilgrim registry synchronized with Supabase
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button
            onClick={fetchVisitors}
            style={{
              padding: '8px 12px', borderRadius: '12px',
              background: t.card, border: `1px solid ${t.border}`,
              color: t.textSecondary, cursor: 'pointer', transition: 'all 0.15s ease'
            }}
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          </button>
          <button
            onClick={exportCSV}
            style={{
              display: 'flex', alignItems: 'center', gap: '8px',
              padding: '8px 16px', borderRadius: '12px',
              background: t.card, border: `1px solid ${t.border}`,
              color: t.textPrimary, fontWeight: 700, fontSize: '13px',
              cursor: 'pointer', transition: 'all 0.15s ease'
            }}
          >
            <Download size={15} /> Export CSV
          </button>
        </div>
      </div>

      {/* Stats Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
        <div style={{
          background: t.card, border: `1px solid ${t.border}`, borderLeft: '4px solid #3B82F6',
          borderRadius: '16px', padding: '18px 20px', boxShadow: t.shadow
        }}>
          <div style={{ fontSize: '11px', fontWeight: 800, color: t.textSecondary, textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '6px' }}>
            Total Registered
          </div>
          <div style={{ fontSize: '28px', fontWeight: 900, fontFamily: 'monospace', color: '#3B82F6' }}>
            {loading ? '—' : total.toLocaleString()}
          </div>
        </div>

        <div style={{
          background: t.card, border: `1px solid ${t.border}`, borderLeft: '4px solid #10B981',
          borderRadius: '16px', padding: '18px 20px', boxShadow: t.shadow
        }}>
          <div style={{ fontSize: '11px', fontWeight: 800, color: t.textSecondary, textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '6px' }}>
            Loaded in View
          </div>
          <div style={{ fontSize: '28px', fontWeight: 900, fontFamily: 'monospace', color: '#10B981' }}>
            {visitors.length}
          </div>
        </div>

        <div style={{
          background: t.card, border: `1px solid ${t.border}`, borderLeft: '4px solid #F97316',
          borderRadius: '16px', padding: '18px 20px', boxShadow: t.shadow
        }}>
          <div style={{ fontSize: '11px', fontWeight: 800, color: t.textSecondary, textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '6px' }}>
            Unique Family Units
          </div>
          <div style={{ fontSize: '28px', fontWeight: 900, fontFamily: 'monospace', color: '#F97316' }}>
            {new Set(visitors.map(v => v.family_id).filter(Boolean)).size}
          </div>
        </div>
      </div>

      {/* Search Input Bar */}
      <div>
        <div style={{ position: 'relative' }}>
          <Search size={16} style={{ position: 'absolute', left: '16px', top: '15px', color: t.textMuted }} />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{
              width: '100%',
              background: t.inputBg,
              border: `1px solid ${t.inputBorder}`,
              borderRadius: '14px',
              padding: '12px 40px 12px 44px',
              fontSize: '13px',
              color: t.textPrimary,
              outline: 'none',
              boxShadow: isLight ? '0 1px 2px rgba(0,0,0,0.03)' : 'none',
              transition: 'all 0.15s ease'
            }}
            placeholder="Search by pilgrim name, pass ID, phone number, city, or Aadhaar..."
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              style={{ position: 'absolute', right: '16px', top: '14px', background: 'transparent', border: 'none', color: t.textMuted, cursor: 'pointer' }}
            >
              <X size={16} />
            </button>
          )}
        </div>
      </div>

      {/* Visitor Table Card */}
      <div style={{
        background: t.card,
        border: `1px solid ${t.border}`,
        borderRadius: '20px',
        overflow: 'hidden',
        boxShadow: t.shadow
      }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ background: t.tableHeaderBg, borderBottom: `1px solid ${t.border}` }}>
                {['Visitor ID', 'Name & Demographics', 'Status', 'Phone', 'Aadhaar (e-KYC)', 'City', 'Family Unit', 'Registered At', 'Quick Actions'].map(h => (
                  <th key={h} style={{
                    padding: '14px 16px',
                    fontSize: '11px',
                    color: t.textSecondary,
                    fontWeight: 800,
                    textTransform: 'uppercase',
                    letterSpacing: '0.04em'
                  }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody style={{ fontSize: '13px' }}>
              {loading ? (
                <tr>
                  <td colSpan={9} style={{ textAlign: 'center', padding: '60px 20px', color: t.textMuted }}>
                    Loading verified visitor credentials...
                  </td>
                </tr>
              ) : visitors.length === 0 ? (
                <tr>
                  <td colSpan={9} style={{ textAlign: 'center', padding: '60px 20px', color: t.textMuted }}>
                    {search ? 'No registered visitors match your search criteria.' : 'No visitors registered in the database yet.'}
                  </td>
                </tr>
              ) : visitors.map((v, i) => (
                <motion.tr
                  key={v.id || v.visitor_id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: i * 0.015 }}
                  onClick={() => setSelected(v)}
                  style={{
                    borderBottom: `1px solid ${t.borderSoft}`,
                    cursor: 'pointer',
                    transition: 'background 0.15s ease'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.background = t.tableRowHover}
                  onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                >
                  <td style={{ padding: '14px 16px', fontSize: '12px', fontFamily: 'monospace', fontWeight: 800, color: '#F97316' }}>
                    {v.visitor_id}
                  </td>
                  <td style={{ padding: '14px 16px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div style={{
                        width: '32px', height: '32px', borderRadius: '50%',
                        background: 'rgba(249,115,22,0.12)', border: '1px solid rgba(249,115,22,0.25)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        color: '#EA580C', fontSize: '12px', fontWeight: 800, flexShrink: 0
                      }}>
                        {v.full_name?.charAt(0)?.toUpperCase()}
                      </div>
                      <div>
                        <div style={{ fontWeight: 700, color: t.textPrimary }}>{v.full_name}</div>
                        <div style={{ fontSize: '11px', color: t.textMuted }}>
                          {v.age ? `${v.age} yrs` : ''} {v.gender ? `· ${v.gender}` : ''}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td style={{ padding: '14px 16px' }}>
                    {v.status === 'INSIDE' ? (
                      <span style={{
                        display: 'inline-flex', alignItems: 'center', gap: '6px',
                        padding: '4px 10px', borderRadius: '999px',
                        fontSize: '11px', fontWeight: 800,
                        background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.3)',
                        color: '#10B981'
                      }}>
                        <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#10B981' }} />
                        Inside Mela
                      </span>
                    ) : v.status === 'CHECKED_OUT' ? (
                      <span style={{
                        display: 'inline-flex', alignItems: 'center', gap: '6px',
                        padding: '4px 10px', borderRadius: '999px',
                        fontSize: '11px', fontWeight: 800,
                        background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)',
                        color: '#EF4444'
                      }}>
                        <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#EF4444' }} />
                        Checked Out
                      </span>
                    ) : (
                      <span style={{
                        display: 'inline-flex', alignItems: 'center', gap: '6px',
                        padding: '4px 10px', borderRadius: '999px',
                        fontSize: '11px', fontWeight: 800,
                        background: 'rgba(56,189,248,0.1)', border: '1px solid rgba(56,189,248,0.3)',
                        color: isLight ? '#0284C7' : '#38BDF8'
                      }}>
                        <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#38BDF8' }} />
                        Pass Active
                      </span>
                    )}
                  </td>
                  <td style={{ padding: '14px 16px', fontSize: '12px', fontFamily: 'monospace', color: t.textSecondary }}>
                    {v.phone || '—'}
                  </td>
                  <td style={{ padding: '14px 16px', fontSize: '12px', fontFamily: 'monospace' }}>
                    {v.aadhaar_number ? (
                      <span style={{
                        display: 'inline-flex', alignItems: 'center', gap: '5px',
                        padding: '3px 8px', borderRadius: '999px',
                        background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.25)',
                        color: '#10B981', fontSize: '11px', fontWeight: 700
                      }}>
                        <span style={{ width: '5px', height: '5px', borderRadius: '50%', background: '#10B981' }} />
                        •••• {v.aadhaar_number.slice(-4)}
                      </span>
                    ) : (
                      <span style={{ color: t.textMuted }}>—</span>
                    )}
                  </td>
                  <td style={{ padding: '14px 16px', color: t.textSecondary }}>{v.city || '—'}</td>
                  <td style={{ padding: '14px 16px', fontSize: '12px', fontFamily: 'monospace', color: t.textMuted }}>
                    {v.family_id || '—'}
                  </td>
                  <td style={{ padding: '14px 16px', fontSize: '11px', color: t.textMuted }}>
                    {v.registered_at ? new Date(v.registered_at).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—'}
                  </td>
                  <td style={{ padding: '14px 16px' }} onClick={e => e.stopPropagation()}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <button
                        onClick={(e) => handleToggleCheckOut(v, e)}
                        disabled={actionLoading}
                        title={v.status === 'INSIDE' ? 'Click to Check Out' : 'Click to Check In'}
                        style={{
                          display: 'inline-flex', alignItems: 'center', gap: '5px',
                          padding: '5px 12px', borderRadius: '8px', fontSize: '11px', fontWeight: 800,
                          cursor: 'pointer', border: 'none', transition: 'all 0.15s ease',
                          background: v.status === 'INSIDE' ? 'rgba(239,68,68,0.12)' : 'rgba(16,185,129,0.12)',
                          color: v.status === 'INSIDE' ? '#EF4444' : '#10B981',
                          border: v.status === 'INSIDE' ? '1px solid rgba(239,68,68,0.3)' : '1px solid rgba(16,185,129,0.3)'
                        }}
                      >
                        {v.status === 'INSIDE' ? <LogOut size={12} /> : <LogIn size={12} />}
                        {v.status === 'INSIDE' ? 'Check Out' : 'Check In'}
                      </button>
                      <button
                        onClick={() => setSelected(v)}
                        style={{
                          background: 'transparent', border: 'none',
                          color: t.textMuted, cursor: 'pointer', padding: '4px',
                          display: 'flex', alignItems: 'center', justifyContent: 'center'
                        }}
                      >
                        <Eye size={15} />
                      </button>
                    </div>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detail Modal */}
      {selected && (
        <div
          style={{
            position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.65)',
            zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center',
            padding: '16px', backdropFilter: 'blur(4px)'
          }}
          onClick={() => setSelected(null)}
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
              maxWidth: '520px',
              boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)',
              maxHeight: '90vh',
              overflowY: 'auto'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h3 style={{ fontSize: '18px', fontWeight: 800, color: t.textPrimary, margin: 0 }}>Pilgrim Pass Dossier</h3>
              <button
                onClick={() => setSelected(null)}
                style={{ background: 'transparent', border: 'none', color: t.textMuted, cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '20px' }}>
              <div style={{
                width: '56px', height: '56px', borderRadius: '18px',
                background: 'rgba(249,115,22,0.12)', border: '1px solid rgba(249,115,22,0.25)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: '#EA580C', fontSize: '22px', fontWeight: 900
              }}>
                {selected.full_name?.charAt(0)?.toUpperCase()}
              </div>
              <div>
                <div style={{ fontSize: '18px', fontWeight: 800, color: t.textPrimary }}>{selected.full_name}</div>
                <div style={{ fontSize: '13px', color: '#F97316', fontFamily: 'monospace', fontWeight: 700 }}>{selected.visitor_id}</div>
              </div>
            </div>

            {selected.qr_code_data && (
              <div style={{ textAlign: 'center', marginBottom: '20px' }}>
                <img
                  src={selected.qr_code_data}
                  alt="QR"
                  style={{
                    width: '130px', height: '130px', margin: '0 auto',
                    borderRadius: '16px', border: `1px solid ${t.border}`,
                    background: '#FFFFFF', padding: '6px'
                  }}
                />
              </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {[
                ['Aadhaar (e-KYC)', selected.aadhaar_number ? `${selected.aadhaar_number.replace(/(\d{4})(?=\d)/g, '$1 ')} (UIDAI Verified ✓)` : 'Not Linked'],
                ['Current Status', selected.status === 'INSIDE' ? '🟢 Inside Mela' : selected.status === 'CHECKED_OUT' ? '🔴 Checked Out' : '🎫 Pass Active'],
                ['Age & Gender', `${selected.age || '—'} yrs · ${selected.gender || '—'}`],
                ['Phone Number', selected.phone || '—'],
                ['Origin City & State', `${selected.city || '—'}, ${selected.state || '—'}`],
                ['Family Group ID', selected.family_id || 'Individual Pass'],
                ['Emergency Contact', selected.emergency_contact || 'None registered'],
                ['Registration Timestamp', selected.registered_at ? new Date(selected.registered_at).toLocaleString('en-IN') : '—'],
              ].map(([k, v]) => (
                <div key={k} style={{
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  fontSize: '13px', padding: '8px 0', borderBottom: `1px solid ${t.borderSoft}`
                }}>
                  <span style={{ color: t.textSecondary, fontWeight: 500 }}>{k}</span>
                  <span style={{ color: t.textPrimary, fontWeight: 700, textAlign: 'right', maxWidth: '65%' }}>{v}</span>
                </div>
              ))}
            </div>

            <div style={{ marginTop: '24px', paddingTop: '16px', borderTop: `1px solid ${t.border}` }}>
              <button
                onClick={(e) => handleToggleCheckOut(selected, e)}
                disabled={actionLoading}
                style={{
                  width: '100%', padding: '12px', borderRadius: '14px',
                  fontWeight: 800, fontSize: '13px', border: 'none', cursor: 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                  background: selected.status === 'INSIDE' ? '#EF4444' : '#10B981',
                  color: '#FFFFFF', boxShadow: '0 4px 14px rgba(0,0,0,0.15)',
                  transition: 'all 0.15s ease'
                }}
              >
                {selected.status === 'INSIDE' ? <LogOut size={16} /> : <LogIn size={16} />}
                {selected.status === 'INSIDE' ? 'Mark Visitor as Checked Out' : 'Mark Visitor as Checked In'}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  )
}
