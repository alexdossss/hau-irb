export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      appeals: {
        Row: {
          appealed_decision_id: string
          filed_at: string
          filed_by: string | null
          grounds: string
          id: string
          meeting_id: string | null
          protocol_id: string
          resolution_decision_id: string | null
          resolved_at: string | null
        }
        ComputedFields: never
        Insert: {
          appealed_decision_id: string
          filed_at?: string
          filed_by?: string | null
          grounds: string
          id?: string
          meeting_id?: string | null
          protocol_id: string
          resolution_decision_id?: string | null
          resolved_at?: string | null
        }
        Update: {
          appealed_decision_id?: string
          filed_at?: string
          filed_by?: string | null
          grounds?: string
          id?: string
          meeting_id?: string | null
          protocol_id?: string
          resolution_decision_id?: string | null
          resolved_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "appeals_appealed_decision_id_fkey"
            columns: ["appealed_decision_id"]
            isOneToOne: false
            referencedRelation: "decisions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appeals_filed_by_fkey"
            columns: ["filed_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appeals_meeting_id_fkey"
            columns: ["meeting_id"]
            isOneToOne: false
            referencedRelation: "meetings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appeals_protocol_id_fkey"
            columns: ["protocol_id"]
            isOneToOne: false
            referencedRelation: "protocols"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appeals_resolution_decision_id_fkey"
            columns: ["resolution_decision_id"]
            isOneToOne: false
            referencedRelation: "decisions"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          acting_role: string | null
          action: string
          created_at: string
          details: NonNullable<Json>
          entry_hash: string | null
          id: number
          previous_hash: string | null
          protocol_id: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          acting_role?: string | null
          action: string
          created_at?: string
          details?: NonNullable<Json>
          entry_hash?: string | null
          id?: never
          previous_hash?: string | null
          protocol_id?: string | null
          user_id?: string | null
        }
        Update: {
          acting_role?: string | null
          action?: string
          created_at?: string
          details?: NonNullable<Json>
          entry_hash?: string | null
          id?: never
          previous_hash?: string | null
          protocol_id?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_logs_acting_role_fkey"
            columns: ["acting_role"]
            isOneToOne: false
            referencedRelation: "roles"
            referencedColumns: ["role_key"]
          },
          {
            foreignKeyName: "audit_logs_protocol_id_fkey"
            columns: ["protocol_id"]
            isOneToOne: false
            referencedRelation: "protocols"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audit_logs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      board_deliberations: {
        Row: {
          created_at: string
          id: string
          meeting_id: string
          member_user_id: string
          notes: string | null
          protocol_id: string
          recused: boolean
          updated_at: string
          vote: Database["public"]["Enums"]["board_vote"] | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          meeting_id: string
          member_user_id: string
          notes?: string | null
          protocol_id: string
          recused?: boolean
          updated_at?: string
          vote?: Database["public"]["Enums"]["board_vote"] | null
        }
        Update: {
          created_at?: string
          id?: string
          meeting_id?: string
          member_user_id?: string
          notes?: string | null
          protocol_id?: string
          recused?: boolean
          updated_at?: string
          vote?: Database["public"]["Enums"]["board_vote"] | null
        }
        Relationships: [
          {
            foreignKeyName: "board_deliberations_meeting_id_fkey"
            columns: ["meeting_id"]
            isOneToOne: false
            referencedRelation: "meetings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "board_deliberations_member_user_id_fkey"
            columns: ["member_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "board_deliberations_protocol_id_fkey"
            columns: ["protocol_id"]
            isOneToOne: false
            referencedRelation: "protocols"
            referencedColumns: ["id"]
          },
        ]
      }
      board_documents: {
        Row: {
          document_code: string | null
          document_type: Database["public"]["Enums"]["board_document_type"]
          effective_date: string | null
          file_path: string
          id: string
          is_current: boolean
          title: string
          updated_at: string
          updated_by: string | null
          version_label: string | null
        }
        ComputedFields: never
        Insert: {
          document_code?: string | null
          document_type: Database["public"]["Enums"]["board_document_type"]
          effective_date?: string | null
          file_path: string
          id?: string
          is_current?: boolean
          title: string
          updated_at?: string
          updated_by?: string | null
          version_label?: string | null
        }
        Update: {
          document_code?: string | null
          document_type?: Database["public"]["Enums"]["board_document_type"]
          effective_date?: string | null
          file_path?: string
          id?: string
          is_current?: boolean
          title?: string
          updated_at?: string
          updated_by?: string | null
          version_label?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "board_documents_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      coi_declarations: {
        Row: {
          assignment_id: string
          declared_at: string
          details: string | null
          has_conflict: boolean
          id: string
        }
        ComputedFields: never
        Insert: {
          assignment_id: string
          declared_at?: string
          details?: string | null
          has_conflict: boolean
          id?: string
        }
        Update: {
          assignment_id?: string
          declared_at?: string
          details?: string | null
          has_conflict?: boolean
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "coi_declarations_assignment_id_fkey"
            columns: ["assignment_id"]
            isOneToOne: true
            referencedRelation: "reviewer_assignments"
            referencedColumns: ["id"]
          },
        ]
      }
      completeness_checks: {
        Row: {
          automated_result: Database["public"]["Enums"]["completeness_result"]
          checked_at: string | null
          checked_by: string | null
          created_at: string
          id: string
          missing_document_types: Database["public"]["Enums"]["document_type"][]
          override_justification: string | null
          protocol_id: string
          secretariat_result:
            | Database["public"]["Enums"]["completeness_result"]
            | null
        }
        ComputedFields: never
        Insert: {
          automated_result: Database["public"]["Enums"]["completeness_result"]
          checked_at?: string | null
          checked_by?: string | null
          created_at?: string
          id?: string
          missing_document_types?: Database["public"]["Enums"]["document_type"][]
          override_justification?: string | null
          protocol_id: string
          secretariat_result?:
            | Database["public"]["Enums"]["completeness_result"]
            | null
        }
        Update: {
          automated_result?: Database["public"]["Enums"]["completeness_result"]
          checked_at?: string | null
          checked_by?: string | null
          created_at?: string
          id?: string
          missing_document_types?: Database["public"]["Enums"]["document_type"][]
          override_justification?: string | null
          protocol_id?: string
          secretariat_result?:
            | Database["public"]["Enums"]["completeness_result"]
            | null
        }
        Relationships: [
          {
            foreignKeyName: "completeness_checks_checked_by_fkey"
            columns: ["checked_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "completeness_checks_protocol_id_fkey"
            columns: ["protocol_id"]
            isOneToOne: false
            referencedRelation: "protocols"
            referencedColumns: ["id"]
          },
        ]
      }
      decisions: {
        Row: {
          acknowledged_at: string | null
          approval_expiry_date: string | null
          approval_start_date: string | null
          consolidated_recommendation: string | null
          decided_at: string
          final_decision: Database["public"]["Enums"]["review_recommendation"]
          id: string
          issued_by: string | null
          letter_file_path: string | null
          letter_form_code: string | null
          protocol_id: string
          review_round: number
          sent_at: string | null
        }
        ComputedFields: never
        Insert: {
          acknowledged_at?: string | null
          approval_expiry_date?: string | null
          approval_start_date?: string | null
          consolidated_recommendation?: string | null
          decided_at?: string
          final_decision: Database["public"]["Enums"]["review_recommendation"]
          id?: string
          issued_by?: string | null
          letter_file_path?: string | null
          letter_form_code?: string | null
          protocol_id: string
          review_round?: number
          sent_at?: string | null
        }
        Update: {
          acknowledged_at?: string | null
          approval_expiry_date?: string | null
          approval_start_date?: string | null
          consolidated_recommendation?: string | null
          decided_at?: string
          final_decision?: Database["public"]["Enums"]["review_recommendation"]
          id?: string
          issued_by?: string | null
          letter_file_path?: string | null
          letter_form_code?: string | null
          protocol_id?: string
          review_round?: number
          sent_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "decisions_issued_by_fkey"
            columns: ["issued_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "decisions_protocol_id_fkey"
            columns: ["protocol_id"]
            isOneToOne: false
            referencedRelation: "protocols"
            referencedColumns: ["id"]
          },
        ]
      }
      document_versions: {
        Row: {
          document_id: string
          file_name: string
          file_path: string
          footer_date: string | null
          footer_version: string | null
          id: string
          mime_type: string | null
          size_bytes: number | null
          uploaded_at: string
          uploaded_by: string | null
          version_number: number
          version_source: Database["public"]["Enums"]["version_source"] | null
        }
        ComputedFields: never
        Insert: {
          document_id: string
          file_name: string
          file_path: string
          footer_date?: string | null
          footer_version?: string | null
          id?: string
          mime_type?: string | null
          size_bytes?: number | null
          uploaded_at?: string
          uploaded_by?: string | null
          version_number: number
          version_source?: Database["public"]["Enums"]["version_source"] | null
        }
        Update: {
          document_id?: string
          file_name?: string
          file_path?: string
          footer_date?: string | null
          footer_version?: string | null
          id?: string
          mime_type?: string | null
          size_bytes?: number | null
          uploaded_at?: string
          uploaded_by?: string | null
          version_number?: number
          version_source?: Database["public"]["Enums"]["version_source"] | null
        }
        Relationships: [
          {
            foreignKeyName: "document_versions_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "document_versions_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      documents: {
        Row: {
          created_at: string
          created_by: string | null
          document_type: Database["public"]["Enums"]["document_type"]
          id: string
          protocol_id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          document_type: Database["public"]["Enums"]["document_type"]
          id?: string
          protocol_id: string
          title: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          document_type?: Database["public"]["Enums"]["document_type"]
          id?: string
          protocol_id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "documents_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_protocol_id_fkey"
            columns: ["protocol_id"]
            isOneToOne: false
            referencedRelation: "protocols"
            referencedColumns: ["id"]
          },
        ]
      }
      external_application_attempts: {
        Row: {
          application_id: string
          attempt_number: number
          contact_number: string | null
          control_number: string
          decided_at: string | null
          decided_by: string | null
          final_status:
            | Database["public"]["Enums"]["external_application_status"]
            | null
          full_name: string
          id: string
          institution: string
          moa_file_path: string
          rejection_message: string | null
          submitted_at: string
        }
        ComputedFields: never
        Insert: {
          application_id: string
          attempt_number: number
          contact_number?: string | null
          control_number: string
          decided_at?: string | null
          decided_by?: string | null
          final_status?:
            | Database["public"]["Enums"]["external_application_status"]
            | null
          full_name: string
          id?: string
          institution: string
          moa_file_path: string
          rejection_message?: string | null
          submitted_at: string
        }
        Update: {
          application_id?: string
          attempt_number?: number
          contact_number?: string | null
          control_number?: string
          decided_at?: string | null
          decided_by?: string | null
          final_status?:
            | Database["public"]["Enums"]["external_application_status"]
            | null
          full_name?: string
          id?: string
          institution?: string
          moa_file_path?: string
          rejection_message?: string | null
          submitted_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "external_application_attempts_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "external_applications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "external_application_attempts_decided_by_fkey"
            columns: ["decided_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      external_applications: {
        Row: {
          account_user_id: string | null
          attempt_number: number
          contact_number: string | null
          control_number: string
          created_at: string
          decided_at: string | null
          decided_by: string | null
          email: string
          full_name: string
          id: string
          in_review_at: string | null
          in_review_by: string | null
          institution: string
          moa_file_path: string
          password_hash: string
          privacy_consented_at: string
          rejection_message: string | null
          status: Database["public"]["Enums"]["external_application_status"]
          status_code: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_user_id?: string | null
          attempt_number?: number
          contact_number?: string | null
          control_number: string
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          email: string
          full_name: string
          id?: string
          in_review_at?: string | null
          in_review_by?: string | null
          institution: string
          moa_file_path: string
          password_hash: string
          privacy_consented_at: string
          rejection_message?: string | null
          status?: Database["public"]["Enums"]["external_application_status"]
          status_code: string
          updated_at?: string
        }
        Update: {
          account_user_id?: string | null
          attempt_number?: number
          contact_number?: string | null
          control_number?: string
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          email?: string
          full_name?: string
          id?: string
          in_review_at?: string | null
          in_review_by?: string | null
          institution?: string
          moa_file_path?: string
          password_hash?: string
          privacy_consented_at?: string
          rejection_message?: string | null
          status?: Database["public"]["Enums"]["external_application_status"]
          status_code?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "external_applications_account_user_id_fkey"
            columns: ["account_user_id"]
            isOneToOne: true
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "external_applications_decided_by_fkey"
            columns: ["decided_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "external_applications_in_review_by_fkey"
            columns: ["in_review_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      external_email_verifications: {
        Row: {
          code_hash: string
          email: string
          expires_at: string
          failed_attempts: number
          last_sent_at: string
          verified_at: string | null
        }
        ComputedFields: never
        Insert: {
          code_hash: string
          email: string
          expires_at: string
          failed_attempts?: number
          last_sent_at?: string
          verified_at?: string | null
        }
        Update: {
          code_hash?: string
          email?: string
          expires_at?: string
          failed_attempts?: number
          last_sent_at?: string
          verified_at?: string | null
        }
        Relationships: []
      }
      logbook_entries: {
        Row: {
          created_at: string
          entry_type: Database["public"]["Enums"]["logbook_entry_type"]
          id: string
          protocol_id: string
          received_at: string
          received_by: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          entry_type: Database["public"]["Enums"]["logbook_entry_type"]
          id?: string
          protocol_id: string
          received_at: string
          received_by: string
        }
        Update: {
          created_at?: string
          entry_type?: Database["public"]["Enums"]["logbook_entry_type"]
          id?: string
          protocol_id?: string
          received_at?: string
          received_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "logbook_entries_protocol_id_fkey"
            columns: ["protocol_id"]
            isOneToOne: false
            referencedRelation: "protocols"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "logbook_entries_received_by_fkey"
            columns: ["received_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      meeting_agenda_items: {
        Row: {
          created_at: string
          exemption_outcome:
            | Database["public"]["Enums"]["exemption_report_outcome"]
            | null
          id: string
          item_type: Database["public"]["Enums"]["agenda_item_type"]
          meeting_id: string
          protocol_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          exemption_outcome?:
            | Database["public"]["Enums"]["exemption_report_outcome"]
            | null
          id?: string
          item_type: Database["public"]["Enums"]["agenda_item_type"]
          meeting_id: string
          protocol_id: string
        }
        Update: {
          created_at?: string
          exemption_outcome?:
            | Database["public"]["Enums"]["exemption_report_outcome"]
            | null
          id?: string
          item_type?: Database["public"]["Enums"]["agenda_item_type"]
          meeting_id?: string
          protocol_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "meeting_agenda_items_meeting_id_fkey"
            columns: ["meeting_id"]
            isOneToOne: false
            referencedRelation: "meetings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meeting_agenda_items_protocol_id_fkey"
            columns: ["protocol_id"]
            isOneToOne: false
            referencedRelation: "protocols"
            referencedColumns: ["id"]
          },
        ]
      }
      meeting_members: {
        Row: {
          attended: boolean | null
          meeting_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          attended?: boolean | null
          meeting_id: string
          user_id: string
        }
        Update: {
          attended?: boolean | null
          meeting_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "meeting_members_meeting_id_fkey"
            columns: ["meeting_id"]
            isOneToOne: false
            referencedRelation: "meetings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meeting_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      meetings: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          meeting_date: string
          minutes_file_path: string | null
          notice_sent_at: string | null
          quorum_met: boolean | null
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          meeting_date: string
          minutes_file_path?: string | null
          notice_sent_at?: string | null
          quorum_met?: boolean | null
          title: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          meeting_date?: string
          minutes_file_path?: string | null
          notice_sent_at?: string | null
          quorum_met?: boolean | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "meetings_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      modification_requests: {
        Row: {
          decision_id: string | null
          document_section: string | null
          id: string
          item_number: number | null
          pi_response: string | null
          protocol_id: string
          request_details: string
          requested_at: string
          requested_by: string | null
          responded_at: string | null
        }
        ComputedFields: never
        Insert: {
          decision_id?: string | null
          document_section?: string | null
          id?: string
          item_number?: number | null
          pi_response?: string | null
          protocol_id: string
          request_details: string
          requested_at?: string
          requested_by?: string | null
          responded_at?: string | null
        }
        Update: {
          decision_id?: string | null
          document_section?: string | null
          id?: string
          item_number?: number | null
          pi_response?: string | null
          protocol_id?: string
          request_details?: string
          requested_at?: string
          requested_by?: string | null
          responded_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "modification_requests_decision_id_fkey"
            columns: ["decision_id"]
            isOneToOne: false
            referencedRelation: "decisions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "modification_requests_protocol_id_fkey"
            columns: ["protocol_id"]
            isOneToOne: false
            referencedRelation: "protocols"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "modification_requests_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          created_at: string
          emailed_at: string | null
          hidden_at: string | null
          id: string
          message: string
          notification_type: string
          pinned_at: string | null
          protocol_id: string | null
          read_at: string | null
          recipient_user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          emailed_at?: string | null
          hidden_at?: string | null
          id?: string
          message: string
          notification_type: string
          pinned_at?: string | null
          protocol_id?: string | null
          read_at?: string | null
          recipient_user_id: string
        }
        Update: {
          created_at?: string
          emailed_at?: string | null
          hidden_at?: string | null
          id?: string
          message?: string
          notification_type?: string
          pinned_at?: string | null
          protocol_id?: string | null
          read_at?: string | null
          recipient_user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_protocol_id_fkey"
            columns: ["protocol_id"]
            isOneToOne: false
            referencedRelation: "protocols"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_recipient_user_id_fkey"
            columns: ["recipient_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      post_approval_submissions: {
        Row: {
          details: string | null
          file_path: string | null
          id: string
          protocol_id: string
          report_code: string | null
          status: Database["public"]["Enums"]["post_approval_status"]
          submission_type: Database["public"]["Enums"]["post_approval_type"]
          submitted_at: string
          submitted_by: string | null
        }
        ComputedFields: never
        Insert: {
          details?: string | null
          file_path?: string | null
          id?: string
          protocol_id: string
          report_code?: string | null
          status?: Database["public"]["Enums"]["post_approval_status"]
          submission_type: Database["public"]["Enums"]["post_approval_type"]
          submitted_at?: string
          submitted_by?: string | null
        }
        Update: {
          details?: string | null
          file_path?: string | null
          id?: string
          protocol_id?: string
          report_code?: string | null
          status?: Database["public"]["Enums"]["post_approval_status"]
          submission_type?: Database["public"]["Enums"]["post_approval_type"]
          submitted_at?: string
          submitted_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "post_approval_submissions_protocol_id_fkey"
            columns: ["protocol_id"]
            isOneToOne: false
            referencedRelation: "protocols"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "post_approval_submissions_submitted_by_fkey"
            columns: ["submitted_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      protocol_classifications: {
        Row: {
          acting_role: string | null
          answers: NonNullable<Json>
          assessed_by: string | null
          basis: string | null
          clarification_note: string | null
          classified_at: string
          classified_by: string | null
          form_code: string | null
          form_version: string | null
          id: string
          is_draft: boolean
          outcome: Database["public"]["Enums"]["classification_outcome"]
          protocol_id: string
          reopen_reason: string | null
          reopened_at: string | null
          reopened_by: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          acting_role?: string | null
          answers?: NonNullable<Json>
          assessed_by?: string | null
          basis?: string | null
          clarification_note?: string | null
          classified_at?: string
          classified_by?: string | null
          form_code?: string | null
          form_version?: string | null
          id?: string
          is_draft?: boolean
          outcome: Database["public"]["Enums"]["classification_outcome"]
          protocol_id: string
          reopen_reason?: string | null
          reopened_at?: string | null
          reopened_by?: string | null
          updated_at?: string
        }
        Update: {
          acting_role?: string | null
          answers?: NonNullable<Json>
          assessed_by?: string | null
          basis?: string | null
          clarification_note?: string | null
          classified_at?: string
          classified_by?: string | null
          form_code?: string | null
          form_version?: string | null
          id?: string
          is_draft?: boolean
          outcome?: Database["public"]["Enums"]["classification_outcome"]
          protocol_id?: string
          reopen_reason?: string | null
          reopened_at?: string | null
          reopened_by?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "protocol_classifications_acting_role_fkey"
            columns: ["acting_role"]
            isOneToOne: false
            referencedRelation: "roles"
            referencedColumns: ["role_key"]
          },
          {
            foreignKeyName: "protocol_classifications_assessed_by_fkey"
            columns: ["assessed_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "protocol_classifications_classified_by_fkey"
            columns: ["classified_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "protocol_classifications_protocol_id_fkey"
            columns: ["protocol_id"]
            isOneToOne: false
            referencedRelation: "protocols"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "protocol_classifications_reopened_by_fkey"
            columns: ["reopened_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      protocol_co_investigators: {
        Row: {
          added_at: string
          added_by: string | null
          invite_status: Database["public"]["Enums"]["group_invite_status"]
          protocol_id: string
          removed_at: string | null
          removed_by: string | null
          responded_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          added_at?: string
          added_by?: string | null
          invite_status?: Database["public"]["Enums"]["group_invite_status"]
          protocol_id: string
          removed_at?: string | null
          removed_by?: string | null
          responded_at?: string | null
          user_id: string
        }
        Update: {
          added_at?: string
          added_by?: string | null
          invite_status?: Database["public"]["Enums"]["group_invite_status"]
          protocol_id?: string
          removed_at?: string | null
          removed_by?: string | null
          responded_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "protocol_co_investigators_added_by_fkey"
            columns: ["added_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "protocol_co_investigators_protocol_id_fkey"
            columns: ["protocol_id"]
            isOneToOne: false
            referencedRelation: "protocols"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "protocol_co_investigators_removed_by_fkey"
            columns: ["removed_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "protocol_co_investigators_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      protocol_code_counters: {
        Row: {
          code_year: number
          last_number: number
        }
        ComputedFields: never
        Insert: {
          code_year: number
          last_number?: number
        }
        Update: {
          code_year?: number
          last_number?: number
        }
        Relationships: []
      }
      protocol_messages: {
        Row: {
          body: string
          created_at: string
          id: string
          protocol_id: string
          sender_role: string | null
          sender_user_id: string | null
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          protocol_id: string
          sender_role?: string | null
          sender_user_id?: string | null
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          protocol_id?: string
          sender_role?: string | null
          sender_user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "protocol_messages_protocol_id_fkey"
            columns: ["protocol_id"]
            isOneToOne: false
            referencedRelation: "protocols"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "protocol_messages_sender_role_fkey"
            columns: ["sender_role"]
            isOneToOne: false
            referencedRelation: "roles"
            referencedColumns: ["role_key"]
          },
          {
            foreignKeyName: "protocol_messages_sender_user_id_fkey"
            columns: ["sender_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      protocol_screening_answers: {
        Row: {
          answer: boolean
          condition: Database["public"]["Enums"]["screening_condition"]
          protocol_id: string
        }
        ComputedFields: never
        Insert: {
          answer: boolean
          condition: Database["public"]["Enums"]["screening_condition"]
          protocol_id: string
        }
        Update: {
          answer?: boolean
          condition?: Database["public"]["Enums"]["screening_condition"]
          protocol_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "protocol_screening_answers_protocol_id_fkey"
            columns: ["protocol_id"]
            isOneToOne: false
            referencedRelation: "protocols"
            referencedColumns: ["id"]
          },
        ]
      }
      protocol_status_history: {
        Row: {
          acting_role: string | null
          changed_by: string | null
          entered_at: string
          exited_at: string | null
          id: string
          note: string | null
          protocol_id: string
          responsible_user_id: string | null
          status: Database["public"]["Enums"]["protocol_status"]
        }
        ComputedFields: never
        Insert: {
          acting_role?: string | null
          changed_by?: string | null
          entered_at?: string
          exited_at?: string | null
          id?: string
          note?: string | null
          protocol_id: string
          responsible_user_id?: string | null
          status: Database["public"]["Enums"]["protocol_status"]
        }
        Update: {
          acting_role?: string | null
          changed_by?: string | null
          entered_at?: string
          exited_at?: string | null
          id?: string
          note?: string | null
          protocol_id?: string
          responsible_user_id?: string | null
          status?: Database["public"]["Enums"]["protocol_status"]
        }
        Relationships: [
          {
            foreignKeyName: "protocol_status_history_acting_role_fkey"
            columns: ["acting_role"]
            isOneToOne: false
            referencedRelation: "roles"
            referencedColumns: ["role_key"]
          },
          {
            foreignKeyName: "protocol_status_history_changed_by_fkey"
            columns: ["changed_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "protocol_status_history_protocol_id_fkey"
            columns: ["protocol_id"]
            isOneToOne: false
            referencedRelation: "protocols"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "protocol_status_history_responsible_user_id_fkey"
            columns: ["responsible_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      protocols: {
        Row: {
          code_number: number | null
          code_year: number | null
          completeness_confirmed_at: string | null
          created_at: string
          draft_step: number
          exempt_designee_id: string | null
          funding_source: string | null
          handled_by: string | null
          id: string
          methodology_summary: string | null
          pi_user_id: string
          protocol_code: string | null
          research_objectives: string | null
          resubmission_logged_at: string | null
          resubmitted_at: string | null
          review_type: Database["public"]["Enums"]["review_type"] | null
          sample_size: number | null
          sampling_method: string | null
          status: Database["public"]["Enums"]["protocol_status"]
          study_title: string
          submitted_at: string | null
          target_participants: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          code_number?: number | null
          code_year?: number | null
          completeness_confirmed_at?: string | null
          created_at?: string
          draft_step?: number
          exempt_designee_id?: string | null
          funding_source?: string | null
          handled_by?: string | null
          id?: string
          methodology_summary?: string | null
          pi_user_id: string
          protocol_code?: string | null
          research_objectives?: string | null
          resubmission_logged_at?: string | null
          resubmitted_at?: string | null
          review_type?: Database["public"]["Enums"]["review_type"] | null
          sample_size?: number | null
          sampling_method?: string | null
          status?: Database["public"]["Enums"]["protocol_status"]
          study_title?: string
          submitted_at?: string | null
          target_participants?: string | null
          updated_at?: string
        }
        Update: {
          code_number?: number | null
          code_year?: number | null
          completeness_confirmed_at?: string | null
          created_at?: string
          draft_step?: number
          exempt_designee_id?: string | null
          funding_source?: string | null
          handled_by?: string | null
          id?: string
          methodology_summary?: string | null
          pi_user_id?: string
          protocol_code?: string | null
          research_objectives?: string | null
          resubmission_logged_at?: string | null
          resubmitted_at?: string | null
          review_type?: Database["public"]["Enums"]["review_type"] | null
          sample_size?: number | null
          sampling_method?: string | null
          status?: Database["public"]["Enums"]["protocol_status"]
          study_title?: string
          submitted_at?: string | null
          target_participants?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "protocols_exempt_designee_id_fkey"
            columns: ["exempt_designee_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "protocols_handled_by_fkey"
            columns: ["handled_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "protocols_pi_user_id_fkey"
            columns: ["pi_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      reminder_log: {
        Row: {
          id: string
          reference_key: string
          reminder_kind: string
          sent_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          reference_key: string
          reminder_kind: string
          sent_at?: string
        }
        Update: {
          id?: string
          reference_key?: string
          reminder_kind?: string
          sent_at?: string
        }
        Relationships: []
      }
      review_clock_extensions: {
        Row: {
          created_at: string
          extended_by: string | null
          id: string
          new_due_date: string
          period_start: string
          protocol_id: string
          reason: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          extended_by?: string | null
          id?: string
          new_due_date: string
          period_start: string
          protocol_id: string
          reason: string
        }
        Update: {
          created_at?: string
          extended_by?: string | null
          id?: string
          new_due_date?: string
          period_start?: string
          protocol_id?: string
          reason?: string
        }
        Relationships: [
          {
            foreignKeyName: "review_clock_extensions_extended_by_fkey"
            columns: ["extended_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "review_clock_extensions_protocol_id_fkey"
            columns: ["protocol_id"]
            isOneToOne: false
            referencedRelation: "protocols"
            referencedColumns: ["id"]
          },
        ]
      }
      review_referrals: {
        Row: {
          from_review_type: Database["public"]["Enums"]["review_type"]
          id: string
          protocol_id: string
          reason: string
          referred_at: string
          referred_by: string | null
          source: string
          starts_round: number | null
          to_review_type: Database["public"]["Enums"]["review_type"]
        }
        ComputedFields: never
        Insert: {
          from_review_type: Database["public"]["Enums"]["review_type"]
          id?: string
          protocol_id: string
          reason: string
          referred_at?: string
          referred_by?: string | null
          source: string
          starts_round?: number | null
          to_review_type: Database["public"]["Enums"]["review_type"]
        }
        Update: {
          from_review_type?: Database["public"]["Enums"]["review_type"]
          id?: string
          protocol_id?: string
          reason?: string
          referred_at?: string
          referred_by?: string | null
          source?: string
          starts_round?: number | null
          to_review_type?: Database["public"]["Enums"]["review_type"]
        }
        Relationships: [
          {
            foreignKeyName: "review_referrals_protocol_id_fkey"
            columns: ["protocol_id"]
            isOneToOne: false
            referencedRelation: "protocols"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "review_referrals_referred_by_fkey"
            columns: ["referred_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      review_returns: {
        Row: {
          answered_at: string | null
          assignment_id: string
          explanation: string | null
          forms: NonNullable<Json>
          id: string
          outcome: string | null
          reason: string
          return_number: number
          returned_at: string
          returned_by: string | null
        }
        ComputedFields: never
        Insert: {
          answered_at?: string | null
          assignment_id: string
          explanation?: string | null
          forms: NonNullable<Json>
          id?: string
          outcome?: string | null
          reason: string
          return_number: number
          returned_at?: string
          returned_by?: string | null
        }
        Update: {
          answered_at?: string | null
          assignment_id?: string
          explanation?: string | null
          forms?: NonNullable<Json>
          id?: string
          outcome?: string | null
          reason?: string
          return_number?: number
          returned_at?: string
          returned_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "review_returns_assignment_id_fkey"
            columns: ["assignment_id"]
            isOneToOne: false
            referencedRelation: "reviewer_assignments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "review_returns_returned_by_fkey"
            columns: ["returned_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      reviewer_assignments: {
        Row: {
          accepted: boolean | null
          assigned_at: string
          assigned_by: string | null
          assignee_user_id: string
          assignment_role: Database["public"]["Enums"]["assignment_role"]
          chair_role_recorded_at: string | null
          chair_role_recorded_by: string | null
          consultant_question: string | null
          decline_reason: string | null
          due_date: string | null
          id: string
          protocol_id: string
          responded_at: string | null
          review_accepted_at: string | null
          review_accepted_by: string | null
          review_round: number
          withdrawn_at: string | null
          withdrawn_by: string | null
        }
        ComputedFields: never
        Insert: {
          accepted?: boolean | null
          assigned_at?: string
          assigned_by?: string | null
          assignee_user_id: string
          assignment_role: Database["public"]["Enums"]["assignment_role"]
          chair_role_recorded_at?: string | null
          chair_role_recorded_by?: string | null
          consultant_question?: string | null
          decline_reason?: string | null
          due_date?: string | null
          id?: string
          protocol_id: string
          responded_at?: string | null
          review_accepted_at?: string | null
          review_accepted_by?: string | null
          review_round?: number
          withdrawn_at?: string | null
          withdrawn_by?: string | null
        }
        Update: {
          accepted?: boolean | null
          assigned_at?: string
          assigned_by?: string | null
          assignee_user_id?: string
          assignment_role?: Database["public"]["Enums"]["assignment_role"]
          chair_role_recorded_at?: string | null
          chair_role_recorded_by?: string | null
          consultant_question?: string | null
          decline_reason?: string | null
          due_date?: string | null
          id?: string
          protocol_id?: string
          responded_at?: string | null
          review_accepted_at?: string | null
          review_accepted_by?: string | null
          review_round?: number
          withdrawn_at?: string | null
          withdrawn_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "reviewer_assignments_assigned_by_fkey"
            columns: ["assigned_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviewer_assignments_assignee_user_id_fkey"
            columns: ["assignee_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviewer_assignments_chair_role_recorded_by_fkey"
            columns: ["chair_role_recorded_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviewer_assignments_protocol_id_fkey"
            columns: ["protocol_id"]
            isOneToOne: false
            referencedRelation: "protocols"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviewer_assignments_review_accepted_by_fkey"
            columns: ["review_accepted_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviewer_assignments_withdrawn_by_fkey"
            columns: ["withdrawn_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      reviews: {
        Row: {
          answers: NonNullable<Json>
          assignment_id: string
          comments: string | null
          created_at: string
          form_code: string
          form_version: string
          id: string
          recommended_action:
            | Database["public"]["Enums"]["review_recommendation"]
            | null
          reviewer_classification:
            | Database["public"]["Enums"]["reviewer_classification"]
            | null
          submitted_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          answers?: NonNullable<Json>
          assignment_id: string
          comments?: string | null
          created_at?: string
          form_code: string
          form_version: string
          id?: string
          recommended_action?:
            | Database["public"]["Enums"]["review_recommendation"]
            | null
          reviewer_classification?:
            | Database["public"]["Enums"]["reviewer_classification"]
            | null
          submitted_at?: string | null
          updated_at?: string
        }
        Update: {
          answers?: NonNullable<Json>
          assignment_id?: string
          comments?: string | null
          created_at?: string
          form_code?: string
          form_version?: string
          id?: string
          recommended_action?:
            | Database["public"]["Enums"]["review_recommendation"]
            | null
          reviewer_classification?:
            | Database["public"]["Enums"]["reviewer_classification"]
            | null
          submitted_at?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "reviews_assignment_id_fkey"
            columns: ["assignment_id"]
            isOneToOne: false
            referencedRelation: "reviewer_assignments"
            referencedColumns: ["id"]
          },
        ]
      }
      roles: {
        Row: {
          role_key: string
          role_name: string
        }
        ComputedFields: never
        Insert: {
          role_key: string
          role_name: string
        }
        Update: {
          role_key?: string
          role_name?: string
        }
        Relationships: []
      }
      system_settings: {
        Row: {
          setting_key: string
          setting_value: string | null
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          setting_key: string
          setting_value?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          setting_key?: string
          setting_value?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "system_settings_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          assigned_at: string
          assigned_by: string | null
          role_key: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          assigned_at?: string
          assigned_by?: string | null
          role_key: string
          user_id: string
        }
        Update: {
          assigned_at?: string
          assigned_by?: string | null
          role_key?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_roles_assigned_by_fkey"
            columns: ["assigned_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_roles_role_key_fkey"
            columns: ["role_key"]
            isOneToOne: false
            referencedRelation: "roles"
            referencedColumns: ["role_key"]
          },
          {
            foreignKeyName: "user_roles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      users: {
        Row: {
          account_status: string
          contact_number: string | null
          control_number: string | null
          created_at: string
          created_via: string
          email: string
          external_institution: string | null
          full_name: string
          id: string
          institutional_affiliation:
            | Database["public"]["Enums"]["department"]
            | null
          member_types: Database["public"]["Enums"]["member_type"][]
          moa_file_path: string | null
          must_change_password: boolean
          pi_type: string | null
          privacy_consented_at: string | null
          public_account_id: string
        }
        ComputedFields: never
        Insert: {
          account_status?: string
          contact_number?: string | null
          control_number?: string | null
          created_at?: string
          created_via?: string
          email: string
          external_institution?: string | null
          full_name: string
          id: string
          institutional_affiliation?:
            | Database["public"]["Enums"]["department"]
            | null
          member_types?: Database["public"]["Enums"]["member_type"][]
          moa_file_path?: string | null
          must_change_password?: boolean
          pi_type?: string | null
          privacy_consented_at?: string | null
          public_account_id: string
        }
        Update: {
          account_status?: string
          contact_number?: string | null
          control_number?: string | null
          created_at?: string
          created_via?: string
          email?: string
          external_institution?: string | null
          full_name?: string
          id?: string
          institutional_affiliation?:
            | Database["public"]["Enums"]["department"]
            | null
          member_types?: Database["public"]["Enums"]["member_type"][]
          moa_file_path?: string | null
          must_change_password?: boolean
          pi_type?: string | null
          privacy_consented_at?: string | null
          public_account_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_review: { Args: { p_assignment_id: string }; Returns: undefined }
      add_co_investigator: {
        Args: { p_identifier: string; p_protocol_id: string }
        Returns: string
      }
      add_document_version: {
        Args: {
          p_document_id?: string
          p_document_type: Database["public"]["Enums"]["document_type"]
          p_file_name: string
          p_file_path: string
          p_footer_date?: string
          p_footer_version?: string
          p_protocol_id: string
          p_title?: string
          p_version_source?: Database["public"]["Enums"]["version_source"]
        }
        Returns: string
      }
      assign_reviewers: {
        Args: {
          p_consultant_id?: string
          p_consultant_question?: string
          p_due_date?: string
          p_protocol_id: string
          p_reviewer_ids: string[]
        }
        Returns: undefined
      }
      check_new_account: {
        Args: {
          p_acting_role: string
          p_control_number: string
          p_department: Database["public"]["Enums"]["department"]
          p_institution: string
          p_member_types: Database["public"]["Enums"]["member_type"][]
          p_roles: string[]
        }
        Returns: undefined
      }
      complete_new_account: {
        Args: {
          p_acting_role: string
          p_control_number: string
          p_department: Database["public"]["Enums"]["department"]
          p_institution: string
          p_member_types: Database["public"]["Enums"]["member_type"][]
          p_roles: string[]
          p_user_id: string
        }
        Returns: undefined
      }
      declare_conflict_of_interest: {
        Args: {
          p_assignment_id: string
          p_details?: string
          p_has_conflict: boolean
        }
        Returns: undefined
      }
      extend_review_target: {
        Args: {
          p_new_due_date: string
          p_protocol_id: string
          p_reason: string
        }
        Returns: undefined
      }
      find_account_for_group: {
        Args: { p_identifier: string }
        Returns: {
          affiliation: string
          full_name: string
          is_external: boolean
          public_account_id: string
          user_id: string
        }[]
      }
      get_classification_assessors: {
        Args: { p_protocol_id: string }
        Returns: {
          email: string
          full_name: string
          is_chairperson: boolean
          member_types: Database["public"]["Enums"]["member_type"][]
          user_id: string
        }[]
      }
      get_group_members: {
        Args: { p_protocol_id: string }
        Returns: {
          added_at: string
          email: string
          full_name: string
          invite_status: Database["public"]["Enums"]["group_invite_status"]
          public_account_id: string
          responded_at: string
          user_id: string
        }[]
      }
      get_invitation_preview: { Args: { p_protocol_id: string }; Returns: Json }
      get_my_group_invitations: {
        Args: Record<PropertyKey, never>
        Returns: {
          invited_at: string
          pi_email: string
          pi_name: string
          protocol_code: string
          protocol_id: string
          study_title: string
        }[]
      }
      get_protocol_requirements: {
        Args: { p_protocol_id: string }
        Returns: {
          document_type: Database["public"]["Enums"]["document_type"]
          is_present: boolean
          is_required: boolean
        }[]
      }
      get_recent_secretariat_actions: {
        Args: { p_limit?: number }
        Returns: {
          action: string
          actor_name: string
          created_at: string
          protocol_code: string
          protocol_id: string
        }[]
      }
      get_review_timelines: {
        Args: Record<PropertyKey, never>
        Returns: {
          days_left: number
          due_date: string
          extended: boolean
          extension_reason: string
          handled_by_name: string
          outer_date: string
          outer_weeks: number
          paused_days: number
          period_start: string
          protocol_code: string
          protocol_id: string
          review_type: Database["public"]["Enums"]["review_type"]
          status: Database["public"]["Enums"]["protocol_status"]
          study_title: string
          target_weeks: number
          timeline_status: string
          track: string
        }[]
      }
      get_reviewer_pool: {
        Args: { p_protocol_id: string }
        Returns: {
          active_reviews: number
          assignment_id: string
          assignment_status: string
          email: string
          full_name: string
          last_assigned_at: string
          member_types: Database["public"]["Enums"]["member_type"][]
          role_keys: string[]
          user_id: string
        }[]
      }
      get_reviewer_workload: {
        Args: Record<PropertyKey, never>
        Returns: {
          active_reviews: number
          assigned_this_month: number
          completed_this_month: number
          full_name: string
          last_assigned_at: string
          member_types: Database["public"]["Enums"]["member_type"][]
          overdue_reviews: number
          user_id: string
        }[]
      }
      has_role: {
        Args: { _role_key: string; _user_id: string }
        Returns: boolean
      }
      hash_external_password: { Args: { p_password: string }; Returns: string }
      hide_notification: {
        Args: { p_notification_id: string }
        Returns: undefined
      }
      issue_decision: {
        Args: {
          p_approval_end?: string
          p_approval_start?: string
          p_decision: Database["public"]["Enums"]["review_recommendation"]
          p_items?: Json
          p_protocol_id: string
          p_summary: string
        }
        Returns: string
      }
      keep_review: {
        Args: { p_assignment_id: string; p_explanation: string }
        Returns: undefined
      }
      leave_protocol_group: {
        Args: { p_protocol_id: string }
        Returns: undefined
      }
      next_public_account_id: { Args: { _created_at: string }; Returns: string }
      record_chair_reviewer: {
        Args: { p_assignment_id: string }
        Returns: undefined
      }
      record_classification: {
        Args: {
          p_acting_role?: string
          p_assessor_id?: string
          p_basis: string
          p_clarification_note?: string
          p_outcome: Database["public"]["Enums"]["classification_outcome"]
          p_protocol_id: string
        }
        Returns: undefined
      }
      refer_exemption_assessment: {
        Args: { p_designee_id: string; p_protocol_id: string }
        Returns: undefined
      }
      refer_protocol: {
        Args: {
          p_protocol_id: string
          p_reason: string
          p_review_type: Database["public"]["Enums"]["review_type"]
        }
        Returns: undefined
      }
      remind_next_party: { Args: { p_protocol_id: string }; Returns: string }
      remove_co_investigator: {
        Args: { p_protocol_id: string; p_user_id: string }
        Returns: undefined
      }
      reopen_classification: {
        Args: { p_protocol_id: string; p_reason: string }
        Returns: undefined
      }
      respond_to_assignment: {
        Args: { p_accept: boolean; p_assignment_id: string; p_reason?: string }
        Returns: undefined
      }
      respond_to_group_invitation: {
        Args: { p_accept: boolean; p_protocol_id: string }
        Returns: undefined
      }
      resubmit_protocol: { Args: { p_protocol_id: string }; Returns: undefined }
      return_review: {
        Args: { p_assignment_id: string; p_due_date?: string; p_reason: string }
        Returns: undefined
      }
      review_completeness: {
        Args: {
          p_justification?: string
          p_protocol_id: string
          p_result: Database["public"]["Enums"]["completeness_result"]
        }
        Returns: string
      }
      review_resubmission: {
        Args: { p_complete: boolean; p_note?: string; p_protocol_id: string }
        Returns: undefined
      }
      save_classification_draft: {
        Args: {
          p_basis?: string
          p_clarification_note?: string
          p_outcome: Database["public"]["Enums"]["classification_outcome"]
          p_protocol_id: string
        }
        Returns: undefined
      }
      save_consultant_opinion: {
        Args: { p_assignment_id: string; p_opinion: string; p_submit?: boolean }
        Returns: undefined
      }
      save_modification_responses: {
        Args: { p_protocol_id: string; p_responses: Json }
        Returns: undefined
      }
      save_review_draft: {
        Args: {
          p_answers: Json
          p_assignment_id: string
          p_comments?: string
          p_form_code: string
          p_recommended_action?: Database["public"]["Enums"]["review_recommendation"]
          p_reviewer_classification?: Database["public"]["Enums"]["reviewer_classification"]
        }
        Returns: undefined
      }
      search_accounts_for_group: {
        Args: { p_query: string }
        Returns: {
          affiliation: string
          email: string
          full_name: string
          is_external: boolean
          is_irb_member: boolean
          public_account_id: string
          user_id: string
        }[]
      }
      send_delay_notice: {
        Args: {
          p_new_due_date?: string
          p_protocol_id: string
          p_reason?: string
        }
        Returns: undefined
      }
      send_to_original_reviewers: {
        Args: { p_due_date?: string; p_protocol_id: string }
        Returns: undefined
      }
      set_account_access: {
        Args: { p_roles: string[]; p_status: string; p_user_id: string }
        Returns: undefined
      }
      set_external_account_password_hash: {
        Args: { p_password_hash: string; p_user_id: string }
        Returns: undefined
      }
      set_member_types: {
        Args: {
          p_member_types: Database["public"]["Enums"]["member_type"][]
          p_user_id: string
        }
        Returns: undefined
      }
      set_notification_pinned: {
        Args: { p_notification_id: string; p_pinned: boolean }
        Returns: undefined
      }
      set_notification_read: {
        Args: { p_notification_id: string; p_read: boolean }
        Returns: undefined
      }
      set_system_setting: {
        Args: { p_key: string; p_value: string }
        Returns: undefined
      }
      set_user_department: {
        Args: {
          target_department: Database["public"]["Enums"]["department"]
          target_user_id: string
        }
        Returns: undefined
      }
      set_user_role: {
        Args: {
          enabled: boolean
          target_role_key: string
          target_user_id: string
        }
        Returns: undefined
      }
      submit_protocol: { Args: { p_protocol_id: string }; Returns: undefined }
      submit_review: { Args: { p_assignment_id: string }; Returns: undefined }
      update_account_details: {
        Args: {
          p_contact_number: string
          p_full_name: string
          p_institution: string
          p_user_id: string
        }
        Returns: undefined
      }
      verify_audit_chain: {
        Args: Record<PropertyKey, never>
        Returns: {
          entries_checked: number
          first_broken_id: number
        }[]
      }
      verify_email_dispatch_secret: {
        Args: { p_secret: string }
        Returns: boolean
      }
      withdraw_assignment: {
        Args: { p_assignment_id: string; p_reason: string }
        Returns: undefined
      }
    }
    Enums: {
      agenda_item_type:
        | "full_board_review"
        | "exemption_report"
        | "expedited_report"
        | "appeal"
        | "post_approval"
      assignment_role: "primary_reviewer" | "independent_consultant"
      board_document_type:
        | "form"
        | "guideline"
        | "template"
        | "sop_reference"
        | "standard"
      board_vote:
        | "approval"
        | "minor_modification"
        | "major_modification"
        | "disapproval"
        | "abstain"
      classification_outcome:
        | "exempt"
        | "expedited"
        | "full_board"
        | "return_for_clarification"
      completeness_result: "complete" | "incomplete"
      department:
        | "School of Business and Accountancy"
        | "School of Engineering and Architecture"
        | "School of Arts and Sciences"
        | "School of Education"
        | "School of Hospitality and Tourism Management"
        | "School of Nursing and Allied Medical Sciences"
        | "School of Computing"
        | "College of Criminal Justice Education and Forensics"
        | "HAU Aviation Institute"
        | "Graduate School"
        | "Other"
      document_type:
        | "application_form"
        | "protocol_assessment_pi"
        | "icf_assessment_pi"
        | "study_protocol"
        | "research_instruments"
        | "workflow_diagram"
        | "team_cvs"
        | "proof_of_payment"
        | "informed_consent_english"
        | "informed_consent_local"
        | "assent_form"
        | "parental_consent"
        | "privacy_documentation"
        | "incentive_documentation"
        | "modification_response"
        | "other"
      exemption_report_outcome: "confirmed" | "referred"
      external_application_status:
        | "submitted"
        | "in_review"
        | "accepted"
        | "rejected"
      group_invite_status: "pending" | "accepted" | "declined"
      logbook_entry_type: "initial" | "resubmission"
      member_type:
        | "scientist"
        | "non_scientist"
        | "non_affiliated"
        | "alternate"
        | "member_secretary"
      post_approval_status: "pending" | "reviewed" | "acknowledged"
      post_approval_type:
        | "progress_report"
        | "amendment"
        | "deviation_violation"
        | "sae_rne"
        | "continuing_review"
        | "final_report"
        | "early_termination"
      protocol_status:
        | "draft"
        | "submitted"
        | "returned_incomplete"
        | "for_classification"
        | "returned_for_clarification"
        | "under_review"
        | "exempt"
        | "for_modification"
        | "resubmitted"
        | "approved"
        | "disapproved"
        | "under_appeal"
        | "closed"
        | "archived"
      review_recommendation:
        | "approval"
        | "minor_modification"
        | "major_modification"
        | "disapproval"
      review_type: "exempt" | "expedited" | "full_board"
      reviewer_classification: "scientist" | "non_scientist"
      screening_condition:
        | "human_participants"
        | "minors"
        | "personal_data"
        | "incentives"
        | "vulnerable_population"
      version_source: "parsed" | "typed"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      agenda_item_type: [
        "full_board_review",
        "exemption_report",
        "expedited_report",
        "appeal",
        "post_approval",
      ],
      assignment_role: ["primary_reviewer", "independent_consultant"],
      board_document_type: [
        "form",
        "guideline",
        "template",
        "sop_reference",
        "standard",
      ],
      board_vote: [
        "approval",
        "minor_modification",
        "major_modification",
        "disapproval",
        "abstain",
      ],
      classification_outcome: [
        "exempt",
        "expedited",
        "full_board",
        "return_for_clarification",
      ],
      completeness_result: ["complete", "incomplete"],
      department: [
        "School of Business and Accountancy",
        "School of Engineering and Architecture",
        "School of Arts and Sciences",
        "School of Education",
        "School of Hospitality and Tourism Management",
        "School of Nursing and Allied Medical Sciences",
        "School of Computing",
        "College of Criminal Justice Education and Forensics",
        "HAU Aviation Institute",
        "Graduate School",
        "Other",
      ],
      document_type: [
        "application_form",
        "protocol_assessment_pi",
        "icf_assessment_pi",
        "study_protocol",
        "research_instruments",
        "workflow_diagram",
        "team_cvs",
        "proof_of_payment",
        "informed_consent_english",
        "informed_consent_local",
        "assent_form",
        "parental_consent",
        "privacy_documentation",
        "incentive_documentation",
        "modification_response",
        "other",
      ],
      exemption_report_outcome: ["confirmed", "referred"],
      external_application_status: [
        "submitted",
        "in_review",
        "accepted",
        "rejected",
      ],
      group_invite_status: ["pending", "accepted", "declined"],
      logbook_entry_type: ["initial", "resubmission"],
      member_type: [
        "scientist",
        "non_scientist",
        "non_affiliated",
        "alternate",
        "member_secretary",
      ],
      post_approval_status: ["pending", "reviewed", "acknowledged"],
      post_approval_type: [
        "progress_report",
        "amendment",
        "deviation_violation",
        "sae_rne",
        "continuing_review",
        "final_report",
        "early_termination",
      ],
      protocol_status: [
        "draft",
        "submitted",
        "returned_incomplete",
        "for_classification",
        "returned_for_clarification",
        "under_review",
        "exempt",
        "for_modification",
        "resubmitted",
        "approved",
        "disapproved",
        "under_appeal",
        "closed",
        "archived",
      ],
      review_recommendation: [
        "approval",
        "minor_modification",
        "major_modification",
        "disapproval",
      ],
      review_type: ["exempt", "expedited", "full_board"],
      reviewer_classification: ["scientist", "non_scientist"],
      screening_condition: [
        "human_participants",
        "minors",
        "personal_data",
        "incentives",
        "vulnerable_population",
      ],
      version_source: ["parsed", "typed"],
    },
  },
} as const
