import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Clock, MapPin, ArrowRight, ArrowLeft, Scan, AlertCircle, ChevronDown } from 'lucide-react';
import { supabase } from '../../lib/supabase';

export default function VisitorHistory() {
  const [scans, setScans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [visitorId, setVisitorId] = useState(null);

  useEffect(() => {
    (async () => {
      const vid = localStorage.getItem('visitor_id');
      if (vid) {
        setVisitorId(vid);
        const { data } = await supabase
          .from('scan_logs')
          .select('*')
          .eq('visitor_id', vid)
          .order('scanned_at', { ascending: false });
        setScans(data || []);
      } else {
        // Show recent scans for demo
        const { data: visitors } = await supabase.from('visitors').select('visitor_id').limit(1);
        if (visitors?.length) {
          const id = visitors[0].visitor_id;
          setVisitorId(id);
          const { data } = await supabase
            .from('scan_logs')
            .select('*')
            .eq('visitor_id', id)
            .order('scanned_at', { ascending: false });
          setScans(data || []);
        }
      }
      setLoading(false);
    })();
  }, []);

  const formatDate = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  const formatTime = (d) => new Date(d).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });

  const grouped = scans.reduce((acc, s) => {
    const day = formatDate(s.scanned_at);
    if (!acc[day]) acc[day] = [];
    acc[day].push(s);
    return acc;
  }, {});

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-orange-500" />
    </div>
  );

  return (
    <div className="max-w-2xl mx-auto px-4 py-10">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>

        {/* Header */}
        <div className="mb-8">
          <div className="inline-flex items-center gap-2 bg-orange-50 text-orange-600 px-4 py-2 rounded-full text-sm font-semibold mb-4">
            <Clock size={16} /> Visit History
          </div>
          <h1 className="text-3xl font-bold text-gray-900">Checkpoint History</h1>
          <p className="text-gray-500 mt-1">Your actual QR scan records at event checkpoints</p>
        </div>

        {/* Summary cards */}
        <div className="grid grid-cols-3 gap-4 mb-8">
          {[
            { label: 'Total Scans', val: scans.length, color: 'bg-blue-50 text-blue-700' },
            { label: 'Entry Scans', val: scans.filter(s => s.scan_type === 'ENTRY').length, color: 'bg-green-50 text-green-700' },
            { label: 'Exit Scans', val: scans.filter(s => s.scan_type === 'EXIT').length, color: 'bg-orange-50 text-orange-700' },
          ].map(({ label, val, color }) => (
            <div key={label} className={`${color} rounded-2xl p-4 text-center`}>
              <div className="text-2xl font-bold">{val}</div>
              <div className="text-xs font-medium mt-1">{label}</div>
            </div>
          ))}
        </div>

        {/* Timeline */}
        {scans.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            className="text-center py-20 bg-gray-50 rounded-2xl"
          >
            <Scan className="mx-auto mb-4 text-gray-300" size={56} />
            <h3 className="font-semibold text-gray-700 mb-2">No scan records yet</h3>
            <p className="text-gray-400 text-sm max-w-xs mx-auto">Your checkpoint scan history will appear here once you scan your QR pass at event entry points.</p>
          </motion.div>
        ) : (
          <div className="space-y-6">
            {Object.entries(grouped).map(([day, dayScans], gi) => (
              <div key={day}>
                <div className="flex items-center gap-3 mb-3">
                  <div className="text-sm font-bold text-gray-900">{day}</div>
                  <div className="flex-1 h-px bg-gray-100" />
                  <div className="text-xs text-gray-400">{dayScans.length} scan{dayScans.length !== 1 ? 's' : ''}</div>
                </div>
                <div className="space-y-3">
                  {dayScans.map((s, i) => (
                    <motion.div
                      key={s.id || i}
                      initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: (gi * 4 + i) * 0.05 }}
                      className="bg-white rounded-xl border border-gray-100 p-4 flex items-start gap-4 shadow-sm"
                    >
                      {/* Type badge */}
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${s.scan_type === 'ENTRY' ? 'bg-green-100' : 'bg-orange-100'}`}>
                        {s.scan_type === 'ENTRY'
                          ? <ArrowRight size={18} className="text-green-600" />
                          : <ArrowLeft size={18} className="text-orange-600" />
                        }
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${s.scan_type === 'ENTRY' ? 'bg-green-50 text-green-700' : 'bg-orange-50 text-orange-700'}`}>
                            {s.scan_type || 'SCAN'}
                          </span>
                          {s.checkpoint_id && (
                            <span className="text-xs text-gray-400 font-mono">#{s.checkpoint_id}</span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 mt-1.5 text-sm font-medium text-gray-800">
                          <MapPin size={13} className="text-gray-400" />
                          {s.checkpoint_name || s.checkpoint_id || 'Main Gate'}
                        </div>
                        <div className="flex items-center gap-1.5 mt-1 text-xs text-gray-400">
                          <Clock size={11} /> {formatTime(s.scanned_at)}
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Info note */}
        <div className="mt-8 bg-amber-50 rounded-xl p-4 text-sm text-amber-700 border border-amber-100">
          <p className="font-semibold mb-1">📌 About Scan Records</p>
          <p className="text-amber-600 text-xs leading-relaxed">
            Only actual QR scans at official checkpoints appear here. Records are created by volunteers scanning your pass at designated entry/exit points.
          </p>
        </div>

      </motion.div>
    </div>
  );
}
