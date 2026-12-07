import { useState, useEffect, useCallback } from 'react'
import { motion } from 'framer-motion'
import { AlertTriangle, Ambulance, CheckCircle, Clock, TrendingUp, RefreshCw } from 'lucide-react'
import { supabase } from '../../lib/supabase'

export default function MedicalDashboard() {
  const [stats, setStats] = useState({ emergencies: 0, ambulances: 0, responding: 0, available: 0 })
  const [recentEm, setRecentEm] = useState([])
  const [ambulances, setAmbulances] = useState([])
  const [loading, setLoading] = useState(true)
  const [time, setTime] = useState(new Date())

  useEffect(() => { const t = setInterval(() => setTime(new Date()), 1000); return () => clearInterval(t) }, [])

  const fetchData = useCallback(async () => {
    const [
      { count: emergencies },
      { data: emData },
      { data: ambData },
    ] = await Promise.all([
      supabase.from('emergencies').select('*', { count: 'exact', head: true }).neq('status', 'resolved'),
      supabase.from('emergencies').select('*').neq('status', 'resolved').order('reported_at', { ascending: false }).limit(6),
      supabase.from('ambulances').select('*').limit(10),
    ])
    const avail = (ambData || []).filter(a => a.status === 'available').length
    const resp = (ambData || []).filter(a => a.status === 'responding').length
    setStats({ emergencies: emergencies||0, ambulances: ambData?.length || 0, responding: resp, available: avail })
    setRecentEm(emData || [])
    setAmbulances(ambData || [])
    setLoading(false)
  }, [])

  useEffect(() => { fetchData(); const t = setInterval(fetchData, 15000); return () => clearInterval(t) }, [fetchData])

  const statusColor = (s) => {
    const map = { available: 'text-green-400 bg-green-500/15', responding: 'text-orange-400 bg-orange-500/15', 'at-scene': 'text-red-400 bg-red-500/15', maintenance: 'text-slate-400 bg-slate-500/15' }
    return map[s] || 'text-slate-400 bg-slate-500/15'
  }

  const priorityColor = (p) => {
    const map = { Critical: '#ef4444', High: '#f97316', Medium: '#eab308', Low: '#3b82f6' }
    return map[p] || '#94a3b8'
  }

  return (
    <div>
      {/* Header */}
      <div className="flex justify-between items-start mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Medical Command Center</h1>
          <p className="text-slate-400 text-sm mt-0.5">Emergency response status · Live Supabase data</p>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={fetchData} className="text-slate-400 hover:text-white transition-colors">
            <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
          </button>
          <div className="text-right">
            <div className="text-xl font-bold text-red-400 tabular-nums">{time.toLocaleTimeString('en-IN')}</div>
            <div className="flex items-center gap-1.5 justify-end mt-1">
              <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
              <span className="text-xs text-red-400 font-semibold">MEDICAL ON DUTY</span>
            </div>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Active Emergencies', val: stats.emergencies, color: stats.emergencies > 0 ? '#ef4444' : '#22c55e', Icon: AlertTriangle },
          { label: 'Total Ambulances', val: stats.ambulances, color: '#3b82f6', Icon: Ambulance },
          { label: 'Responding Now', val: stats.responding, color: '#f97316', Icon: TrendingUp },
          { label: 'Available Units', val: stats.available, color: '#22c55e', Icon: CheckCircle },
        ].map(({ label, val, color, Icon }) => (
          <motion.div key={label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
            className="bg-[#1a2a52] border border-[#1e3460] rounded-xl p-4"
            style={{ borderLeft: `3px solid ${color}` }}
          >
            <div className="flex justify-between items-center mb-2">
              <span className="text-xs text-slate-400">{label}</span>
              <Icon size={16} style={{ color }} />
            </div>
            <div className="text-3xl font-black" style={{ color }}>{loading ? '—' : val}</div>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Priority Emergency Queue */}
        <div className="bg-[#1a2a52] border border-[#1e3460] rounded-xl p-5">
          <div className="text-sm font-bold text-white mb-4">🚨 Active Emergency Queue</div>
          {recentEm.length === 0 ? (
            <div className="text-green-400 text-sm text-center py-8">✅ No active emergencies</div>
          ) : recentEm.map((e, i) => {
            const pc = priorityColor(e.priority)
            return (
              <div key={e.id || i} className="bg-[#0f1b35] rounded-xl p-4 mb-3">
                <div className="flex justify-between items-start mb-1">
                  <span className="text-sm font-bold text-white">{e.emergency_type || e.type || 'Emergency'}</span>
                  <span className="text-xs font-bold px-2 py-0.5 rounded-full" style={{ background: `${pc}22`, color: pc }}>{e.priority}</span>
                </div>
                <div className="text-xs text-slate-400 mb-1">📍 {e.location || e.location_name}</div>
                <div className="text-xs text-slate-500 mb-2">{e.description}</div>
                <div className="flex items-center gap-1.5 text-xs text-slate-500">
                  <Clock size={11} /> {new Date(e.reported_at).toLocaleString('en-IN')}
                </div>
              </div>
            )
          })}
        </div>

        {/* Ambulance Status */}
        <div className="bg-[#1a2a52] border border-[#1e3460] rounded-xl p-5">
          <div className="text-sm font-bold text-white mb-4">🚑 Ambulance Fleet</div>
          {ambulances.length === 0 ? (
            <div className="text-slate-500 text-sm text-center py-8">No ambulances configured.</div>
          ) : ambulances.map((a, i) => (
            <div key={a.id || i} className="bg-[#0f1b35] rounded-xl p-4 mb-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-bold text-white">{a.vehicle_number || a.id}</div>
                  <div className="text-xs text-slate-400 mt-0.5">{a.driver_name || 'Driver unassigned'}</div>
                  {a.location && <div className="text-xs text-slate-500 mt-0.5">📍 {a.location}</div>}
                </div>
                <span className={`text-xs font-bold px-2.5 py-1.5 rounded-full capitalize ${statusColor(a.status)}`}>{a.status}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
