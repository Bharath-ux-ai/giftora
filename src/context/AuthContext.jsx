import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { isSupabaseConfigured, supabase } from '../lib/supabase.js'
import { normalizeMobile } from '../lib/validation.js'
import { fetchProfile, fetchUserRole, updateProfile as saveProfile } from '../services/auth.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [role, setRole] = useState(null)
  const [metaUserId, setMetaUserId] = useState(null)
  const [loading, setLoading] = useState(isSupabaseConfigured)

  const loadAccountMeta = useCallback(async (user) => {
    if (!user) {
      setProfile(null)
      setRole(null)
      return
    }
    try {
      const [p, r] = await Promise.all([fetchProfile(user.id), fetchUserRole(user.id)])
      setProfile(p)
      setRole(r)
    } catch {
      setProfile({ id: user.id, fullName: user.user_metadata?.full_name ?? '', phone: user.user_metadata?.phone ?? '', email: user.email ?? '' })
      setRole(null)
    }
    setMetaUserId(user.id)
  }, [])

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false)
      return
    }

    let cancelled = false
    supabase.auth.getSession().then(async ({ data }) => {
      if (cancelled) return
      const nextSession = data.session ?? null
      setSession(nextSession)
      await loadAccountMeta(nextSession?.user ?? null)
      if (!cancelled) setLoading(false)
    })

    const { data: sub } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession ?? null)
      loadAccountMeta(nextSession?.user ?? null)
    })

    return () => {
      cancelled = true
      sub.subscription.unsubscribe()
    }
  }, [loadAccountMeta])

  const requireAuth = () => {
    if (!isSupabaseConfigured || !supabase) throw new Error('Accounts are not configured yet.')
    return supabase
  }

  const signIn = useCallback(async ({ email, password }) => {
    const client = requireAuth()
    const { data, error } = await client.auth.signInWithPassword({ email: email.trim(), password })
    if (error) throw new Error(error.message)
    return data
  }, [])

  const signUp = useCallback(async ({ fullName, email, phone, password }) => {
    const client = requireAuth()
    const normalizedPhone = phone?.trim() ? normalizeMobile(phone) : undefined
    const { data, error } = await client.auth.signUp({
      email: email.trim(),
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/account`,
        data: {
          full_name: fullName.trim(),
          ...(normalizedPhone ? { phone: normalizedPhone } : {}),
        },
      },
    })
    if (error) throw new Error(error.message)
    return data
  }, [])

  const signOut = useCallback(async () => {
    const client = requireAuth()
    const { error } = await client.auth.signOut()
    if (error) throw new Error(error.message)
    setSession(null)
    setProfile(null)
    setRole(null)
  }, [])

  const requestPasswordReset = useCallback(async (email, redirectPath = '/reset-password') => {
    const client = requireAuth()
    const { error } = await client.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}${redirectPath}`,
    })
    if (error) throw new Error(error.message)
  }, [])

  const updateEmail = useCallback(async (email) => {
    const client = requireAuth()
    const clean = email.trim()
    const { data, error } = await client.auth.updateUser(
      { email: clean },
      { emailRedirectTo: `${window.location.origin}/admin` },
    )
    if (error) throw new Error(error.message)
    return data
  }, [])

  const updatePassword = useCallback(async (password) => {
    const client = requireAuth()
    const { error } = await client.auth.updateUser({ password })
    if (error) throw new Error(error.message)
  }, [])

  const updateProfile = useCallback(
    async ({ fullName, phone }) => {
      if (!session?.user) throw new Error('Please sign in first.')
      const updated = await saveProfile(session.user.id, { fullName, phone, email: session.user.email })
      setProfile(updated)
      return updated
    },
    [session],
  )

  const refreshProfile = useCallback(() => loadAccountMeta(session?.user ?? null), [loadAccountMeta, session])

  const value = useMemo(
    () => ({
      configured: isSupabaseConfigured,
      loading,
      accountReady: !session?.user || metaUserId === session.user.id,
      session,
      user: session?.user ?? null,
      profile,
      role,
      signIn,
      signUp,
      signOut,
      requestPasswordReset,
      updateEmail,
      updatePassword,
      updateProfile,
      refreshProfile,
    }),
    [loading, session, metaUserId, profile, role, signIn, signUp, signOut, requestPasswordReset, updateEmail, updatePassword, updateProfile, refreshProfile],
  )

  return <AuthContext value={value}>{children}</AuthContext>
}

export const useAuth = () => useContext(AuthContext)
