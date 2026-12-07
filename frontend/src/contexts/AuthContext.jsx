import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

const AuthContext = createContext(null)

// Role hierarchy
export const ROLES = {
  SUPER_ADMIN: 'super_admin',
  VOLUNTEER:   'volunteer',
  MEDICAL:     'medical',
  VISITOR:     'visitor',
}

export function AuthProvider({ children }) {
  const [user, setUser]     = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null)
      if (session?.user) fetchProfile(session.user.id)
      else setLoading(false)
    })

    // Listen to auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
      if (session?.user) fetchProfile(session.user.id)
      else { setProfile(null); setLoading(false) }
    })

    return () => subscription.unsubscribe()
  }, [])

  const fetchProfile = async (userId) => {
    const { data } = await supabase.from('user_profiles').select('*').eq('id', userId).single()
    setProfile(data || { role: ROLES.VISITOR })
    setLoading(false)
  }

  const signIn = async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    return { data, error }
  }

  const signUp = async (email, password, meta = {}) => {
    const { data, error } = await supabase.auth.signUp({
      email, password,
      options: { data: meta }
    })
    return { data, error }
  }

  const signOut = async () => {
    await supabase.auth.signOut()
    setUser(null); setProfile(null)
  }

  const role = profile?.role || null

  const isAdmin     = role === ROLES.SUPER_ADMIN
  const isVolunteer = role === ROLES.VOLUNTEER || role === ROLES.SUPER_ADMIN
  const isMedical   = role === ROLES.MEDICAL   || role === ROLES.SUPER_ADMIN
  const isVisitor   = !!user

  return (
    <AuthContext.Provider value={{
      user, profile, loading,
      role, isAdmin, isVolunteer, isMedical, isVisitor,
      signIn, signUp, signOut,
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}

// Protected route guard helper
export function useRequireRole(requiredRole) {
  const { role, loading } = useAuth()
  return { allowed: !loading && role === requiredRole, loading }
}
