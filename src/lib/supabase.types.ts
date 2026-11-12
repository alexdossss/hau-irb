export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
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
          details: Json
          id: number
          protocol_id: string | null
          user_id: string | null
        }
        Insert: {
          acting_role?: string | null
          action: string
          created_at?: string
          details?: Json
          id?: never
          protocol_id?: string | null
          user_id?: string | null
        }
        Update: {
          acting_role?: string | null
          action?: string
          created_at?: string
          details?: Json
          id?: never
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
          sent_at: string | null
        }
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
          id: string
          pi_response: string | null
          protocol_id: string
          request_details: string
          requested_at: string
          requested_by: string | null
          responded_at: string | null
        }
        Insert: {
          decision_id?: string | null
          id?: string
          pi_response?: string | null
          protocol_id: string
          request_details: string
          requested_at?: string
          requested_by?: string | null
          responded_at?: string | null
        }
        Update: {
          decision_id?: string | null
          id?: string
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
          id: string
          message: string
          notification_type: string
          protocol_id: string | null
          read_at: string | null
          recipient_user_id: string
        }
        Insert: {
          created_at?: string
          emailed_at?: string | null
          id?: string
          message: string
          notification_type: string
          protocol_id?: string | null
          read_at?: string | null
          recipient_user_id: string
        }
        Update: {
          created_at?: string
          emailed_at?: string | null
          id?: string
          message?: string
          notification_type?: string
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
          answers: Json
          clarification_note: string | null
          classified_at: string
          classified_by: string | null
          form_code: string | null
          form_version: string | null
          id: string
          outcome: Database["public"]["Enums"]["classification_outcome"]
          protocol_id: string
        }
        Insert: {
          answers?: Json
          clarification_note?: string | null
          classified_at?: string
          classified_by?: string | null
          form_code?: string | null
          form_version?: string | null
          id?: string
          outcome: Database["public"]["Enums"]["classification_outcome"]
          protocol_id: string
        }
        Update: {
          answers?: Json
          clarification_note?: string | null
          classified_at?: string
          classified_by?: string | null
          form_code?: string | null
          form_version?: string | null
          id?: string
          outcome?: Database["public"]["Enums"]["classification_outcome"]
          protocol_id?: string
        }
        Relationships: [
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
        ]
      }
      protocol_co_investigators: {
        Row: {
          added_at: string
          added_by: string | null
          protocol_id: string
          user_id: string
        }
        Insert: {
          added_at?: string
          added_by?: string | null
          protocol_id: string
          user_id: string
        }
        Update: {
          added_at?: string
          added_by?: string | null
          protocol_id?: string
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
          exempt_designee_id: string | null
          funding_source: string | null
          handled_by: string | null
          id: string
          methodology_summary: string | null
          pi_user_id: string
          protocol_code: string | null
          research_objectives: string | null
          review_type: Database["public"]["Enums"]["review_type"] | null
          sample_size: number | null
          sampling_method: string | null
          status: Database["public"]["Enums"]["protocol_status"]
          study_title: string
          submitted_at: string | null
          target_participants: string | null
          updated_at: string
        }
        Insert: {
          code_number?: number | null
          code_year?: number | null
          completeness_confirmed_at?: string | null
          created_at?: string
          exempt_designee_id?: string | null
          funding_source?: string | null
          handled_by?: string | null
          id?: string
          methodology_summary?: string | null
          pi_user_id: string
          protocol_code?: string | null
          research_objectives?: string | null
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
          exempt_designee_id?: string | null
          funding_source?: string | null
          handled_by?: string | null
          id?: string
          methodology_summary?: string | null
          pi_user_id?: string
          protocol_code?: string | null
          research_objectives?: string | null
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
      reviewer_assignments: {
        Row: {
          accepted: boolean | null
          assigned_at: string
          assigned_by: string | null
          assignee_user_id: string
          assignment_role: Database["public"]["Enums"]["assignment_role"]
          due_date: string | null
          id: string
          protocol_id: string
          responded_at: string | null
          review_round: number
        }
        Insert: {
          accepted?: boolean | null
          assigned_at?: string
          assigned_by?: string | null
          assignee_user_id: string
          assignment_role: Database["public"]["Enums"]["assignment_role"]
          due_date?: string | null
          id?: string
          protocol_id: string
          responded_at?: string | null
          review_round?: number
        }
        Update: {
          accepted?: boolean | null
          assigned_at?: string
          assigned_by?: string | null
          assignee_user_id?: string
          assignment_role?: Database["public"]["Enums"]["assignment_role"]
          due_date?: string | null
          id?: string
          protocol_id?: string
          responded_at?: string | null
          review_round?: number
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
            foreignKeyName: "reviewer_assignments_protocol_id_fkey"
            columns: ["protocol_id"]
            isOneToOne: false
            referencedRelation: "protocols"
            referencedColumns: ["id"]
          },
        ]
      }
      reviews: {
        Row: {
          answers: Json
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
        Insert: {
          answers?: Json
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
          answers?: Json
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
          email: string
          external_institution: string | null
          full_name: string
          id: string
          institutional_affiliation:
            | Database["public"]["Enums"]["department"]
            | null
          moa_file_path: string | null
          public_account_id: string
        }
        Insert: {
          account_status?: string
          contact_number?: string | null
          control_number?: string | null
          created_at?: string
          email: string
          external_institution?: string | null
          full_name: string
          id: string
          institutional_affiliation?:
            | Database["public"]["Enums"]["department"]
            | null
          moa_file_path?: string | null
          public_account_id: string
        }
        Update: {
          account_status?: string
          contact_number?: string | null
          control_number?: string | null
          created_at?: string
          email?: string
          external_institution?: string | null
          full_name?: string
          id?: string
          institutional_affiliation?:
            | Database["public"]["Enums"]["department"]
            | null
          moa_file_path?: string | null
          public_account_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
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
      get_protocol_requirements: {
        Args: { p_protocol_id: string }
        Returns: {
          document_type: Database["public"]["Enums"]["document_type"]
          is_present: boolean
          is_required: boolean
        }[]
      }
      has_role: {
        Args: { _role_key: string; _user_id: string }
        Returns: boolean
      }
      hash_external_password: { Args: { p_password: string }; Returns: string }
      next_public_account_id: { Args: { _created_at: string }; Returns: string }
      review_completeness: {
        Args: {
          p_justification?: string
          p_protocol_id: string
          p_result: Database["public"]["Enums"]["completeness_result"]
        }
        Returns: string
      }
      set_external_account_password_hash: {
        Args: { p_password_hash: string; p_user_id: string }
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
      logbook_entry_type: "initial" | "resubmission"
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
      logbook_entry_type: ["initial", "resubmission"],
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
