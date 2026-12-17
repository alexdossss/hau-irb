import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { dashboardRoleKeys, type DashboardRole } from '@/lib/dashboardRoles'
import { getSupabaseClient, requireSupabaseClient } from '@/lib/supabase'
import { AuthContext, type AuthContextValue, type UserProfile } from './AuthContext'

function messageFromError(error: unknown) {
  return error instanceof Error ? error.message : 'An unexpected authentication error occurred.'
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const supabase = getSupabaseClient()
  const [user, setUser] = useState<User | null>(null)
  const userRef = useRef<User | null>(null)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [roles, setRoles] = useState<DashboardRole[]>([])
  const [loading, setLoading] = useState(true)
  const [profileError, setProfileError] = useState<string | null>(null)

  const loadProfile = useCallback(async (activeUser: User) => {
    const client = requireSupabaseClient()
    const [profileResult, rolesResult] = await Promise.all([
      client.from('users').select('*').eq('id', activeUser.id).maybeSingle(),
      client.from('user_roles').select('role_key').eq('user_id', activeUser.id),
    ])

    if (profileResult.error) throw new Error(profileResult.error.message)
    if (rolesResult.error) throw new Error(rolesResult.error.message)
    if (!profileResult.data) {
      throw new Error('Your account profile was not found. Contact the System Administrator.')
    }

    setProfile(profileResult.data)
    setRoles(dashboardRoleKeys.filter((role) => rolesResult.data.some((assignment) => assignment.role_key === role)))
    setProfileError(null)
  }, [])

  const refreshProfile = useCallback(async (forUser?: User) => {
    const activeUser = forUser ?? userRef.current ?? undefined
    if (!activeUser) {
      setProfile(null)
      setRoles([])
      setProfileError(null)
      return
    }

    try {
      await loadProfile(activeUser)
    } catch (error) {
      setProfile(null)
      setRoles([])
      setProfileError(messageFromError(error))
      throw error
    }
  }, [loadProfile])

  useEffect(() => {
    if (!supabase) return

    let active = true
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session: Session | null) => {
      if (!active) return
      const nextUser = session?.user ?? null
      const isSameUser = nextUser?.id === userRef.current?.id
      userRef.current = nextUser
      setUser((current) => (current && nextUser && current.id === nextUser.id && current.email === nextUser.email ? current : nextUser))
      if (!nextUser) {
        setProfile(null)
        setRoles([])
        setProfileError(null)
        setLoading(false)
        return
      }
      if (isSameUser) {
        window.setTimeout(() => {
          if (active) void loadProfile(nextUser).catch(() => undefined)
        }, 0)
        return
      }
      setLoading(true)
      window.setTimeout(() => {
        if (active) {
          void refreshProfile(nextUser).catch(() => undefined).finally(() => {
            if (active) setLoading(false)
          })
        }
      }, 0)
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [supabase, loadProfile, refreshProfile])

  const signIn = useCallback(async (email: string, password: string) => {
    const client = requireSupabaseClient()
    setProfileError(null)
    const { error } = await client.auth.signInWithPassword({ email, password })
    if (error) throw error
  }, [])

  const signUp = useCallback(async (input: {
    email: string
    password: string
    fullName: string
    institutionalAffiliation: string
    contactNumber: string
  }) => {
    const client = requireSupabaseClient()
    const { data, error } = await client.auth.signUp({
      email: input.email,
      password: input.password,
      options: {
        data: {
          full_name: input.fullName,
          institutional_affiliation: input.institutionalAffiliation,
          contact_number: input.contactNumber,
          privacy_consent: 'true',
        },
      },
    })
    if (error) throw error
    if (!data.session || !data.user) {
      return { confirmationRequired: true }
    }
    userRef.current = data.user
    setUser(data.user)
    await refreshProfile(data.user)
    return { confirmationRequired: false }
  }, [refreshProfile])

  const verifySignUpCode = useCallback(async (email: string, code: string) => {
    const client = requireSupabaseClient()
    const { data, error } = await client.auth.verifyOtp({ email, token: code, type: 'email' })
    if (error) throw error
    if (data.user) {
      userRef.current = data.user
      setUser(data.user)
      await refreshProfile(data.user)
    }
  }, [refreshProfile])

  const resendSignUpCode = useCallback(async (email: string) => {
    const client = requireSupabaseClient()
    const { error } = await client.auth.resend({ type: 'signup', email })
    if (error) throw error
  }, [])

  const signOut = useCallback(async () => {
    const client = requireSupabaseClient()
    const { error } = await client.auth.signOut({ scope: 'local' })
    if (error) throw error
    userRef.current = null
    setUser(null)
    setProfile(null)
    setRoles([])
  }, [])

  const value = useMemo<AuthContextValue>(() => ({
    user,
    profile,
    roles,
    loading,
    profileError,
    isConfigured: Boolean(supabase),
    signIn,
    signUp,
    verifySignUpCode,
    resendSignUpCode,
    signOut,
    refreshProfile,
  }), [user, profile, roles, loading, profileError, supabase, signIn, signUp, verifySignUpCode, resendSignUpCode, signOut, refreshProfile])

  return <AuthContext.Provider value={{ ...value, loading: Boolean(supabase) && loading }}>{children}</AuthContext.Provider>
}
