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
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      active_sessions: {
        Row: {
          created_at: string | null
          device_info: Json | null
          expires_at: string
          id: string
          ip_address: string | null
          last_activity_at: string | null
          session_token: string
          user_agent: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          device_info?: Json | null
          expires_at: string
          id?: string
          ip_address?: string | null
          last_activity_at?: string | null
          session_token: string
          user_agent?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          device_info?: Json | null
          expires_at?: string
          id?: string
          ip_address?: string | null
          last_activity_at?: string | null
          session_token?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      ai_document_prompts: {
        Row: {
          base_prompt: string
          created_at: string | null
          document_type: string
          id: string
          is_active: boolean | null
          output_format: string | null
          required_merge_fields: Json | null
          state_code: string
          updated_at: string | null
          validation_rules: Json | null
        }
        Insert: {
          base_prompt: string
          created_at?: string | null
          document_type: string
          id?: string
          is_active?: boolean | null
          output_format?: string | null
          required_merge_fields?: Json | null
          state_code: string
          updated_at?: string | null
          validation_rules?: Json | null
        }
        Update: {
          base_prompt?: string
          created_at?: string | null
          document_type?: string
          id?: string
          is_active?: boolean | null
          output_format?: string | null
          required_merge_fields?: Json | null
          state_code?: string
          updated_at?: string | null
          validation_rules?: Json | null
        }
        Relationships: []
      }
      alert_configs: {
        Row: {
          alert_name: string
          created_at: string
          id: string
          is_active: boolean | null
          metric_type: string
          notification_channels: Json | null
          recipient_emails: string[] | null
          threshold_operator: string
          threshold_value: number
          updated_at: string
        }
        Insert: {
          alert_name: string
          created_at?: string
          id?: string
          is_active?: boolean | null
          metric_type: string
          notification_channels?: Json | null
          recipient_emails?: string[] | null
          threshold_operator?: string
          threshold_value: number
          updated_at?: string
        }
        Update: {
          alert_name?: string
          created_at?: string
          id?: string
          is_active?: boolean | null
          metric_type?: string
          notification_channels?: Json | null
          recipient_emails?: string[] | null
          threshold_operator?: string
          threshold_value?: number
          updated_at?: string
        }
        Relationships: []
      }
      alert_history: {
        Row: {
          alert_config_id: string | null
          alert_message: string
          id: string
          metadata: Json | null
          metric_value: number
          resolved_at: string | null
          threshold_value: number
          triggered_at: string
        }
        Insert: {
          alert_config_id?: string | null
          alert_message: string
          id?: string
          metadata?: Json | null
          metric_value: number
          resolved_at?: string | null
          threshold_value: number
          triggered_at?: string
        }
        Update: {
          alert_config_id?: string | null
          alert_message?: string
          id?: string
          metadata?: Json | null
          metric_value?: number
          resolved_at?: string | null
          threshold_value?: number
          triggered_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "alert_history_alert_config_id_fkey"
            columns: ["alert_config_id"]
            isOneToOne: false
            referencedRelation: "alert_configs"
            referencedColumns: ["id"]
          },
        ]
      }
      api_secrets: {
        Row: {
          created_at: string
          id: string
          secret_key: string
          secret_value: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          secret_key: string
          secret_value: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          secret_key?: string
          secret_value?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      audit_log: {
        Row: {
          action: string
          created_at: string
          entity_id: string | null
          entity_type: string
          id: string
          ip_address: string | null
          new_values: Json | null
          old_values: Json | null
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          action: string
          created_at?: string
          entity_id?: string | null
          entity_type: string
          id?: string
          ip_address?: string | null
          new_values?: Json | null
          old_values?: Json | null
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string
          entity_id?: string | null
          entity_type?: string
          id?: string
          ip_address?: string | null
          new_values?: Json | null
          old_values?: Json | null
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_log_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      balance_ledger: {
        Row: {
          balance_costs: number
          balance_interest: number
          balance_principal: number
          balance_total: number
          case_id: string
          cost_amount: number | null
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          interest_amount: number | null
          payment_id: string | null
          principal_amount: number | null
          total_amount: number
          transaction_date: string
          transaction_type: Database["public"]["Enums"]["transaction_type"]
        }
        Insert: {
          balance_costs: number
          balance_interest: number
          balance_principal: number
          balance_total: number
          case_id: string
          cost_amount?: number | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          interest_amount?: number | null
          payment_id?: string | null
          principal_amount?: number | null
          total_amount: number
          transaction_date?: string
          transaction_type: Database["public"]["Enums"]["transaction_type"]
        }
        Update: {
          balance_costs?: number
          balance_interest?: number
          balance_principal?: number
          balance_total?: number
          case_id?: string
          cost_amount?: number | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          interest_amount?: number | null
          payment_id?: string | null
          principal_amount?: number | null
          total_amount?: number
          transaction_date?: string
          transaction_type?: Database["public"]["Enums"]["transaction_type"]
        }
        Relationships: [
          {
            foreignKeyName: "balance_ledger_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "balance_ledger_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "debtor_latest_snapshot"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "balance_ledger_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "v_case_financials"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "balance_ledger_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "v_case_interest_calculation"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "balance_ledger_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      bank_levies: {
        Row: {
          account_number_last4: string | null
          amount_seized: number | null
          bank_address: string | null
          bank_name: string
          bank_response_received: boolean
          created_at: string
          enforcement_action_id: string
          hold_date: string | null
          id: string
          levy_amount: number
          response_due_date: string | null
          served_date: string | null
          updated_at: string
        }
        Insert: {
          account_number_last4?: string | null
          amount_seized?: number | null
          bank_address?: string | null
          bank_name: string
          bank_response_received?: boolean
          created_at?: string
          enforcement_action_id: string
          hold_date?: string | null
          id?: string
          levy_amount: number
          response_due_date?: string | null
          served_date?: string | null
          updated_at?: string
        }
        Update: {
          account_number_last4?: string | null
          amount_seized?: number | null
          bank_address?: string | null
          bank_name?: string
          bank_response_received?: boolean
          created_at?: string
          enforcement_action_id?: string
          hold_date?: string | null
          id?: string
          levy_amount?: number
          response_due_date?: string | null
          served_date?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "bank_levies_enforcement_action_id_fkey"
            columns: ["enforcement_action_id"]
            isOneToOne: false
            referencedRelation: "enforcement_actions"
            referencedColumns: ["id"]
          },
        ]
      }
      blog_posts: {
        Row: {
          author_id: string | null
          category: string | null
          content: string
          created_at: string | null
          excerpt: string | null
          featured_image_url: string | null
          id: string
          published_at: string | null
          seo_description: string | null
          seo_keywords: string[] | null
          seo_title: string | null
          slug: string
          status: string
          tags: string[] | null
          title: string
          updated_at: string | null
          view_count: number | null
        }
        Insert: {
          author_id?: string | null
          category?: string | null
          content: string
          created_at?: string | null
          excerpt?: string | null
          featured_image_url?: string | null
          id?: string
          published_at?: string | null
          seo_description?: string | null
          seo_keywords?: string[] | null
          seo_title?: string | null
          slug: string
          status?: string
          tags?: string[] | null
          title: string
          updated_at?: string | null
          view_count?: number | null
        }
        Update: {
          author_id?: string | null
          category?: string | null
          content?: string
          created_at?: string | null
          excerpt?: string | null
          featured_image_url?: string | null
          id?: string
          published_at?: string | null
          seo_description?: string | null
          seo_keywords?: string[] | null
          seo_title?: string | null
          slug?: string
          status?: string
          tags?: string[] | null
          title?: string
          updated_at?: string | null
          view_count?: number | null
        }
        Relationships: []
      }
      bulk_case_submissions: {
        Row: {
          additional_details: string | null
          application_source: string | null
          archived_at: string | null
          archived_from_status: string | null
          archived_reason: string | null
          assigned_to: string | null
          auto_archive_at: string | null
          business_ein: string | null
          business_references: Json | null
          business_website: string | null
          can_reapply: boolean | null
          case_details: string | null
          client_type: string | null
          contact_attempts: number | null
          contact_outcome: string | null
          created_at: string | null
          debtor_bankruptcy_status: string | null
          email: string
          estimated_annual_volume: string | null
          estimated_case_count: number
          ft_campaign: string | null
          ft_medium: string | null
          ft_source: string | null
          full_name: string
          has_own_judgments: string | null
          id: string
          improvement_suggestions: string | null
          industry_specific_answers: Json | null
          knows_debtor_address: string | null
          knows_debtor_employer: string | null
          last_contact_attempt: string | null
          lead_score: number | null
          lt_campaign: string | null
          lt_medium: string | null
          lt_source: string | null
          notes: string | null
          organization_id: string | null
          page_path: string | null
          partner_type_interest: string | null
          phone: string
          preferred_contact_method: string | null
          previous_collection_attempts: boolean | null
          professional_license_number: string | null
          professional_license_state: string | null
          rejection_count: number | null
          rejection_notes: string | null
          rejection_reason: string | null
          rejection_reason_category: string | null
          rejection_reason_details: string | null
          session_id: string | null
          state: string | null
          status: string | null
          total_judgment_value: string | null
          trust_score: number | null
          updated_at: string | null
          verification_results: Json | null
          withdrawn_at: string | null
          withdrawn_reason: string | null
          years_in_business: string | null
        }
        Insert: {
          additional_details?: string | null
          application_source?: string | null
          archived_at?: string | null
          archived_from_status?: string | null
          archived_reason?: string | null
          assigned_to?: string | null
          auto_archive_at?: string | null
          business_ein?: string | null
          business_references?: Json | null
          business_website?: string | null
          can_reapply?: boolean | null
          case_details?: string | null
          client_type?: string | null
          contact_attempts?: number | null
          contact_outcome?: string | null
          created_at?: string | null
          debtor_bankruptcy_status?: string | null
          email: string
          estimated_annual_volume?: string | null
          estimated_case_count: number
          ft_campaign?: string | null
          ft_medium?: string | null
          ft_source?: string | null
          full_name: string
          has_own_judgments?: string | null
          id?: string
          improvement_suggestions?: string | null
          industry_specific_answers?: Json | null
          knows_debtor_address?: string | null
          knows_debtor_employer?: string | null
          last_contact_attempt?: string | null
          lead_score?: number | null
          lt_campaign?: string | null
          lt_medium?: string | null
          lt_source?: string | null
          notes?: string | null
          organization_id?: string | null
          page_path?: string | null
          partner_type_interest?: string | null
          phone: string
          preferred_contact_method?: string | null
          previous_collection_attempts?: boolean | null
          professional_license_number?: string | null
          professional_license_state?: string | null
          rejection_count?: number | null
          rejection_notes?: string | null
          rejection_reason?: string | null
          rejection_reason_category?: string | null
          rejection_reason_details?: string | null
          session_id?: string | null
          state?: string | null
          status?: string | null
          total_judgment_value?: string | null
          trust_score?: number | null
          updated_at?: string | null
          verification_results?: Json | null
          withdrawn_at?: string | null
          withdrawn_reason?: string | null
          years_in_business?: string | null
        }
        Update: {
          additional_details?: string | null
          application_source?: string | null
          archived_at?: string | null
          archived_from_status?: string | null
          archived_reason?: string | null
          assigned_to?: string | null
          auto_archive_at?: string | null
          business_ein?: string | null
          business_references?: Json | null
          business_website?: string | null
          can_reapply?: boolean | null
          case_details?: string | null
          client_type?: string | null
          contact_attempts?: number | null
          contact_outcome?: string | null
          created_at?: string | null
          debtor_bankruptcy_status?: string | null
          email?: string
          estimated_annual_volume?: string | null
          estimated_case_count?: number
          ft_campaign?: string | null
          ft_medium?: string | null
          ft_source?: string | null
          full_name?: string
          has_own_judgments?: string | null
          id?: string
          improvement_suggestions?: string | null
          industry_specific_answers?: Json | null
          knows_debtor_address?: string | null
          knows_debtor_employer?: string | null
          last_contact_attempt?: string | null
          lead_score?: number | null
          lt_campaign?: string | null
          lt_medium?: string | null
          lt_source?: string | null
          notes?: string | null
          organization_id?: string | null
          page_path?: string | null
          partner_type_interest?: string | null
          phone?: string
          preferred_contact_method?: string | null
          previous_collection_attempts?: boolean | null
          professional_license_number?: string | null
          professional_license_state?: string | null
          rejection_count?: number | null
          rejection_notes?: string | null
          rejection_reason?: string | null
          rejection_reason_category?: string | null
          rejection_reason_details?: string | null
          session_id?: string | null
          state?: string | null
          status?: string | null
          total_judgment_value?: string | null
          trust_score?: number | null
          updated_at?: string | null
          verification_results?: Json | null
          withdrawn_at?: string | null
          withdrawn_reason?: string | null
          years_in_business?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bulk_case_submissions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bulk_case_submissions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations_masked"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bulk_case_submissions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "v_client_profitability"
            referencedColumns: ["organization_id"]
          },
        ]
      }
      case_activities: {
        Row: {
          activity_type: string
          case_id: string
          created_at: string
          description: string
          id: string
          internal_only: boolean
          outcome: string | null
          performed_at: string
          performed_by: string | null
          related_cost_id: string | null
          related_document_id: string | null
          related_enforcement_id: string | null
        }
        Insert: {
          activity_type: string
          case_id: string
          created_at?: string
          description: string
          id?: string
          internal_only?: boolean
          outcome?: string | null
          performed_at?: string
          performed_by?: string | null
          related_cost_id?: string | null
          related_document_id?: string | null
          related_enforcement_id?: string | null
        }
        Update: {
          activity_type?: string
          case_id?: string
          created_at?: string
          description?: string
          id?: string
          internal_only?: boolean
          outcome?: string | null
          performed_at?: string
          performed_by?: string | null
          related_cost_id?: string | null
          related_document_id?: string | null
          related_enforcement_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "case_activities_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "case_activities_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "debtor_latest_snapshot"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "case_activities_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "v_case_financials"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "case_activities_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "v_case_interest_calculation"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "case_activities_performed_by_fkey"
            columns: ["performed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "case_activities_related_cost_id_fkey"
            columns: ["related_cost_id"]
            isOneToOne: false
            referencedRelation: "case_costs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "case_activities_related_document_id_fkey"
            columns: ["related_document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "case_activities_related_enforcement_id_fkey"
            columns: ["related_enforcement_id"]
            isOneToOne: false
            referencedRelation: "enforcement_actions"
            referencedColumns: ["id"]
          },
        ]
      }
      case_batches: {
        Row: {
          batch_name: string | null
          batch_status: string | null
          cases_approved: number | null
          cases_rejected: number | null
          contract_document_id: string | null
          contract_generated_at: string | null
          created_at: string | null
          id: string
          organization_id: string
          reviewed_at: string | null
          reviewed_by: string | null
          submitted_at: string | null
          submitted_by: string
          updated_at: string | null
        }
        Insert: {
          batch_name?: string | null
          batch_status?: string | null
          cases_approved?: number | null
          cases_rejected?: number | null
          contract_document_id?: string | null
          contract_generated_at?: string | null
          created_at?: string | null
          id?: string
          organization_id: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          submitted_at?: string | null
          submitted_by: string
          updated_at?: string | null
        }
        Update: {
          batch_name?: string | null
          batch_status?: string | null
          cases_approved?: number | null
          cases_rejected?: number | null
          contract_document_id?: string | null
          contract_generated_at?: string | null
          created_at?: string | null
          id?: string
          organization_id?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          submitted_at?: string | null
          submitted_by?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "case_batches_contract_document_id_fkey"
            columns: ["contract_document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "case_batches_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "case_batches_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations_masked"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "case_batches_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "v_client_profitability"
            referencedColumns: ["organization_id"]
          },
          {
            foreignKeyName: "case_batches_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "case_batches_submitted_by_fkey"
            columns: ["submitted_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      case_comments: {
        Row: {
          case_id: string
          comment_text: string
          created_at: string
          id: string
          is_internal: boolean
          updated_at: string
          user_id: string
        }
        Insert: {
          case_id: string
          comment_text: string
          created_at?: string
          id?: string
          is_internal?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          case_id?: string
          comment_text?: string
          created_at?: string
          id?: string
          is_internal?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "case_comments_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "case_comments_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "debtor_latest_snapshot"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "case_comments_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "v_case_financials"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "case_comments_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "v_case_interest_calculation"
            referencedColumns: ["case_id"]
          },
        ]
      }
      case_costs: {
        Row: {
          amount: number
          billable_category: Database["public"]["Enums"]["cost_category"] | null
          billable_to_client: boolean
          billable_to_debtor: boolean
          case_id: string
          cost_catalog_id: string | null
          cost_recovery_type: string | null
          cost_type: string
          county: string | null
          created_at: string
          created_by: string | null
          description: string
          id: string
          included_in_judgment: boolean | null
          incurred_at: string
          judgment_filing_date: string | null
          receipt_document_id: string | null
          reimbursable_from_collection: boolean
          state_statute_reference: string | null
          vendor: string
        }
        Insert: {
          amount: number
          billable_category?:
            | Database["public"]["Enums"]["cost_category"]
            | null
          billable_to_client?: boolean
          billable_to_debtor?: boolean
          case_id: string
          cost_catalog_id?: string | null
          cost_recovery_type?: string | null
          cost_type: string
          county?: string | null
          created_at?: string
          created_by?: string | null
          description: string
          id?: string
          included_in_judgment?: boolean | null
          incurred_at?: string
          judgment_filing_date?: string | null
          receipt_document_id?: string | null
          reimbursable_from_collection?: boolean
          state_statute_reference?: string | null
          vendor: string
        }
        Update: {
          amount?: number
          billable_category?:
            | Database["public"]["Enums"]["cost_category"]
            | null
          billable_to_client?: boolean
          billable_to_debtor?: boolean
          case_id?: string
          cost_catalog_id?: string | null
          cost_recovery_type?: string | null
          cost_type?: string
          county?: string | null
          created_at?: string
          created_by?: string | null
          description?: string
          id?: string
          included_in_judgment?: boolean | null
          incurred_at?: string
          judgment_filing_date?: string | null
          receipt_document_id?: string | null
          reimbursable_from_collection?: boolean
          state_statute_reference?: string | null
          vendor?: string
        }
        Relationships: [
          {
            foreignKeyName: "case_costs_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "case_costs_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "debtor_latest_snapshot"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "case_costs_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "v_case_financials"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "case_costs_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "v_case_interest_calculation"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "case_costs_cost_catalog_id_fkey"
            columns: ["cost_catalog_id"]
            isOneToOne: false
            referencedRelation: "cost_catalog"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "case_costs_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "case_costs_receipt_document_id_fkey"
            columns: ["receipt_document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
        ]
      }
      case_docketing_records: {
        Row: {
          case_id: string | null
          county_name: string
          created_at: string | null
          docket_number: string | null
          docketed_date: string | null
          expires_date: string | null
          filing_fee: number | null
          filing_receipt_url: string | null
          id: string
          notes: string | null
          state_code: string
          status: string | null
          updated_at: string | null
        }
        Insert: {
          case_id?: string | null
          county_name: string
          created_at?: string | null
          docket_number?: string | null
          docketed_date?: string | null
          expires_date?: string | null
          filing_fee?: number | null
          filing_receipt_url?: string | null
          id?: string
          notes?: string | null
          state_code?: string
          status?: string | null
          updated_at?: string | null
        }
        Update: {
          case_id?: string | null
          county_name?: string
          created_at?: string | null
          docket_number?: string | null
          docketed_date?: string | null
          expires_date?: string | null
          filing_fee?: number | null
          filing_receipt_url?: string | null
          id?: string
          notes?: string | null
          state_code?: string
          status?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "case_docketing_records_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "case_docketing_records_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "debtor_latest_snapshot"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "case_docketing_records_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "v_case_financials"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "case_docketing_records_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "v_case_interest_calculation"
            referencedColumns: ["case_id"]
          },
        ]
      }
      case_resubmissions: {
        Row: {
          case_id: string
          created_at: string
          document_ids: string[] | null
          id: string
          new_info_summary: string | null
          notes: string | null
          review_notes: string | null
          review_outcome: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          submitted_at: string
          submitted_by: string | null
        }
        Insert: {
          case_id: string
          created_at?: string
          document_ids?: string[] | null
          id?: string
          new_info_summary?: string | null
          notes?: string | null
          review_notes?: string | null
          review_outcome?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          submitted_at?: string
          submitted_by?: string | null
        }
        Update: {
          case_id?: string
          created_at?: string
          document_ids?: string[] | null
          id?: string
          new_info_summary?: string | null
          notes?: string | null
          review_notes?: string | null
          review_outcome?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          submitted_at?: string
          submitted_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "case_resubmissions_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "case_resubmissions_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "debtor_latest_snapshot"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "case_resubmissions_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "v_case_financials"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "case_resubmissions_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "v_case_interest_calculation"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "case_resubmissions_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "case_resubmissions_submitted_by_fkey"
            columns: ["submitted_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      case_supplements: {
        Row: {
          admin_notes: string | null
          applied_changes: Json | null
          case_id: string
          created_at: string | null
          data: Json | null
          description: string | null
          id: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          submitted_at: string | null
          submitted_by: string | null
          supplement_type: string
          title: string
          updated_at: string | null
        }
        Insert: {
          admin_notes?: string | null
          applied_changes?: Json | null
          case_id: string
          created_at?: string | null
          data?: Json | null
          description?: string | null
          id?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          submitted_at?: string | null
          submitted_by?: string | null
          supplement_type: string
          title: string
          updated_at?: string | null
        }
        Update: {
          admin_notes?: string | null
          applied_changes?: Json | null
          case_id?: string
          created_at?: string | null
          data?: Json | null
          description?: string | null
          id?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          submitted_at?: string | null
          submitted_by?: string | null
          supplement_type?: string
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "case_supplements_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "case_supplements_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "debtor_latest_snapshot"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "case_supplements_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "v_case_financials"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "case_supplements_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "v_case_interest_calculation"
            referencedColumns: ["case_id"]
          },
        ]
      }
      cases: {
        Row: {
          address_last_verified_date: string | null
          address_ownership_history: Json | null
          approved_at: string | null
          archived_at: string | null
          archived_by: string | null
          archived_from_status: string | null
          archived_reason: string | null
          assigned_staff_id: string | null
          assignment_type: string | null
          attorney_represented: boolean | null
          bankruptcy_case_number: string | null
          bankruptcy_chapter: string | null
          bankruptcy_detected_at: string | null
          batch_id: string | null
          bounced_check_bank: string | null
          case_number: string
          children_schools: string | null
          cities_debtor_travels_works: string | null
          commercial_vehicles: string | null
          commission_rate_snapshot: number | null
          court_case_number: string | null
          court_name: string | null
          created_at: string
          creditor_id: string
          creditor_representative_name: string | null
          creditor_representative_title: string | null
          debtor_address_line1: string | null
          debtor_address_line2: string | null
          debtor_adult_children: string | null
          debtor_age_or_status: string | null
          debtor_aliases: string[] | null
          debtor_appeared_in_court: boolean | null
          debtor_business_address: string | null
          debtor_business_city: string | null
          debtor_business_ein: string | null
          debtor_business_name: string | null
          debtor_business_officers: Json | null
          debtor_business_phone: string | null
          debtor_business_state: string | null
          debtor_business_type: string | null
          debtor_business_website: string | null
          debtor_business_zip: string | null
          debtor_certifications: string | null
          debtor_city: string | null
          debtor_county: string | null
          debtor_coworker_names: string | null
          debtor_dl_number: string | null
          debtor_dl_state: string | null
          debtor_dob: string | null
          debtor_email: string | null
          debtor_ex_spouse_name: string | null
          debtor_facebook_url: string | null
          debtor_first_name: string | null
          debtor_former_names: string | null
          debtor_gender: string | null
          debtor_id: string | null
          debtor_industry: string | null
          debtor_instagram_handle: string | null
          debtor_known_associates: string | null
          debtor_last_name: string | null
          debtor_linkedin_url: string | null
          debtor_maiden_name: string | null
          debtor_marital_status: string | null
          debtor_master_id: string | null
          debtor_middle_name: string | null
          debtor_moved_out_of_country: boolean | null
          debtor_name: string
          debtor_name_suffix: string | null
          debtor_nicknames: string | null
          debtor_other_social: string | null
          debtor_owns_business: boolean | null
          debtor_parents_names: string | null
          debtor_phone: string | null
          debtor_po_boxes: string | null
          debtor_registered_agent_address: string | null
          debtor_registered_agent_name: string | null
          debtor_roommates: string | null
          debtor_spouse_name: string | null
          debtor_ssn_full: string | null
          debtor_ssn_last4: string | null
          debtor_state: string | null
          debtor_work_locations: string | null
          debtor_work_schedule: string | null
          debtor_zip_code: string | null
          direct_deposit_bank: string | null
          drives_for_work: boolean | null
          employed_at_judgment_time: boolean | null
          employer_address: string | null
          employer_name: string | null
          employer_phone: string | null
          employment_dates_approximate: string | null
          employment_last_verified_date: string | null
          enforcement_completion_date: string | null
          favorite_locations: string | null
          final_rejection_by: string | null
          final_rejection_date: string | null
          final_rejection_internal_notes: string | null
          final_rejection_reason: string | null
          finance_charge_rate: number | null
          gym_memberships: string | null
          has_bankruptcy_filing: boolean | null
          has_original_judgment_copy: boolean | null
          has_received_payments: boolean | null
          id: string
          info_source: string | null
          interest_rule_id: string | null
          is_child_support_judgment: boolean | null
          is_deceased_creditor: boolean | null
          is_default_judgment: boolean | null
          is_final_rejection: boolean | null
          is_gig_worker: boolean | null
          is_military_service_member: boolean | null
          judgment_against_business: boolean | null
          judgment_county: string | null
          judgment_date: string
          judgment_docketed: boolean | null
          judgment_docketed_county: string | null
          judgment_docketed_date: string | null
          judgment_expires_at: string | null
          judgment_state: string
          known_associates: Json | null
          known_bank_name: string | null
          known_court_cases: string | null
          known_divorces: string | null
          known_hobbies: string | null
          known_landlord_names: string | null
          known_major_life_events: string | null
          known_travel_patterns: string | null
          last_resubmitted_at: string | null
          loan_cosigners: string | null
          military_branch: string | null
          military_id_number: string | null
          nonrecoverable_costs_recovered: number
          notes: string | null
          onboarding_stage: string | null
          organization_id: string
          organizations_churches: string | null
          original_contract_address: string | null
          original_judgment_amount: number
          outright_purchase_price: number | null
          past_employers: Json | null
          payment_app_usernames: string | null
          payments_received_amount: number | null
          previous_addresses: Json | null
          previous_rejection_category: string | null
          previous_rejection_date: string | null
          previous_rejection_notes: string | null
          previously_assigned: boolean | null
          pricing_plan_id: string | null
          prior_garnishments: string | null
          prior_levies: string | null
          property_coowners: string | null
          purchase_amount: number | null
          receives_government_benefits: boolean | null
          recreational_vehicles: string | null
          rejected_by: string | null
          rejection_category: string | null
          rejection_client_message: string | null
          rejection_date: string | null
          rejection_internal_notes: string | null
          rejection_notes: string | null
          renewal_reminder_sent: boolean | null
          resubmission_count: number | null
          resubmission_notes: string | null
          screening_notes: string | null
          service_of_process_address: string | null
          status: Database["public"]["Enums"]["case_status"]
          submitted_at: string
          successfully_served_address: string | null
          tags: string[] | null
          uniform_description: string | null
          updated_at: string
          used_different_names_contracts: boolean | null
          vehicle_color: string | null
          vehicle_description: string | null
          vehicle_license_plate: string | null
          vehicle_make: string | null
          vehicle_model: string | null
          vehicle_vin: string | null
          vehicle_year: string | null
          was_previously_rejected: boolean | null
          withdrawal_reason: string | null
          withdrawn_at: string | null
          written_interest_clause_text: string | null
        }
        Insert: {
          address_last_verified_date?: string | null
          address_ownership_history?: Json | null
          approved_at?: string | null
          archived_at?: string | null
          archived_by?: string | null
          archived_from_status?: string | null
          archived_reason?: string | null
          assigned_staff_id?: string | null
          assignment_type?: string | null
          attorney_represented?: boolean | null
          bankruptcy_case_number?: string | null
          bankruptcy_chapter?: string | null
          bankruptcy_detected_at?: string | null
          batch_id?: string | null
          bounced_check_bank?: string | null
          case_number: string
          children_schools?: string | null
          cities_debtor_travels_works?: string | null
          commercial_vehicles?: string | null
          commission_rate_snapshot?: number | null
          court_case_number?: string | null
          court_name?: string | null
          created_at?: string
          creditor_id: string
          creditor_representative_name?: string | null
          creditor_representative_title?: string | null
          debtor_address_line1?: string | null
          debtor_address_line2?: string | null
          debtor_adult_children?: string | null
          debtor_age_or_status?: string | null
          debtor_aliases?: string[] | null
          debtor_appeared_in_court?: boolean | null
          debtor_business_address?: string | null
          debtor_business_city?: string | null
          debtor_business_ein?: string | null
          debtor_business_name?: string | null
          debtor_business_officers?: Json | null
          debtor_business_phone?: string | null
          debtor_business_state?: string | null
          debtor_business_type?: string | null
          debtor_business_website?: string | null
          debtor_business_zip?: string | null
          debtor_certifications?: string | null
          debtor_city?: string | null
          debtor_county?: string | null
          debtor_coworker_names?: string | null
          debtor_dl_number?: string | null
          debtor_dl_state?: string | null
          debtor_dob?: string | null
          debtor_email?: string | null
          debtor_ex_spouse_name?: string | null
          debtor_facebook_url?: string | null
          debtor_first_name?: string | null
          debtor_former_names?: string | null
          debtor_gender?: string | null
          debtor_id?: string | null
          debtor_industry?: string | null
          debtor_instagram_handle?: string | null
          debtor_known_associates?: string | null
          debtor_last_name?: string | null
          debtor_linkedin_url?: string | null
          debtor_maiden_name?: string | null
          debtor_marital_status?: string | null
          debtor_master_id?: string | null
          debtor_middle_name?: string | null
          debtor_moved_out_of_country?: boolean | null
          debtor_name: string
          debtor_name_suffix?: string | null
          debtor_nicknames?: string | null
          debtor_other_social?: string | null
          debtor_owns_business?: boolean | null
          debtor_parents_names?: string | null
          debtor_phone?: string | null
          debtor_po_boxes?: string | null
          debtor_registered_agent_address?: string | null
          debtor_registered_agent_name?: string | null
          debtor_roommates?: string | null
          debtor_spouse_name?: string | null
          debtor_ssn_full?: string | null
          debtor_ssn_last4?: string | null
          debtor_state?: string | null
          debtor_work_locations?: string | null
          debtor_work_schedule?: string | null
          debtor_zip_code?: string | null
          direct_deposit_bank?: string | null
          drives_for_work?: boolean | null
          employed_at_judgment_time?: boolean | null
          employer_address?: string | null
          employer_name?: string | null
          employer_phone?: string | null
          employment_dates_approximate?: string | null
          employment_last_verified_date?: string | null
          enforcement_completion_date?: string | null
          favorite_locations?: string | null
          final_rejection_by?: string | null
          final_rejection_date?: string | null
          final_rejection_internal_notes?: string | null
          final_rejection_reason?: string | null
          finance_charge_rate?: number | null
          gym_memberships?: string | null
          has_bankruptcy_filing?: boolean | null
          has_original_judgment_copy?: boolean | null
          has_received_payments?: boolean | null
          id?: string
          info_source?: string | null
          interest_rule_id?: string | null
          is_child_support_judgment?: boolean | null
          is_deceased_creditor?: boolean | null
          is_default_judgment?: boolean | null
          is_final_rejection?: boolean | null
          is_gig_worker?: boolean | null
          is_military_service_member?: boolean | null
          judgment_against_business?: boolean | null
          judgment_county?: string | null
          judgment_date: string
          judgment_docketed?: boolean | null
          judgment_docketed_county?: string | null
          judgment_docketed_date?: string | null
          judgment_expires_at?: string | null
          judgment_state: string
          known_associates?: Json | null
          known_bank_name?: string | null
          known_court_cases?: string | null
          known_divorces?: string | null
          known_hobbies?: string | null
          known_landlord_names?: string | null
          known_major_life_events?: string | null
          known_travel_patterns?: string | null
          last_resubmitted_at?: string | null
          loan_cosigners?: string | null
          military_branch?: string | null
          military_id_number?: string | null
          nonrecoverable_costs_recovered?: number
          notes?: string | null
          onboarding_stage?: string | null
          organization_id: string
          organizations_churches?: string | null
          original_contract_address?: string | null
          original_judgment_amount: number
          outright_purchase_price?: number | null
          past_employers?: Json | null
          payment_app_usernames?: string | null
          payments_received_amount?: number | null
          previous_addresses?: Json | null
          previous_rejection_category?: string | null
          previous_rejection_date?: string | null
          previous_rejection_notes?: string | null
          previously_assigned?: boolean | null
          pricing_plan_id?: string | null
          prior_garnishments?: string | null
          prior_levies?: string | null
          property_coowners?: string | null
          purchase_amount?: number | null
          receives_government_benefits?: boolean | null
          recreational_vehicles?: string | null
          rejected_by?: string | null
          rejection_category?: string | null
          rejection_client_message?: string | null
          rejection_date?: string | null
          rejection_internal_notes?: string | null
          rejection_notes?: string | null
          renewal_reminder_sent?: boolean | null
          resubmission_count?: number | null
          resubmission_notes?: string | null
          screening_notes?: string | null
          service_of_process_address?: string | null
          status?: Database["public"]["Enums"]["case_status"]
          submitted_at?: string
          successfully_served_address?: string | null
          tags?: string[] | null
          uniform_description?: string | null
          updated_at?: string
          used_different_names_contracts?: boolean | null
          vehicle_color?: string | null
          vehicle_description?: string | null
          vehicle_license_plate?: string | null
          vehicle_make?: string | null
          vehicle_model?: string | null
          vehicle_vin?: string | null
          vehicle_year?: string | null
          was_previously_rejected?: boolean | null
          withdrawal_reason?: string | null
          withdrawn_at?: string | null
          written_interest_clause_text?: string | null
        }
        Update: {
          address_last_verified_date?: string | null
          address_ownership_history?: Json | null
          approved_at?: string | null
          archived_at?: string | null
          archived_by?: string | null
          archived_from_status?: string | null
          archived_reason?: string | null
          assigned_staff_id?: string | null
          assignment_type?: string | null
          attorney_represented?: boolean | null
          bankruptcy_case_number?: string | null
          bankruptcy_chapter?: string | null
          bankruptcy_detected_at?: string | null
          batch_id?: string | null
          bounced_check_bank?: string | null
          case_number?: string
          children_schools?: string | null
          cities_debtor_travels_works?: string | null
          commercial_vehicles?: string | null
          commission_rate_snapshot?: number | null
          court_case_number?: string | null
          court_name?: string | null
          created_at?: string
          creditor_id?: string
          creditor_representative_name?: string | null
          creditor_representative_title?: string | null
          debtor_address_line1?: string | null
          debtor_address_line2?: string | null
          debtor_adult_children?: string | null
          debtor_age_or_status?: string | null
          debtor_aliases?: string[] | null
          debtor_appeared_in_court?: boolean | null
          debtor_business_address?: string | null
          debtor_business_city?: string | null
          debtor_business_ein?: string | null
          debtor_business_name?: string | null
          debtor_business_officers?: Json | null
          debtor_business_phone?: string | null
          debtor_business_state?: string | null
          debtor_business_type?: string | null
          debtor_business_website?: string | null
          debtor_business_zip?: string | null
          debtor_certifications?: string | null
          debtor_city?: string | null
          debtor_county?: string | null
          debtor_coworker_names?: string | null
          debtor_dl_number?: string | null
          debtor_dl_state?: string | null
          debtor_dob?: string | null
          debtor_email?: string | null
          debtor_ex_spouse_name?: string | null
          debtor_facebook_url?: string | null
          debtor_first_name?: string | null
          debtor_former_names?: string | null
          debtor_gender?: string | null
          debtor_id?: string | null
          debtor_industry?: string | null
          debtor_instagram_handle?: string | null
          debtor_known_associates?: string | null
          debtor_last_name?: string | null
          debtor_linkedin_url?: string | null
          debtor_maiden_name?: string | null
          debtor_marital_status?: string | null
          debtor_master_id?: string | null
          debtor_middle_name?: string | null
          debtor_moved_out_of_country?: boolean | null
          debtor_name?: string
          debtor_name_suffix?: string | null
          debtor_nicknames?: string | null
          debtor_other_social?: string | null
          debtor_owns_business?: boolean | null
          debtor_parents_names?: string | null
          debtor_phone?: string | null
          debtor_po_boxes?: string | null
          debtor_registered_agent_address?: string | null
          debtor_registered_agent_name?: string | null
          debtor_roommates?: string | null
          debtor_spouse_name?: string | null
          debtor_ssn_full?: string | null
          debtor_ssn_last4?: string | null
          debtor_state?: string | null
          debtor_work_locations?: string | null
          debtor_work_schedule?: string | null
          debtor_zip_code?: string | null
          direct_deposit_bank?: string | null
          drives_for_work?: boolean | null
          employed_at_judgment_time?: boolean | null
          employer_address?: string | null
          employer_name?: string | null
          employer_phone?: string | null
          employment_dates_approximate?: string | null
          employment_last_verified_date?: string | null
          enforcement_completion_date?: string | null
          favorite_locations?: string | null
          final_rejection_by?: string | null
          final_rejection_date?: string | null
          final_rejection_internal_notes?: string | null
          final_rejection_reason?: string | null
          finance_charge_rate?: number | null
          gym_memberships?: string | null
          has_bankruptcy_filing?: boolean | null
          has_original_judgment_copy?: boolean | null
          has_received_payments?: boolean | null
          id?: string
          info_source?: string | null
          interest_rule_id?: string | null
          is_child_support_judgment?: boolean | null
          is_deceased_creditor?: boolean | null
          is_default_judgment?: boolean | null
          is_final_rejection?: boolean | null
          is_gig_worker?: boolean | null
          is_military_service_member?: boolean | null
          judgment_against_business?: boolean | null
          judgment_county?: string | null
          judgment_date?: string
          judgment_docketed?: boolean | null
          judgment_docketed_county?: string | null
          judgment_docketed_date?: string | null
          judgment_expires_at?: string | null
          judgment_state?: string
          known_associates?: Json | null
          known_bank_name?: string | null
          known_court_cases?: string | null
          known_divorces?: string | null
          known_hobbies?: string | null
          known_landlord_names?: string | null
          known_major_life_events?: string | null
          known_travel_patterns?: string | null
          last_resubmitted_at?: string | null
          loan_cosigners?: string | null
          military_branch?: string | null
          military_id_number?: string | null
          nonrecoverable_costs_recovered?: number
          notes?: string | null
          onboarding_stage?: string | null
          organization_id?: string
          organizations_churches?: string | null
          original_contract_address?: string | null
          original_judgment_amount?: number
          outright_purchase_price?: number | null
          past_employers?: Json | null
          payment_app_usernames?: string | null
          payments_received_amount?: number | null
          previous_addresses?: Json | null
          previous_rejection_category?: string | null
          previous_rejection_date?: string | null
          previous_rejection_notes?: string | null
          previously_assigned?: boolean | null
          pricing_plan_id?: string | null
          prior_garnishments?: string | null
          prior_levies?: string | null
          property_coowners?: string | null
          purchase_amount?: number | null
          receives_government_benefits?: boolean | null
          recreational_vehicles?: string | null
          rejected_by?: string | null
          rejection_category?: string | null
          rejection_client_message?: string | null
          rejection_date?: string | null
          rejection_internal_notes?: string | null
          rejection_notes?: string | null
          renewal_reminder_sent?: boolean | null
          resubmission_count?: number | null
          resubmission_notes?: string | null
          screening_notes?: string | null
          service_of_process_address?: string | null
          status?: Database["public"]["Enums"]["case_status"]
          submitted_at?: string
          successfully_served_address?: string | null
          tags?: string[] | null
          uniform_description?: string | null
          updated_at?: string
          used_different_names_contracts?: boolean | null
          vehicle_color?: string | null
          vehicle_description?: string | null
          vehicle_license_plate?: string | null
          vehicle_make?: string | null
          vehicle_model?: string | null
          vehicle_vin?: string | null
          vehicle_year?: string | null
          was_previously_rejected?: boolean | null
          withdrawal_reason?: string | null
          withdrawn_at?: string | null
          written_interest_clause_text?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cases_assigned_staff_id_fkey"
            columns: ["assigned_staff_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cases_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "case_batches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cases_creditor_id_fkey"
            columns: ["creditor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cases_debtor_id_fkey"
            columns: ["debtor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cases_debtor_master_id_fkey"
            columns: ["debtor_master_id"]
            isOneToOne: false
            referencedRelation: "debtors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cases_final_rejection_by_fkey"
            columns: ["final_rejection_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cases_interest_rule_id_fkey"
            columns: ["interest_rule_id"]
            isOneToOne: false
            referencedRelation: "interest_rules"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cases_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cases_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations_masked"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cases_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "v_client_profitability"
            referencedColumns: ["organization_id"]
          },
          {
            foreignKeyName: "cases_pricing_plan_id_fkey"
            columns: ["pricing_plan_id"]
            isOneToOne: false
            referencedRelation: "pricing_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cases_rejected_by_fkey"
            columns: ["rejected_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      chatbot_conversations: {
        Row: {
          created_at: string | null
          email: string | null
          id: string
          lead_captured: boolean | null
          messages: Json
          phone: string | null
          sentiment: string | null
          session_id: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          email?: string | null
          id?: string
          lead_captured?: boolean | null
          messages?: Json
          phone?: string | null
          sentiment?: string | null
          session_id: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          email?: string | null
          id?: string
          lead_captured?: boolean | null
          messages?: Json
          phone?: string | null
          sentiment?: string | null
          session_id?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      client_distributions: {
        Row: {
          amount_cents: number
          case_id: string | null
          created_at: string
          distributed_by: string | null
          distribution_date: string
          id: string
          notes: string | null
          organization_id: string
          payment_ids: string[]
          payment_method: string
          reference_number: string | null
          updated_at: string
        }
        Insert: {
          amount_cents: number
          case_id?: string | null
          created_at?: string
          distributed_by?: string | null
          distribution_date?: string
          id?: string
          notes?: string | null
          organization_id: string
          payment_ids?: string[]
          payment_method: string
          reference_number?: string | null
          updated_at?: string
        }
        Update: {
          amount_cents?: number
          case_id?: string | null
          created_at?: string
          distributed_by?: string | null
          distribution_date?: string
          id?: string
          notes?: string | null
          organization_id?: string
          payment_ids?: string[]
          payment_method?: string
          reference_number?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_distributions_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_distributions_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "debtor_latest_snapshot"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "client_distributions_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "v_case_financials"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "client_distributions_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "v_case_interest_calculation"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "client_distributions_distributed_by_fkey"
            columns: ["distributed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_distributions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_distributions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations_masked"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_distributions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "v_client_profitability"
            referencedColumns: ["organization_id"]
          },
        ]
      }
      collections: {
        Row: {
          amount_collected: number
          case_id: string | null
          client_name: string
          client_type: string | null
          collection_date: string
          created_at: string
          id: string
          lead_id: string | null
          net_to_client: number | null
          net_to_jrs: number | null
          updated_at: string
        }
        Insert: {
          amount_collected?: number
          case_id?: string | null
          client_name: string
          client_type?: string | null
          collection_date?: string
          created_at?: string
          id?: string
          lead_id?: string | null
          net_to_client?: number | null
          net_to_jrs?: number | null
          updated_at?: string
        }
        Update: {
          amount_collected?: number
          case_id?: string | null
          client_name?: string
          client_type?: string | null
          collection_date?: string
          created_at?: string
          id?: string
          lead_id?: string | null
          net_to_client?: number | null
          net_to_jrs?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "collections_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "collections_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "debtor_latest_snapshot"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "collections_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "v_case_financials"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "collections_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "v_case_interest_calculation"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "collections_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      comment_attachments: {
        Row: {
          comment_id: string
          created_at: string
          document_id: string
          id: string
        }
        Insert: {
          comment_id: string
          created_at?: string
          document_id: string
          id?: string
        }
        Update: {
          comment_id?: string
          created_at?: string
          document_id?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "comment_attachments_comment_id_fkey"
            columns: ["comment_id"]
            isOneToOne: false
            referencedRelation: "case_comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comment_attachments_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
        ]
      }
      cost_catalog: {
        Row: {
          bill_to_client_cents: number | null
          bill_to_debtor_cents: number | null
          category: string | null
          cost_type: string | null
          created_at: string
          default_amount_cents: number
          id: string
          jurisdiction_overrides: Json | null
          markup_type: string | null
          markup_value: number | null
          name: string
          our_cost_cents: number | null
          recoverable: boolean
          updated_at: string
        }
        Insert: {
          bill_to_client_cents?: number | null
          bill_to_debtor_cents?: number | null
          category?: string | null
          cost_type?: string | null
          created_at?: string
          default_amount_cents: number
          id?: string
          jurisdiction_overrides?: Json | null
          markup_type?: string | null
          markup_value?: number | null
          name: string
          our_cost_cents?: number | null
          recoverable?: boolean
          updated_at?: string
        }
        Update: {
          bill_to_client_cents?: number | null
          bill_to_debtor_cents?: number | null
          category?: string | null
          cost_type?: string | null
          created_at?: string
          default_amount_cents?: number
          id?: string
          jurisdiction_overrides?: Json | null
          markup_type?: string | null
          markup_value?: number | null
          name?: string
          our_cost_cents?: number | null
          recoverable?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      county_sheriff_info: {
        Row: {
          accepts_efiling: boolean | null
          address: string | null
          civil_division_url: string | null
          county_name: string
          created_at: string | null
          fee_schedule_url: string | null
          id: string
          is_active: boolean | null
          levy_packet_url: string | null
          notes: string | null
          phone: string | null
          sheriff_office_name: string | null
          special_requirements: Json | null
          state_code: string
          updated_at: string | null
          website_url: string | null
        }
        Insert: {
          accepts_efiling?: boolean | null
          address?: string | null
          civil_division_url?: string | null
          county_name: string
          created_at?: string | null
          fee_schedule_url?: string | null
          id?: string
          is_active?: boolean | null
          levy_packet_url?: string | null
          notes?: string | null
          phone?: string | null
          sheriff_office_name?: string | null
          special_requirements?: Json | null
          state_code: string
          updated_at?: string | null
          website_url?: string | null
        }
        Update: {
          accepts_efiling?: boolean | null
          address?: string | null
          civil_division_url?: string | null
          county_name?: string
          created_at?: string | null
          fee_schedule_url?: string | null
          id?: string
          is_active?: boolean | null
          levy_packet_url?: string | null
          notes?: string | null
          phone?: string | null
          sheriff_office_name?: string | null
          special_requirements?: Json | null
          state_code?: string
          updated_at?: string | null
          website_url?: string | null
        }
        Relationships: []
      }
      cta_conversions: {
        Row: {
          conversion_type: string
          conversion_value: number | null
          converted_at: string
          created_at: string
          cta_id: string
          id: string
          session_id: string | null
        }
        Insert: {
          conversion_type: string
          conversion_value?: number | null
          converted_at?: string
          created_at?: string
          cta_id: string
          id?: string
          session_id?: string | null
        }
        Update: {
          conversion_type?: string
          conversion_value?: number | null
          converted_at?: string
          created_at?: string
          cta_id?: string
          id?: string
          session_id?: string | null
        }
        Relationships: []
      }
      cta_tracking: {
        Row: {
          clicked_at: string
          created_at: string
          cta_id: string
          id: string
          metadata: Json | null
          page_path: string
          session_id: string | null
          variant: string | null
        }
        Insert: {
          clicked_at?: string
          created_at?: string
          cta_id: string
          id?: string
          metadata?: Json | null
          page_path: string
          session_id?: string | null
          variant?: string | null
        }
        Update: {
          clicked_at?: string
          created_at?: string
          cta_id?: string
          id?: string
          metadata?: Json | null
          page_path?: string
          session_id?: string | null
          variant?: string | null
        }
        Relationships: []
      }
      debtor_alerts: {
        Row: {
          alert_message: string
          alert_type: string
          case_id: string
          created_at: string
          id: string
          lead_id: string | null
          read_at: string | null
          read_by: string | null
          status: string | null
        }
        Insert: {
          alert_message: string
          alert_type: string
          case_id: string
          created_at?: string
          id?: string
          lead_id?: string | null
          read_at?: string | null
          read_by?: string | null
          status?: string | null
        }
        Update: {
          alert_message?: string
          alert_type?: string
          case_id?: string
          created_at?: string
          id?: string
          lead_id?: string | null
          read_at?: string | null
          read_by?: string | null
          status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "debtor_alerts_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "debtor_alerts_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "debtor_latest_snapshot"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "debtor_alerts_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "v_case_financials"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "debtor_alerts_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "v_case_interest_calculation"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "debtor_alerts_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "debtor_intelligence_leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "debtor_alerts_read_by_fkey"
            columns: ["read_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      debtor_assets: {
        Row: {
          account_number_last4: string | null
          account_type: string | null
          asset_type: string
          bank_name: string | null
          case_id: string
          created_at: string
          created_by: string | null
          description: string
          employer_address: string | null
          employer_name: string | null
          estimated_income: number | null
          estimated_value: number | null
          exempt: boolean | null
          exemption_reason: string | null
          garnishment_priority: number | null
          has_existing_garnishment: boolean | null
          id: string
          income_frequency: string | null
          is_business_property: boolean | null
          is_dwelling: boolean | null
          metadata: Json | null
          notes: string | null
          priority_score: number | null
          property_address: string | null
          public_assistance_recipient: boolean | null
          updated_at: string
          verified: boolean | null
          verified_at: string | null
          verified_by: string | null
        }
        Insert: {
          account_number_last4?: string | null
          account_type?: string | null
          asset_type: string
          bank_name?: string | null
          case_id: string
          created_at?: string
          created_by?: string | null
          description: string
          employer_address?: string | null
          employer_name?: string | null
          estimated_income?: number | null
          estimated_value?: number | null
          exempt?: boolean | null
          exemption_reason?: string | null
          garnishment_priority?: number | null
          has_existing_garnishment?: boolean | null
          id?: string
          income_frequency?: string | null
          is_business_property?: boolean | null
          is_dwelling?: boolean | null
          metadata?: Json | null
          notes?: string | null
          priority_score?: number | null
          property_address?: string | null
          public_assistance_recipient?: boolean | null
          updated_at?: string
          verified?: boolean | null
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          account_number_last4?: string | null
          account_type?: string | null
          asset_type?: string
          bank_name?: string | null
          case_id?: string
          created_at?: string
          created_by?: string | null
          description?: string
          employer_address?: string | null
          employer_name?: string | null
          estimated_income?: number | null
          estimated_value?: number | null
          exempt?: boolean | null
          exemption_reason?: string | null
          garnishment_priority?: number | null
          has_existing_garnishment?: boolean | null
          id?: string
          income_frequency?: string | null
          is_business_property?: boolean | null
          is_dwelling?: boolean | null
          metadata?: Json | null
          notes?: string | null
          priority_score?: number | null
          property_address?: string | null
          public_assistance_recipient?: boolean | null
          updated_at?: string
          verified?: boolean | null
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "debtor_assets_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "debtor_assets_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "debtor_latest_snapshot"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "debtor_assets_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "v_case_financials"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "debtor_assets_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "v_case_interest_calculation"
            referencedColumns: ["case_id"]
          },
        ]
      }
      debtor_candidates: {
        Row: {
          anchor_comparison: Json | null
          candidate_name: string
          case_id: string
          classification: string
          created_at: string | null
          disqualifying_factors: Json | null
          first_seen: string | null
          id: string
          is_confirmed_debtor: boolean | null
          last_updated: string | null
          match_score: number | null
          matching_factors: Json | null
          normalized_name: string
          review_notes: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          source_searches: string[] | null
        }
        Insert: {
          anchor_comparison?: Json | null
          candidate_name: string
          case_id: string
          classification?: string
          created_at?: string | null
          disqualifying_factors?: Json | null
          first_seen?: string | null
          id?: string
          is_confirmed_debtor?: boolean | null
          last_updated?: string | null
          match_score?: number | null
          matching_factors?: Json | null
          normalized_name: string
          review_notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          source_searches?: string[] | null
        }
        Update: {
          anchor_comparison?: Json | null
          candidate_name?: string
          case_id?: string
          classification?: string
          created_at?: string | null
          disqualifying_factors?: Json | null
          first_seen?: string | null
          id?: string
          is_confirmed_debtor?: boolean | null
          last_updated?: string | null
          match_score?: number | null
          matching_factors?: Json | null
          normalized_name?: string
          review_notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          source_searches?: string[] | null
        }
        Relationships: [
          {
            foreignKeyName: "debtor_candidates_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "debtor_candidates_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "debtor_latest_snapshot"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "debtor_candidates_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "v_case_financials"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "debtor_candidates_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "v_case_interest_calculation"
            referencedColumns: ["case_id"]
          },
        ]
      }
      debtor_conflicts: {
        Row: {
          active_enforcement_type: string | null
          client1_notified_at: string | null
          client2_notified_at: string | null
          conflict_type: string
          created_at: string
          debtor_master_id: string
          enforcement_started_at: string | null
          estimated_completion: string | null
          existing_case_id: string
          id: string
          new_case_id: string
          notified_at: string | null
          precedence_case_id: string | null
          queue_position: number | null
          resolution_notes: string | null
          resolved_at: string | null
          status: string
          updated_at: string
        }
        Insert: {
          active_enforcement_type?: string | null
          client1_notified_at?: string | null
          client2_notified_at?: string | null
          conflict_type?: string
          created_at?: string
          debtor_master_id: string
          enforcement_started_at?: string | null
          estimated_completion?: string | null
          existing_case_id: string
          id?: string
          new_case_id: string
          notified_at?: string | null
          precedence_case_id?: string | null
          queue_position?: number | null
          resolution_notes?: string | null
          resolved_at?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          active_enforcement_type?: string | null
          client1_notified_at?: string | null
          client2_notified_at?: string | null
          conflict_type?: string
          created_at?: string
          debtor_master_id?: string
          enforcement_started_at?: string | null
          estimated_completion?: string | null
          existing_case_id?: string
          id?: string
          new_case_id?: string
          notified_at?: string | null
          precedence_case_id?: string | null
          queue_position?: number | null
          resolution_notes?: string | null
          resolved_at?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "debtor_conflicts_debtor_master_id_fkey"
            columns: ["debtor_master_id"]
            isOneToOne: false
            referencedRelation: "debtors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "debtor_conflicts_existing_case_id_fkey"
            columns: ["existing_case_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "debtor_conflicts_existing_case_id_fkey"
            columns: ["existing_case_id"]
            isOneToOne: false
            referencedRelation: "debtor_latest_snapshot"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "debtor_conflicts_existing_case_id_fkey"
            columns: ["existing_case_id"]
            isOneToOne: false
            referencedRelation: "v_case_financials"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "debtor_conflicts_existing_case_id_fkey"
            columns: ["existing_case_id"]
            isOneToOne: false
            referencedRelation: "v_case_interest_calculation"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "debtor_conflicts_new_case_id_fkey"
            columns: ["new_case_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "debtor_conflicts_new_case_id_fkey"
            columns: ["new_case_id"]
            isOneToOne: false
            referencedRelation: "debtor_latest_snapshot"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "debtor_conflicts_new_case_id_fkey"
            columns: ["new_case_id"]
            isOneToOne: false
            referencedRelation: "v_case_financials"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "debtor_conflicts_new_case_id_fkey"
            columns: ["new_case_id"]
            isOneToOne: false
            referencedRelation: "v_case_interest_calculation"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "debtor_conflicts_precedence_case_id_fkey"
            columns: ["precedence_case_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "debtor_conflicts_precedence_case_id_fkey"
            columns: ["precedence_case_id"]
            isOneToOne: false
            referencedRelation: "debtor_latest_snapshot"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "debtor_conflicts_precedence_case_id_fkey"
            columns: ["precedence_case_id"]
            isOneToOne: false
            referencedRelation: "v_case_financials"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "debtor_conflicts_precedence_case_id_fkey"
            columns: ["precedence_case_id"]
            isOneToOne: false
            referencedRelation: "v_case_interest_calculation"
            referencedColumns: ["case_id"]
          },
        ]
      }
      debtor_intelligence_leads: {
        Row: {
          candidate_id: string | null
          case_id: string
          confidence_score: number | null
          created_at: string
          data: Json
          evidence_file_path: string | null
          first_seen: string
          id: string
          last_seen: string
          lead_category: string | null
          lead_type: string
          rejection_reason: string | null
          review_notes: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          source: string
          source_url: string | null
          status: string | null
          trace_run_id: string | null
          verification_method: string | null
        }
        Insert: {
          candidate_id?: string | null
          case_id: string
          confidence_score?: number | null
          created_at?: string
          data: Json
          evidence_file_path?: string | null
          first_seen?: string
          id?: string
          last_seen?: string
          lead_category?: string | null
          lead_type: string
          rejection_reason?: string | null
          review_notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          source: string
          source_url?: string | null
          status?: string | null
          trace_run_id?: string | null
          verification_method?: string | null
        }
        Update: {
          candidate_id?: string | null
          case_id?: string
          confidence_score?: number | null
          created_at?: string
          data?: Json
          evidence_file_path?: string | null
          first_seen?: string
          id?: string
          last_seen?: string
          lead_category?: string | null
          lead_type?: string
          rejection_reason?: string | null
          review_notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          source?: string
          source_url?: string | null
          status?: string | null
          trace_run_id?: string | null
          verification_method?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "debtor_intelligence_leads_candidate_id_fkey"
            columns: ["candidate_id"]
            isOneToOne: false
            referencedRelation: "debtor_candidates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "debtor_intelligence_leads_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "debtor_intelligence_leads_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "debtor_latest_snapshot"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "debtor_intelligence_leads_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "v_case_financials"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "debtor_intelligence_leads_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "v_case_interest_calculation"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "debtor_intelligence_leads_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "debtor_intelligence_leads_trace_run_id_fkey"
            columns: ["trace_run_id"]
            isOneToOne: false
            referencedRelation: "trace_runs"
            referencedColumns: ["id"]
          },
        ]
      }
      debtor_monitoring_schedules: {
        Row: {
          case_id: string
          created_at: string
          id: string
          last_osint_address_run: string | null
          last_osint_employment_run: string | null
          last_osint_social_run: string | null
          last_paid_service_run: string | null
          next_address_check: string | null
          next_employment_check: string | null
          next_full_sweep: string | null
          status: string | null
          updated_at: string
        }
        Insert: {
          case_id: string
          created_at?: string
          id?: string
          last_osint_address_run?: string | null
          last_osint_employment_run?: string | null
          last_osint_social_run?: string | null
          last_paid_service_run?: string | null
          next_address_check?: string | null
          next_employment_check?: string | null
          next_full_sweep?: string | null
          status?: string | null
          updated_at?: string
        }
        Update: {
          case_id?: string
          created_at?: string
          id?: string
          last_osint_address_run?: string | null
          last_osint_employment_run?: string | null
          last_osint_social_run?: string | null
          last_paid_service_run?: string | null
          next_address_check?: string | null
          next_employment_check?: string | null
          next_full_sweep?: string | null
          status?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "debtor_monitoring_schedules_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: true
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "debtor_monitoring_schedules_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: true
            referencedRelation: "debtor_latest_snapshot"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "debtor_monitoring_schedules_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: true
            referencedRelation: "v_case_financials"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "debtor_monitoring_schedules_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: true
            referencedRelation: "v_case_interest_calculation"
            referencedColumns: ["case_id"]
          },
        ]
      }
      debtor_profiles: {
        Row: {
          additional_cars_description: string | null
          additional_notes: string | null
          aliases: string[] | null
          apartment_address: string | null
          approximate_age: number | null
          boat_description: string | null
          business_partner_description: string | null
          car_make: string | null
          car_model: string | null
          car_year: string | null
          case_id: string
          created_at: string
          divorce_state: string | null
          divorce_when: string | null
          doing_business_as: string | null
          drivers_license_number_encrypted: string | null
          drivers_license_state: string | null
          employer_name: string | null
          employer_occupation: string | null
          gender: string | null
          has_filed_bankruptcy: boolean | null
          has_judgments_against_others: boolean | null
          has_written_check: boolean | null
          home_address: string | null
          home_value_estimate: number | null
          id: string
          intends_to_file_bankruptcy: boolean | null
          is_business_partner: boolean | null
          is_divorced: boolean | null
          is_employed: boolean | null
          is_fugitive: boolean | null
          is_incorporated: boolean | null
          is_married: boolean | null
          is_military: boolean | null
          is_self_employed: boolean | null
          is_unemployed: boolean | null
          last_known_employer: string | null
          last_updated_at: string | null
          lives_out_of_state: boolean | null
          out_of_state_location: string | null
          owns_additional_cars: boolean | null
          owns_boat: boolean | null
          owns_car: boolean | null
          owns_home: boolean | null
          owns_real_estate: boolean | null
          owns_rental_property: boolean | null
          prior_garnishments_description: string | null
          prior_liens_description: string | null
          real_estate_description: string | null
          rental_address: string | null
          rental_property_description: string | null
          rents_apartment: boolean | null
          rents_home: boolean | null
          self_employed_occupation: string | null
          spouse_name: string | null
          ssn_full_encrypted: string | null
          updated_at: string
          worksheet_filled_at: string | null
          worksheet_filled_by: string | null
        }
        Insert: {
          additional_cars_description?: string | null
          additional_notes?: string | null
          aliases?: string[] | null
          apartment_address?: string | null
          approximate_age?: number | null
          boat_description?: string | null
          business_partner_description?: string | null
          car_make?: string | null
          car_model?: string | null
          car_year?: string | null
          case_id: string
          created_at?: string
          divorce_state?: string | null
          divorce_when?: string | null
          doing_business_as?: string | null
          drivers_license_number_encrypted?: string | null
          drivers_license_state?: string | null
          employer_name?: string | null
          employer_occupation?: string | null
          gender?: string | null
          has_filed_bankruptcy?: boolean | null
          has_judgments_against_others?: boolean | null
          has_written_check?: boolean | null
          home_address?: string | null
          home_value_estimate?: number | null
          id?: string
          intends_to_file_bankruptcy?: boolean | null
          is_business_partner?: boolean | null
          is_divorced?: boolean | null
          is_employed?: boolean | null
          is_fugitive?: boolean | null
          is_incorporated?: boolean | null
          is_married?: boolean | null
          is_military?: boolean | null
          is_self_employed?: boolean | null
          is_unemployed?: boolean | null
          last_known_employer?: string | null
          last_updated_at?: string | null
          lives_out_of_state?: boolean | null
          out_of_state_location?: string | null
          owns_additional_cars?: boolean | null
          owns_boat?: boolean | null
          owns_car?: boolean | null
          owns_home?: boolean | null
          owns_real_estate?: boolean | null
          owns_rental_property?: boolean | null
          prior_garnishments_description?: string | null
          prior_liens_description?: string | null
          real_estate_description?: string | null
          rental_address?: string | null
          rental_property_description?: string | null
          rents_apartment?: boolean | null
          rents_home?: boolean | null
          self_employed_occupation?: string | null
          spouse_name?: string | null
          ssn_full_encrypted?: string | null
          updated_at?: string
          worksheet_filled_at?: string | null
          worksheet_filled_by?: string | null
        }
        Update: {
          additional_cars_description?: string | null
          additional_notes?: string | null
          aliases?: string[] | null
          apartment_address?: string | null
          approximate_age?: number | null
          boat_description?: string | null
          business_partner_description?: string | null
          car_make?: string | null
          car_model?: string | null
          car_year?: string | null
          case_id?: string
          created_at?: string
          divorce_state?: string | null
          divorce_when?: string | null
          doing_business_as?: string | null
          drivers_license_number_encrypted?: string | null
          drivers_license_state?: string | null
          employer_name?: string | null
          employer_occupation?: string | null
          gender?: string | null
          has_filed_bankruptcy?: boolean | null
          has_judgments_against_others?: boolean | null
          has_written_check?: boolean | null
          home_address?: string | null
          home_value_estimate?: number | null
          id?: string
          intends_to_file_bankruptcy?: boolean | null
          is_business_partner?: boolean | null
          is_divorced?: boolean | null
          is_employed?: boolean | null
          is_fugitive?: boolean | null
          is_incorporated?: boolean | null
          is_married?: boolean | null
          is_military?: boolean | null
          is_self_employed?: boolean | null
          is_unemployed?: boolean | null
          last_known_employer?: string | null
          last_updated_at?: string | null
          lives_out_of_state?: boolean | null
          out_of_state_location?: string | null
          owns_additional_cars?: boolean | null
          owns_boat?: boolean | null
          owns_car?: boolean | null
          owns_home?: boolean | null
          owns_real_estate?: boolean | null
          owns_rental_property?: boolean | null
          prior_garnishments_description?: string | null
          prior_liens_description?: string | null
          real_estate_description?: string | null
          rental_address?: string | null
          rental_property_description?: string | null
          rents_apartment?: boolean | null
          rents_home?: boolean | null
          self_employed_occupation?: string | null
          spouse_name?: string | null
          ssn_full_encrypted?: string | null
          updated_at?: string
          worksheet_filled_at?: string | null
          worksheet_filled_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "debtor_profiles_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: true
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "debtor_profiles_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: true
            referencedRelation: "debtor_latest_snapshot"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "debtor_profiles_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: true
            referencedRelation: "v_case_financials"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "debtor_profiles_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: true
            referencedRelation: "v_case_interest_calculation"
            referencedColumns: ["case_id"]
          },
        ]
      }
      debtor_research_log: {
        Row: {
          billable_to: string | null
          billed_amount: number | null
          case_id: string
          cost_catalog_id: string | null
          cost_dollars: number | null
          created_at: string
          id: string
          leads_generated: number | null
          performed_at: string
          performed_by: string | null
          research_type: string
          results_summary: string | null
          search_params: Json | null
        }
        Insert: {
          billable_to?: string | null
          billed_amount?: number | null
          case_id: string
          cost_catalog_id?: string | null
          cost_dollars?: number | null
          created_at?: string
          id?: string
          leads_generated?: number | null
          performed_at?: string
          performed_by?: string | null
          research_type: string
          results_summary?: string | null
          search_params?: Json | null
        }
        Update: {
          billable_to?: string | null
          billed_amount?: number | null
          case_id?: string
          cost_catalog_id?: string | null
          cost_dollars?: number | null
          created_at?: string
          id?: string
          leads_generated?: number | null
          performed_at?: string
          performed_by?: string | null
          research_type?: string
          results_summary?: string | null
          search_params?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "debtor_research_log_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "debtor_research_log_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "debtor_latest_snapshot"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "debtor_research_log_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "v_case_financials"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "debtor_research_log_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "v_case_interest_calculation"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "debtor_research_log_cost_catalog_id_fkey"
            columns: ["cost_catalog_id"]
            isOneToOne: false
            referencedRelation: "cost_catalog"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "debtor_research_log_performed_by_fkey"
            columns: ["performed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      debtor_verification_scores: {
        Row: {
          address_score: number | null
          asset_score: number | null
          business_asset_score: number | null
          case_id: string
          composite_score: number | null
          confidence_level: string | null
          corporate_score: number | null
          created_at: string | null
          employment_score: number | null
          id: string
          identity_score: number | null
          last_calculated_at: string | null
          scoring_breakdown: Json | null
          tier_recommendation: string | null
          ucc_score: number | null
          updated_at: string | null
        }
        Insert: {
          address_score?: number | null
          asset_score?: number | null
          business_asset_score?: number | null
          case_id: string
          composite_score?: number | null
          confidence_level?: string | null
          corporate_score?: number | null
          created_at?: string | null
          employment_score?: number | null
          id?: string
          identity_score?: number | null
          last_calculated_at?: string | null
          scoring_breakdown?: Json | null
          tier_recommendation?: string | null
          ucc_score?: number | null
          updated_at?: string | null
        }
        Update: {
          address_score?: number | null
          asset_score?: number | null
          business_asset_score?: number | null
          case_id?: string
          composite_score?: number | null
          confidence_level?: string | null
          corporate_score?: number | null
          created_at?: string | null
          employment_score?: number | null
          id?: string
          identity_score?: number | null
          last_calculated_at?: string | null
          scoring_breakdown?: Json | null
          tier_recommendation?: string | null
          ucc_score?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "debtor_verification_scores_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: true
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "debtor_verification_scores_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: true
            referencedRelation: "debtor_latest_snapshot"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "debtor_verification_scores_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: true
            referencedRelation: "v_case_financials"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "debtor_verification_scores_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: true
            referencedRelation: "v_case_interest_calculation"
            referencedColumns: ["case_id"]
          },
        ]
      }
      debtors: {
        Row: {
          created_at: string
          email: string | null
          first_seen_at: string
          id: string
          normalized_name: string
          notes: string | null
          phone: string | null
          ssn_last4: string | null
          total_cases: number | null
          total_judgment_amount: number | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          email?: string | null
          first_seen_at?: string
          id?: string
          normalized_name: string
          notes?: string | null
          phone?: string | null
          ssn_last4?: string | null
          total_cases?: number | null
          total_judgment_amount?: number | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string | null
          first_seen_at?: string
          id?: string
          normalized_name?: string
          notes?: string | null
          phone?: string | null
          ssn_last4?: string | null
          total_cases?: number | null
          total_judgment_amount?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      discovery_requests: {
        Row: {
          case_id: string
          court_hearing_date: string | null
          court_hearing_location: string | null
          created_at: string
          created_by: string | null
          discovery_type: string
          document_id: string | null
          id: string
          notes: string | null
          response_document_id: string | null
          response_due_date: string | null
          response_received_date: string | null
          sent_date: string | null
          status: string
          target_entity: string | null
          target_type: string | null
          updated_at: string
        }
        Insert: {
          case_id: string
          court_hearing_date?: string | null
          court_hearing_location?: string | null
          created_at?: string
          created_by?: string | null
          discovery_type: string
          document_id?: string | null
          id?: string
          notes?: string | null
          response_document_id?: string | null
          response_due_date?: string | null
          response_received_date?: string | null
          sent_date?: string | null
          status?: string
          target_entity?: string | null
          target_type?: string | null
          updated_at?: string
        }
        Update: {
          case_id?: string
          court_hearing_date?: string | null
          court_hearing_location?: string | null
          created_at?: string
          created_by?: string | null
          discovery_type?: string
          document_id?: string | null
          id?: string
          notes?: string | null
          response_document_id?: string | null
          response_due_date?: string | null
          response_received_date?: string | null
          sent_date?: string | null
          status?: string
          target_entity?: string | null
          target_type?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "discovery_requests_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "discovery_requests_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "debtor_latest_snapshot"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "discovery_requests_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "v_case_financials"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "discovery_requests_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "v_case_interest_calculation"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "discovery_requests_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "discovery_requests_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "discovery_requests_response_document_id_fkey"
            columns: ["response_document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
        ]
      }
      document_templates: {
        Row: {
          category: string
          created_at: string
          created_by: string | null
          description: string | null
          document_type: string
          formatting_type: string | null
          id: string
          is_active: boolean | null
          last_edited_at: string | null
          last_edited_by: string | null
          merge_fields: Json
          michigan_specific: boolean | null
          name: string
          requires_court_filing: boolean | null
          requires_notary: boolean | null
          state: string | null
          storage_type: string | null
          template_content: string | null
          template_file_path: string
          updated_at: string
          version: number | null
        }
        Insert: {
          category: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          document_type: string
          formatting_type?: string | null
          id?: string
          is_active?: boolean | null
          last_edited_at?: string | null
          last_edited_by?: string | null
          merge_fields?: Json
          michigan_specific?: boolean | null
          name: string
          requires_court_filing?: boolean | null
          requires_notary?: boolean | null
          state?: string | null
          storage_type?: string | null
          template_content?: string | null
          template_file_path: string
          updated_at?: string
          version?: number | null
        }
        Update: {
          category?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          document_type?: string
          formatting_type?: string | null
          id?: string
          is_active?: boolean | null
          last_edited_at?: string | null
          last_edited_by?: string | null
          merge_fields?: Json
          michigan_specific?: boolean | null
          name?: string
          requires_court_filing?: boolean | null
          requires_notary?: boolean | null
          state?: string | null
          storage_type?: string | null
          template_content?: string | null
          template_file_path?: string
          updated_at?: string
          version?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "document_templates_last_edited_by_fkey"
            columns: ["last_edited_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      documents: {
        Row: {
          admin_approved_at: string | null
          admin_approved_by: string | null
          admin_signature_data: Json | null
          analysis_status: string | null
          case_id: string | null
          created_at: string
          document_category: string | null
          document_type: Database["public"]["Enums"]["document_type"]
          file_name: string
          file_path: string
          file_size: number | null
          generated_at: string | null
          generation_method: string | null
          id: string
          merge_data: Json | null
          mime_type: string | null
          notarization_method: string | null
          notary_meta: Json | null
          notary_status: Database["public"]["Enums"]["notary_status"] | null
          organization_id: string | null
          parent_contract_id: string | null
          photo_metadata: Json | null
          related_case_ids: Json | null
          requires_notary: boolean | null
          requires_signature: boolean | null
          signature_data: Json | null
          signed_at: string | null
          signed_by: string | null
          signer_ip: string | null
          signer_name: string | null
          template_id: string | null
          uploaded_by: string
        }
        Insert: {
          admin_approved_at?: string | null
          admin_approved_by?: string | null
          admin_signature_data?: Json | null
          analysis_status?: string | null
          case_id?: string | null
          created_at?: string
          document_category?: string | null
          document_type: Database["public"]["Enums"]["document_type"]
          file_name: string
          file_path: string
          file_size?: number | null
          generated_at?: string | null
          generation_method?: string | null
          id?: string
          merge_data?: Json | null
          mime_type?: string | null
          notarization_method?: string | null
          notary_meta?: Json | null
          notary_status?: Database["public"]["Enums"]["notary_status"] | null
          organization_id?: string | null
          parent_contract_id?: string | null
          photo_metadata?: Json | null
          related_case_ids?: Json | null
          requires_notary?: boolean | null
          requires_signature?: boolean | null
          signature_data?: Json | null
          signed_at?: string | null
          signed_by?: string | null
          signer_ip?: string | null
          signer_name?: string | null
          template_id?: string | null
          uploaded_by: string
        }
        Update: {
          admin_approved_at?: string | null
          admin_approved_by?: string | null
          admin_signature_data?: Json | null
          analysis_status?: string | null
          case_id?: string | null
          created_at?: string
          document_category?: string | null
          document_type?: Database["public"]["Enums"]["document_type"]
          file_name?: string
          file_path?: string
          file_size?: number | null
          generated_at?: string | null
          generation_method?: string | null
          id?: string
          merge_data?: Json | null
          mime_type?: string | null
          notarization_method?: string | null
          notary_meta?: Json | null
          notary_status?: Database["public"]["Enums"]["notary_status"] | null
          organization_id?: string | null
          parent_contract_id?: string | null
          photo_metadata?: Json | null
          related_case_ids?: Json | null
          requires_notary?: boolean | null
          requires_signature?: boolean | null
          signature_data?: Json | null
          signed_at?: string | null
          signed_by?: string | null
          signer_ip?: string | null
          signer_name?: string | null
          template_id?: string | null
          uploaded_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "documents_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "debtor_latest_snapshot"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "documents_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "v_case_financials"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "documents_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "v_case_interest_calculation"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "documents_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations_masked"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "v_client_profitability"
            referencedColumns: ["organization_id"]
          },
          {
            foreignKeyName: "documents_parent_contract_id_fkey"
            columns: ["parent_contract_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_signed_by_fkey"
            columns: ["signed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "document_templates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      enforcement_action_steps: {
        Row: {
          blocked_until_date: string | null
          blocking_reason: string | null
          completed_at: string | null
          completed_by: string | null
          created_at: string
          document_ids: string[] | null
          enforcement_action_id: string
          id: string
          metadata: Json | null
          notes: string | null
          procedure_id: string | null
          started_at: string | null
          status: string
          step_name: string
          step_number: number
          updated_at: string
        }
        Insert: {
          blocked_until_date?: string | null
          blocking_reason?: string | null
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          document_ids?: string[] | null
          enforcement_action_id: string
          id?: string
          metadata?: Json | null
          notes?: string | null
          procedure_id?: string | null
          started_at?: string | null
          status?: string
          step_name: string
          step_number: number
          updated_at?: string
        }
        Update: {
          blocked_until_date?: string | null
          blocking_reason?: string | null
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          document_ids?: string[] | null
          enforcement_action_id?: string
          id?: string
          metadata?: Json | null
          notes?: string | null
          procedure_id?: string | null
          started_at?: string | null
          status?: string
          step_name?: string
          step_number?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "enforcement_action_steps_completed_by_fkey"
            columns: ["completed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enforcement_action_steps_enforcement_action_id_fkey"
            columns: ["enforcement_action_id"]
            isOneToOne: false
            referencedRelation: "enforcement_actions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enforcement_action_steps_procedure_id_fkey"
            columns: ["procedure_id"]
            isOneToOne: false
            referencedRelation: "enforcement_procedures"
            referencedColumns: ["id"]
          },
        ]
      }
      enforcement_actions: {
        Row: {
          action_type: string
          amount_collected: number | null
          asset_id: string | null
          assigned_to: string | null
          case_id: string
          completed_at: string | null
          costs_incurred: number | null
          court_filing_date: string | null
          court_filing_number: string | null
          created_at: string
          created_by: string | null
          duration_hours: number | null
          end_date: string | null
          filed_at: string | null
          filing_reference: string | null
          garnishment_percent: number | null
          id: string
          levy_amount: number | null
          metadata: Json | null
          next_action_date: string | null
          notes: string | null
          outcome: string | null
          outcome_notes: string | null
          renewal_due_date: string | null
          served_at: string | null
          start_date: string | null
          status: string
          updated_at: string
          workflow_track: string | null
        }
        Insert: {
          action_type: string
          amount_collected?: number | null
          asset_id?: string | null
          assigned_to?: string | null
          case_id: string
          completed_at?: string | null
          costs_incurred?: number | null
          court_filing_date?: string | null
          court_filing_number?: string | null
          created_at?: string
          created_by?: string | null
          duration_hours?: number | null
          end_date?: string | null
          filed_at?: string | null
          filing_reference?: string | null
          garnishment_percent?: number | null
          id?: string
          levy_amount?: number | null
          metadata?: Json | null
          next_action_date?: string | null
          notes?: string | null
          outcome?: string | null
          outcome_notes?: string | null
          renewal_due_date?: string | null
          served_at?: string | null
          start_date?: string | null
          status?: string
          updated_at?: string
          workflow_track?: string | null
        }
        Update: {
          action_type?: string
          amount_collected?: number | null
          asset_id?: string | null
          assigned_to?: string | null
          case_id?: string
          completed_at?: string | null
          costs_incurred?: number | null
          court_filing_date?: string | null
          court_filing_number?: string | null
          created_at?: string
          created_by?: string | null
          duration_hours?: number | null
          end_date?: string | null
          filed_at?: string | null
          filing_reference?: string | null
          garnishment_percent?: number | null
          id?: string
          levy_amount?: number | null
          metadata?: Json | null
          next_action_date?: string | null
          notes?: string | null
          outcome?: string | null
          outcome_notes?: string | null
          renewal_due_date?: string | null
          served_at?: string | null
          start_date?: string | null
          status?: string
          updated_at?: string
          workflow_track?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "enforcement_actions_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "debtor_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enforcement_actions_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enforcement_actions_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "debtor_latest_snapshot"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "enforcement_actions_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "v_case_financials"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "enforcement_actions_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "v_case_interest_calculation"
            referencedColumns: ["case_id"]
          },
        ]
      }
      enforcement_decision_trees: {
        Row: {
          created_at: string | null
          decision_description: string | null
          decision_point: string
          id: string
          is_start_point: boolean | null
          leads_to_procedure_type: string | null
          no_next_step: string | null
          order_number: number
          state_code: string
          tree_name: string
          updated_at: string | null
          yes_next_step: string | null
        }
        Insert: {
          created_at?: string | null
          decision_description?: string | null
          decision_point: string
          id?: string
          is_start_point?: boolean | null
          leads_to_procedure_type?: string | null
          no_next_step?: string | null
          order_number?: number
          state_code: string
          tree_name: string
          updated_at?: string | null
          yes_next_step?: string | null
        }
        Update: {
          created_at?: string | null
          decision_description?: string | null
          decision_point?: string
          id?: string
          is_start_point?: boolean | null
          leads_to_procedure_type?: string | null
          no_next_step?: string | null
          order_number?: number
          state_code?: string
          tree_name?: string
          updated_at?: string | null
          yes_next_step?: string | null
        }
        Relationships: []
      }
      enforcement_forms: {
        Row: {
          can_ai_generate: boolean | null
          county: string | null
          created_at: string | null
          document_template_id: string | null
          enforcement_types: string[] | null
          fillable_fields: Json | null
          form_category: string
          form_name: string
          form_number: string | null
          form_purpose: string | null
          id: string
          is_active: boolean | null
          is_fillable_pdf: boolean | null
          is_official_required: boolean | null
          merge_fields: Json | null
          official_form_url: string | null
          related_statute: string | null
          state_code: string
          storage_path: string | null
          tags: string[] | null
          updated_at: string | null
        }
        Insert: {
          can_ai_generate?: boolean | null
          county?: string | null
          created_at?: string | null
          document_template_id?: string | null
          enforcement_types?: string[] | null
          fillable_fields?: Json | null
          form_category: string
          form_name: string
          form_number?: string | null
          form_purpose?: string | null
          id?: string
          is_active?: boolean | null
          is_fillable_pdf?: boolean | null
          is_official_required?: boolean | null
          merge_fields?: Json | null
          official_form_url?: string | null
          related_statute?: string | null
          state_code: string
          storage_path?: string | null
          tags?: string[] | null
          updated_at?: string | null
        }
        Update: {
          can_ai_generate?: boolean | null
          county?: string | null
          created_at?: string | null
          document_template_id?: string | null
          enforcement_types?: string[] | null
          fillable_fields?: Json | null
          form_category?: string
          form_name?: string
          form_number?: string | null
          form_purpose?: string | null
          id?: string
          is_active?: boolean | null
          is_fillable_pdf?: boolean | null
          is_official_required?: boolean | null
          merge_fields?: Json | null
          official_form_url?: string | null
          related_statute?: string | null
          state_code?: string
          storage_path?: string | null
          tags?: string[] | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "enforcement_forms_document_template_id_fkey"
            columns: ["document_template_id"]
            isOneToOne: false
            referencedRelation: "document_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      enforcement_procedures: {
        Row: {
          blocked_until: string | null
          blocking_days: number | null
          blocking_event_type: string | null
          common_mistakes: string | null
          county_variations: string | null
          court_fee_amount: number | null
          court_fee_description: string | null
          court_processing_time: string | null
          court_return_method: string | null
          court_returns: string | null
          created_at: string | null
          debtor_can_respond: string | null
          documents_submitted: string[] | null
          enforcement_type: string
          filing_method: string | null
          generated_document_types: string[] | null
          id: string
          if_debtor_responds: string | null
          if_debtor_silent: string | null
          is_mandatory: boolean | null
          notes: string | null
          notice_timing: string | null
          notice_type: string | null
          notice_wait_days: number | null
          other_fees: Json | null
          performed_by: string | null
          required_form_ids: string[] | null
          requires_court_filing: boolean | null
          requires_debtor_notice: boolean | null
          requires_generated_document: boolean | null
          sheriff_fee_amount: number | null
          sheriff_fee_description: string | null
          state_code: string
          statutory_basis: string | null
          step_description: string | null
          step_name: string
          step_number: number
          step_type: string | null
          tags: string[] | null
          timing_requirements: string | null
          tips: string | null
          updated_at: string | null
        }
        Insert: {
          blocked_until?: string | null
          blocking_days?: number | null
          blocking_event_type?: string | null
          common_mistakes?: string | null
          county_variations?: string | null
          court_fee_amount?: number | null
          court_fee_description?: string | null
          court_processing_time?: string | null
          court_return_method?: string | null
          court_returns?: string | null
          created_at?: string | null
          debtor_can_respond?: string | null
          documents_submitted?: string[] | null
          enforcement_type: string
          filing_method?: string | null
          generated_document_types?: string[] | null
          id?: string
          if_debtor_responds?: string | null
          if_debtor_silent?: string | null
          is_mandatory?: boolean | null
          notes?: string | null
          notice_timing?: string | null
          notice_type?: string | null
          notice_wait_days?: number | null
          other_fees?: Json | null
          performed_by?: string | null
          required_form_ids?: string[] | null
          requires_court_filing?: boolean | null
          requires_debtor_notice?: boolean | null
          requires_generated_document?: boolean | null
          sheriff_fee_amount?: number | null
          sheriff_fee_description?: string | null
          state_code: string
          statutory_basis?: string | null
          step_description?: string | null
          step_name: string
          step_number: number
          step_type?: string | null
          tags?: string[] | null
          timing_requirements?: string | null
          tips?: string | null
          updated_at?: string | null
        }
        Update: {
          blocked_until?: string | null
          blocking_days?: number | null
          blocking_event_type?: string | null
          common_mistakes?: string | null
          county_variations?: string | null
          court_fee_amount?: number | null
          court_fee_description?: string | null
          court_processing_time?: string | null
          court_return_method?: string | null
          court_returns?: string | null
          created_at?: string | null
          debtor_can_respond?: string | null
          documents_submitted?: string[] | null
          enforcement_type?: string
          filing_method?: string | null
          generated_document_types?: string[] | null
          id?: string
          if_debtor_responds?: string | null
          if_debtor_silent?: string | null
          is_mandatory?: boolean | null
          notes?: string | null
          notice_timing?: string | null
          notice_type?: string | null
          notice_wait_days?: number | null
          other_fees?: Json | null
          performed_by?: string | null
          required_form_ids?: string[] | null
          requires_court_filing?: boolean | null
          requires_debtor_notice?: boolean | null
          requires_generated_document?: boolean | null
          sheriff_fee_amount?: number | null
          sheriff_fee_description?: string | null
          state_code?: string
          statutory_basis?: string | null
          step_description?: string | null
          step_name?: string
          step_number?: number
          step_type?: string | null
          tags?: string[] | null
          timing_requirements?: string | null
          tips?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      enforcement_step_dependencies: {
        Row: {
          condition: string | null
          created_at: string | null
          dependency_type: string
          depends_on_step_id: string | null
          id: string
          procedure_step_id: string | null
        }
        Insert: {
          condition?: string | null
          created_at?: string | null
          dependency_type?: string
          depends_on_step_id?: string | null
          id?: string
          procedure_step_id?: string | null
        }
        Update: {
          condition?: string | null
          created_at?: string | null
          dependency_type?: string
          depends_on_step_id?: string | null
          id?: string
          procedure_step_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "enforcement_step_dependencies_depends_on_step_id_fkey"
            columns: ["depends_on_step_id"]
            isOneToOne: false
            referencedRelation: "enforcement_procedures"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enforcement_step_dependencies_procedure_step_id_fkey"
            columns: ["procedure_step_id"]
            isOneToOne: false
            referencedRelation: "enforcement_procedures"
            referencedColumns: ["id"]
          },
        ]
      }
      filing_jobs: {
        Row: {
          case_id: string
          created_at: string
          external_ref: string | null
          filing_type: string
          id: string
          jurisdiction: string
          payload_json: Json | null
          status: Database["public"]["Enums"]["filing_status"] | null
          submitted_at: string | null
          updated_at: string
        }
        Insert: {
          case_id: string
          created_at?: string
          external_ref?: string | null
          filing_type: string
          id?: string
          jurisdiction: string
          payload_json?: Json | null
          status?: Database["public"]["Enums"]["filing_status"] | null
          submitted_at?: string | null
          updated_at?: string
        }
        Update: {
          case_id?: string
          created_at?: string
          external_ref?: string | null
          filing_type?: string
          id?: string
          jurisdiction?: string
          payload_json?: Json | null
          status?: Database["public"]["Enums"]["filing_status"] | null
          submitted_at?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "filing_jobs_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "filing_jobs_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "debtor_latest_snapshot"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "filing_jobs_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "v_case_financials"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "filing_jobs_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "v_case_interest_calculation"
            referencedColumns: ["case_id"]
          },
        ]
      }
      garnishments: {
        Row: {
          cap_percent: number | null
          case_id: string
          created_at: string
          employer_name: string | null
          id: string
          pay_frequency: Database["public"]["Enums"]["pay_frequency"] | null
          status: string | null
        }
        Insert: {
          cap_percent?: number | null
          case_id: string
          created_at?: string
          employer_name?: string | null
          id?: string
          pay_frequency?: Database["public"]["Enums"]["pay_frequency"] | null
          status?: string | null
        }
        Update: {
          cap_percent?: number | null
          case_id?: string
          created_at?: string
          employer_name?: string | null
          id?: string
          pay_frequency?: Database["public"]["Enums"]["pay_frequency"] | null
          status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "garnishments_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "garnishments_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "debtor_latest_snapshot"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "garnishments_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "v_case_financials"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "garnishments_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "v_case_interest_calculation"
            referencedColumns: ["case_id"]
          },
        ]
      }
      industry_pricing_tiers: {
        Row: {
          commission_rate: number
          created_at: string | null
          id: string
          industry_type: string
          is_active: boolean | null
          perks: Json | null
          referral_commission_rate: number | null
          tier_max: number | null
          tier_min: number
          tier_name: string
          updated_at: string | null
        }
        Insert: {
          commission_rate: number
          created_at?: string | null
          id?: string
          industry_type: string
          is_active?: boolean | null
          perks?: Json | null
          referral_commission_rate?: number | null
          tier_max?: number | null
          tier_min?: number
          tier_name: string
          updated_at?: string | null
        }
        Update: {
          commission_rate?: number
          created_at?: string | null
          id?: string
          industry_type?: string
          is_active?: boolean | null
          perks?: Json | null
          referral_commission_rate?: number | null
          tier_max?: number | null
          tier_min?: number
          tier_name?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      interest_rules: {
        Row: {
          annual_rate: number
          compound_frequency: string | null
          compounding: Database["public"]["Enums"]["compounding_type"] | null
          created_at: string
          effective_end: string | null
          effective_start: string | null
          id: string
          interest_on_costs_allowed: boolean | null
          is_active: boolean | null
          jurisdiction: string | null
          notes: string | null
          rate_type: Database["public"]["Enums"]["rate_type"] | null
          rate_value: number | null
          state: string
          updated_at: string
        }
        Insert: {
          annual_rate: number
          compound_frequency?: string | null
          compounding?: Database["public"]["Enums"]["compounding_type"] | null
          created_at?: string
          effective_end?: string | null
          effective_start?: string | null
          id?: string
          interest_on_costs_allowed?: boolean | null
          is_active?: boolean | null
          jurisdiction?: string | null
          notes?: string | null
          rate_type?: Database["public"]["Enums"]["rate_type"] | null
          rate_value?: number | null
          state: string
          updated_at?: string
        }
        Update: {
          annual_rate?: number
          compound_frequency?: string | null
          compounding?: Database["public"]["Enums"]["compounding_type"] | null
          created_at?: string
          effective_end?: string | null
          effective_start?: string | null
          id?: string
          interest_on_costs_allowed?: boolean | null
          is_active?: boolean | null
          jurisdiction?: string | null
          notes?: string | null
          rate_type?: Database["public"]["Enums"]["rate_type"] | null
          rate_value?: number | null
          state?: string
          updated_at?: string
        }
        Relationships: []
      }
      ip_allowlist: {
        Row: {
          created_at: string | null
          created_by: string | null
          description: string | null
          id: string
          ip_address: unknown
          is_active: boolean | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          id?: string
          ip_address: unknown
          is_active?: boolean | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          id?: string
          ip_address?: unknown
          is_active?: boolean | null
          updated_at?: string | null
        }
        Relationships: []
      }
      lead_invitations: {
        Row: {
          archived_at: string | null
          archived_reason: string | null
          created_user_id: string | null
          expires_at: string
          id: string
          invitation_token: string
          invited_at: string
          invited_by: string | null
          lead_id: string
          metadata: Json | null
          status: string
          used_at: string | null
        }
        Insert: {
          archived_at?: string | null
          archived_reason?: string | null
          created_user_id?: string | null
          expires_at?: string
          id?: string
          invitation_token: string
          invited_at?: string
          invited_by?: string | null
          lead_id: string
          metadata?: Json | null
          status?: string
          used_at?: string | null
        }
        Update: {
          archived_at?: string | null
          archived_reason?: string | null
          created_user_id?: string | null
          expires_at?: string
          id?: string
          invitation_token?: string
          invited_at?: string
          invited_by?: string | null
          lead_id?: string
          metadata?: Json | null
          status?: string
          used_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lead_invitations_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      leads: {
        Row: {
          amount_collected: number | null
          archived_at: string | null
          archived_from_status: string | null
          archived_reason: string | null
          assigned_to: string | null
          auto_archive_at: string | null
          case_details: string | null
          client_type: string | null
          contact_attempts: number | null
          contact_outcome: string | null
          converted_at: string | null
          converted_user_id: string | null
          county: string | null
          created_at: string | null
          cta_id: string | null
          debtor_bankruptcy_status: string | null
          debtor_name: string | null
          document_url: string | null
          email: string
          fbclid: string | null
          ft_campaign: string | null
          ft_content: string | null
          ft_landing_path: string | null
          ft_medium: string | null
          ft_referrer_domain: string | null
          ft_source: string | null
          ft_term: string | null
          ft_timestamp: string | null
          full_name: string
          gclid: string | null
          id: string
          industry_specific_answers: Json | null
          judgment_amount: string | null
          judgment_date: string | null
          knows_debtor_address: string | null
          knows_debtor_employer: string | null
          last_contact_attempt: string | null
          lead_score: number | null
          lt_campaign: string | null
          lt_content: string | null
          lt_medium: string | null
          lt_page_path: string | null
          lt_referrer_domain: string | null
          lt_source: string | null
          lt_term: string | null
          lt_timestamp: string | null
          net_to_client: number | null
          net_to_jrs: number | null
          notes: string | null
          page_path: string | null
          page_type: string | null
          phone: string
          preferred_contact_method: string | null
          previous_collection_attempts: boolean | null
          rejection_notes: string | null
          rejection_reason: string | null
          screen_size: string | null
          session_id: string | null
          state: string | null
          status: string | null
          tz: string | null
          updated_at: string | null
          user_agent: string | null
        }
        Insert: {
          amount_collected?: number | null
          archived_at?: string | null
          archived_from_status?: string | null
          archived_reason?: string | null
          assigned_to?: string | null
          auto_archive_at?: string | null
          case_details?: string | null
          client_type?: string | null
          contact_attempts?: number | null
          contact_outcome?: string | null
          converted_at?: string | null
          converted_user_id?: string | null
          county?: string | null
          created_at?: string | null
          cta_id?: string | null
          debtor_bankruptcy_status?: string | null
          debtor_name?: string | null
          document_url?: string | null
          email: string
          fbclid?: string | null
          ft_campaign?: string | null
          ft_content?: string | null
          ft_landing_path?: string | null
          ft_medium?: string | null
          ft_referrer_domain?: string | null
          ft_source?: string | null
          ft_term?: string | null
          ft_timestamp?: string | null
          full_name: string
          gclid?: string | null
          id?: string
          industry_specific_answers?: Json | null
          judgment_amount?: string | null
          judgment_date?: string | null
          knows_debtor_address?: string | null
          knows_debtor_employer?: string | null
          last_contact_attempt?: string | null
          lead_score?: number | null
          lt_campaign?: string | null
          lt_content?: string | null
          lt_medium?: string | null
          lt_page_path?: string | null
          lt_referrer_domain?: string | null
          lt_source?: string | null
          lt_term?: string | null
          lt_timestamp?: string | null
          net_to_client?: number | null
          net_to_jrs?: number | null
          notes?: string | null
          page_path?: string | null
          page_type?: string | null
          phone: string
          preferred_contact_method?: string | null
          previous_collection_attempts?: boolean | null
          rejection_notes?: string | null
          rejection_reason?: string | null
          screen_size?: string | null
          session_id?: string | null
          state?: string | null
          status?: string | null
          tz?: string | null
          updated_at?: string | null
          user_agent?: string | null
        }
        Update: {
          amount_collected?: number | null
          archived_at?: string | null
          archived_from_status?: string | null
          archived_reason?: string | null
          assigned_to?: string | null
          auto_archive_at?: string | null
          case_details?: string | null
          client_type?: string | null
          contact_attempts?: number | null
          contact_outcome?: string | null
          converted_at?: string | null
          converted_user_id?: string | null
          county?: string | null
          created_at?: string | null
          cta_id?: string | null
          debtor_bankruptcy_status?: string | null
          debtor_name?: string | null
          document_url?: string | null
          email?: string
          fbclid?: string | null
          ft_campaign?: string | null
          ft_content?: string | null
          ft_landing_path?: string | null
          ft_medium?: string | null
          ft_referrer_domain?: string | null
          ft_source?: string | null
          ft_term?: string | null
          ft_timestamp?: string | null
          full_name?: string
          gclid?: string | null
          id?: string
          industry_specific_answers?: Json | null
          judgment_amount?: string | null
          judgment_date?: string | null
          knows_debtor_address?: string | null
          knows_debtor_employer?: string | null
          last_contact_attempt?: string | null
          lead_score?: number | null
          lt_campaign?: string | null
          lt_content?: string | null
          lt_medium?: string | null
          lt_page_path?: string | null
          lt_referrer_domain?: string | null
          lt_source?: string | null
          lt_term?: string | null
          lt_timestamp?: string | null
          net_to_client?: number | null
          net_to_jrs?: number | null
          notes?: string | null
          page_path?: string | null
          page_type?: string | null
          phone?: string
          preferred_contact_method?: string | null
          previous_collection_attempts?: boolean | null
          rejection_notes?: string | null
          rejection_reason?: string | null
          screen_size?: string | null
          session_id?: string | null
          state?: string | null
          status?: string | null
          tz?: string | null
          updated_at?: string | null
          user_agent?: string | null
        }
        Relationships: []
      }
      letter_campaigns: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          case_id: string
          created_at: string
          document_id: string | null
          id: string
          metadata: Json | null
          scheduled_date: string | null
          sent_at: string | null
          sequence_position: number
          skip_reason: string | null
          status: string
          template_id: string
          trigger_condition: string
          updated_at: string
        }
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          case_id: string
          created_at?: string
          document_id?: string | null
          id?: string
          metadata?: Json | null
          scheduled_date?: string | null
          sent_at?: string | null
          sequence_position: number
          skip_reason?: string | null
          status?: string
          template_id: string
          trigger_condition: string
          updated_at?: string
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          case_id?: string
          created_at?: string
          document_id?: string | null
          id?: string
          metadata?: Json | null
          scheduled_date?: string | null
          sent_at?: string | null
          sequence_position?: number
          skip_reason?: string | null
          status?: string
          template_id?: string
          trigger_condition?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "letter_campaigns_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "letter_campaigns_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "debtor_latest_snapshot"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "letter_campaigns_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "v_case_financials"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "letter_campaigns_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "v_case_interest_calculation"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "letter_campaigns_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "letter_campaigns_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "document_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      letter_sequences: {
        Row: {
          auto_approve: boolean | null
          created_at: string
          days_after_trigger: number
          description: string | null
          id: string
          is_active: boolean | null
          name: string
          sequence_order: number
          stop_on_payment: boolean | null
          template_id: string | null
          trigger_type: string
          trigger_value: string
          updated_at: string
        }
        Insert: {
          auto_approve?: boolean | null
          created_at?: string
          days_after_trigger?: number
          description?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          sequence_order?: number
          stop_on_payment?: boolean | null
          template_id?: string | null
          trigger_type: string
          trigger_value: string
          updated_at?: string
        }
        Update: {
          auto_approve?: boolean | null
          created_at?: string
          days_after_trigger?: number
          description?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          sequence_order?: number
          stop_on_payment?: boolean | null
          template_id?: string | null
          trigger_type?: string
          trigger_value?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "letter_sequences_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "document_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      login_attempts: {
        Row: {
          created_at: string | null
          email: string
          failure_reason: string | null
          id: string
          ip_address: string | null
          success: boolean
          user_agent: string | null
        }
        Insert: {
          created_at?: string | null
          email: string
          failure_reason?: string | null
          id?: string
          ip_address?: string | null
          success: boolean
          user_agent?: string | null
        }
        Update: {
          created_at?: string | null
          email?: string
          failure_reason?: string | null
          id?: string
          ip_address?: string | null
          success?: boolean
          user_agent?: string | null
        }
        Relationships: []
      }
      mfa_secrets: {
        Row: {
          backup_codes: Json | null
          created_at: string | null
          id: string
          is_enabled: boolean | null
          totp_secret: string
          updated_at: string | null
          user_id: string
          verified_at: string | null
        }
        Insert: {
          backup_codes?: Json | null
          created_at?: string | null
          id?: string
          is_enabled?: boolean | null
          totp_secret: string
          updated_at?: string | null
          user_id: string
          verified_at?: string | null
        }
        Update: {
          backup_codes?: Json | null
          created_at?: string | null
          id?: string
          is_enabled?: boolean | null
          totp_secret?: string
          updated_at?: string | null
          user_id?: string
          verified_at?: string | null
        }
        Relationships: []
      }
      notifications: {
        Row: {
          body: string
          channel: string
          created_at: string
          error_message: string | null
          event_type: string
          id: string
          metadata: Json | null
          recipient_email: string | null
          recipient_phone: string | null
          sent_at: string | null
          status: string
          subject: string
          updated_at: string
          user_id: string | null
        }
        Insert: {
          body: string
          channel?: string
          created_at?: string
          error_message?: string | null
          event_type: string
          id?: string
          metadata?: Json | null
          recipient_email?: string | null
          recipient_phone?: string | null
          sent_at?: string | null
          status?: string
          subject: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          body?: string
          channel?: string
          created_at?: string
          error_message?: string | null
          event_type?: string
          id?: string
          metadata?: Json | null
          recipient_email?: string | null
          recipient_phone?: string | null
          sent_at?: string | null
          status?: string
          subject?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      organization_members: {
        Row: {
          created_at: string
          id: string
          organization_id: string
          role: Database["public"]["Enums"]["organization_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          organization_id: string
          role?: Database["public"]["Enums"]["organization_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          organization_id?: string
          role?: Database["public"]["Enums"]["organization_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_members_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organization_members_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations_masked"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organization_members_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "v_client_profitability"
            referencedColumns: ["organization_id"]
          },
          {
            foreignKeyName: "organization_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_status_history: {
        Row: {
          changed_by: string | null
          created_at: string
          from_status: string | null
          id: string
          organization_id: string
          reason: string | null
          to_status: string
        }
        Insert: {
          changed_by?: string | null
          created_at?: string
          from_status?: string | null
          id?: string
          organization_id: string
          reason?: string | null
          to_status: string
        }
        Update: {
          changed_by?: string | null
          created_at?: string
          from_status?: string | null
          id?: string
          organization_id?: string
          reason?: string | null
          to_status?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_status_history_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organization_status_history_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations_masked"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organization_status_history_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "v_client_profitability"
            referencedColumns: ["organization_id"]
          },
        ]
      }
      organizations: {
        Row: {
          account_status: Database["public"]["Enums"]["account_status"] | null
          activated_at: string | null
          address_line1: string | null
          address_line2: string | null
          archived_at: string | null
          archived_by: string | null
          archived_reason: string | null
          city: string | null
          commission_notes: string | null
          commission_override: number | null
          contact_email: string
          contact_phone: string | null
          contract_type: string | null
          created_at: string
          created_by: string | null
          ein_ssn: string | null
          id: string
          industry_type: string | null
          is_individual: boolean | null
          is_partner: boolean | null
          last_activity_at: string | null
          logo_url: string | null
          master_agreement_document_id: string | null
          name: string
          notes: string | null
          partner_activated_at: string | null
          partner_type: string | null
          payout_bank_token: string | null
          pricing_plan_id: string | null
          referral_code: string | null
          referral_commission_rate: number | null
          source_lead_id: string | null
          source_type: Database["public"]["Enums"]["source_type"] | null
          state: string | null
          tax_id: string | null
          updated_at: string
          w9_file_id: string | null
          zip_code: string | null
        }
        Insert: {
          account_status?: Database["public"]["Enums"]["account_status"] | null
          activated_at?: string | null
          address_line1?: string | null
          address_line2?: string | null
          archived_at?: string | null
          archived_by?: string | null
          archived_reason?: string | null
          city?: string | null
          commission_notes?: string | null
          commission_override?: number | null
          contact_email: string
          contact_phone?: string | null
          contract_type?: string | null
          created_at?: string
          created_by?: string | null
          ein_ssn?: string | null
          id?: string
          industry_type?: string | null
          is_individual?: boolean | null
          is_partner?: boolean | null
          last_activity_at?: string | null
          logo_url?: string | null
          master_agreement_document_id?: string | null
          name: string
          notes?: string | null
          partner_activated_at?: string | null
          partner_type?: string | null
          payout_bank_token?: string | null
          pricing_plan_id?: string | null
          referral_code?: string | null
          referral_commission_rate?: number | null
          source_lead_id?: string | null
          source_type?: Database["public"]["Enums"]["source_type"] | null
          state?: string | null
          tax_id?: string | null
          updated_at?: string
          w9_file_id?: string | null
          zip_code?: string | null
        }
        Update: {
          account_status?: Database["public"]["Enums"]["account_status"] | null
          activated_at?: string | null
          address_line1?: string | null
          address_line2?: string | null
          archived_at?: string | null
          archived_by?: string | null
          archived_reason?: string | null
          city?: string | null
          commission_notes?: string | null
          commission_override?: number | null
          contact_email?: string
          contact_phone?: string | null
          contract_type?: string | null
          created_at?: string
          created_by?: string | null
          ein_ssn?: string | null
          id?: string
          industry_type?: string | null
          is_individual?: boolean | null
          is_partner?: boolean | null
          last_activity_at?: string | null
          logo_url?: string | null
          master_agreement_document_id?: string | null
          name?: string
          notes?: string | null
          partner_activated_at?: string | null
          partner_type?: string | null
          payout_bank_token?: string | null
          pricing_plan_id?: string | null
          referral_code?: string | null
          referral_commission_rate?: number | null
          source_lead_id?: string | null
          source_type?: Database["public"]["Enums"]["source_type"] | null
          state?: string | null
          tax_id?: string | null
          updated_at?: string
          w9_file_id?: string | null
          zip_code?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "organizations_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organizations_master_agreement_document_id_fkey"
            columns: ["master_agreement_document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organizations_source_lead_id_fkey"
            columns: ["source_lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      otp_verifications: {
        Row: {
          attempts: number | null
          case_number: string
          created_at: string
          expires_at: string
          id: string
          otp_code: string
          ssn_last4_hash: string
          user_id: string | null
          verified: boolean | null
          verified_at: string | null
        }
        Insert: {
          attempts?: number | null
          case_number: string
          created_at?: string
          expires_at: string
          id?: string
          otp_code: string
          ssn_last4_hash: string
          user_id?: string | null
          verified?: boolean | null
          verified_at?: string | null
        }
        Update: {
          attempts?: number | null
          case_number?: string
          created_at?: string
          expires_at?: string
          id?: string
          otp_code?: string
          ssn_last4_hash?: string
          user_id?: string | null
          verified?: boolean | null
          verified_at?: string | null
        }
        Relationships: []
      }
      partner_applications: {
        Row: {
          additional_details: string | null
          approved_at: string | null
          approved_by: string | null
          archived_at: string | null
          archived_from_status: string | null
          archived_reason: string | null
          assigned_to: string | null
          business_ein: string | null
          business_references: Json | null
          business_website: string | null
          can_reapply: boolean | null
          client_type: string | null
          company_name: string | null
          consent_given: boolean | null
          created_at: string | null
          email: string
          estimated_annual_volume: string | null
          estimated_case_count: number
          ft_campaign: string | null
          ft_medium: string | null
          ft_source: string | null
          full_name: string
          has_own_judgments: string | null
          id: string
          improvement_suggestions: string | null
          industry_specific_answers: Json | null
          lt_campaign: string | null
          lt_medium: string | null
          lt_source: string | null
          notes: string | null
          organization_id: string | null
          page_path: string | null
          partner_type_interest: string
          phone: string
          preferred_contact_method: string | null
          professional_license_number: string | null
          professional_license_state: string | null
          rejection_count: number | null
          rejection_reason_category: string | null
          rejection_reason_details: string | null
          session_id: string | null
          source: string | null
          state: string | null
          status: string
          total_judgment_value: string | null
          trust_score: number | null
          updated_at: string | null
          verification_results: Json | null
          withdrawn_at: string | null
          withdrawn_reason: string | null
          years_in_business: string | null
        }
        Insert: {
          additional_details?: string | null
          approved_at?: string | null
          approved_by?: string | null
          archived_at?: string | null
          archived_from_status?: string | null
          archived_reason?: string | null
          assigned_to?: string | null
          business_ein?: string | null
          business_references?: Json | null
          business_website?: string | null
          can_reapply?: boolean | null
          client_type?: string | null
          company_name?: string | null
          consent_given?: boolean | null
          created_at?: string | null
          email: string
          estimated_annual_volume?: string | null
          estimated_case_count?: number
          ft_campaign?: string | null
          ft_medium?: string | null
          ft_source?: string | null
          full_name: string
          has_own_judgments?: string | null
          id?: string
          improvement_suggestions?: string | null
          industry_specific_answers?: Json | null
          lt_campaign?: string | null
          lt_medium?: string | null
          lt_source?: string | null
          notes?: string | null
          organization_id?: string | null
          page_path?: string | null
          partner_type_interest?: string
          phone: string
          preferred_contact_method?: string | null
          professional_license_number?: string | null
          professional_license_state?: string | null
          rejection_count?: number | null
          rejection_reason_category?: string | null
          rejection_reason_details?: string | null
          session_id?: string | null
          source?: string | null
          state?: string | null
          status?: string
          total_judgment_value?: string | null
          trust_score?: number | null
          updated_at?: string | null
          verification_results?: Json | null
          withdrawn_at?: string | null
          withdrawn_reason?: string | null
          years_in_business?: string | null
        }
        Update: {
          additional_details?: string | null
          approved_at?: string | null
          approved_by?: string | null
          archived_at?: string | null
          archived_from_status?: string | null
          archived_reason?: string | null
          assigned_to?: string | null
          business_ein?: string | null
          business_references?: Json | null
          business_website?: string | null
          can_reapply?: boolean | null
          client_type?: string | null
          company_name?: string | null
          consent_given?: boolean | null
          created_at?: string | null
          email?: string
          estimated_annual_volume?: string | null
          estimated_case_count?: number
          ft_campaign?: string | null
          ft_medium?: string | null
          ft_source?: string | null
          full_name?: string
          has_own_judgments?: string | null
          id?: string
          improvement_suggestions?: string | null
          industry_specific_answers?: Json | null
          lt_campaign?: string | null
          lt_medium?: string | null
          lt_source?: string | null
          notes?: string | null
          organization_id?: string | null
          page_path?: string | null
          partner_type_interest?: string
          phone?: string
          preferred_contact_method?: string | null
          professional_license_number?: string | null
          professional_license_state?: string | null
          rejection_count?: number | null
          rejection_reason_category?: string | null
          rejection_reason_details?: string | null
          session_id?: string | null
          source?: string | null
          state?: string | null
          status?: string
          total_judgment_value?: string | null
          trust_score?: number | null
          updated_at?: string | null
          verification_results?: Json | null
          withdrawn_at?: string | null
          withdrawn_reason?: string | null
          years_in_business?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "partner_applications_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_applications_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations_masked"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_applications_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "v_client_profitability"
            referencedColumns: ["organization_id"]
          },
        ]
      }
      partner_invitations: {
        Row: {
          accepted_at: string | null
          accepted_by: string | null
          archived_at: string | null
          archived_reason: string | null
          created_at: string
          expires_at: string
          id: string
          invitation_token: string
          invited_by: string | null
          last_reminder_sent_at: string | null
          metadata: Json | null
          organization_id: string
          reminder_count: number | null
          status: string
          updated_at: string
        }
        Insert: {
          accepted_at?: string | null
          accepted_by?: string | null
          archived_at?: string | null
          archived_reason?: string | null
          created_at?: string
          expires_at: string
          id?: string
          invitation_token: string
          invited_by?: string | null
          last_reminder_sent_at?: string | null
          metadata?: Json | null
          organization_id: string
          reminder_count?: number | null
          status?: string
          updated_at?: string
        }
        Update: {
          accepted_at?: string | null
          accepted_by?: string | null
          archived_at?: string | null
          archived_reason?: string | null
          created_at?: string
          expires_at?: string
          id?: string
          invitation_token?: string
          invited_by?: string | null
          last_reminder_sent_at?: string | null
          metadata?: Json | null
          organization_id?: string
          reminder_count?: number | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "partner_invitations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_invitations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations_masked"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_invitations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "v_client_profitability"
            referencedColumns: ["organization_id"]
          },
        ]
      }
      partner_referrals: {
        Row: {
          case_id: string | null
          commission_earned: number | null
          commission_paid: number | null
          converted_at: string | null
          created_at: string | null
          id: string
          metadata: Json | null
          partner_organization_id: string
          referral_code: string
          referred_email: string
          referred_name: string | null
          referred_organization_id: string | null
          status: string | null
        }
        Insert: {
          case_id?: string | null
          commission_earned?: number | null
          commission_paid?: number | null
          converted_at?: string | null
          created_at?: string | null
          id?: string
          metadata?: Json | null
          partner_organization_id: string
          referral_code: string
          referred_email: string
          referred_name?: string | null
          referred_organization_id?: string | null
          status?: string | null
        }
        Update: {
          case_id?: string | null
          commission_earned?: number | null
          commission_paid?: number | null
          converted_at?: string | null
          created_at?: string | null
          id?: string
          metadata?: Json | null
          partner_organization_id?: string
          referral_code?: string
          referred_email?: string
          referred_name?: string | null
          referred_organization_id?: string | null
          status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "partner_referrals_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_referrals_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "debtor_latest_snapshot"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "partner_referrals_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "v_case_financials"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "partner_referrals_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "v_case_interest_calculation"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "partner_referrals_partner_organization_id_fkey"
            columns: ["partner_organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_referrals_partner_organization_id_fkey"
            columns: ["partner_organization_id"]
            isOneToOne: false
            referencedRelation: "organizations_masked"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_referrals_partner_organization_id_fkey"
            columns: ["partner_organization_id"]
            isOneToOne: false
            referencedRelation: "v_client_profitability"
            referencedColumns: ["organization_id"]
          },
          {
            foreignKeyName: "partner_referrals_referred_organization_id_fkey"
            columns: ["referred_organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_referrals_referred_organization_id_fkey"
            columns: ["referred_organization_id"]
            isOneToOne: false
            referencedRelation: "organizations_masked"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_referrals_referred_organization_id_fkey"
            columns: ["referred_organization_id"]
            isOneToOne: false
            referencedRelation: "v_client_profitability"
            referencedColumns: ["organization_id"]
          },
        ]
      }
      password_breach_cache: {
        Row: {
          breach_count: number
          checked_at: string | null
          hash_prefix: string
          id: string
        }
        Insert: {
          breach_count?: number
          checked_at?: string | null
          hash_prefix: string
          id?: string
        }
        Update: {
          breach_count?: number
          checked_at?: string | null
          hash_prefix?: string
          id?: string
        }
        Relationships: []
      }
      payment_plans: {
        Row: {
          autopay: boolean | null
          case_id: string
          created_at: string
          created_by: string | null
          end_date: string | null
          frequency: string
          id: string
          installment_amount: number
          is_active: boolean | null
          missed_policy: string | null
          pay_frequency: Database["public"]["Enums"]["pay_frequency"] | null
          start_date: string
          total_amount: number
          updated_at: string
        }
        Insert: {
          autopay?: boolean | null
          case_id: string
          created_at?: string
          created_by?: string | null
          end_date?: string | null
          frequency?: string
          id?: string
          installment_amount: number
          is_active?: boolean | null
          missed_policy?: string | null
          pay_frequency?: Database["public"]["Enums"]["pay_frequency"] | null
          start_date: string
          total_amount: number
          updated_at?: string
        }
        Update: {
          autopay?: boolean | null
          case_id?: string
          created_at?: string
          created_by?: string | null
          end_date?: string | null
          frequency?: string
          id?: string
          installment_amount?: number
          is_active?: boolean | null
          missed_policy?: string | null
          pay_frequency?: Database["public"]["Enums"]["pay_frequency"] | null
          start_date?: string
          total_amount?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_plans_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_plans_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "debtor_latest_snapshot"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "payment_plans_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "v_case_financials"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "payment_plans_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "v_case_interest_calculation"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "payment_plans_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          allocated_to_costs: number | null
          allocated_to_interest: number | null
          allocated_to_principal: number | null
          amount: number
          case_id: string
          created_at: string
          created_by: string | null
          distributed_to_client: boolean | null
          distribution_id: string | null
          failed_reason: string | null
          fee_cents: number | null
          gross_cents: number | null
          hold_status: Database["public"]["Enums"]["payment_hold_status"] | null
          hold_until_date: string | null
          id: string
          net_cents: number | null
          notes: string | null
          payment_date: string | null
          payment_method: Database["public"]["Enums"]["payment_method"]
          payment_plan_id: string | null
          payment_status: Database["public"]["Enums"]["payment_status"]
          processed_at: string | null
          processor_response: Json | null
          reconciliation_status: string | null
          released_at: string | null
          reversal_reason: string | null
          source: Database["public"]["Enums"]["payment_source"] | null
          transaction_id: string | null
          updated_at: string
        }
        Insert: {
          allocated_to_costs?: number | null
          allocated_to_interest?: number | null
          allocated_to_principal?: number | null
          amount: number
          case_id: string
          created_at?: string
          created_by?: string | null
          distributed_to_client?: boolean | null
          distribution_id?: string | null
          failed_reason?: string | null
          fee_cents?: number | null
          gross_cents?: number | null
          hold_status?:
            | Database["public"]["Enums"]["payment_hold_status"]
            | null
          hold_until_date?: string | null
          id?: string
          net_cents?: number | null
          notes?: string | null
          payment_date?: string | null
          payment_method: Database["public"]["Enums"]["payment_method"]
          payment_plan_id?: string | null
          payment_status?: Database["public"]["Enums"]["payment_status"]
          processed_at?: string | null
          processor_response?: Json | null
          reconciliation_status?: string | null
          released_at?: string | null
          reversal_reason?: string | null
          source?: Database["public"]["Enums"]["payment_source"] | null
          transaction_id?: string | null
          updated_at?: string
        }
        Update: {
          allocated_to_costs?: number | null
          allocated_to_interest?: number | null
          allocated_to_principal?: number | null
          amount?: number
          case_id?: string
          created_at?: string
          created_by?: string | null
          distributed_to_client?: boolean | null
          distribution_id?: string | null
          failed_reason?: string | null
          fee_cents?: number | null
          gross_cents?: number | null
          hold_status?:
            | Database["public"]["Enums"]["payment_hold_status"]
            | null
          hold_until_date?: string | null
          id?: string
          net_cents?: number | null
          notes?: string | null
          payment_date?: string | null
          payment_method?: Database["public"]["Enums"]["payment_method"]
          payment_plan_id?: string | null
          payment_status?: Database["public"]["Enums"]["payment_status"]
          processed_at?: string | null
          processor_response?: Json | null
          reconciliation_status?: string | null
          released_at?: string | null
          reversal_reason?: string | null
          source?: Database["public"]["Enums"]["payment_source"] | null
          transaction_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "debtor_latest_snapshot"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "payments_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "v_case_financials"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "payments_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "v_case_interest_calculation"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "payments_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_distribution_id_fkey"
            columns: ["distribution_id"]
            isOneToOne: false
            referencedRelation: "client_distributions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_payment_plan_id_fkey"
            columns: ["payment_plan_id"]
            isOneToOne: false
            referencedRelation: "payment_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      payouts: {
        Row: {
          ach_batch_id: string | null
          company_share_cents: number
          costs_total_cents: number
          created_at: string
          creditor_share_cents: number
          finalized: boolean | null
          id: string
          organization_id: string
          period_end: string
          period_start: string
          statement_url: string | null
          tax_year: number | null
          total_gross_cents: number
          updated_at: string
        }
        Insert: {
          ach_batch_id?: string | null
          company_share_cents?: number
          costs_total_cents?: number
          created_at?: string
          creditor_share_cents?: number
          finalized?: boolean | null
          id?: string
          organization_id: string
          period_end: string
          period_start: string
          statement_url?: string | null
          tax_year?: number | null
          total_gross_cents?: number
          updated_at?: string
        }
        Update: {
          ach_batch_id?: string | null
          company_share_cents?: number
          costs_total_cents?: number
          created_at?: string
          creditor_share_cents?: number
          finalized?: boolean | null
          id?: string
          organization_id?: string
          period_end?: string
          period_start?: string
          statement_url?: string | null
          tax_year?: number | null
          total_gross_cents?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payouts_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payouts_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations_masked"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payouts_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "v_client_profitability"
            referencedColumns: ["organization_id"]
          },
        ]
      }
      pricing_plans: {
        Row: {
          created_at: string
          effective_date: string
          id: string
          is_active: boolean | null
          name: string
          share_percent: number
          tier_max: number | null
          tier_min: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          effective_date?: string
          id?: string
          is_active?: boolean | null
          name: string
          share_percent: number
          tier_max?: number | null
          tier_min: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          effective_date?: string
          id?: string
          is_active?: boolean | null
          name?: string
          share_percent?: number
          tier_max?: number | null
          tier_min?: number
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          address_line1: string | null
          address_line2: string | null
          city: string | null
          company_name: string | null
          created_at: string
          email: string | null
          full_name: string | null
          id: string
          kyc_status: string | null
          mfa_enabled: boolean | null
          notify_email: boolean | null
          notify_sms: boolean | null
          phone: string | null
          state: string | null
          updated_at: string
          zip_code: string | null
        }
        Insert: {
          address_line1?: string | null
          address_line2?: string | null
          city?: string | null
          company_name?: string | null
          created_at?: string
          email?: string | null
          full_name?: string | null
          id: string
          kyc_status?: string | null
          mfa_enabled?: boolean | null
          notify_email?: boolean | null
          notify_sms?: boolean | null
          phone?: string | null
          state?: string | null
          updated_at?: string
          zip_code?: string | null
        }
        Update: {
          address_line1?: string | null
          address_line2?: string | null
          city?: string | null
          company_name?: string | null
          created_at?: string
          email?: string | null
          full_name?: string | null
          id?: string
          kyc_status?: string | null
          mfa_enabled?: boolean | null
          notify_email?: boolean | null
          notify_sms?: boolean | null
          phone?: string | null
          state?: string | null
          updated_at?: string
          zip_code?: string | null
        }
        Relationships: []
      }
      property_liens: {
        Row: {
          county: string
          created_at: string
          enforcement_action_id: string
          id: string
          lien_amount: number
          property_address: string
          property_type: string | null
          recorded_date: string | null
          recording_number: string | null
          release_document_id: string | null
          released_date: string | null
          renewal_due_date: string | null
          updated_at: string
        }
        Insert: {
          county: string
          created_at?: string
          enforcement_action_id: string
          id?: string
          lien_amount: number
          property_address: string
          property_type?: string | null
          recorded_date?: string | null
          recording_number?: string | null
          release_document_id?: string | null
          released_date?: string | null
          renewal_due_date?: string | null
          updated_at?: string
        }
        Update: {
          county?: string
          created_at?: string
          enforcement_action_id?: string
          id?: string
          lien_amount?: number
          property_address?: string
          property_type?: string | null
          recorded_date?: string | null
          recording_number?: string | null
          release_document_id?: string | null
          released_date?: string | null
          renewal_due_date?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "property_liens_enforcement_action_id_fkey"
            columns: ["enforcement_action_id"]
            isOneToOne: false
            referencedRelation: "enforcement_actions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "property_liens_release_document_id_fkey"
            columns: ["release_document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
        ]
      }
      quiz_results: {
        Row: {
          answers: Json
          converted_to_case: boolean | null
          created_at: string | null
          email: string | null
          id: string
          recovery_score: number | null
          session_id: string
        }
        Insert: {
          answers: Json
          converted_to_case?: boolean | null
          created_at?: string | null
          email?: string | null
          id?: string
          recovery_score?: number | null
          session_id: string
        }
        Update: {
          answers?: Json
          converted_to_case?: boolean | null
          created_at?: string | null
          email?: string | null
          id?: string
          recovery_score?: number | null
          session_id?: string
        }
        Relationships: []
      }
      recent_recoveries: {
        Row: {
          amount: number
          county: string
          created_at: string | null
          days_to_recovery: number
          id: string
          state: string
        }
        Insert: {
          amount: number
          county: string
          created_at?: string | null
          days_to_recovery: number
          id?: string
          state: string
        }
        Update: {
          amount?: number
          county?: string
          created_at?: string | null
          days_to_recovery?: number
          id?: string
          state?: string
        }
        Relationships: []
      }
      resource_downloads: {
        Row: {
          created_at: string | null
          email: string
          ft_medium: string | null
          ft_source: string | null
          id: string
          page_path: string | null
          resource_name: string
          session_id: string | null
        }
        Insert: {
          created_at?: string | null
          email: string
          ft_medium?: string | null
          ft_source?: string | null
          id?: string
          page_path?: string | null
          resource_name: string
          session_id?: string | null
        }
        Update: {
          created_at?: string | null
          email?: string
          ft_medium?: string | null
          ft_source?: string | null
          id?: string
          page_path?: string | null
          resource_name?: string
          session_id?: string | null
        }
        Relationships: []
      }
      rolodex_contact_methods: {
        Row: {
          address_line1: string | null
          address_line2: string | null
          city: string | null
          country: string | null
          created_at: string | null
          id: string
          is_primary: boolean | null
          last_verified_at: string | null
          method_type: string
          owner_id: string
          owner_type: string
          postal: string | null
          state: string | null
          updated_at: string | null
          value: string | null
          verification_source: string | null
        }
        Insert: {
          address_line1?: string | null
          address_line2?: string | null
          city?: string | null
          country?: string | null
          created_at?: string | null
          id?: string
          is_primary?: boolean | null
          last_verified_at?: string | null
          method_type: string
          owner_id: string
          owner_type: string
          postal?: string | null
          state?: string | null
          updated_at?: string | null
          value?: string | null
          verification_source?: string | null
        }
        Update: {
          address_line1?: string | null
          address_line2?: string | null
          city?: string | null
          country?: string | null
          created_at?: string | null
          id?: string
          is_primary?: boolean | null
          last_verified_at?: string | null
          method_type?: string
          owner_id?: string
          owner_type?: string
          postal?: string | null
          state?: string | null
          updated_at?: string | null
          value?: string | null
          verification_source?: string | null
        }
        Relationships: []
      }
      rolodex_contacts: {
        Row: {
          created_at: string | null
          data_quality_score: number | null
          department_id: string | null
          dnc: boolean | null
          full_name: string
          id: string
          notes: string | null
          organization_id: string
          preferred_channel: string | null
          title: string | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          data_quality_score?: number | null
          department_id?: string | null
          dnc?: boolean | null
          full_name: string
          id?: string
          notes?: string | null
          organization_id: string
          preferred_channel?: string | null
          title?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          data_quality_score?: number | null
          department_id?: string | null
          dnc?: boolean | null
          full_name?: string
          id?: string
          notes?: string | null
          organization_id?: string
          preferred_channel?: string | null
          title?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "rolodex_contacts_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "rolodex_organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      rolodex_departments: {
        Row: {
          created_at: string | null
          id: string
          name: string
          notes: string | null
          organization_id: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          name: string
          notes?: string | null
          organization_id: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          name?: string
          notes?: string | null
          organization_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "rolodex_departments_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "rolodex_organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      rolodex_jurisdictions: {
        Row: {
          city: string | null
          county: string | null
          created_at: string | null
          id: string
          state: string | null
          updated_at: string | null
        }
        Insert: {
          city?: string | null
          county?: string | null
          created_at?: string | null
          id?: string
          state?: string | null
          updated_at?: string | null
        }
        Update: {
          city?: string | null
          county?: string | null
          created_at?: string | null
          id?: string
          state?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      rolodex_org_roles: {
        Row: {
          created_at: string | null
          id: string
          notes: string | null
          organization_id: string
          related_id: string
          related_type: string
          role: string
          updated_at: string | null
          valid_from: string | null
          valid_to: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          notes?: string | null
          organization_id: string
          related_id: string
          related_type: string
          role: string
          updated_at?: string | null
          valid_from?: string | null
          valid_to?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          notes?: string | null
          organization_id?: string
          related_id?: string
          related_type?: string
          role?: string
          updated_at?: string | null
          valid_from?: string | null
          valid_to?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "rolodex_org_roles_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "rolodex_organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rolodex_org_roles_related_case_fk"
            columns: ["related_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rolodex_org_roles_related_case_fk"
            columns: ["related_id"]
            isOneToOne: false
            referencedRelation: "debtor_latest_snapshot"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "rolodex_org_roles_related_case_fk"
            columns: ["related_id"]
            isOneToOne: false
            referencedRelation: "v_case_financials"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "rolodex_org_roles_related_case_fk"
            columns: ["related_id"]
            isOneToOne: false
            referencedRelation: "v_case_interest_calculation"
            referencedColumns: ["case_id"]
          },
        ]
      }
      rolodex_organizations: {
        Row: {
          created_at: string | null
          data_quality_score: number | null
          display_name: string | null
          ein: string | null
          id: string
          jurisdiction_id: string | null
          legal_name: string
          notes: string | null
          org_type: string
          updated_at: string | null
          website: string | null
        }
        Insert: {
          created_at?: string | null
          data_quality_score?: number | null
          display_name?: string | null
          ein?: string | null
          id?: string
          jurisdiction_id?: string | null
          legal_name: string
          notes?: string | null
          org_type: string
          updated_at?: string | null
          website?: string | null
        }
        Update: {
          created_at?: string | null
          data_quality_score?: number | null
          display_name?: string | null
          ein?: string | null
          id?: string
          jurisdiction_id?: string | null
          legal_name?: string
          notes?: string | null
          org_type?: string
          updated_at?: string | null
          website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "rolodex_organizations_jurisdiction_id_fkey"
            columns: ["jurisdiction_id"]
            isOneToOne: false
            referencedRelation: "rolodex_jurisdictions"
            referencedColumns: ["id"]
          },
        ]
      }
      rolodex_service_fees: {
        Row: {
          amount_cents: number
          created_at: string | null
          created_by: string | null
          effective_date: string | null
          fee_type: string
          id: string
          notes: string | null
          organization_id: string | null
          updated_at: string | null
        }
        Insert: {
          amount_cents: number
          created_at?: string | null
          created_by?: string | null
          effective_date?: string | null
          fee_type: string
          id?: string
          notes?: string | null
          organization_id?: string | null
          updated_at?: string | null
        }
        Update: {
          amount_cents?: number
          created_at?: string | null
          created_by?: string | null
          effective_date?: string | null
          fee_type?: string
          id?: string
          notes?: string | null
          organization_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "rolodex_service_fees_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "rolodex_organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      rolodex_sweep_logs: {
        Row: {
          added_count: number
          created_at: string
          created_by: string | null
          duration_ms: number | null
          error_message: string | null
          id: string
          removed_count: number
          run_finished_at: string | null
          run_started_at: string
          state_breakdown: Json | null
          total_orgs: number
          trigger_type: string
        }
        Insert: {
          added_count?: number
          created_at?: string
          created_by?: string | null
          duration_ms?: number | null
          error_message?: string | null
          id?: string
          removed_count?: number
          run_finished_at?: string | null
          run_started_at?: string
          state_breakdown?: Json | null
          total_orgs?: number
          trigger_type: string
        }
        Update: {
          added_count?: number
          created_at?: string
          created_by?: string | null
          duration_ms?: number | null
          error_message?: string | null
          id?: string
          removed_count?: number
          run_finished_at?: string | null
          run_started_at?: string
          state_breakdown?: Json | null
          total_orgs?: number
          trigger_type?: string
        }
        Relationships: []
      }
      rolodex_tag_links: {
        Row: {
          created_at: string
          id: string
          owner_id: string
          owner_type: string
          tag_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          owner_id: string
          owner_type: string
          tag_id: string
        }
        Update: {
          created_at?: string
          id?: string
          owner_id?: string
          owner_type?: string
          tag_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "rolodex_tag_links_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "rolodex_tags"
            referencedColumns: ["id"]
          },
        ]
      }
      rolodex_tags: {
        Row: {
          created_at: string
          description: string | null
          id: string
          label: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          label: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          label?: string
          updated_at?: string
        }
        Relationships: []
      }
      security_alerts: {
        Row: {
          acknowledged_at: string | null
          acknowledged_by: string | null
          alert_type: string
          created_at: string | null
          description: string | null
          id: string
          ip_address: string | null
          metadata: Json | null
          severity: string
          title: string
          user_id: string | null
        }
        Insert: {
          acknowledged_at?: string | null
          acknowledged_by?: string | null
          alert_type: string
          created_at?: string | null
          description?: string | null
          id?: string
          ip_address?: string | null
          metadata?: Json | null
          severity: string
          title: string
          user_id?: string | null
        }
        Update: {
          acknowledged_at?: string | null
          acknowledged_by?: string | null
          alert_type?: string
          created_at?: string | null
          description?: string | null
          id?: string
          ip_address?: string | null
          metadata?: Json | null
          severity?: string
          title?: string
          user_id?: string | null
        }
        Relationships: []
      }
      security_settings: {
        Row: {
          description: string | null
          id: string
          setting_key: string
          setting_value: Json
          updated_at: string | null
          updated_by: string | null
        }
        Insert: {
          description?: string | null
          id?: string
          setting_key: string
          setting_value?: Json
          updated_at?: string | null
          updated_by?: string | null
        }
        Update: {
          description?: string | null
          id?: string
          setting_key?: string
          setting_value?: Json
          updated_at?: string | null
          updated_by?: string | null
        }
        Relationships: []
      }
      service_attempts: {
        Row: {
          affidavit_document_id: string | null
          attempt_date: string
          attempt_number: number
          attempt_time: string | null
          case_id: string
          created_at: string
          created_by: string | null
          document_id: string
          gps_coordinates: string | null
          id: string
          notes: string | null
          person_served: string | null
          process_server_id: string | null
          relationship_to_defendant: string | null
          result: string
          service_address: string | null
          updated_at: string
        }
        Insert: {
          affidavit_document_id?: string | null
          attempt_date: string
          attempt_number?: number
          attempt_time?: string | null
          case_id: string
          created_at?: string
          created_by?: string | null
          document_id: string
          gps_coordinates?: string | null
          id?: string
          notes?: string | null
          person_served?: string | null
          process_server_id?: string | null
          relationship_to_defendant?: string | null
          result: string
          service_address?: string | null
          updated_at?: string
        }
        Update: {
          affidavit_document_id?: string | null
          attempt_date?: string
          attempt_number?: number
          attempt_time?: string | null
          case_id?: string
          created_at?: string
          created_by?: string | null
          document_id?: string
          gps_coordinates?: string | null
          id?: string
          notes?: string | null
          person_served?: string | null
          process_server_id?: string | null
          relationship_to_defendant?: string | null
          result?: string
          service_address?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "service_attempts_affidavit_document_id_fkey"
            columns: ["affidavit_document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_attempts_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_attempts_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "debtor_latest_snapshot"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "service_attempts_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "v_case_financials"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "service_attempts_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "v_case_interest_calculation"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "service_attempts_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_attempts_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_attempts_process_server_id_fkey"
            columns: ["process_server_id"]
            isOneToOne: false
            referencedRelation: "rolodex_organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      settlement_offers: {
        Row: {
          accepted_at: string | null
          accepted_by: string | null
          case_id: string
          created_at: string
          created_by: string | null
          expires_at: string
          id: string
          notes: string | null
          offer_amount: number
          original_balance: number
          percentage_of_balance: number
          status: string
          updated_at: string
        }
        Insert: {
          accepted_at?: string | null
          accepted_by?: string | null
          case_id: string
          created_at?: string
          created_by?: string | null
          expires_at: string
          id?: string
          notes?: string | null
          offer_amount: number
          original_balance: number
          percentage_of_balance: number
          status?: string
          updated_at?: string
        }
        Update: {
          accepted_at?: string | null
          accepted_by?: string | null
          case_id?: string
          created_at?: string
          created_by?: string | null
          expires_at?: string
          id?: string
          notes?: string | null
          offer_amount?: number
          original_balance?: number
          percentage_of_balance?: number
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "settlement_offers_accepted_by_fkey"
            columns: ["accepted_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "settlement_offers_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "settlement_offers_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "debtor_latest_snapshot"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "settlement_offers_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "v_case_financials"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "settlement_offers_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "v_case_interest_calculation"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "settlement_offers_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      skip_traces: {
        Row: {
          case_id: string
          created_at: string
          id: string
          results_json: Json | null
          status: string | null
          updated_at: string
        }
        Insert: {
          case_id: string
          created_at?: string
          id?: string
          results_json?: Json | null
          status?: string | null
          updated_at?: string
        }
        Update: {
          case_id?: string
          created_at?: string
          id?: string
          results_json?: Json | null
          status?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "skip_traces_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "skip_traces_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "debtor_latest_snapshot"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "skip_traces_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "v_case_financials"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "skip_traces_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "v_case_interest_calculation"
            referencedColumns: ["case_id"]
          },
        ]
      }
      skiptracing_cost_catalog: {
        Row: {
          billable_default: string | null
          cost_per_use: number
          created_at: string
          default_bill_rate: number
          id: string
          is_active: boolean | null
          notes: string | null
          service_name: string
          updated_at: string
        }
        Insert: {
          billable_default?: string | null
          cost_per_use: number
          created_at?: string
          default_bill_rate: number
          id?: string
          is_active?: boolean | null
          notes?: string | null
          service_name: string
          updated_at?: string
        }
        Update: {
          billable_default?: string | null
          cost_per_use?: number
          created_at?: string
          default_bill_rate?: number
          id?: string
          is_active?: boolean | null
          notes?: string | null
          service_name?: string
          updated_at?: string
        }
        Relationships: []
      }
      state_cost_rules: {
        Row: {
          cost_category: Database["public"]["Enums"]["cost_category"]
          created_at: string
          id: string
          is_recoverable_from_debtor: boolean
          notes: string | null
          state_code: string
          statute_reference: string | null
          updated_at: string
        }
        Insert: {
          cost_category: Database["public"]["Enums"]["cost_category"]
          created_at?: string
          id?: string
          is_recoverable_from_debtor?: boolean
          notes?: string | null
          state_code: string
          statute_reference?: string | null
          updated_at?: string
        }
        Update: {
          cost_category?: Database["public"]["Enums"]["cost_category"]
          created_at?: string
          id?: string
          is_recoverable_from_debtor?: boolean
          notes?: string | null
          state_code?: string
          statute_reference?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      state_enforcement_rules: {
        Row: {
          created_at: string | null
          effective_date: string | null
          id: string
          is_current: boolean | null
          rule_category: string
          rule_content: string
          rule_name: string
          rule_summary: string | null
          source_url: string | null
          state_code: string
          statute_reference: string | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          effective_date?: string | null
          id?: string
          is_current?: boolean | null
          rule_category: string
          rule_content: string
          rule_name: string
          rule_summary?: string | null
          source_url?: string | null
          state_code: string
          statute_reference?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          effective_date?: string | null
          id?: string
          is_current?: boolean | null
          rule_category?: string
          rule_content?: string
          rule_name?: string
          rule_summary?: string | null
          source_url?: string | null
          state_code?: string
          statute_reference?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      system_settings: {
        Row: {
          id: string
          setting_key: string
          setting_value: Json
          updated_at: string | null
          updated_by: string | null
        }
        Insert: {
          id?: string
          setting_key: string
          setting_value: Json
          updated_at?: string | null
          updated_by?: string | null
        }
        Update: {
          id?: string
          setting_key?: string
          setting_value?: Json
          updated_at?: string | null
          updated_by?: string | null
        }
        Relationships: []
      }
      team_invitations: {
        Row: {
          accepted_at: string | null
          created_at: string
          email: string
          expires_at: string
          id: string
          invitation_token: string
          invited_by: string
          organization_id: string
          role: Database["public"]["Enums"]["organization_role"]
          status: string
          updated_at: string
        }
        Insert: {
          accepted_at?: string | null
          created_at?: string
          email: string
          expires_at?: string
          id?: string
          invitation_token: string
          invited_by: string
          organization_id: string
          role?: Database["public"]["Enums"]["organization_role"]
          status?: string
          updated_at?: string
        }
        Update: {
          accepted_at?: string | null
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          invitation_token?: string
          invited_by?: string
          organization_id?: string
          role?: Database["public"]["Enums"]["organization_role"]
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "team_invitations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_invitations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations_masked"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_invitations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "v_client_profitability"
            referencedColumns: ["organization_id"]
          },
        ]
      }
      testimonials: {
        Row: {
          case_amount: number | null
          client_initial: string
          client_name: string
          created_at: string | null
          id: string
          industry: string | null
          is_approved: boolean | null
          photo_url: string | null
          quote: string
          rating: number | null
          recovery_amount: number | null
          state: string | null
          testimonial_date: string | null
          updated_at: string | null
        }
        Insert: {
          case_amount?: number | null
          client_initial: string
          client_name: string
          created_at?: string | null
          id?: string
          industry?: string | null
          is_approved?: boolean | null
          photo_url?: string | null
          quote: string
          rating?: number | null
          recovery_amount?: number | null
          state?: string | null
          testimonial_date?: string | null
          updated_at?: string | null
        }
        Update: {
          case_amount?: number | null
          client_initial?: string
          client_name?: string
          created_at?: string | null
          id?: string
          industry?: string | null
          is_approved?: boolean | null
          photo_url?: string | null
          quote?: string
          rating?: number | null
          recovery_amount?: number | null
          state?: string | null
          testimonial_date?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      trace_runs: {
        Row: {
          candidate_id: string | null
          case_id: string
          completed_at: string | null
          cost_cents: number | null
          created_at: string
          debtor_master_id: string | null
          error_message: string | null
          id: string
          leads_created_count: number | null
          provider: string
          raw_payload: Json | null
          requested_at: string
          requested_by: string | null
          retry_count: number | null
          search_params: Json | null
          search_type: string
          status: string
          updated_at: string
        }
        Insert: {
          candidate_id?: string | null
          case_id: string
          completed_at?: string | null
          cost_cents?: number | null
          created_at?: string
          debtor_master_id?: string | null
          error_message?: string | null
          id?: string
          leads_created_count?: number | null
          provider: string
          raw_payload?: Json | null
          requested_at?: string
          requested_by?: string | null
          retry_count?: number | null
          search_params?: Json | null
          search_type?: string
          status?: string
          updated_at?: string
        }
        Update: {
          candidate_id?: string | null
          case_id?: string
          completed_at?: string | null
          cost_cents?: number | null
          created_at?: string
          debtor_master_id?: string | null
          error_message?: string | null
          id?: string
          leads_created_count?: number | null
          provider?: string
          raw_payload?: Json | null
          requested_at?: string
          requested_by?: string | null
          retry_count?: number | null
          search_params?: Json | null
          search_type?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "trace_runs_candidate_id_fkey"
            columns: ["candidate_id"]
            isOneToOne: false
            referencedRelation: "debtor_candidates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trace_runs_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trace_runs_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "debtor_latest_snapshot"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "trace_runs_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "v_case_financials"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "trace_runs_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "v_case_interest_calculation"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "trace_runs_debtor_master_id_fkey"
            columns: ["debtor_master_id"]
            isOneToOne: false
            referencedRelation: "debtors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trace_runs_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      tracking_events: {
        Row: {
          client_type: string | null
          created_at: string
          cta_id: string | null
          event_data: Json | null
          event_type: string
          id: string
          page_path: string | null
          page_type: string | null
          session_id: string
          user_agent: string | null
        }
        Insert: {
          client_type?: string | null
          created_at?: string
          cta_id?: string | null
          event_data?: Json | null
          event_type: string
          id?: string
          page_path?: string | null
          page_type?: string | null
          session_id: string
          user_agent?: string | null
        }
        Update: {
          client_type?: string | null
          created_at?: string
          cta_id?: string | null
          event_data?: Json | null
          event_type?: string
          id?: string
          page_path?: string | null
          page_type?: string | null
          session_id?: string
          user_agent?: string | null
        }
        Relationships: []
      }
      user_achievements: {
        Row: {
          achieved_at: string | null
          achievement_description: string | null
          achievement_name: string
          achievement_type: string
          created_at: string | null
          id: string
          metadata: Json | null
          user_id: string
        }
        Insert: {
          achieved_at?: string | null
          achievement_description?: string | null
          achievement_name: string
          achievement_type: string
          created_at?: string | null
          id?: string
          metadata?: Json | null
          user_id: string
        }
        Update: {
          achieved_at?: string | null
          achievement_description?: string | null
          achievement_name?: string
          achievement_type?: string
          created_at?: string | null
          id?: string
          metadata?: Json | null
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_roles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      workflow_steps: {
        Row: {
          action_type: string | null
          created_at: string
          display_order: number
          id: string
          is_active: boolean
          next_status: string | null
          required_role: string | null
          step_description: string
          step_name: string
          template_id: string | null
          trigger_condition: string
          updated_at: string
        }
        Insert: {
          action_type?: string | null
          created_at?: string
          display_order: number
          id?: string
          is_active?: boolean
          next_status?: string | null
          required_role?: string | null
          step_description: string
          step_name: string
          template_id?: string | null
          trigger_condition: string
          updated_at?: string
        }
        Update: {
          action_type?: string | null
          created_at?: string
          display_order?: number
          id?: string
          is_active?: boolean
          next_status?: string | null
          required_role?: string | null
          step_description?: string
          step_name?: string
          template_id?: string | null
          trigger_condition?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "workflow_steps_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "document_templates"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      debtor_latest_snapshot: {
        Row: {
          address_confidence: number | null
          address_line1: string | null
          address_line2: string | null
          address_source: string | null
          address_status: string | null
          address_type: string | null
          bank_account_type: string | null
          bank_confidence: number | null
          bank_likelihood: string | null
          bank_name: string | null
          bank_relationship: string | null
          bank_source: string | null
          bank_status: string | null
          case_id: string | null
          case_number: string | null
          city: string | null
          contactability_score: number | null
          county: string | null
          debtor_master_id: string | null
          debtor_name: string | null
          email_address: string | null
          email_confidence: number | null
          email_is_valid: boolean | null
          email_source: string | null
          email_status: string | null
          employer_address: string | null
          employer_city: string | null
          employer_confidence: number | null
          employer_name: string | null
          employer_phone: string | null
          employer_source: string | null
          employer_state: string | null
          employer_status: string | null
          employer_zip: string | null
          income: string | null
          income_frequency: string | null
          job_title: string | null
          ownership_status: string | null
          phone_carrier: string | null
          phone_confidence: number | null
          phone_is_connected: boolean | null
          phone_number: string | null
          phone_source: string | null
          phone_status: string | null
          phone_type: string | null
          property_address: string | null
          property_apn: string | null
          property_city: string | null
          property_confidence: number | null
          property_county: string | null
          property_equity: number | null
          property_mortgage: number | null
          property_ownership_type: string | null
          property_source: string | null
          property_state: string | null
          property_status: string | null
          property_value: number | null
          state: string | null
          zip_code: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cases_debtor_master_id_fkey"
            columns: ["debtor_master_id"]
            isOneToOne: false
            referencedRelation: "debtors"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations_masked: {
        Row: {
          address_line1: string | null
          address_line2: string | null
          city: string | null
          contact_email: string | null
          contact_phone: string | null
          created_at: string | null
          created_by: string | null
          ein_ssn_masked: string | null
          id: string | null
          name: string | null
          payout_bank_token_masked: string | null
          pricing_plan_id: string | null
          state: string | null
          tax_id: string | null
          updated_at: string | null
          w9_file_id: string | null
          zip_code: string | null
        }
        Insert: {
          address_line1?: string | null
          address_line2?: string | null
          city?: string | null
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string | null
          created_by?: string | null
          ein_ssn_masked?: never
          id?: string | null
          name?: string | null
          payout_bank_token_masked?: never
          pricing_plan_id?: string | null
          state?: string | null
          tax_id?: string | null
          updated_at?: string | null
          w9_file_id?: string | null
          zip_code?: string | null
        }
        Update: {
          address_line1?: string | null
          address_line2?: string | null
          city?: string | null
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string | null
          created_by?: string | null
          ein_ssn_masked?: never
          id?: string | null
          name?: string | null
          payout_bank_token_masked?: never
          pricing_plan_id?: string | null
          state?: string | null
          tax_id?: string | null
          updated_at?: string | null
          w9_file_id?: string | null
          zip_code?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "organizations_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      v_case_financials: {
        Row: {
          balance_costs: number | null
          balance_interest: number | null
          balance_principal: number | null
          balance_total: number | null
          case_id: string | null
          case_number: string | null
          costs_to_recover: number | null
          gross_profit: number | null
          net_to_client: number | null
          net_to_jrs: number | null
          total_collected: number | null
          total_costs_billable: number | null
        }
        Relationships: []
      }
      v_case_interest_calculation: {
        Row: {
          annual_rate: number | null
          calculated_interest: number | null
          case_id: string | null
          case_number: string | null
          compounding: Database["public"]["Enums"]["compounding_type"] | null
          days_since_judgment: number | null
          days_until_expiration: number | null
          judgment_date: string | null
          judgment_expires_at: string | null
          judgment_state: string | null
          original_judgment_amount: number | null
          renewal_warning: boolean | null
          total_with_interest: number | null
        }
        Relationships: []
      }
      v_client_profitability: {
        Row: {
          avg_days_to_first_payment: number | null
          client_name: string | null
          net_to_jrs: number | null
          organization_id: string | null
          total_cases: number | null
          total_collected: number | null
        }
        Relationships: []
      }
      v_cohort_by_client_type: {
        Row: {
          client_type: string | null
          collected: number | null
          cta_clicks: number | null
          cta_to_view_rate: number | null
          form_submits: number | null
          form_views: number | null
          qualified: number | null
          submit_to_qualified_rate: number | null
          total_collected: number | null
          view_to_submit_rate: number | null
        }
        Relationships: []
      }
      v_cohort_by_source: {
        Row: {
          collected: number | null
          cta_clicks: number | null
          cta_to_view_rate: number | null
          form_submits: number | null
          form_views: number | null
          medium: string | null
          qualified: number | null
          source: string | null
          submit_to_qualified_rate: number | null
          total_collected: number | null
          view_to_submit_rate: number | null
        }
        Relationships: []
      }
      v_conversion_funnel: {
        Row: {
          collected: number | null
          cta_clicks: number | null
          cta_to_view_rate: number | null
          form_submits: number | null
          form_views: number | null
          overall_conversion_rate: number | null
          qualified: number | null
          qualified_to_collected_rate: number | null
          submit_to_qualified_rate: number | null
          view_to_submit_rate: number | null
        }
        Relationships: []
      }
      v_cost_by_vendor: {
        Row: {
          avg_cost: number | null
          total_spent: number | null
          transaction_count: number | null
          vendor: string | null
        }
        Relationships: []
      }
      v_cta_ab_test_performance: {
        Row: {
          clicks: number | null
          conversion_rate: number | null
          conversions: number | null
          cta_id: string | null
          days_active: number | null
          first_click: string | null
          last_click: string | null
          unique_sessions: number | null
          variant: string | null
        }
        Relationships: []
      }
      v_cta_performance: {
        Row: {
          click_to_qualified_rate: number | null
          click_to_submit_rate: number | null
          click_to_view_rate: number | null
          clicks: number | null
          client_type: string | null
          collected: number | null
          cta_id: string | null
          form_submits: number | null
          form_views: number | null
          page_path: string | null
          qualified: number | null
          revenue_per_click: number | null
          total_revenue: number | null
        }
        Relationships: []
      }
      v_enforcement_success: {
        Row: {
          action_type: string | null
          actions_with_collection: number | null
          avg_collected: number | null
          avg_days_to_collection: number | null
          success_rate: number | null
          total_actions: number | null
        }
        Relationships: []
      }
      v_leads_by_cta: {
        Row: {
          conversion_rate: number | null
          cta: string | null
          lead_count: number | null
          qualified_count: number | null
        }
        Relationships: []
      }
      v_leads_by_page: {
        Row: {
          conversion_rate: number | null
          lead_count: number | null
          page: string | null
          qualified_count: number | null
        }
        Relationships: []
      }
      v_revenue_by_first_touch: {
        Row: {
          lead_count: number | null
          medium: string | null
          source: string | null
          total_collected: number | null
          total_net_to_client: number | null
          total_net_to_jrs: number | null
        }
        Relationships: []
      }
      v_revenue_by_page_client: {
        Row: {
          client_type: string | null
          lead_count: number | null
          page: string | null
          total_collected: number | null
          total_net_to_client: number | null
        }
        Relationships: []
      }
      v_sources_first_touch: {
        Row: {
          lead_count: number | null
          medium: string | null
          qualified_count: number | null
          source: string | null
        }
        Relationships: []
      }
      v_sources_last_touch: {
        Row: {
          lead_count: number | null
          medium: string | null
          qualified_count: number | null
          source: string | null
        }
        Relationships: []
      }
      v_time_to_first_payment: {
        Row: {
          client_type: string | null
          median_days_to_payment: number | null
          payment_count: number | null
        }
        Relationships: []
      }
    }
    Functions: {
      award_achievement: {
        Args: {
          p_achievement_description?: string
          p_achievement_name: string
          p_achievement_type: string
          p_metadata?: Json
          p_user_id: string
        }
        Returns: string
      }
      calculate_bulk_lead_score: {
        Args: {
          p_client_type: string
          p_estimated_case_count: number
          p_state: string
          p_total_judgment_value: string
        }
        Returns: number
      }
      calculate_lead_score: {
        Args: {
          p_client_type: string
          p_ft_medium: string
          p_judgment_amount: number
          p_judgment_date: string
          p_state: string
        }
        Returns: number
      }
      check_debtor_conflicts: {
        Args: { p_case_id: string }
        Returns: {
          conflict_case_id: string
          conflict_case_number: string
          conflict_organization_name: string
          conflict_status: string
        }[]
      }
      check_debtor_rejection_history: {
        Args: { p_debtor_name: string; p_ssn_last4?: string }
        Returns: {
          case_id: string
          case_number: string
          final_rejection_reason: string
          is_final_rejection: boolean
          organization_name: string
          rejection_category: string
          rejection_date: string
          rejection_notes: string
        }[]
      }
      check_ip_allowed: { Args: { check_ip: string }; Returns: boolean }
      cleanup_expired_sessions: { Args: never; Returns: number }
      cleanup_old_login_attempts: { Args: never; Returns: number }
      consolidate_batch_contracts: {
        Args: { p_batch_id: string }
        Returns: undefined
      }
      decrypt_field: {
        Args: {
          encrypted_data: string
          entity_id: string
          entity_type: string
          field_name: string
        }
        Returns: string
      }
      encrypt_field: { Args: { plaintext: string }; Returns: string }
      expire_old_settlement_offers: { Args: never; Returns: undefined }
      find_or_create_master_debtor: {
        Args: {
          p_email?: string
          p_name: string
          p_phone?: string
          p_ssn_last4?: string
        }
        Returns: string
      }
      get_case_latest_snapshot: {
        Args: { p_case_id: string }
        Returns: {
          address_confidence: number
          address_line1: string
          address_line2: string
          address_source: string
          address_status: string
          address_type: string
          bank_account_type: string
          bank_confidence: number
          bank_likelihood: string
          bank_name: string
          bank_relationship: string
          bank_source: string
          bank_status: string
          case_id: string
          case_number: string
          city: string
          contactability_score: number
          county: string
          debtor_master_id: string
          debtor_name: string
          email_address: string
          email_confidence: number
          email_is_valid: boolean
          email_source: string
          email_status: string
          employer_address: string
          employer_city: string
          employer_confidence: number
          employer_name: string
          employer_phone: string
          employer_source: string
          employer_state: string
          employer_status: string
          employer_zip: string
          income: string
          income_frequency: string
          job_title: string
          ownership_status: string
          phone_carrier: string
          phone_confidence: number
          phone_is_connected: boolean
          phone_number: string
          phone_source: string
          phone_status: string
          phone_type: string
          property_address: string
          property_apn: string
          property_city: string
          property_confidence: number
          property_county: string
          property_equity: number
          property_mortgage: number
          property_ownership_type: string
          property_source: string
          property_state: string
          property_status: string
          property_value: number
          state: string
          zip_code: string
        }[]
      }
      get_case_latest_snapshot_jsonb: {
        Args: { p_case_id: string }
        Returns: {
          best_address: Json
          best_banking: Json
          best_email: Json
          best_employment: Json
          best_phone: Json
          best_property: Json
          case_id: string
          contactability_score: number
          debtor_master_id: string
        }[]
      }
      get_debtor_latest_snapshot: {
        Args: { p_debtor_id: string }
        Returns: {
          best_address: Json
          best_banking: Json
          best_email: Json
          best_employment: Json
          best_phone: Json
          best_property: Json
          case_id: string
          contactability_score: number
          debtor_id: string
        }[]
      }
      get_masked_ssn: { Args: { ssn: string }; Returns: string }
      get_system_setting: { Args: { key: string }; Returns: Json }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      increment_view_count: { Args: { post_id: string }; Returns: undefined }
      is_account_locked: {
        Args: { check_email: string }
        Returns: {
          failed_attempts: number
          is_locked: boolean
          locked_until: string
        }[]
      }
      is_mfa_required: { Args: { p_user_id: string }; Returns: boolean }
      link_case_to_debtor: {
        Args: { _case_id: string; _user_id: string }
        Returns: boolean
      }
      log_login_attempt: {
        Args: {
          p_email: string
          p_failure_reason?: string
          p_ip_address: string
          p_success: boolean
          p_user_agent: string
        }
        Returns: string
      }
      mask_ssn: { Args: { ssn: string }; Returns: string }
      normalize_debtor_name: { Args: { name: string }; Returns: string }
      update_system_setting: {
        Args: { key: string; user_id: string; value: Json }
        Returns: undefined
      }
      upsert_session: {
        Args: {
          p_device_info?: Json
          p_ip_address: string
          p_session_token: string
          p_user_agent: string
          p_user_id: string
        }
        Returns: string
      }
      user_created_organization: {
        Args: { _org_id: string; _user_id: string }
        Returns: boolean
      }
      user_is_org_member: {
        Args: { _org_id: string; _user_id: string }
        Returns: boolean
      }
      verify_case_for_otp: {
        Args: { _case_number: string; _ssn_last4: string }
        Returns: {
          case_id: string
          debtor_email: string
          match_found: boolean
        }[]
      }
    }
    Enums: {
      account_status:
        | "new_signup"
        | "pending_submission"
        | "onboarding"
        | "active"
        | "archived"
        | "pending_contract"
      app_role: "admin" | "staff" | "creditor" | "debtor"
      case_status:
        | "pending_review"
        | "pending_info"
        | "active"
        | "settled"
        | "closed"
        | "dormant"
        | "legal_action"
        | "rejected"
        | "contract_pending"
        | "contract_signed"
        | "withdrawn"
        | "contract_review"
        | "acknowledgment_pending"
        | "awaiting_notarization"
        | "notarization_uploaded"
        | "awaiting_mailed_notarization"
        | "on_hold"
        | "archived"
        | "batch_approved"
      compounding_type: "none" | "daily" | "monthly" | "annual"
      cost_category:
        | "court_filing_fee"
        | "garnishment_filing_fee"
        | "sheriff_levy_fee"
        | "process_server_fee"
        | "service_fee"
        | "copy_fee"
        | "motion_fee"
        | "judgment_renewal_fee"
        | "lien_recording_fee"
        | "post_judgment_costs_taxed_by_court"
        | "skiptracing"
        | "database_search"
        | "private_investigator"
        | "internal_admin"
        | "travel"
        | "software_subscription"
        | "commission"
        | "business_expense"
      document_type:
        | "judgment"
        | "payment_proof"
        | "settlement"
        | "correspondence"
        | "legal"
        | "other"
        | "assignment_of_judgment"
        | "acknowledgment_of_assignment"
        | "garnishment_packet"
        | "levy_packet"
        | "w9_form"
        | "settlement_agreement"
        | "schedule_a_addendum"
        | "assignment_contract"
        | "purchase_contract"
        | "schedule_a"
        | "motion_turnover_order"
        | "satisfaction_of_judgment"
        | "lien_certificate"
        | "writ_of_execution"
        | "writ_of_garnishment"
        | "sheriff_instructions"
        | "proof_of_service"
        | "demand_letter"
        | "client_upload"
        | "judgment_copy"
        | "writ_garnishment"
        | "employer_disclosure"
        | "bank_levy_notice"
        | "notification_letter"
        | "initial_demand_letter"
        | "reminder_letter"
        | "final_notice_letter"
        | "enforcement_notice_letter"
        | "single_contingency_contract"
        | "single_outright_contract"
        | "multi_contingency_contract"
        | "multi_outright_contract"
        | "contingency_amendment"
        | "outright_amendment"
        | "master_contingency_contract"
        | "master_outright_contract"
        | "referral_agreement"
        | "master_agreement"
        | "partner_contract"
        | "batch_contract"
      filing_status: "draft" | "pending" | "submitted" | "accepted" | "rejected"
      notary_status: "n/a" | "required" | "completed"
      organization_role: "owner" | "admin" | "member"
      pay_frequency: "weekly" | "biweekly" | "monthly"
      payment_hold_status:
        | "on_hold"
        | "released"
        | "reversed"
        | "bankruptcy_review"
      payment_method:
        | "credit_card"
        | "ach"
        | "wire"
        | "check"
        | "cash"
        | "other"
      payment_source: "debtor_card" | "ach" | "employer" | "court"
      payment_status:
        | "pending"
        | "completed"
        | "failed"
        | "refunded"
        | "cancelled"
      rate_type: "fixed" | "variable" | "prime_plus"
      source_type:
        | "direct_signup"
        | "lead_conversion"
        | "partner_referral"
        | "manual"
      transaction_type:
        | "payment"
        | "interest_accrual"
        | "cost_added"
        | "adjustment"
        | "payout"
        | "opening_balance"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
      account_status: [
        "new_signup",
        "pending_submission",
        "onboarding",
        "active",
        "archived",
        "pending_contract",
      ],
      app_role: ["admin", "staff", "creditor", "debtor"],
      case_status: [
        "pending_review",
        "pending_info",
        "active",
        "settled",
        "closed",
        "dormant",
        "legal_action",
        "rejected",
        "contract_pending",
        "contract_signed",
        "withdrawn",
        "contract_review",
        "acknowledgment_pending",
        "awaiting_notarization",
        "notarization_uploaded",
        "awaiting_mailed_notarization",
        "on_hold",
        "archived",
        "batch_approved",
      ],
      compounding_type: ["none", "daily", "monthly", "annual"],
      cost_category: [
        "court_filing_fee",
        "garnishment_filing_fee",
        "sheriff_levy_fee",
        "process_server_fee",
        "service_fee",
        "copy_fee",
        "motion_fee",
        "judgment_renewal_fee",
        "lien_recording_fee",
        "post_judgment_costs_taxed_by_court",
        "skiptracing",
        "database_search",
        "private_investigator",
        "internal_admin",
        "travel",
        "software_subscription",
        "commission",
        "business_expense",
      ],
      document_type: [
        "judgment",
        "payment_proof",
        "settlement",
        "correspondence",
        "legal",
        "other",
        "assignment_of_judgment",
        "acknowledgment_of_assignment",
        "garnishment_packet",
        "levy_packet",
        "w9_form",
        "settlement_agreement",
        "schedule_a_addendum",
        "assignment_contract",
        "purchase_contract",
        "schedule_a",
        "motion_turnover_order",
        "satisfaction_of_judgment",
        "lien_certificate",
        "writ_of_execution",
        "writ_of_garnishment",
        "sheriff_instructions",
        "proof_of_service",
        "demand_letter",
        "client_upload",
        "judgment_copy",
        "writ_garnishment",
        "employer_disclosure",
        "bank_levy_notice",
        "notification_letter",
        "initial_demand_letter",
        "reminder_letter",
        "final_notice_letter",
        "enforcement_notice_letter",
        "single_contingency_contract",
        "single_outright_contract",
        "multi_contingency_contract",
        "multi_outright_contract",
        "contingency_amendment",
        "outright_amendment",
        "master_contingency_contract",
        "master_outright_contract",
        "referral_agreement",
        "master_agreement",
        "partner_contract",
        "batch_contract",
      ],
      filing_status: ["draft", "pending", "submitted", "accepted", "rejected"],
      notary_status: ["n/a", "required", "completed"],
      organization_role: ["owner", "admin", "member"],
      pay_frequency: ["weekly", "biweekly", "monthly"],
      payment_hold_status: [
        "on_hold",
        "released",
        "reversed",
        "bankruptcy_review",
      ],
      payment_method: ["credit_card", "ach", "wire", "check", "cash", "other"],
      payment_source: ["debtor_card", "ach", "employer", "court"],
      payment_status: [
        "pending",
        "completed",
        "failed",
        "refunded",
        "cancelled",
      ],
      rate_type: ["fixed", "variable", "prime_plus"],
      source_type: [
        "direct_signup",
        "lead_conversion",
        "partner_referral",
        "manual",
      ],
      transaction_type: [
        "payment",
        "interest_accrual",
        "cost_added",
        "adjustment",
        "payout",
        "opening_balance",
      ],
    },
  },
} as const
