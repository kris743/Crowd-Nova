import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Users, User, Hash, Phone, MapPin, PlusCircle, ChevronRight, AlertCircle } from 'lucide-react';
import { supabase } from '../../lib/supabase';

export default function VisitorFamily() {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [familyId, setFamilyId] = useState(null);
  const [visitor, setVisitor] = useState(null);

  useEffect(() => {
    (async () => {
      const vid = localStorage.getItem('visitor_id');
      let q = supabase.from('visitors').select('*').eq('is_active', true);
      if (vid) q = q.eq('visitor_id', vid);
      else q = q.order('registered_at', { ascending: false }).limit(1);
      const { data } = await q;
      if (data?.length) {
        const v = data[0];
        setVisitor(v);
        setFamilyId(v.family_id);
        if (v.family_id) {
          const { data: fam } = await supabase
            .from('visitors')
            .select('*')
            .eq('family_id', v.family_id)
            .eq('is_active', true);
          setMembers(fam || []);
        } else {
          setMembers([v]);
        }
      }
      setLoading(false);
    })();
  }, []);

  const genderColor = (g) => {
    if (!g) return 'bg-gray-100 text-gray-600';
    return g.toLowerCase() === 'male' ? 'bg-blue-50 text-blue-700' : g.toLowerCase() === 'female' ? 'bg-pink-50 text-pink-700' : 'bg-purple-50 text-purple-700';
  };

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
            <Users size={16} /> Family Registration
          </div>
          <h1 className="text-3xl font-bold text-gray-900">My Family</h1>
          <p className="text-gray-500 mt-1">All members linked to your registration</p>
        </div>

        {/* Family ID Card */}
        {familyId && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
            className="bg-gradient-to-r from-orange-500 to-amber-500 rounded-2xl p-6 mb-6 text-white"
          >
            <div className="flex items-center gap-3 mb-2">
              <Hash size={20} />
              <span className="text-sm font-medium opacity-90">Family ID</span>
            </div>
            <div className="text-3xl font-black tracking-wider font-mono">{familyId}</div>
            <div className="text-sm opacity-80 mt-2">{members.length} member{members.length !== 1 ? 's' : ''} registered together</div>
          </motion.div>
        )}

        {/* Members */}
        {members.length === 0 ? (
          <div className="text-center py-16 bg-gray-50 rounded-2xl">
            <AlertCircle className="mx-auto mb-3 text-gray-300" size={48} />
            <p className="text-gray-500">No family members found. Register to get started.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {members.map((m, i) => (
              <motion.div
                key={m.visitor_id}
                initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.08 }}
                className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center text-orange-600 font-bold text-lg flex-shrink-0">
                    {m.full_name?.charAt(0)?.toUpperCase() || '?'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-bold text-gray-900">{m.full_name}</h3>
                      {m.visitor_id === visitor?.visitor_id && (
                        <span className="text-xs bg-orange-100 text-orange-700 px-2 py-0.5 rounded-full font-medium">You</span>
                      )}
                      {m.gender && (
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${genderColor(m.gender)}`}>{m.gender}</span>
                      )}
                    </div>
                    <div className="text-xs font-mono text-gray-400 mt-0.5">ID: {m.visitor_id}</div>
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      {m.phone && (
                        <div className="flex items-center gap-1.5 text-xs text-gray-500">
                          <Phone size={12} className="text-gray-400" /> {m.phone}
                        </div>
                      )}
                      {(m.city || m.state) && (
                        <div className="flex items-center gap-1.5 text-xs text-gray-500">
                          <MapPin size={12} className="text-gray-400" /> {[m.city, m.state].filter(Boolean).join(', ')}
                        </div>
                      )}
                      {m.age && (
                        <div className="flex items-center gap-1.5 text-xs text-gray-500">
                          <User size={12} className="text-gray-400" /> Age {m.age}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 bg-green-50 rounded-full flex items-center justify-center">
                      <div className="w-2 h-2 bg-green-500 rounded-full" />
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}

        {/* Add More */}
        <motion.a
          href="/visitor/family-register"
          whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
          className="mt-6 flex items-center justify-between w-full bg-orange-50 hover:bg-orange-100 border-2 border-dashed border-orange-200 rounded-2xl p-5 text-orange-600 font-semibold transition-colors"
        >
          <div className="flex items-center gap-3">
            <PlusCircle size={22} />
            <div>
              <div>Add More Family Members</div>
              <div className="text-xs font-normal text-orange-400 mt-0.5">Register additional members under this family ID</div>
            </div>
          </div>
          <ChevronRight size={18} />
        </motion.a>

        {/* Info */}
        <div className="mt-6 bg-blue-50 rounded-xl p-4 text-sm text-blue-700">
          <p className="font-semibold mb-1">ℹ️ Family Linking</p>
          <p className="text-blue-600 text-xs leading-relaxed">
            All family members share a common Family ID. If a member goes missing, our Lost & Found team can quickly locate all linked members using this ID.
          </p>
        </div>

      </motion.div>
    </div>
  );
}
