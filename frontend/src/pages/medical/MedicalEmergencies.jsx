import { useState, useEffect, useCallback } from 'react'
import { motion } from 'framer-motion'
import { AlertTriangle, Clock, MapPin, User, CheckCircle, RefreshCw } from 'lucide-react'
import { supabase } from '../../lib/supabase'

const priorityBadge = (p) => {
  const map = { Critical: 'bg-red-500/20 text-red-400 border border-red-500/40', High: 'bg-orange-500/15 text-orange-400', Medium: 'bg-yellow-500/15 text-yellow-400', Low: 'bg-blue-500/15 text-blue-400' }
  return map[p] || 'bg-slate-500/15 text-slate-400'
}

const statusBadge = (s) => {
  const map = { Open: 'bg-red-500/15 text-red-400', Responding: 'bg-orange-500/15 text-orange-400', 'At Scene': 'bg-yellow-500/15 text-yellow-400', resolved: 'bg-green-500/15 text-green-400' }
  return map[s] || 'bg-slate-500/15 text-slate-400'
}

export default function MedicalEmergencies() {
  const [emergencies, setEmergencies] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')
  const [updating, setUpdating] = useState(null)

  const fetchData = useCallback(async () => {
    const q = filter === 'all'
      ? supabase.from('emergencies').select('*').order('reported_at', { ascending: false })
      : filter === 'active'
      ? supabase.from('emergencies').select('*').neq('status', 'resolved').order('reported_at', { ascending: false })
      : supabase.from('emergencies').select('*').eq('status', 'resolved').order('reported_at', { ascending: false })
    const { data } = await q.limit(30)
    setEmergencies(data || [])
    setLoading(false)
  }, [filter])

  useEffect(() => { fetchData() }, [fetchData])

  const updateStatus = async (id, status) => {
    setUpdating(id)
    await supabase.from('emergencies').update({ status }).eq('id', id)
    setEmergencies(prev => prev.map(e => e.id === id ? { ...e, status } : e))
    setUpdating(null)
  }

  const nextStatus = (current) => {
    const flow = ['Open', 'Responding', 'At Scene', 'resolved']
    const idx = flow.indexOf(current)
    return idx < flow.length - 1 ? flow[idx + 1] : null
  }

  return (
    <div>
      <div className="flex justify-between items-start mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Emergency Management</h1>
          <p className="text-slate-400 text-sm mt-0.5">Track and respond to all emergency incidents</p>
        </div>
        <button onClick={fetchData} className="text-slate-400 hover:text-white transition-colors p-2">
          <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2 bg-[#0f1b35] p-1 rounded-xl mb-6 w-fit">
        {[['all', 'All'], ['active', 'Active'], ['resolved', 'Resolved']].map(([k, v]) => (
          <button key={k} onClick={() => setFilter(k)}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${filter === k ? 'bg-red-500 text-white' : 'text-slate-400 hover:text-white'}`}
          >{v}</button>
        ))}
      </div>

      {/* Emergency Cards */}
      {loading ? (
        <div className="text-slate-500 text-center py-16">Loading emergencies...</div>
      ) : emergencies.length === 0 ? (
        <div className="text-center py-16 bg-[#1a2a52] border border-[#1e3460] rounded-xl">
          <CheckCircle className="mx-auto mb-3 text-green-400" size={48} />
          <div className="text-green-400 font-semibold">No emergencies in this category</div>
        </div>
      ) : (
        <div className="space-y-4">
          {emergencies.map((e, i) => {
            const next = nextStatus(e.status)
            return (
              <motion.div key={e.id || i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}
                className="bg-[#1a2a52] border border-[#1e3460] rounded-xl p-5"
                style={{ borderLeft: e.priority === 'Critical' ? '4px solid #ef4444' : e.priority === 'High' ? '4px solid #f97316' : '4px solid #1e3460' }}
              >
                <div className="flex justify-between items-start mb-3 flex-wrap gap-2">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-white text-base">{e.emergency_type || e.type || 'Emergency'}</span>
                      <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${priorityBadge(e.priority)}`}>{e.priority}</span>
                      <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${statusBadge(e.status)}`}>{e.status}</span>
                    </div>
                    <div className="flex items-center gap-4 mt-1.5 text-xs text-slate-400">
                      <span className="flex items-center gap-1"><MapPin size={11}/>{e.location_name || '—'}</span>
                      <span className="flex items-center gap-1"><Clock size={11}/>{new Date(e.reported_at).toLocaleString('en-IN')}</span>
                    </div>
                  </div>
                  {next && (
                    <button
                      onClick={() => updateStatus(e.id, next)}
                      disabled={updating === e.id}
                      className="flex items-center gap-1.5 bg-red-500 hover:bg-red-600 text-white text-xs font-bold px-4 py-2 rounded-xl transition-colors flex-shrink-0"
                    >
                      {updating === e.id ? <div className="animate-spin h-3 w-3 border-2 border-white border-t-transparent rounded-full" /> : null}
                      → Mark as {next}
                    </button>
                  )}
                </div>
                {e.description && <div className="text-sm text-slate-300 bg-[#0f1b35] rounded-lg p-3">{e.description}</div>}
              </motion.div>
            )
          })}
        </div>
      )}
    </div>
  )
}
