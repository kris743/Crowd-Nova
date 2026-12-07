import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Search, User, Hash, MapPin, AlertCircle, CheckCircle, Send } from 'lucide-react'
import { supabase } from '../../lib/supabase'

export default function VolunteerLost() {
  const [searchId, setSearchId] = useState('')
  const [searchType, setSearchType] = useState('visitor_id')
  const [results, setResults] = useState([])
  const [searching, setSearching] = useState(false)
  const [form, setForm] = useState({ person_name: '', age: '', gender: '', description: '', last_seen_checkpoint: '' })
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [openCases, setOpenCases] = useState([])

  useEffect(() => {
    supabase.from('missing_persons').select('*').eq('status', 'Open').order('reported_at', { ascending: false }).limit(10)
      .then(({ data }) => setOpenCases(data || []))
  }, [])

  const handleSearch = async (e) => {
    e.preventDefault()
    setSearching(true)
    setResults([])
    let q = supabase.from('visitors').select('*, scan_logs(checkpoint, scanned_at, scan_type)')
    if (searchType === 'visitor_id') q = q.eq('visitor_id', searchId.trim())
    else q = q.eq('family_id', searchId.trim())
    const { data } = await q
    setResults(data || [])
    setSearching(false)
  }

  const submitMissing = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    await supabase.from('missing_persons').insert([{ ...form, status: 'Open', reported_at: new Date().toISOString() }])
    setSubmitting(false)
    setSubmitted(true)
    setForm({ person_name: '', age: '', gender: '', description: '', last_seen_checkpoint: '' })
    setTimeout(() => setSubmitted(false), 4000)
    // Refresh open cases
    supabase.from('missing_persons').select('*').eq('status', 'Open').order('reported_at', { ascending: false }).limit(10)
      .then(({ data }) => setOpenCases(data || []))
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">Lost & Found</h1>
        <p className="text-slate-400 text-sm mt-0.5">Search visitors or report missing persons</p>
      </div>

      {/* Search */}
      <div className="bg-[#1a2a52] border border-[#1e3460] rounded-xl p-5 mb-5">
        <div className="text-sm font-bold text-white mb-4">🔍 Find Visitor</div>
        <form onSubmit={handleSearch} className="flex gap-3">
          <select value={searchType} onChange={e => setSearchType(e.target.value)}
            className="bg-[#0f1b35] border border-[#1e3460] rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-green-500 w-40"
          >
            <option value="visitor_id">Visitor ID</option>
            <option value="family_id">Family ID</option>
          </select>
          <input value={searchId} onChange={e => setSearchId(e.target.value)}
            className="flex-1 bg-[#0f1b35] border border-[#1e3460] rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-green-500"
            placeholder={`Enter ${searchType === 'visitor_id' ? 'Visitor' : 'Family'} ID...`} required
          />
          <button type="submit" disabled={searching}
            className="bg-green-500 hover:bg-green-600 text-white font-semibold px-5 py-2.5 rounded-xl flex items-center gap-2 transition-colors text-sm"
          >
            {searching ? <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" /> : <Search size={16} />}
            Search
          </button>
        </form>
        {results.length > 0 && (
          <div className="mt-4 space-y-3">
            {results.map(v => (
              <div key={v.visitor_id} className="bg-[#0f1b35] rounded-xl p-4">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 bg-green-500/20 rounded-full flex items-center justify-center text-green-400 font-bold">{v.full_name?.charAt(0)}</div>
                  <div>
                    <div className="font-bold text-white">{v.full_name}</div>
                    <div className="text-xs text-slate-400 font-mono">ID: {v.visitor_id} · Family: {v.family_id || '—'}</div>
                  </div>
                </div>
                <div className="text-xs text-slate-400 mb-2">Last checkpoints:</div>
                {v.scan_logs?.slice(0, 3).map((s, i) => (
                  <div key={i} className="text-xs text-slate-300 flex items-center gap-2 mb-1">
                    <MapPin size={11} className="text-slate-500" />
                    {s.checkpoint} · {s.scan_type} · {new Date(s.scanned_at).toLocaleTimeString('en-IN')}
                  </div>
                )) || <div className="text-xs text-slate-500">No scan history</div>}
              </div>
            ))}
          </div>
        )}
        {results.length === 0 && searchId && !searching && (
          <div className="mt-4 text-center text-slate-500 text-sm py-4">No visitor found with this ID.</div>
        )}
      </div>

      {/* Report Missing */}
      <div className="bg-[#1a2a52] border border-[#1e3460] rounded-xl p-5 mb-5">
        <div className="text-sm font-bold text-white mb-4">📋 Report Missing Person</div>
        {submitted ? (
          <div className="flex items-center gap-3 bg-green-500/10 border border-green-500/30 rounded-xl p-4 text-green-400">
            <CheckCircle size={20} /> Report submitted successfully!
          </div>
        ) : (
          <form onSubmit={submitMissing} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-slate-400 font-semibold block mb-1">Name</label>
                <input value={form.person_name} onChange={e => setForm(p => ({ ...p, person_name: e.target.value }))}
                  className="w-full bg-[#0f1b35] border border-[#1e3460] rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-green-500"
                  placeholder="Missing person's name" required
                />
              </div>
              <div>
                <label className="text-xs text-slate-400 font-semibold block mb-1">Age</label>
                <input type="number" value={form.age} onChange={e => setForm(p => ({ ...p, age: e.target.value }))}
                  className="w-full bg-[#0f1b35] border border-[#1e3460] rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-green-500"
                  placeholder="Age"
                />
              </div>
            </div>
            <div>
              <label className="text-xs text-slate-400 font-semibold block mb-1">Description (clothing, appearance)</label>
              <textarea value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
                rows={2} className="w-full bg-[#0f1b35] border border-[#1e3460] rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-green-500 resize-none"
                placeholder="Blue shirt, grey trousers, elderly..." required
              />
            </div>
            <div>
              <label className="text-xs text-slate-400 font-semibold block mb-1">Last Seen Location</label>
              <input value={form.last_seen_checkpoint} onChange={e => setForm(p => ({ ...p, last_seen_checkpoint: e.target.value }))}
                className="w-full bg-[#0f1b35] border border-[#1e3460] rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-green-500"
                placeholder="e.g. Near Main Ghat, Gate 2" required
              />
            </div>
            <button type="submit" disabled={submitting}
              className="bg-green-500 hover:bg-green-600 text-white font-bold py-2.5 rounded-xl flex items-center justify-center gap-2 w-full transition-colors text-sm"
            >
              {submitting ? <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" /> : <Send size={15} />}
              Submit Report
            </button>
          </form>
        )}
      </div>

      {/* Open Cases */}
      <div className="bg-[#1a2a52] border border-[#1e3460] rounded-xl p-5">
        <div className="text-sm font-bold text-white mb-4">Open Missing Person Cases ({openCases.length})</div>
        {openCases.length === 0 ? (
          <div className="text-slate-500 text-sm text-center py-4">No open cases.</div>
        ) : openCases.map((c, i) => (
          <div key={c.report_id || i} className="bg-[#0f1b35] rounded-xl p-4 mb-3">
            <div className="flex justify-between items-start">
              <div>
                <div className="font-semibold text-white text-sm">{c.person_name}</div>
                <div className="text-xs text-slate-400 mt-0.5">Age {c.age || '—'} · Last seen: {c.last_seen_checkpoint}</div>
                <div className="text-xs text-slate-500 mt-0.5">{c.description}</div>
              </div>
              <span className="text-xs bg-orange-500/15 text-orange-400 font-bold px-2 py-0.5 rounded-full">{c.status}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
