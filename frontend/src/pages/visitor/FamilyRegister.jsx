// Family Registration page
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { UserPlus, Trash2, Users, ArrowRight } from 'lucide-react'
import { supabase, generateVisitorId } from '../../lib/supabase'
import QRCode from 'qrcode'
import toast from 'react-hot-toast'

function Input({ ...props }) {
  return <input style={{ width:'100%',padding:'10px 14px',border:'1.5px solid #E5E7EB',borderRadius:'10px',fontSize:'14px',fontFamily:'inherit',outline:'none' }}
    onFocus={e=>{e.target.style.borderColor='#F97316'}} onBlur={e=>{e.target.style.borderColor='#E5E7EB'}} {...props} />
}

const emptyMember = () => ({ full_name:'', age:'', gender:'', phone:'', relation:'' })
const RELATIONS = ['Self','Spouse','Parent','Child','Sibling','Relative','Friend']
const GENDERS   = ['Male','Female','Other']

export default function FamilyRegister() {
  const navigate = useNavigate()
  const [members, setMembers] = useState([emptyMember()])
  const [loading, setLoading] = useState(false)

  const updateMember = (i, k, v) => setMembers(ms => ms.map((m, idx) => idx===i ? {...m,[k]:v} : m))
  const addMember    = () => setMembers(ms => [...ms, emptyMember()])
  const removeMember = (i) => setMembers(ms => ms.filter((_, idx) => idx !== i))

  const submit = async () => {
    if (members.some(m => !m.full_name || !m.phone || !m.age)) {
      toast.error('Please fill Name, Phone and Age for every member'); return
    }

    // Check internal duplicate phones within the submitted family
    const memberPhones = members.map(m => m.phone.trim().replace(/\D/g, '')).filter(Boolean)
    if (new Set(memberPhones).size !== memberPhones.length) {
      toast.error('Each family member must have a distinct mobile number.'); return
    }

    setLoading(true)
    try {
      // Check if any member phone is already registered in DB
      const { data: existingVisitors } = await supabase
        .from('visitors')
        .select('phone, visitor_id, full_name')
        .in('phone', memberPhones)
        .eq('is_active', true)

      if (existingVisitors && existingVisitors.length > 0) {
        toast.error(`❌ Mobile number ${existingVisitors[0].phone} is already registered under ID: ${existingVisitors[0].visitor_id} (${existingVisitors[0].full_name}). Duplicate registration is not allowed.`, { duration: 7000 })
        setLoading(false)
        return
      }

      // First member gets the family_id as their own visitor_id
      const firstId   = await generateVisitorId()
      const family_id = firstId
      const rows      = []

      for (let i = 0; i < members.length; i++) {
        const m          = members[i]
        const cleanPhone = m.phone.trim().replace(/\D/g, '')
        const visitor_id = i === 0 ? firstId : await generateVisitorId()
        const qr_code_data = await QRCode.toDataURL(visitor_id, { width:180, margin:2, color:{dark:'#0d3a8f',light:'#ffffff'} })
        rows.push({ visitor_id, family_id, full_name:m.full_name, age:parseInt(m.age), gender:m.gender, phone:cleanPhone, qr_code_data, is_active:true })
      }

      const { error } = await supabase.from('visitors').insert(rows)
      if (error) throw error

      toast.success(`✅ ${rows.length} family members registered! Family ID: ${family_id}`)
      navigate('/visitor/register/success', { state: { visitor: rows[0] } })
    } catch(err) {
      toast.error('Registration failed: ' + err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ padding:'60px 24px', maxWidth:'700px', margin:'0 auto' }}>
      <div style={{ textAlign:'center', marginBottom:'40px' }}>
        <h1 style={{ fontSize:'32px', fontWeight:900, color:'#0A0F1E', letterSpacing:'-0.02em', marginBottom:'8px' }}>
          Family Registration
        </h1>
        <p style={{ fontSize:'16px', color:'#64748B' }}>Register your whole family together — everyone gets linked under one Family ID</p>
      </div>

      <div style={{ background:'rgba(59,130,246,0.06)', border:'1px solid rgba(59,130,246,0.15)', borderRadius:'12px', padding:'14px 18px', marginBottom:'32px', display:'flex', gap:'10px', alignItems:'flex-start', fontSize:'13px', color:'#1E40AF' }}>
        <Users size={16} style={{ flexShrink:0, marginTop:'2px' }} />
        <div>All family members will share a <strong>Family ID</strong>. If any member goes missing, we can instantly locate all linked family members using a single search.</div>
      </div>

      {members.map((m, i) => (
        <motion.div key={i} initial={{ opacity:0, y:10 }} animate={{ opacity:1, y:0 }}
          style={{ background:'#fff', border:'1px solid #E8ECF0', borderRadius:'16px', padding:'24px', marginBottom:'16px', position:'relative' }}>
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'18px' }}>
            <div style={{ display:'flex', alignItems:'center', gap:'8px' }}>
              <div style={{ width:'28px', height:'28px', background:'rgba(249,115,22,0.1)', border:'1px solid rgba(249,115,22,0.2)', borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'12px', fontWeight:800, color:'#F97316' }}>{i + 1}</div>
              <span style={{ fontSize:'14px', fontWeight:700, color:'#0A0F1E' }}>
                {i === 0 ? 'Primary Member (Head of Family)' : `Member ${i + 1}`}
              </span>
            </div>
            {i > 0 && (
              <button onClick={() => removeMember(i)} style={{ background:'transparent', border:'none', cursor:'pointer', color:'#EF4444', display:'flex', alignItems:'center', gap:'4px', fontSize:'12px', fontWeight:600, padding:'4px 8px' }}>
                <Trash2 size={14} /> Remove
              </button>
            )}
          </div>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'12px' }}>
            <div style={{ gridColumn:'1/-1' }}>
              <label style={{ fontSize:'12px', fontWeight:600, color:'#374151', display:'block', marginBottom:'5px' }}>Full Name *</label>
              <Input placeholder="Full name" value={m.full_name} onChange={e=>updateMember(i,'full_name',e.target.value)} />
            </div>
            <div>
              <label style={{ fontSize:'12px', fontWeight:600, color:'#374151', display:'block', marginBottom:'5px' }}>Age *</label>
              <Input type="number" placeholder="Age" min="1" max="120" value={m.age} onChange={e=>updateMember(i,'age',e.target.value)} />
            </div>
            <div>
              <label style={{ fontSize:'12px', fontWeight:600, color:'#374151', display:'block', marginBottom:'5px' }}>Mobile *</label>
              <Input type="tel" placeholder="10-digit number" value={m.phone} onChange={e=>updateMember(i,'phone',e.target.value)} />
            </div>
            <div>
              <label style={{ fontSize:'12px', fontWeight:600, color:'#374151', display:'block', marginBottom:'5px' }}>Gender</label>
              <select style={{ width:'100%',padding:'10px 14px',border:'1.5px solid #E5E7EB',borderRadius:'10px',fontSize:'14px',fontFamily:'inherit',outline:'none',background:'#fff' }} value={m.gender} onChange={e=>updateMember(i,'gender',e.target.value)}>
                <option value="">Select</option>
                {GENDERS.map(g=><option key={g}>{g}</option>)}
              </select>
            </div>
            <div>
              <label style={{ fontSize:'12px', fontWeight:600, color:'#374151', display:'block', marginBottom:'5px' }}>Relation to Head</label>
              <select style={{ width:'100%',padding:'10px 14px',border:'1.5px solid #E5E7EB',borderRadius:'10px',fontSize:'14px',fontFamily:'inherit',outline:'none',background:'#fff' }} value={m.relation} onChange={e=>updateMember(i,'relation',e.target.value)}>
                <option value="">Select</option>
                {RELATIONS.map(r=><option key={r}>{r}</option>)}
              </select>
            </div>
          </div>
        </motion.div>
      ))}

      {members.length < 8 && (
        <button onClick={addMember} style={{ width:'100%', padding:'14px', border:'2px dashed #E5E7EB', borderRadius:'14px', background:'transparent', cursor:'pointer', color:'#64748B', fontSize:'14px', fontWeight:600, display:'flex', alignItems:'center', justifyContent:'center', gap:'8px', marginBottom:'24px', transition:'all 0.2s', fontFamily:'inherit' }}
          onMouseEnter={e=>{e.target.style.borderColor='#F97316';e.target.style.color='#F97316'}}
          onMouseLeave={e=>{e.target.style.borderColor='#E5E7EB';e.target.style.color='#64748B'}}>
          <UserPlus size={16} /> Add Another Family Member
        </button>
      )}

      <div style={{ display:'flex', gap:'10px', justifyContent:'space-between' }}>
        <Link to="/visitor/register" style={{ display:'flex', alignItems:'center', gap:'6px', padding:'12px 20px', border:'1.5px solid #E5E7EB', borderRadius:'10px', color:'#374151', textDecoration:'none', fontSize:'14px', fontWeight:600 }}>
          ← Individual Registration
        </Link>
        <button onClick={submit} disabled={loading} className="btn btn-primary" style={{ padding:'12px 28px', fontSize:'14px', borderRadius:'10px', gap:'8px' }}>
          {loading ? 'Registering…' : `Register ${members.length} Member${members.length>1?'s':''}`}
          {!loading && <ArrowRight size={16} />}
        </button>
      </div>
    </div>
  )
}
