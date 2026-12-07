import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Users, AlertTriangle, TrendingUp, RefreshCw } from 'lucide-react'
import { supabase } from '../../lib/supabase'

const ZONES = [
  { id: 'main_ghat', name: 'Main Ghat', capacity: 500 },
  { id: 'zone_a', name: 'Zone A', capacity: 300 },
  { id: 'zone_b', name: 'Zone B', capacity: 300 },
  { id: 'zone_c', name: 'Zone C', capacity: 400 },
  { id: 'parking', name: 'Parking Area', capacity: 200 },
  { id: 'food_court', name: 'Food Court', capacity: 150 },
]

const INSTRUCTIONS = [
  'If crowd density exceeds 80%, alert your supervisor immediately.',
  'Do not allow more visitors until zone is below 70% capacity.',
  'In case of stampede risk, blow emergency whistle and call 1800-XXX-SIMHA.',
  'Direct visitors to alternative zones when primary zone is full.',
  'Keep emergency lanes clear at all times.',
]

export default function VolunteerCrowd() {
  const [data, setData] = useState({})
  const [loading, setLoading] = useState(true)
  const [lastUpdated, setLastUpdated] = useState(null)
  const myZone = 'Zone A' // Hardcoded for demo volunteer

  const fetchData = async () => {
    setLoading(true)
    const { data: counts } = await supabase.from('crowd_counts').select('*').order('recorded_at', { ascending: false }).limit(50)
    const map = {}
    ;(counts || []).forEach(c => { if (!map[c.zone]) map[c.zone] = c })
    setData(map)
    setLastUpdated(new Date())
    setLoading(false)
  }

  useEffect(() => { fetchData(); const t = setInterval(fetchData, 15000); return () => clearInterval(t) }, [])

  const getZoneData = (zoneName) => {
    const live = Object.values(data).find(d => d.zone?.toLowerCase() === zoneName.toLowerCase())
    const zone = ZONES.find(z => z.name === zoneName)
    if (!live || !zone) return { count: 0, pct: 0, color: '#94a3b8', status: 'Unknown', capacity: zone?.capacity || 300 }
    const pct = Math.round((live.count / zone.capacity) * 100)
    const color = pct >= 90 ? '#ef4444' : pct >= 70 ? '#eab308' : '#22c55e'
    const status = pct >= 90 ? 'CRITICAL' : pct >= 70 ? 'WARNING' : 'NORMAL'
    return { count: live.count, pct, color, status, capacity: zone.capacity }
  }

  const myZoneData = getZoneData(myZone)

  return (
    <div>
      <div className="flex justify-between items-start mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Crowd Status</h1>
          <p className="text-slate-400 text-sm mt-0.5">Live zone crowd density — auto refreshes every 15s</p>
        </div>
        <button onClick={fetchData} className="text-slate-400 hover:text-white p-2 rounded-xl transition-colors">
          <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      {/* My Zone Highlight */}
      <motion.div
        initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
        className="rounded-xl p-5 mb-6 border-2"
        style={{ background: `${myZoneData.color}10`, borderColor: `${myZoneData.color}40` }}
      >
        <div className="flex justify-between items-start mb-3">
          <div>
            <div className="text-xs text-slate-400 font-semibold uppercase tracking-wider mb-1">Your Zone</div>
            <h2 className="text-xl font-bold text-white">{myZone}</h2>
          </div>
          <span className="text-sm font-black px-3 py-1.5 rounded-full" style={{ background: `${myZoneData.color}25`, color: myZoneData.color }}>
            {loading ? '...' : myZoneData.status}
          </span>
        </div>
        <div className="flex justify-between text-sm mb-2">
          <span className="text-slate-300">Crowd: <strong style={{ color: myZoneData.color }}>{myZoneData.count}</strong> / {myZoneData.capacity} people</span>
          <span style={{ color: myZoneData.color }} className="font-bold">{myZoneData.pct}%</span>
        </div>
        <div className="bg-[#0f1b35] rounded-full h-4">
          <div className="h-4 rounded-full transition-all duration-500" style={{ width: `${Math.min(myZoneData.pct, 100)}%`, background: myZoneData.color }} />
        </div>
        {myZoneData.pct >= 70 && (
          <div className="mt-3 flex items-center gap-2 text-sm font-semibold" style={{ color: myZoneData.color }}>
            <AlertTriangle size={16} />
            {myZoneData.pct >= 90 ? '🚨 CRITICAL — Contact supervisor NOW' : '⚠️ WARNING — Monitor closely'}
          </div>
        )}
      </motion.div>

      {/* All Zones */}
      <div className="bg-[#1a2a52] border border-[#1e3460] rounded-xl p-5 mb-6">
        <div className="text-sm font-bold text-white mb-4">All Zone Status</div>
        <div className="space-y-4">
          {ZONES.map(zone => {
            const { count, pct, color, status, capacity } = getZoneData(zone.name)
            return (
              <div key={zone.id}>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className={`font-semibold ${zone.name === myZone ? 'text-green-400' : 'text-slate-300'}`}>
                    {zone.name} {zone.name === myZone && '(You)'}
                  </span>
                  <span style={{ color }} className="font-bold">{loading ? '—' : `${count}/${capacity} (${pct}%)`}</span>
                </div>
                <div className="bg-[#0f1b35] rounded-full h-2.5">
                  <div className="h-2.5 rounded-full transition-all" style={{ width: `${Math.min(pct, 100)}%`, background: color }} />
                </div>
              </div>
            )
          })}
        </div>
        {lastUpdated && <div className="text-xs text-slate-500 mt-4">Last updated: {lastUpdated.toLocaleTimeString('en-IN')}</div>}
      </div>

      {/* Instructions */}
      <div className="bg-[#1a2a52] border border-[#1e3460] rounded-xl p-5">
        <div className="text-sm font-bold text-white mb-4">📋 Crowd Control Instructions</div>
        <div className="space-y-2.5">
          {INSTRUCTIONS.map((inst, i) => (
            <div key={i} className="flex items-start gap-3 text-sm text-slate-300">
              <span className="text-green-400 font-bold flex-shrink-0">{i + 1}.</span>
              {inst}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
