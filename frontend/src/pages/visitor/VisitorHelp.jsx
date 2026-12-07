import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Phone, AlertTriangle, Search, Send, CheckCircle, ChevronDown, ChevronUp, User, MapPin, FileText } from 'lucide-react';
import { supabase } from '../../lib/supabase';

const HELPLINE = '1800-XXX-SIMHA';

const faqs = [
  { q: 'How do I report a missing family member?', a: 'Use the "Report Missing Person" form below. Include their name, age, description, and last known location. Our team will start searching immediately.' },
  { q: 'What should I do in a medical emergency?', a: 'Call our helpline immediately. Also use the Emergency Report form below — our team will dispatch medical assistance to your location.' },
  { q: 'Where are the help centers located?', a: 'Help centers are at all major gates and the central information booth near the Main Ghat. Look for orange banners.' },
  { q: 'How can I find my family if separated?', a: 'Go to the nearest help center with your Family ID. Staff can track all family members via their QR pass scans.' },
];

export default function VisitorHelp() {
  const [tab, setTab] = useState('emergency');
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [openFaq, setOpenFaq] = useState(null);

  const [emForm, setEmForm] = useState({ type: 'Medical', location: '', description: '' });
  const [mpForm, setMpForm] = useState({ person_name: '', age: '', gender: '', description: '', last_seen_checkpoint: '' });

  const submitEmergency = async (e) => {
    e.preventDefault();
    setLoading(true);
    const vid = localStorage.getItem('visitor_id');
    await supabase.from('emergencies').insert([{
      emergency_type: emForm.type,
      location_name: emForm.location,
      description: emForm.description,
      reported_by: vid || 'visitor',
      status: 'Open',
      priority: emForm.type === 'Medical' ? 'High' : 'Medium',
      reported_at: new Date().toISOString(),
    }]);
    setLoading(false);
    setSubmitted(true);
  };

  const submitMissing = async (e) => {
    e.preventDefault();
    setLoading(true);
    const vid = localStorage.getItem('visitor_id');
    await supabase.from('missing_persons').insert([{
      ...mpForm,
      reported_by: vid || 'visitor',
      status: 'Open',
      reported_at: new Date().toISOString(),
    }]);
    setLoading(false);
    setSubmitted(true);
  };

  const reset = () => { setSubmitted(false); setEmForm({ type: 'Medical', location: '', description: '' }); setMpForm({ person_name: '', age: '', gender: '', description: '', last_seen_checkpoint: '' }); };

  return (
    <div className="max-w-2xl mx-auto px-4 py-10">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>

        {/* Header */}
        <div className="mb-6">
          <div className="inline-flex items-center gap-2 bg-red-50 text-red-600 px-4 py-2 rounded-full text-sm font-semibold mb-4">
            <AlertTriangle size={16} /> Help & Emergency
          </div>
          <h1 className="text-3xl font-bold text-gray-900">Need Assistance?</h1>
          <p className="text-gray-500 mt-1">We're here to help 24/7 during Simhastha 2028</p>
        </div>

        {/* Helpline Banner */}
        <motion.div
          whileHover={{ scale: 1.01 }}
          className="bg-red-500 text-white rounded-2xl p-5 mb-6 flex items-center gap-4"
        >
          <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center flex-shrink-0">
            <Phone size={24} />
          </div>
          <div>
            <div className="text-sm opacity-90 font-medium">24/7 Emergency Helpline</div>
            <div className="text-2xl font-black tracking-wide">{HELPLINE}</div>
            <div className="text-xs opacity-80 mt-0.5">Available round the clock · Free to call</div>
          </div>
        </motion.div>

        {/* Tabs */}
        <div className="flex gap-2 bg-gray-100 p-1 rounded-xl mb-6">
          {[
            { id: 'emergency', label: 'Report Emergency', Icon: AlertTriangle },
            { id: 'missing', label: 'Missing Person', Icon: Search },
          ].map(({ id, label, Icon }) => (
            <button
              key={id} onClick={() => { setTab(id); setSubmitted(false); }}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold transition-all ${tab === id ? 'bg-white shadow text-gray-900' : 'text-gray-500 hover:text-gray-700'}`}
            >
              <Icon size={15} /> {label}
            </button>
          ))}
        </div>

        {/* Forms */}
        <AnimatePresence mode="wait">
          {submitted ? (
            <motion.div key="success" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
              className="bg-green-50 border border-green-100 rounded-2xl p-8 text-center"
            >
              <CheckCircle className="mx-auto mb-3 text-green-500" size={48} />
              <h3 className="text-xl font-bold text-green-800 mb-2">Report Submitted!</h3>
              <p className="text-green-700 text-sm mb-6">Our team has received your report and will respond immediately. Keep your phone available.</p>
              <button onClick={reset} className="bg-green-500 text-white font-semibold px-6 py-2.5 rounded-xl hover:bg-green-600 transition-colors">Submit Another</button>
            </motion.div>
          ) : tab === 'emergency' ? (
            <motion.form key="em" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onSubmit={submitEmergency}
              className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-4"
            >
              <h3 className="font-bold text-gray-900 flex items-center gap-2"><AlertTriangle size={18} className="text-red-500" /> Emergency Report</h3>

              <div>
                <label className="text-sm font-semibold text-gray-700 block mb-2">Emergency Type</label>
                <select value={emForm.type} onChange={e => setEmForm(p => ({ ...p, type: e.target.value }))}
                  className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300"
                >
                  {['Medical', 'Missing Person', 'Fire', 'Stampede Risk', 'Theft/Crime', 'Other'].map(t => <option key={t}>{t}</option>)}
                </select>
              </div>

              <div>
                <label className="text-sm font-semibold text-gray-700 block mb-2">Your Current Location</label>
                <div className="relative">
                  <MapPin size={16} className="absolute left-3 top-3.5 text-gray-400" />
                  <input value={emForm.location} onChange={e => setEmForm(p => ({ ...p, location: e.target.value }))}
                    className="w-full border border-gray-200 rounded-xl pl-9 pr-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300"
                    placeholder="e.g. Main Ghat, Gate 2, Zone A" required
                  />
                </div>
              </div>

              <div>
                <label className="text-sm font-semibold text-gray-700 block mb-2">Description</label>
                <textarea value={emForm.description} onChange={e => setEmForm(p => ({ ...p, description: e.target.value }))}
                  rows={3} className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300 resize-none"
                  placeholder="Describe the situation briefly..." required
                />
              </div>

              <motion.button type="submit" disabled={loading}
                whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.98 }}
                className="w-full bg-red-500 hover:bg-red-600 text-white font-bold py-3 rounded-xl flex items-center justify-center gap-2 transition-colors"
              >
                {loading ? <div className="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full" /> : <><Send size={16} /> Submit Emergency Report</>}
              </motion.button>
            </motion.form>
          ) : (
            <motion.form key="mp" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onSubmit={submitMissing}
              className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-4"
            >
              <h3 className="font-bold text-gray-900 flex items-center gap-2"><Search size={18} className="text-orange-500" /> Report Missing Person</h3>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-semibold text-gray-700 block mb-2">Name of Missing Person</label>
                  <input value={mpForm.person_name} onChange={e => setMpForm(p => ({ ...p, person_name: e.target.value }))}
                    className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300"
                    placeholder="Full Name" required
                  />
                </div>
                <div>
                  <label className="text-sm font-semibold text-gray-700 block mb-2">Age</label>
                  <input type="number" value={mpForm.age} onChange={e => setMpForm(p => ({ ...p, age: e.target.value }))}
                    className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300"
                    placeholder="Age" min="1" max="120"
                  />
                </div>
              </div>

              <div>
                <label className="text-sm font-semibold text-gray-700 block mb-2">Gender</label>
                <select value={mpForm.gender} onChange={e => setMpForm(p => ({ ...p, gender: e.target.value }))}
                  className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300"
                >
                  <option value="">Select Gender</option>
                  <option>Male</option><option>Female</option><option>Other</option>
                </select>
              </div>

              <div>
                <label className="text-sm font-semibold text-gray-700 block mb-2">Physical Description</label>
                <textarea value={mpForm.description} onChange={e => setMpForm(p => ({ ...p, description: e.target.value }))}
                  rows={3} className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300 resize-none"
                  placeholder="Clothing color, height, any identifying features..." required
                />
              </div>

              <div>
                <label className="text-sm font-semibold text-gray-700 block mb-2">Last Seen Location</label>
                <input value={mpForm.last_seen_checkpoint} onChange={e => setMpForm(p => ({ ...p, last_seen_checkpoint: e.target.value }))}
                  className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300"
                  placeholder="e.g. Near Main Ghat, Gate 3" required
                />
              </div>

              <motion.button type="submit" disabled={loading}
                whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.98 }}
                className="w-full bg-orange-500 hover:bg-orange-600 text-white font-bold py-3 rounded-xl flex items-center justify-center gap-2 transition-colors"
              >
                {loading ? <div className="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full" /> : <><Send size={16} /> Submit Missing Person Report</>}
              </motion.button>
            </motion.form>
          )}
        </AnimatePresence>

        {/* FAQ */}
        <div className="mt-8">
          <h2 className="text-lg font-bold text-gray-900 mb-4">Frequently Asked Questions</h2>
          <div className="space-y-3">
            {faqs.map((f, i) => (
              <div key={i} className="bg-white border border-gray-100 rounded-xl overflow-hidden">
                <button className="w-full flex items-center justify-between p-4 text-left" onClick={() => setOpenFaq(openFaq === i ? null : i)}>
                  <span className="font-medium text-gray-800 text-sm">{f.q}</span>
                  {openFaq === i ? <ChevronUp size={16} className="text-gray-400 flex-shrink-0" /> : <ChevronDown size={16} className="text-gray-400 flex-shrink-0" />}
                </button>
                <AnimatePresence>
                  {openFaq === i && (
                    <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="overflow-hidden">
                      <div className="px-4 pb-4 text-sm text-gray-600 leading-relaxed border-t border-gray-50 pt-3">{f.a}</div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ))}
          </div>
        </div>

      </motion.div>
    </div>
  );
}
