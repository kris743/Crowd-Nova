import { useState, useEffect, useCallback } from 'react'
import { motion } from 'framer-motion'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, AreaChart, Area, CartesianGrid } from 'recharts'
import { supabase } from '../../lib/supabase'
import { useTheme } from '../../contexts/ThemeContext'
import { Download, RefreshCw, TrendingUp, Users, AlertTriangle, Scan } from 'lucide-react'

const PERIOD_LABELS = { today: 'Today', week: '7 Days', month: '30 Days' }

export default function AdminAnalytics() {
  const { tokens: t, isLight } = useTheme()
  const [period, setPeriod] = useState('today')
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({ visitors: 0, scans: 0, emergencies: 0, missing: 0 })
  const [hourly, setHourly] = useState([])
  const [zones, setZones] = useState([])
  const [emTypes, setEmTypes] = useState([])

  const fetchData = useCallback(async () => {
    setLoading(true)
    const now = new Date()
    let since = new Date()
    if (period === 'today') since.setHours(0,0,0,0)
    else if (period === 'week') since.setDate(now.getDate() - 7)
    else since.setDate(now.getDate() - 30)
    const sinceISO = since.toISOString()

    const [
      { count: visitors },
      { count: scans },
      { count: emergencies },
      { count: missing },
      { data: scanData },
      { data: zoneData },
      { data: emData },
    ] = await Promise.all([
      supabase.from('visitors').select('*', { count: 'exact', head: true }).gte('registered_at', sinceISO),
      supabase.from('scan_logs').select('*', { count: 'exact', head: true }).gte('scanned_at', sinceISO),
      supabase.from('emergencies').select('*', { count: 'exact', head: true }).gte('reported_at', sinceISO),
      supabase.from('missing_persons').select('*', { count: 'exact', head: true }).gte('reported_at', sinceISO),
      supabase.from('scan_logs').select('scanned_at, scan_type').gte('scanned_at', sinceISO).order('scanned_at'),
      supabase.from('crowd_counts').select('zone, count, capacity').gte('recorded_at', sinceISO),
      supabase.from('emergencies').select('emergency_type').gte('reported_at', sinceISO),
    ])

    setStats({
      visitors: visitors || 0,
      scans: scans || 0,
      emergencies: emergencies || 0,
      missing: missing || 0,
    })

    const hours = {}
    for (let h = 6; h <= 22; h++) hours[h] = { hour: `${h}:00`, entries: 0, exits: 0 }
    ;(scanData || []).forEach(s => {
      const h = new Date(s.scanned_at).getHours()
      if (hours[h]) {
        if (s.scan_type === 'ENTRY') hours[h].entries++
        else hours[h].exits++
      }
    })
    setHourly(Object.values(hours))

    const zMap = {}
    ;(zoneData || []).forEach(z => {
      if (!zMap[z.zone]) zMap[z.zone] = { total: 0, count: 0, capacity: z.capacity || 500 }
      zMap[z.zone].total += z.count
      zMap[z.zone].count++
    })
    setZones(Object.entries(zMap).map(([name, d]) => ({
      name,
      avg: Math.round(d.total / d.count),
      capacity: d.capacity,
    })))

    const eMap = {}
    ;(emData || []).forEach(e => {
      eMap[e.emergency_type] = (eMap[e.emergency_type] || 0) + 1
    })
    setEmTypes(Object.entries(eMap).map(([name, value]) => ({ name, value })))

    setLoading(false)
  }, [period])

  useEffect(() => { fetchData() }, [fetchData])

  const exportCSV = () => {
    const csv = [
      'Metric,Value',
      `Visitors Registered,${stats.visitors}`,
      `Total Scans,${stats.scans}`,
      `Emergencies,${stats.emergencies}`,
      `Missing Inquiries,${stats.missing}`,
    ].join('\n')
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv])); a.download = `analytics-${period}.csv`; a.click()
  }

  const COLORS = ['#F97316', '#3B82F6', '#10B981', '#8B5CF6', '#EF4444', '#F59E0B']

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload?.length) return (
      <div style={{
        background: isLight ? '#FFFFFF' : '#11131A',
        border: `1px solid ${t.border}`,
        borderRadius: '12px',
        padding: '10px 14px',
        fontSize: '12px',
        boxShadow: '0 10px 25px -5px rgba(0,0,0,0.15)'
      }}>
        <div style={{ color: t.textSecondary, marginBottom: '4px', fontWeight: 700 }}>{label}</div>
        {payload.map((p, i) => (
          <div key={i} style={{ color: p.color, fontWeight: 700 }}>{p.name}: {p.value}</div>
        ))}
      </div>
    )
    return null
  }

  return (
    <div style={{ maxWidth: '1500px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 900, color: t.textPrimary, margin: 0, letterSpacing: '-0.02em' }}>
            Analytics & Operations Intelligence
          </h1>
          <p style={{ color: t.textSecondary, fontSize: '13px', margin: '4px 0 0' }}>
            Comprehensive reporting of crowd metrics, hourly gate throughput, and incident distributions
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button
            onClick={fetchData}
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

      {/* Period Filter */}
      <div style={{
        display: 'flex', gap: '4px', background: t.cardSubtle,
        border: `1px solid ${t.border}`, padding: '4px', borderRadius: '14px', width: 'fit-content'
      }}>
        {Object.entries(PERIOD_LABELS).map(([k, v]) => (
          <button
            key={k}
            onClick={() => setPeriod(k)}
            style={{
              padding: '6px 16px', borderRadius: '10px', fontSize: '13px', fontWeight: 700,
              border: 'none', cursor: 'pointer', transition: 'all 0.15s ease',
              background: period === k ? '#F97316' : 'transparent',
              color: period === k ? '#FFFFFF' : t.textSecondary
            }}
          >
            {v}
          </button>
        ))}
      </div>

      {/* KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
        {[
          { label: 'Visitors Registered', val: stats.visitors, Icon: Users, color: '#3B82F6' },
          { label: 'Total Scans Recorded', val: stats.scans, Icon: Scan, color: '#10B981' },
          { label: 'Emergencies Reported', val: stats.emergencies, Icon: AlertTriangle, color: '#EF4444' },
          { label: 'Missing Person Reports', val: stats.missing, Icon: TrendingUp, color: '#F97316' },
        ].map(({ label, val, Icon, color }) => (
          <div
            key={label}
            style={{
              background: t.card, border: `1px solid ${t.border}`, borderLeft: `4px solid ${color}`,
              borderRadius: '16px', padding: '18px 20px', boxShadow: t.shadow
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
              <span style={{ fontSize: '11px', fontWeight: 800, color: t.textSecondary, textTransform: 'uppercase', letterSpacing: '0.04em' }}>{label}</span>
              <Icon size={16} style={{ color }} />
            </div>
            <div style={{ fontSize: '28px', fontWeight: 900, fontFamily: 'monospace', color }}>
              {loading ? '—' : val.toLocaleString()}
            </div>
          </div>
        ))}
      </div>

      {/* Hourly Flow Chart */}
      <div style={{
        background: t.card, border: `1px solid ${t.border}`,
        borderRadius: '20px', padding: '24px', boxShadow: t.shadow
      }}>
        <div style={{ fontSize: '15px', fontWeight: 800, color: t.textPrimary, marginBottom: '2px' }}>
          Visitor Flow Dynamic (Entries vs Exits)
        </div>
        <div style={{ fontSize: '12px', color: t.textSecondary, marginBottom: '18px' }}>
          Hourly breakdown for {PERIOD_LABELS[period].toLowerCase()}
        </div>
        {hourly.every(h => h.entries === 0 && h.exits === 0) ? (
          <div style={{ textAlign: 'center', color: t.textMuted, padding: '40px 16px', fontSize: '13px' }}>
            No scan data recorded for this period yet.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={hourly} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="entryGradFlowA" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10B981" stopOpacity={0.35}/>
                  <stop offset="95%" stopColor="#10B981" stopOpacity={0}/>
                </linearGradient>
                <linearGradient id="exitGradFlowA" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#F97316" stopOpacity={0.35}/>
                  <stop offset="95%" stopColor="#F97316" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid stroke={t.chartGrid} strokeDasharray="3 3"/>
              <XAxis dataKey="hour" tick={{ fill: t.textSecondary, fontSize: 11 }} axisLine={{ stroke: t.border }}/>
              <YAxis tick={{ fill: t.textSecondary, fontSize: 11 }} allowDecimals={false} axisLine={{ stroke: t.border }}/>
              <Tooltip content={<CustomTooltip/>}/>
              <Area type="monotone" dataKey="entries" name="Entries" stroke="#10B981" fill="url(#entryGradFlowA)" strokeWidth={2.5}/>
              <Area type="monotone" dataKey="exits" name="Exits" stroke="#F97316" fill="url(#exitGradFlowA)" strokeWidth={2.5}/>
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Zone + Emergency charts */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '20px' }}>
        <div style={{
          background: t.card, border: `1px solid ${t.border}`,
          borderRadius: '20px', padding: '24px', boxShadow: t.shadow
        }}>
          <div style={{ fontSize: '15px', fontWeight: 800, color: t.textPrimary, marginBottom: '16px' }}>Zone Average Crowd Distribution</div>
          {zones.length === 0 ? (
            <div style={{ textAlign: 'center', color: t.textMuted, padding: '40px 16px', fontSize: '13px' }}>No zone data logged yet.</div>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={zones} margin={{ left: -20 }}>
                <CartesianGrid stroke={t.chartGrid} strokeDasharray="3 3"/>
                <XAxis dataKey="name" tick={{ fill: t.textSecondary, fontSize: 10 }} axisLine={{ stroke: t.border }}/>
                <YAxis tick={{ fill: t.textSecondary, fontSize: 11 }} axisLine={{ stroke: t.border }}/>
                <Tooltip content={<CustomTooltip/>}/>
                <Bar dataKey="avg" name="Avg Count" fill="#F97316" radius={[6,6,0,0]}/>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        <div style={{
          background: t.card, border: `1px solid ${t.border}`,
          borderRadius: '20px', padding: '24px', boxShadow: t.shadow
        }}>
          <div style={{ fontSize: '15px', fontWeight: 800, color: t.textPrimary, marginBottom: '16px' }}>Emergency Incident Categories</div>
          {emTypes.length === 0 ? (
            <div style={{ textAlign: 'center', color: t.textMuted, padding: '40px 16px', fontSize: '13px' }}>No emergency reports recorded.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {emTypes.map((em, i) => {
                const total = emTypes.reduce((s, e) => s + e.value, 0)
                const pct = Math.round((em.value / total) * 100)
                const barColor = COLORS[i % COLORS.length]
                return (
                  <div key={em.name}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '4px' }}>
                      <span style={{ color: t.textPrimary, fontWeight: 600 }}>{em.name}</span>
                      <span style={{ color: barColor, fontWeight: 800, fontFamily: 'monospace' }}>{em.value} ({pct}%)</span>
                    </div>
                    <div style={{ height: '8px', borderRadius: '999px', background: isLight ? '#E2E8F0' : 'rgba(255,255,255,0.08)', overflow: 'hidden' }}>
                      <div style={{ height: '100%', borderRadius: '999px', width: `${pct}%`, background: barColor }}/>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
