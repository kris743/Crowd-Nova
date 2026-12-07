import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { AlertTriangle, Send, CheckCircle, Clock, MapPin } from 'lucide-react'
import { supabase } from '../../lib/supabase'

const EM_TYPES = ['Medical', 'Stampede Risk', 'Fire', 'Missing Person', 'Theft/Crime', 'Crowd Overflow', 'Other']
const PRIORITIES = ['Low', 'Medium', 'High', 'Critical']

export default function VolunteerEmergency() {
  const [form, setForm] = useState({ emergency_type: 'Medical', location: '', description: '', priority: 'High' })
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [myReports, setMyReports] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.from('emergencies').select('*').order('reported_at', { ascending: false }).limit(8)
      .then(({ data }) => { setMyReports(data || []); setLoading(false) })
  }, [])

  const submit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    const { data } = await supabase.from('emergencies').insert([{
      emergency_type: form.emergency_type,
      location_name: form.location,
      description: form.description,
      priority: form.priority,
      reported_by: 'VOL-001',
      status: 'Open',
      reported_at: new Date().toISOString(),
    }]).select()
    if (data) setMyReports(prev => [data[0], ...prev.slice(0, 7)])
    setSubmitting(false)
    setSubmitted(true)
    setForm({ emergency_type: 'Medical', location: '', description: '', priority: 'High' })
    setTimeout(() => setSubmitted(false), 4000)
  }

  const priorityColor = (p) => {
    const map = { Critical: 'text-red-400 bg-red-500/15', High: 'text-orange-400 bg-orange-500/15', Medium: 'text-yellow-400 bg-yellow-500/15', Low: 'text-blue-400 bg-blue-500/15' }
    return map[p] || 'text-slate-400 bg-slate-500/15'
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">Report Emergency</h1>
        <p className="text-slate-400 text-sm mt-0.5">Log incidents and emergency situations at your checkpoint</p>
      </div>

      {/* Form */}
      <div className="bg-[#1a2a52] border border-[#1e3460] rounded-xl p-5 mb-6">
        {submitted ? (
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
            className="flex items-center gap-3 bg-green-500/10 border border-green-500/30 rounded-xl p-5 text-green-400"
          >
            <CheckCircle size={24} />
            <div>
              <div className="font-bold">Emergency reported successfully!</div>
              <div className="text-sm text-green-500/80 mt-0.5">Admin team has been notified. Keep your radio on.</div>
            </div>
          </motion.div>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-slate-400 font-semibold block mb-1.5">Emergency Type</label>
                <select value={form.emergency_type} onChange={e => setForm(p => ({ ...p, emergency_type: e.target.value }))}
                  className="w-full bg-[#0f1b35] border border-[#1e3460] rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-red-500"
                >
                  {EM_TYPES.map(t => <option key={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs text-slate-400 font-semibold block mb-1.5">Priority</label>
                <select value={form.priority} onChange={e => setForm(p => ({ ...p, priority: e.target.value }))}
                  className="w-full bg-[#0f1b35] border border-[#1e3460] rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-red-500"
                >
                  {PRIORITIES.map(p => <option key={p}>{p}</option>)}
                </select>
              </div>
            </div>
            <div>
              <label className="text-xs text-slate-400 font-semibold block mb-1.5">Location</label>
              <div className="relative">
                <MapPin size={15} className="absolute left-3 top-3.5 text-slate-500" />
                <input value={form.location} onChange={e => setForm(p => ({ ...p, location: e.target.value }))}
                  className="w-full bg-[#0f1b35] border border-[#1e3460] rounded-xl pl-9 pr-4 py-2.5 text-sm text-white focus:outline-none focus:border-red-500 placeholder-slate-600"
                  placeholder="e.g. Zone A, Gate 1, Near Main Ghat" required
                />
              </div>
            </div>
            <div>
              <label className="text-xs text-slate-400 font-semibold block mb-1.5">Description</label>
              <textarea value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
                rows={3} className="w-full bg-[#0f1b35] border border-[#1e3460] rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-red-500 resize-none placeholder-slate-600"
                placeholder="Describe the situation clearly..." required
              />
            </div>
            <button type="submit" disabled={submitting}
              className="w-full bg-red-500 hover:bg-red-600 text-white font-bold py-3 rounded-xl flex items-center justify-center gap-2 transition-colors"
            >
              {submitting ? <div className="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full" /> : <><Send size={16} /> Submit Emergency Report</>}
            </button>
          </form>
        )}
      </div>

      {/* Recent Reports */}
      <div className="bg-[#1a2a52] border border-[#1e3460] rounded-xl p-5">
        <div className="text-sm font-bold text-white mb-4">Recent Emergency Reports</div>
        {loading ? (
          <div className="text-slate-500 text-sm text-center py-4">Loading...</div>
        ) : myReports.length === 0 ? (
          <div className="text-slate-500 text-sm text-center py-4">No emergency reports yet.</div>
        ) : myReports.map((r, i) => (
          <div key={r.id || i} className="bg-[#0f1b35] rounded-xl p-4 mb-3">
            <div className="flex justify-between items-start mb-1">
              <span className="text-sm font-bold text-white">{r.emergency_type || r.type}</span>
              <div className="flex items-center gap-2">
                <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${priorityColor(r.priority)}`}>{r.priority}</span>
                <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${r.status === 'resolved' ? 'bg-green-500/15 text-green-400' : 'bg-orange-500/15 text-orange-400'}`}>{r.status}</span>
              </div>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-slate-400 mb-0.5"><MapPin size={11}/>{r.location_name || '—'}</div>
            <div className="flex items-center gap-1.5 text-xs text-slate-500"><Clock size={11}/>{new Date(r.reported_at).toLocaleString('en-IN')}</div>
          </div>
        ))}
      </div>
    </div>
  )
}
