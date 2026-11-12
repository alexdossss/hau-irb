import { createContext } from 'react'
import type { User } from '@supabase/supabase-js'
import type { DashboardRole } from '@/lib/dashboardRoles'
import type { Database } from '@/lib/supabase.types'

export type UserProfile = Database['public']['Tables']['users']['Row']

export type AuthContextValue = {
  user: User | null
  profile: UserProfile | null
  roles: DashboardRole[]
  loading: boolean
  profileError: string | null
  isConfigured: boolean
  signIn: (email: string, password: string) => Promise<void>
  signUp: (input: {
    email: string
    password: string
    fullName: string
    institutionalAffiliation: string
    contactNumber: string
  }) => Promise<{ confirmationRequired: boolean }>
  verifySignUpCode: (email: string, code: string) => Promise<void>
  resendSignUpCode: (email: string) => Promise<void>
  signOut: () => Promise<void>
  refreshProfile: (forUser?: User) => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)
