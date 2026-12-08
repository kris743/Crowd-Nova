import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { QrCode, Download, Printer, User, Hash, Users, CheckCircle, AlertCircle } from 'lucide-react';
import { supabase } from '../../lib/supabase';

function downloadPass(visitor) {
  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8"/>
  <title>Visitor Pass – ${visitor.full_name}</title>
  <style>
    body { font-family: 'Segoe UI', sans-serif; background: #f0f4ff; display:flex; align-items:center; justify-content:center; min-height:100vh; margin:0; }
    .card { background:#fff; border-radius:20px; padding:40px; max-width:420px; width:100%; box-shadow:0 20px 60px rgba(0,0,0,0.15); text-align:center; }
    .logo { font-size:22px; font-weight:800; color:#0A0F1E; margin-bottom:4px; }
    .sub { font-size:13px; color:#64748b; margin-bottom:24px; }
    .qr-box { background:#f8fafc; border-radius:12px; padding:20px; margin:20px 0; }
    img { width:200px; height:200px; }
    h2 { font-size:24px; font-weight:700; margin:16px 0 4px; color:#0A0F1E; }
    .vid { font-size:13px; color:#64748b; margin-bottom:16px; letter-spacing:1px; }
    .row { display:flex; justify-content:space-between; padding:8px 0; border-bottom:1px solid #f1f5f9; font-size:14px; }
    .label { color:#94a3b8; }
    .val { font-weight:600; color:#0A0F1E; }
    .badge { display:inline-block; background:#dcfce7; color:#15803d; border-radius:20px; padding:4px 16px; font-size:12px; font-weight:600; margin:16px 0; }
    .warn { font-size:11px; color:#94a3b8; margin-top:20px; line-height:1.6; }
    @media print { body { background:#fff; } .card { box-shadow:none; } }
  </style>
</head>
<body>
  <div class="card">
    <div class="logo">🕉️ SIMHASTHA SMART</div>
    <div class="sub">Official Visitor Pass · Simhastha 2028</div>
    <div class="qr-box"><img src="${visitor.qr_code_data}" alt="QR Code"/></div>
    <h2>${visitor.full_name}</h2>
    <div class="vid">ID: ${visitor.visitor_id}</div>
    <span class="badge">✓ REGISTERED</span>
    <div class="row"><span class="label">Family ID</span><span class="val">${visitor.family_id || '—'}</span></div>
    <div class="row"><span class="label">City / State</span><span class="val">${visitor.city || ''}, ${visitor.state || ''}</span></div>
    <div class="row"><span class="label">Emergency Contact</span><span class="val">${visitor.emergency_contact || '—'}</span></div>
    <div class="row"><span class="label">Registered</span><span class="val">${new Date(visitor.registered_at).toLocaleDateString('en-IN')}</span></div>
    <div class="warn">Present this QR code at designated checkpoints. Keep this pass available at all times. For assistance call 1800-XXX-SIMHA.</div>
  </div>
  <script>window.onload=()=>setTimeout(()=>window.print(),400);</script>
</body>
</html>`;
  const w = window.open('', '_blank');
  if (w) { w.document.write(html); w.document.close(); }
}

export default function VisitorQRPass() {
  const [visitor, setVisitor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      let vid = localStorage.getItem('visitor_id');
      if (!vid) {
        try {
          const sess = JSON.parse(localStorage.getItem('simhastha_session') || '{}');
          if (sess?.visitor?.visitor_id) vid = sess.visitor.visitor_id;
        } catch (_) {}
      }

      const isGuest = localStorage.getItem('simhastha_guest') === 'true';
      if (isGuest && !vid) {
        setError('You are browsing in Pilgrim Guest Mode. Official entry QR passes require an account or registration.');
        setLoading(false);
        return;
      }

      let q = supabase.from('visitors').select('*');
      if (vid) q = q.eq('visitor_id', vid);
      else q = q.order('registered_at', { ascending: false }).limit(1);
      const { data, error: err } = await q;
      if (err || !data?.length) setError('Could not load your pass. Please register or sign in with your visitor account.');
      else setVisitor(data[0]);
      setLoading(false);
    })();
  }, []);

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-orange-500" />
    </div>
  );

  if (error) return (
    <div className="max-w-md mx-auto mt-16 p-6 bg-red-50 rounded-2xl text-center">
      <AlertCircle className="mx-auto mb-3 text-red-500" size={40} />
      <p className="text-red-700 font-medium">{error}</p>
      <a href="/visitor/register" className="btn-primary mt-4 inline-block">Register Now</a>
    </div>
  );

  const isDisabled = visitor?.status === 'CHECKED_OUT' || visitor?.is_active === false;
  const isInside = visitor?.status === 'INSIDE';

  return (
    <div className="max-w-2xl mx-auto px-4 py-10">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>

        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 bg-blue-50 text-blue-800 px-4 py-2 rounded-full text-sm font-semibold mb-4 border border-blue-100">
            <QrCode size={16} className="text-teal-600" />
            Official Digital Pilgrim Pass
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Your Simhastha QR Pass</h1>
          <p className="text-slate-500 mt-2 text-sm">Present this verified pass at entry gates, ghats, and checkpoints</p>
        </div>

        {/* Pass Card */}
        <motion.div
          className="bg-white rounded-3xl shadow-xl overflow-hidden border border-slate-200"
          initial={{ scale: 0.95 }} animate={{ scale: 1 }} transition={{ duration: 0.4 }}
        >
          {/* Top band */}
          <div className="bg-gradient-to-r from-[#142B4A] via-[#2563EB] to-[#0D9488] h-3.5" />

          <div className="p-8 text-center">
            {/* Logo */}
            <div className="text-xl font-black text-slate-900 mb-1 tracking-tight">🏛️ SIMHASTHA SMART</div>
            <div className="text-xs text-slate-400 mb-6 tracking-wider uppercase font-semibold">Simhastha Kumbh 2028 · Government Verified Pass</div>

            {/* QR Code */}
            {visitor.qr_code_data ? (
              <div className="relative inline-block p-4 bg-gray-50 rounded-2xl mb-6 border border-gray-100 overflow-hidden">
                <img
                  src={visitor.qr_code_data}
                  alt="Visitor QR Code"
                  className={`w-48 h-48 mx-auto transition-all ${isDisabled ? 'opacity-20 blur-[2px] grayscale' : ''}`}
                />
                {isDisabled && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900/45 backdrop-blur-[1px] p-3">
                    <span className="bg-red-600 text-white text-xs font-black px-3 py-1.5 rounded-full tracking-wider uppercase shadow-lg">
                      QR DISABLED
                    </span>
                    <span className="text-white text-[11px] font-bold mt-1.5 drop-shadow">
                      Checked Out (Exit Completed)
                    </span>
                  </div>
                )}
              </div>
            ) : (
              <div className="w-48 h-48 mx-auto bg-gray-100 rounded-2xl flex items-center justify-center mb-6">
                <QrCode size={80} className="text-gray-300" />
              </div>
            )}

            {/* Visitor info */}
            <h2 className="text-2xl font-bold text-gray-900 mb-1">{visitor.full_name}</h2>
            <p className="text-xs text-gray-400 tracking-widest mb-4 font-mono">ID: {visitor.visitor_id}</p>

            {isDisabled ? (
              <span className="inline-flex items-center gap-1.5 bg-red-50 text-red-700 border border-red-200 text-sm font-semibold px-4 py-1.5 rounded-full mb-6">
                <AlertCircle size={14} /> CHECKED OUT · PASS DISABLED
              </span>
            ) : isInside ? (
              <span className="inline-flex items-center gap-1.5 bg-blue-50 text-blue-700 border border-blue-200 text-sm font-semibold px-4 py-1.5 rounded-full mb-6">
                <CheckCircle size={14} /> CHECKED IN (INSIDE MELA)
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 bg-green-50 text-green-700 text-sm font-semibold px-4 py-1.5 rounded-full mb-6">
                <CheckCircle size={14} /> REGISTERED
              </span>
            )}

            {isDisabled && (
              <div className="mb-5 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-semibold">
                This QR pass was automatically disabled after Check-Out (Exit). Re-entry requires a new registration.
              </div>
            )}

            {/* Details grid */}
            <div className="border-t border-gray-100 pt-6 grid grid-cols-2 gap-4 text-left">
              {[
                { label: 'Family ID', val: visitor.family_id || '—', Icon: Users },
                { label: 'City', val: `${visitor.city || ''}${visitor.state ? ', ' + visitor.state : ''}`, Icon: null },
                { label: 'Gender', val: visitor.gender || '—', Icon: User },
                { label: 'Emergency', val: visitor.emergency_contact || '—', Icon: null },
              ].map(({ label, val }) => (
                <div key={label} className="bg-gray-50 rounded-xl p-3">
                  <div className="text-xs text-gray-400 mb-0.5">{label}</div>
                  <div className="text-sm font-semibold text-gray-800 truncate">{val}</div>
                </div>
              ))}
            </div>

            <p className="text-xs text-gray-400 mt-6 leading-relaxed">
              Keep this pass accessible at all times. Scan at designated checkpoints.<br/>
              Helpline: <span className="font-semibold">1800-XXX-SIMHA</span>
            </p>
          </div>

          {/* Bottom band */}
          <div className="bg-gradient-to-r from-orange-500 to-amber-500 h-1" />
        </motion.div>

        {/* Action Buttons */}
        <div className="flex gap-3 mt-6">
          <motion.button
            whileHover={isDisabled ? undefined : { scale: 1.02 }} whileTap={isDisabled ? undefined : { scale: 0.98 }}
            onClick={() => !isDisabled && downloadPass(visitor)}
            disabled={isDisabled}
            className={`flex-1 flex items-center justify-center gap-2 font-bold py-3.5 rounded-xl shadow-md transition-all ${
              isDisabled ? 'bg-slate-200 text-slate-400 cursor-not-allowed shadow-none' : 'bg-[#142B4A] hover:bg-[#2563EB] text-white cursor-pointer'
            }`}
          >
            <Download size={18} /> Download Pass
          </motion.button>
          <motion.button
            whileHover={isDisabled ? undefined : { scale: 1.02 }} whileTap={isDisabled ? undefined : { scale: 0.98 }}
            onClick={() => !isDisabled && downloadPass(visitor)}
            disabled={isDisabled}
            className={`flex-1 flex items-center justify-center gap-2 border font-bold py-3.5 rounded-xl shadow-sm transition-all ${
              isDisabled ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed shadow-none' : 'bg-white hover:bg-slate-100 text-[#142B4A] border-slate-300 cursor-pointer'
            }`}
          >
            <Printer size={18} /> Print Pass
          </motion.button>
        </div>

        {/* ID info */}
        <div className="mt-4 text-center">
          <div className="text-xs text-gray-400">Registered on {new Date(visitor.registered_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</div>
        </div>

      </motion.div>
    </div>
  );
}
