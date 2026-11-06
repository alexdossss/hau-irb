import type { DashboardRole } from './dashboardRoles'
import type { Department } from './departments'

type Table<Row, Insert, Update = Partial<Insert>> = {
  Row: Row
  Insert: Insert
  Update: Update
  Relationships: []
}

export type Database = {
  public: {
    Tables: {
      users: Table<
        {
          id: string
          public_account_id: string
          email: string
          full_name: string
          institutional_affiliation: Department | null
          contact_number: string | null
          account_status: string
          control_number: string | null
          moa_file_path: string | null
          created_at: string
        },
        {
          id: string
          public_account_id?: string
          email: string
          full_name: string
          institutional_affiliation?: Department | null
          contact_number?: string | null
          account_status?: string
          control_number?: string | null
          moa_file_path?: string | null
          created_at?: string
        }
      >
      roles: Table<
        { role_key: DashboardRole; role_name: string },
        { role_key: DashboardRole; role_name: string }
      >
      user_roles: Table<
        { user_id: string; role_key: DashboardRole; assigned_by: string | null; assigned_at: string },
        { user_id: string; role_key: DashboardRole; assigned_by?: string | null; assigned_at?: string }
      >
    }
    Views: Record<string, never>
    Functions: {
      set_user_role: {
        Args: { target_user_id: string; target_role_key: DashboardRole; enabled: boolean }
        Returns: undefined
      }
      set_user_department: {
        Args: { target_user_id: string; target_department: Department }
        Returns: undefined
      }
    }
    Enums: { department: Department }
    CompositeTypes: Record<string, never>
  }
}
