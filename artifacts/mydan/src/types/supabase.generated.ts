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
      app_settings: {
        Row: {
          ai_audit_enabled: boolean | null
          allow_forgot_password: boolean
          allow_password_change: boolean
          app_name: string | null
          app_name_en: string | null
          app_tagline: string | null
          background_color: string | null
          branch_lock_mode: string
          company_id: string | null
          competitor_brands: string[] | null
          danger_color: string | null
          favicon_url: string | null
          geofence_radius_m: number | null
          id: string
          logo_url: string | null
          password_expiry_days: number
          password_expiry_enabled: boolean
          primary_color: string | null
          success_color: string | null
          target_brand_name: string | null
          updated_at: string | null
          visit_types: string[] | null
          whatsapp_number: string | null
        }
        ComputedFields: never
        Insert: {
          ai_audit_enabled?: boolean | null
          allow_forgot_password?: boolean
          allow_password_change?: boolean
          app_name?: string | null
          app_name_en?: string | null
          app_tagline?: string | null
          background_color?: string | null
          branch_lock_mode?: string
          company_id?: string | null
          competitor_brands?: string[] | null
          danger_color?: string | null
          favicon_url?: string | null
          geofence_radius_m?: number | null
          id?: string
          logo_url?: string | null
          password_expiry_days?: number
          password_expiry_enabled?: boolean
          primary_color?: string | null
          success_color?: string | null
          target_brand_name?: string | null
          updated_at?: string | null
          visit_types?: string[] | null
          whatsapp_number?: string | null
        }
        Update: {
          ai_audit_enabled?: boolean | null
          allow_forgot_password?: boolean
          allow_password_change?: boolean
          app_name?: string | null
          app_name_en?: string | null
          app_tagline?: string | null
          background_color?: string | null
          branch_lock_mode?: string
          company_id?: string | null
          competitor_brands?: string[] | null
          danger_color?: string | null
          favicon_url?: string | null
          geofence_radius_m?: number | null
          id?: string
          logo_url?: string | null
          password_expiry_days?: number
          password_expiry_enabled?: boolean
          primary_color?: string | null
          success_color?: string | null
          target_brand_name?: string | null
          updated_at?: string | null
          visit_types?: string[] | null
          whatsapp_number?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "app_settings_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: true
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      asset_tickets: {
        Row: {
          ai_action_instruction: string | null
          ai_priority: string | null
          asset_id: string
          company_id: string
          created_at: string | null
          fault_description: string
          fault_type: string
          id: string
          photo_url: string | null
          reported_by: string
          resolution_notes: string | null
          resolved_at: string | null
          status: string | null
          updated_at: string | null
          visit_id: string | null
        }
        ComputedFields: never
        Insert: {
          ai_action_instruction?: string | null
          ai_priority?: string | null
          asset_id: string
          company_id: string
          created_at?: string | null
          fault_description: string
          fault_type: string
          id?: string
          photo_url?: string | null
          reported_by: string
          resolution_notes?: string | null
          resolved_at?: string | null
          status?: string | null
          updated_at?: string | null
          visit_id?: string | null
        }
        Update: {
          ai_action_instruction?: string | null
          ai_priority?: string | null
          asset_id?: string
          company_id?: string
          created_at?: string | null
          fault_description?: string
          fault_type?: string
          id?: string
          photo_url?: string | null
          reported_by?: string
          resolution_notes?: string | null
          resolved_at?: string | null
          status?: string | null
          updated_at?: string | null
          visit_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "asset_tickets_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "asset_tickets_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "asset_tickets_reported_by_fkey"
            columns: ["reported_by"]
            isOneToOne: false
            referencedRelation: "supervisors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "asset_tickets_reported_by_fkey"
            columns: ["reported_by"]
            isOneToOne: false
            referencedRelation: "vw_daily_kpi_supervisor"
            referencedColumns: ["supervisor_id"]
          },
          {
            foreignKeyName: "asset_tickets_reported_by_fkey"
            columns: ["reported_by"]
            isOneToOne: false
            referencedRelation: "vw_rep_performance"
            referencedColumns: ["supervisor_id"]
          },
          {
            foreignKeyName: "asset_tickets_visit_id_fkey"
            columns: ["visit_id"]
            isOneToOne: false
            referencedRelation: "visits"
            referencedColumns: ["id"]
          },
        ]
      }
      asset_types: {
        Row: {
          color: string | null
          company_id: string
          created_at: string | null
          custom_fields: Json | null
          icon: string | null
          id: string
          is_active: boolean | null
          name_ar: string
          name_en: string | null
          requires_qr: boolean | null
          requires_serial: boolean | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          color?: string | null
          company_id: string
          created_at?: string | null
          custom_fields?: Json | null
          icon?: string | null
          id?: string
          is_active?: boolean | null
          name_ar: string
          name_en?: string | null
          requires_qr?: boolean | null
          requires_serial?: boolean | null
          updated_at?: string | null
        }
        Update: {
          color?: string | null
          company_id?: string
          created_at?: string | null
          custom_fields?: Json | null
          icon?: string | null
          id?: string
          is_active?: boolean | null
          name_ar?: string
          name_en?: string | null
          requires_qr?: boolean | null
          requires_serial?: boolean | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "asset_types_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      assets: {
        Row: {
          asset_code: string
          asset_type_id: string
          assigned_technician_name: string | null
          assigned_technician_phone: string | null
          company_id: string
          created_at: string | null
          custom_field_values: Json | null
          customer_id: string | null
          id: string
          installation_date: string | null
          installed_at: string | null
          is_active: boolean | null
          last_maintenance_date: string | null
          model: string | null
          notes: string | null
          photo_url: string | null
          serial_number: string | null
          status: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          asset_code: string
          asset_type_id: string
          assigned_technician_name?: string | null
          assigned_technician_phone?: string | null
          company_id: string
          created_at?: string | null
          custom_field_values?: Json | null
          customer_id?: string | null
          id?: string
          installation_date?: string | null
          installed_at?: string | null
          is_active?: boolean | null
          last_maintenance_date?: string | null
          model?: string | null
          notes?: string | null
          photo_url?: string | null
          serial_number?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Update: {
          asset_code?: string
          asset_type_id?: string
          assigned_technician_name?: string | null
          assigned_technician_phone?: string | null
          company_id?: string
          created_at?: string | null
          custom_field_values?: Json | null
          customer_id?: string | null
          id?: string
          installation_date?: string | null
          installed_at?: string | null
          is_active?: boolean | null
          last_maintenance_date?: string | null
          model?: string | null
          notes?: string | null
          photo_url?: string | null
          serial_number?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "assets_asset_type_id_fkey"
            columns: ["asset_type_id"]
            isOneToOne: false
            referencedRelation: "asset_types"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assets_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assets_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      attendance: {
        Row: {
          attendance_date: string | null
          check_in_lat: number | null
          check_in_lng: number | null
          check_in_time: string | null
          check_out_time: string | null
          company_id: string | null
          created_at: string | null
          id: string
          notes: string | null
          selfie_url: string | null
          supervisor_id: string | null
        }
        ComputedFields: never
        Insert: {
          attendance_date?: string | null
          check_in_lat?: number | null
          check_in_lng?: number | null
          check_in_time?: string | null
          check_out_time?: string | null
          company_id?: string | null
          created_at?: string | null
          id?: string
          notes?: string | null
          selfie_url?: string | null
          supervisor_id?: string | null
        }
        Update: {
          attendance_date?: string | null
          check_in_lat?: number | null
          check_in_lng?: number | null
          check_in_time?: string | null
          check_out_time?: string | null
          company_id?: string | null
          created_at?: string | null
          id?: string
          notes?: string | null
          selfie_url?: string | null
          supervisor_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "attendance_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_supervisor_id_fkey"
            columns: ["supervisor_id"]
            isOneToOne: false
            referencedRelation: "supervisors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_supervisor_id_fkey"
            columns: ["supervisor_id"]
            isOneToOne: false
            referencedRelation: "vw_daily_kpi_supervisor"
            referencedColumns: ["supervisor_id"]
          },
          {
            foreignKeyName: "attendance_supervisor_id_fkey"
            columns: ["supervisor_id"]
            isOneToOne: false
            referencedRelation: "vw_rep_performance"
            referencedColumns: ["supervisor_id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          action: string | null
          company_id: string | null
          created_at: string | null
          id: string
          new_data: Json | null
          old_data: Json | null
          performed_by: string | null
          table_name: string
        }
        ComputedFields: never
        Insert: {
          action?: string | null
          company_id?: string | null
          created_at?: string | null
          id?: string
          new_data?: Json | null
          old_data?: Json | null
          performed_by?: string | null
          table_name: string
        }
        Update: {
          action?: string | null
          company_id?: string | null
          created_at?: string | null
          id?: string
          new_data?: Json | null
          old_data?: Json | null
          performed_by?: string | null
          table_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "audit_logs_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audit_logs_performed_by_fkey"
            columns: ["performed_by"]
            isOneToOne: false
            referencedRelation: "supervisors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audit_logs_performed_by_fkey"
            columns: ["performed_by"]
            isOneToOne: false
            referencedRelation: "vw_daily_kpi_supervisor"
            referencedColumns: ["supervisor_id"]
          },
          {
            foreignKeyName: "audit_logs_performed_by_fkey"
            columns: ["performed_by"]
            isOneToOne: false
            referencedRelation: "vw_rep_performance"
            referencedColumns: ["supervisor_id"]
          },
        ]
      }
      beat_plans: {
        Row: {
          company_id: string | null
          created_at: string | null
          customer_id: string | null
          customer_ids_ordered: string[]
          day_of_week: number | null
          id: string
          plan_date: string
          status: string | null
          supervisor_id: string | null
          total_distance_km: number | null
        }
        ComputedFields: never
        Insert: {
          company_id?: string | null
          created_at?: string | null
          customer_id?: string | null
          customer_ids_ordered?: string[]
          day_of_week?: never
          id?: string
          plan_date: string
          status?: string | null
          supervisor_id?: string | null
          total_distance_km?: number | null
        }
        Update: {
          company_id?: string | null
          created_at?: string | null
          customer_id?: string | null
          customer_ids_ordered?: string[]
          day_of_week?: never
          id?: string
          plan_date?: string
          status?: string | null
          supervisor_id?: string | null
          total_distance_km?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "beat_plans_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "beat_plans_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "beat_plans_supervisor_id_fkey"
            columns: ["supervisor_id"]
            isOneToOne: false
            referencedRelation: "supervisors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "beat_plans_supervisor_id_fkey"
            columns: ["supervisor_id"]
            isOneToOne: false
            referencedRelation: "vw_daily_kpi_supervisor"
            referencedColumns: ["supervisor_id"]
          },
          {
            foreignKeyName: "beat_plans_supervisor_id_fkey"
            columns: ["supervisor_id"]
            isOneToOne: false
            referencedRelation: "vw_rep_performance"
            referencedColumns: ["supervisor_id"]
          },
        ]
      }
      branches: {
        Row: {
          company_id: string | null
          created_at: string | null
          id: string
          is_active: boolean | null
          latitude: number | null
          longitude: number | null
          manager_id: string | null
          name: string
          region: string | null
          region_id: string | null
        }
        ComputedFields: never
        Insert: {
          company_id?: string | null
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          latitude?: number | null
          longitude?: number | null
          manager_id?: string | null
          name: string
          region?: string | null
          region_id?: string | null
        }
        Update: {
          company_id?: string | null
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          latitude?: number | null
          longitude?: number | null
          manager_id?: string | null
          name?: string
          region?: string | null
          region_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "branches_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "branches_manager_id_fkey"
            columns: ["manager_id"]
            isOneToOne: false
            referencedRelation: "supervisors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "branches_manager_id_fkey"
            columns: ["manager_id"]
            isOneToOne: false
            referencedRelation: "vw_daily_kpi_supervisor"
            referencedColumns: ["supervisor_id"]
          },
          {
            foreignKeyName: "branches_manager_id_fkey"
            columns: ["manager_id"]
            isOneToOne: false
            referencedRelation: "vw_rep_performance"
            referencedColumns: ["supervisor_id"]
          },
          {
            foreignKeyName: "branches_region_id_fkey"
            columns: ["region_id"]
            isOneToOne: false
            referencedRelation: "regions"
            referencedColumns: ["id"]
          },
        ]
      }
      collections: {
        Row: {
          amount: number
          cheque_bank: string | null
          cheque_date: string | null
          cheque_no: string | null
          collection_date: string
          collection_no: string
          company_id: string
          created_at: string | null
          customer_id: string
          id: string
          invoice_id: string | null
          notes: string | null
          payment_type: number
          status: string
          supervisor_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          cheque_bank?: string | null
          cheque_date?: string | null
          cheque_no?: string | null
          collection_date?: string
          collection_no: string
          company_id: string
          created_at?: string | null
          customer_id: string
          id?: string
          invoice_id?: string | null
          notes?: string | null
          payment_type: number
          status?: string
          supervisor_id: string
        }
        Update: {
          amount?: number
          cheque_bank?: string | null
          cheque_date?: string | null
          cheque_no?: string | null
          collection_date?: string
          collection_no?: string
          company_id?: string
          created_at?: string | null
          customer_id?: string
          id?: string
          invoice_id?: string | null
          notes?: string | null
          payment_type?: number
          status?: string
          supervisor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "collections_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "collections_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "collections_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "collections_supervisor_id_fkey"
            columns: ["supervisor_id"]
            isOneToOne: false
            referencedRelation: "supervisors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "collections_supervisor_id_fkey"
            columns: ["supervisor_id"]
            isOneToOne: false
            referencedRelation: "vw_daily_kpi_supervisor"
            referencedColumns: ["supervisor_id"]
          },
          {
            foreignKeyName: "collections_supervisor_id_fkey"
            columns: ["supervisor_id"]
            isOneToOne: false
            referencedRelation: "vw_rep_performance"
            referencedColumns: ["supervisor_id"]
          },
        ]
      }
      companies: {
        Row: {
          activated_at: string | null
          city: string | null
          contact_email: string | null
          contact_phone: string | null
          country: string | null
          created_at: string | null
          expires_at: string | null
          id: string
          industry: string | null
          is_active: boolean | null
          license_key: string | null
          license_type: string | null
          logo_url: string | null
          max_supervisors: number | null
          max_users: number | null
          name: string
          name_en: string | null
          primary_color: string | null
          secondary_color: string | null
          subscription_plan: string | null
          woo_order_id: string | null
        }
        ComputedFields: never
        Insert: {
          activated_at?: string | null
          city?: string | null
          contact_email?: string | null
          contact_phone?: string | null
          country?: string | null
          created_at?: string | null
          expires_at?: string | null
          id?: string
          industry?: string | null
          is_active?: boolean | null
          license_key?: string | null
          license_type?: string | null
          logo_url?: string | null
          max_supervisors?: number | null
          max_users?: number | null
          name: string
          name_en?: string | null
          primary_color?: string | null
          secondary_color?: string | null
          subscription_plan?: string | null
          woo_order_id?: string | null
        }
        Update: {
          activated_at?: string | null
          city?: string | null
          contact_email?: string | null
          contact_phone?: string | null
          country?: string | null
          created_at?: string | null
          expires_at?: string | null
          id?: string
          industry?: string | null
          is_active?: boolean | null
          license_key?: string | null
          license_type?: string | null
          logo_url?: string | null
          max_supervisors?: number | null
          max_users?: number | null
          name?: string
          name_en?: string | null
          primary_color?: string | null
          secondary_color?: string | null
          subscription_plan?: string | null
          woo_order_id?: string | null
        }
        Relationships: []
      }
      competitor_products: {
        Row: {
          brand_name: string
          company_id: string | null
          created_at: string | null
          id: string
          notes: string | null
          photo_url: string | null
          product_name: string | null
          quantity: number | null
          visit_id: string | null
        }
        ComputedFields: never
        Insert: {
          brand_name: string
          company_id?: string | null
          created_at?: string | null
          id?: string
          notes?: string | null
          photo_url?: string | null
          product_name?: string | null
          quantity?: number | null
          visit_id?: string | null
        }
        Update: {
          brand_name?: string
          company_id?: string | null
          created_at?: string | null
          id?: string
          notes?: string | null
          photo_url?: string | null
          product_name?: string | null
          quantity?: number | null
          visit_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "competitor_products_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "competitor_products_visit_id_fkey"
            columns: ["visit_id"]
            isOneToOne: false
            referencedRelation: "visits"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_ledger: {
        Row: {
          amount: number
          company_id: string
          created_at: string | null
          customer_id: string
          due_date: string | null
          id: string
          outstanding: number | null
          ref_id: string
          ref_table: string
          settled_amount: number
          supervisor_id: string | null
          trans_type: number
          trx_date: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          company_id: string
          created_at?: string | null
          customer_id: string
          due_date?: string | null
          id?: string
          outstanding?: never
          ref_id: string
          ref_table: string
          settled_amount?: number
          supervisor_id?: string | null
          trans_type: number
          trx_date: string
        }
        Update: {
          amount?: number
          company_id?: string
          created_at?: string | null
          customer_id?: string
          due_date?: string | null
          id?: string
          outstanding?: never
          ref_id?: string
          ref_table?: string
          settled_amount?: number
          supervisor_id?: string | null
          trans_type?: number
          trx_date?: string
        }
        Relationships: [
          {
            foreignKeyName: "customer_ledger_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customer_ledger_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customer_ledger_supervisor_id_fkey"
            columns: ["supervisor_id"]
            isOneToOne: false
            referencedRelation: "supervisors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customer_ledger_supervisor_id_fkey"
            columns: ["supervisor_id"]
            isOneToOne: false
            referencedRelation: "vw_daily_kpi_supervisor"
            referencedColumns: ["supervisor_id"]
          },
          {
            foreignKeyName: "customer_ledger_supervisor_id_fkey"
            columns: ["supervisor_id"]
            isOneToOne: false
            referencedRelation: "vw_rep_performance"
            referencedColumns: ["supervisor_id"]
          },
        ]
      }
      customers: {
        Row: {
          address: string | null
          block_reason: string | null
          branch: string | null
          company_id: string | null
          created_at: string | null
          created_by: string | null
          credit_days: number
          credit_limit: number
          customer_class: string | null
          customer_code: string | null
          customer_type: string | null
          d365_account_no: string | null
          id: string
          is_active: boolean | null
          is_blocked: boolean
          latitude: number | null
          longitude: number | null
          name: string
          owner_name: string | null
          payment_terms: number
          phone: string | null
          status: string | null
          supervisor_id: string | null
          survey_id: string | null
          tax_number: string | null
          type: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          block_reason?: string | null
          branch?: string | null
          company_id?: string | null
          created_at?: string | null
          created_by?: string | null
          credit_days?: number
          credit_limit?: number
          customer_class?: string | null
          customer_code?: string | null
          customer_type?: never
          d365_account_no?: string | null
          id?: string
          is_active?: boolean | null
          is_blocked?: boolean
          latitude?: number | null
          longitude?: number | null
          name: string
          owner_name?: string | null
          payment_terms?: number
          phone?: string | null
          status?: string | null
          supervisor_id?: string | null
          survey_id?: string | null
          tax_number?: string | null
          type?: string | null
        }
        Update: {
          address?: string | null
          block_reason?: string | null
          branch?: string | null
          company_id?: string | null
          created_at?: string | null
          created_by?: string | null
          credit_days?: number
          credit_limit?: number
          customer_class?: string | null
          customer_code?: string | null
          customer_type?: never
          d365_account_no?: string | null
          id?: string
          is_active?: boolean | null
          is_blocked?: boolean
          latitude?: number | null
          longitude?: number | null
          name?: string
          owner_name?: string | null
          payment_terms?: number
          phone?: string | null
          status?: string | null
          supervisor_id?: string | null
          survey_id?: string | null
          tax_number?: string | null
          type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "customers_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customers_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "supervisors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customers_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "vw_daily_kpi_supervisor"
            referencedColumns: ["supervisor_id"]
          },
          {
            foreignKeyName: "customers_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "vw_rep_performance"
            referencedColumns: ["supervisor_id"]
          },
          {
            foreignKeyName: "customers_supervisor_id_fkey"
            columns: ["supervisor_id"]
            isOneToOne: false
            referencedRelation: "supervisors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customers_supervisor_id_fkey"
            columns: ["supervisor_id"]
            isOneToOne: false
            referencedRelation: "vw_daily_kpi_supervisor"
            referencedColumns: ["supervisor_id"]
          },
          {
            foreignKeyName: "customers_supervisor_id_fkey"
            columns: ["supervisor_id"]
            isOneToOne: false
            referencedRelation: "vw_rep_performance"
            referencedColumns: ["supervisor_id"]
          },
        ]
      }
      device_reset_logs: {
        Row: {
          actor_user_id: string | null
          company_id: string
          created_at: string
          id: string
          supervisor_id: string
        }
        ComputedFields: never
        Insert: {
          actor_user_id?: string | null
          company_id: string
          created_at?: string
          id?: string
          supervisor_id: string
        }
        Update: {
          actor_user_id?: string | null
          company_id?: string
          created_at?: string
          id?: string
          supervisor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "device_reset_logs_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "device_reset_logs_supervisor_id_fkey"
            columns: ["supervisor_id"]
            isOneToOne: false
            referencedRelation: "supervisors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "device_reset_logs_supervisor_id_fkey"
            columns: ["supervisor_id"]
            isOneToOne: false
            referencedRelation: "vw_daily_kpi_supervisor"
            referencedColumns: ["supervisor_id"]
          },
          {
            foreignKeyName: "device_reset_logs_supervisor_id_fkey"
            columns: ["supervisor_id"]
            isOneToOne: false
            referencedRelation: "vw_rep_performance"
            referencedColumns: ["supervisor_id"]
          },
        ]
      }
      discovered_customers: {
        Row: {
          address: string | null
          ai_analysis: Json | null
          ai_confidence: number | null
          business_type: string | null
          converted_customer_id: string | null
          created_at: string | null
          estimated_potential: string | null
          field_survey_id: string
          id: string
          location_lat: number | null
          location_lng: number | null
          notes: string | null
          owner_name: string | null
          phone: string | null
          shop_name: string
          status: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          ai_analysis?: Json | null
          ai_confidence?: number | null
          business_type?: string | null
          converted_customer_id?: string | null
          created_at?: string | null
          estimated_potential?: string | null
          field_survey_id: string
          id?: string
          location_lat?: number | null
          location_lng?: number | null
          notes?: string | null
          owner_name?: string | null
          phone?: string | null
          shop_name: string
          status?: string | null
          updated_at?: string | null
        }
        Update: {
          address?: string | null
          ai_analysis?: Json | null
          ai_confidence?: number | null
          business_type?: string | null
          converted_customer_id?: string | null
          created_at?: string | null
          estimated_potential?: string | null
          field_survey_id?: string
          id?: string
          location_lat?: number | null
          location_lng?: number | null
          notes?: string | null
          owner_name?: string | null
          phone?: string | null
          shop_name?: string
          status?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "discovered_customers_converted_customer_id_fkey"
            columns: ["converted_customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "discovered_customers_field_survey_id_fkey"
            columns: ["field_survey_id"]
            isOneToOne: false
            referencedRelation: "field_surveys"
            referencedColumns: ["id"]
          },
        ]
      }
      field_surveys: {
        Row: {
          address: string | null
          ai_analysis: Json | null
          ai_raw_result: Json | null
          area_name: string | null
          company_id: string | null
          created_at: string | null
          id: string
          latitude: number | null
          location_accuracy: number | null
          location_lat: number | null
          location_lng: number | null
          longitude: number | null
          notes: string | null
          photo_url: string | null
          status: string | null
          stores_found: number | null
          supervisor_id: string
          survey_date: string | null
          updated_at: string | null
          visit_id: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          ai_analysis?: Json | null
          ai_raw_result?: Json | null
          area_name?: string | null
          company_id?: string | null
          created_at?: string | null
          id?: string
          latitude?: number | null
          location_accuracy?: number | null
          location_lat?: number | null
          location_lng?: number | null
          longitude?: number | null
          notes?: string | null
          photo_url?: string | null
          status?: string | null
          stores_found?: number | null
          supervisor_id: string
          survey_date?: string | null
          updated_at?: string | null
          visit_id?: string | null
        }
        Update: {
          address?: string | null
          ai_analysis?: Json | null
          ai_raw_result?: Json | null
          area_name?: string | null
          company_id?: string | null
          created_at?: string | null
          id?: string
          latitude?: number | null
          location_accuracy?: number | null
          location_lat?: number | null
          location_lng?: number | null
          longitude?: number | null
          notes?: string | null
          photo_url?: string | null
          status?: string | null
          stores_found?: number | null
          supervisor_id?: string
          survey_date?: string | null
          updated_at?: string | null
          visit_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "field_surveys_supervisor_id_fkey"
            columns: ["supervisor_id"]
            isOneToOne: false
            referencedRelation: "supervisors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "field_surveys_supervisor_id_fkey"
            columns: ["supervisor_id"]
            isOneToOne: false
            referencedRelation: "vw_daily_kpi_supervisor"
            referencedColumns: ["supervisor_id"]
          },
          {
            foreignKeyName: "field_surveys_supervisor_id_fkey"
            columns: ["supervisor_id"]
            isOneToOne: false
            referencedRelation: "vw_rep_performance"
            referencedColumns: ["supervisor_id"]
          },
          {
            foreignKeyName: "field_surveys_visit_id_fkey"
            columns: ["visit_id"]
            isOneToOne: false
            referencedRelation: "visits"
            referencedColumns: ["id"]
          },
        ]
      }
      invoice_items: {
        Row: {
          batch_no: string | null
          company_id: string
          expiry_date: string | null
          id: string
          invoice_id: string
          is_free_item: boolean
          line_cost: number | null
          line_discount: number
          line_promo: number
          line_tax: number
          line_total: number | null
          product_id: string
          qty: number
          serial_no: number
          unit_price: number
          uom: string
        }
        ComputedFields: never
        Insert: {
          batch_no?: string | null
          company_id: string
          expiry_date?: string | null
          id?: string
          invoice_id: string
          is_free_item?: boolean
          line_cost?: number | null
          line_discount?: number
          line_promo?: number
          line_tax?: number
          line_total?: never
          product_id: string
          qty: number
          serial_no: number
          unit_price?: number
          uom?: string
        }
        Update: {
          batch_no?: string | null
          company_id?: string
          expiry_date?: string | null
          id?: string
          invoice_id?: string
          is_free_item?: boolean
          line_cost?: number | null
          line_discount?: number
          line_promo?: number
          line_tax?: number
          line_total?: never
          product_id?: string
          qty?: number
          serial_no?: number
          unit_price?: number
          uom?: string
        }
        Relationships: [
          {
            foreignKeyName: "invoice_items_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoice_items_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoice_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      invoices: {
        Row: {
          company_id: string
          created_at: string | null
          customer_id: string
          discount_total: number
          due_date: string
          id: string
          invoice_date: string
          invoice_no: string
          invoice_type: number
          items_total: number
          net_total: number | null
          notes: string | null
          order_id: string | null
          payment_terms: number
          promo_total: number
          route_id: string | null
          status: string
          supervisor_id: string
          tax_total: number
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string | null
          customer_id: string
          discount_total?: number
          due_date: string
          id?: string
          invoice_date: string
          invoice_no: string
          invoice_type?: number
          items_total?: number
          net_total?: never
          notes?: string | null
          order_id?: string | null
          payment_terms?: number
          promo_total?: number
          route_id?: string | null
          status?: string
          supervisor_id: string
          tax_total?: number
        }
        Update: {
          company_id?: string
          created_at?: string | null
          customer_id?: string
          discount_total?: number
          due_date?: string
          id?: string
          invoice_date?: string
          invoice_no?: string
          invoice_type?: number
          items_total?: number
          net_total?: never
          notes?: string | null
          order_id?: string | null
          payment_terms?: number
          promo_total?: number
          route_id?: string | null
          status?: string
          supervisor_id?: string
          tax_total?: number
        }
        Relationships: [
          {
            foreignKeyName: "invoices_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_route_id_fkey"
            columns: ["route_id"]
            isOneToOne: false
            referencedRelation: "routes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_supervisor_id_fkey"
            columns: ["supervisor_id"]
            isOneToOne: false
            referencedRelation: "supervisors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_supervisor_id_fkey"
            columns: ["supervisor_id"]
            isOneToOne: false
            referencedRelation: "vw_daily_kpi_supervisor"
            referencedColumns: ["supervisor_id"]
          },
          {
            foreignKeyName: "invoices_supervisor_id_fkey"
            columns: ["supervisor_id"]
            isOneToOne: false
            referencedRelation: "vw_rep_performance"
            referencedColumns: ["supervisor_id"]
          },
        ]
      }
      ledger_settlements: {
        Row: {
          company_id: string
          id: string
          is_closed: boolean
          settled_amount: number
          settled_at: string | null
          source_id: string
          source_type: number
          supervisor_id: string | null
          target_id: string
          target_type: number
        }
        ComputedFields: never
        Insert: {
          company_id: string
          id?: string
          is_closed?: boolean
          settled_amount: number
          settled_at?: string | null
          source_id: string
          source_type: number
          supervisor_id?: string | null
          target_id: string
          target_type: number
        }
        Update: {
          company_id?: string
          id?: string
          is_closed?: boolean
          settled_amount?: number
          settled_at?: string | null
          source_id?: string
          source_type?: number
          supervisor_id?: string | null
          target_id?: string
          target_type?: number
        }
        Relationships: [
          {
            foreignKeyName: "ledger_settlements_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ledger_settlements_supervisor_id_fkey"
            columns: ["supervisor_id"]
            isOneToOne: false
            referencedRelation: "supervisors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ledger_settlements_supervisor_id_fkey"
            columns: ["supervisor_id"]
            isOneToOne: false
            referencedRelation: "vw_daily_kpi_supervisor"
            referencedColumns: ["supervisor_id"]
          },
          {
            foreignKeyName: "ledger_settlements_supervisor_id_fkey"
            columns: ["supervisor_id"]
            isOneToOne: false
            referencedRelation: "vw_rep_performance"
            referencedColumns: ["supervisor_id"]
          },
        ]
      }
      license_codes: {
        Row: {
          code: string
          created_at: string
          currency: string
          duration_days: number
          id: string
          license_type: string
          max_users: number
          price_amount: number | null
          used_at: string | null
          used_by_company_id: string | null
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          currency?: string
          duration_days?: number
          id?: string
          license_type?: string
          max_users: number
          price_amount?: number | null
          used_at?: string | null
          used_by_company_id?: string | null
        }
        Update: {
          code?: string
          created_at?: string
          currency?: string
          duration_days?: number
          id?: string
          license_type?: string
          max_users?: number
          price_amount?: number | null
          used_at?: string | null
          used_by_company_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "license_codes_used_by_company_id_fkey"
            columns: ["used_by_company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      mdn_ai_attempts_v1: {
        Row: {
          company_id: string
          finished_at: string | null
          id: string
          lease_expires_at: string
          operation: string
          provider: string
          record_id: string
          record_supervisor_id: string
          started_at: string
          status: string
          supervisor_id: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          finished_at?: string | null
          id?: string
          lease_expires_at: string
          operation: string
          provider: string
          record_id: string
          record_supervisor_id: string
          started_at?: string
          status?: string
          supervisor_id: string
        }
        Update: {
          company_id?: string
          finished_at?: string | null
          id?: string
          lease_expires_at?: string
          operation?: string
          provider?: string
          record_id?: string
          record_supervisor_id?: string
          started_at?: string
          status?: string
          supervisor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mdn_ai_attempts_v1_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          action_url: string | null
          body_ar: string
          company_id: string | null
          created_at: string | null
          id: string
          is_read: boolean | null
          supervisor_id: string | null
          title_ar: string
          type: string | null
        }
        ComputedFields: never
        Insert: {
          action_url?: string | null
          body_ar: string
          company_id?: string | null
          created_at?: string | null
          id?: string
          is_read?: boolean | null
          supervisor_id?: string | null
          title_ar: string
          type?: string | null
        }
        Update: {
          action_url?: string | null
          body_ar?: string
          company_id?: string | null
          created_at?: string | null
          id?: string
          is_read?: boolean | null
          supervisor_id?: string | null
          title_ar?: string
          type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "notifications_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_supervisor_id_fkey"
            columns: ["supervisor_id"]
            isOneToOne: false
            referencedRelation: "supervisors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_supervisor_id_fkey"
            columns: ["supervisor_id"]
            isOneToOne: false
            referencedRelation: "vw_daily_kpi_supervisor"
            referencedColumns: ["supervisor_id"]
          },
          {
            foreignKeyName: "notifications_supervisor_id_fkey"
            columns: ["supervisor_id"]
            isOneToOne: false
            referencedRelation: "vw_rep_performance"
            referencedColumns: ["supervisor_id"]
          },
        ]
      }
      orders: {
        Row: {
          company_id: string | null
          created_at: string | null
          customer_id: string | null
          delivered_at: string | null
          id: string
          items: Json | null
          notes: string | null
          order_date: string | null
          product_id: string | null
          quantity: number | null
          status: string | null
          supervisor_id: string | null
          total_amount: number | null
          total_price: number | null
          unit_price: number | null
          visit_id: string | null
        }
        ComputedFields: never
        Insert: {
          company_id?: string | null
          created_at?: string | null
          customer_id?: string | null
          delivered_at?: string | null
          id?: string
          items?: Json | null
          notes?: string | null
          order_date?: string | null
          product_id?: string | null
          quantity?: number | null
          status?: string | null
          supervisor_id?: string | null
          total_amount?: number | null
          total_price?: number | null
          unit_price?: number | null
          visit_id?: string | null
        }
        Update: {
          company_id?: string | null
          created_at?: string | null
          customer_id?: string | null
          delivered_at?: string | null
          id?: string
          items?: Json | null
          notes?: string | null
          order_date?: string | null
          product_id?: string | null
          quantity?: number | null
          status?: string | null
          supervisor_id?: string | null
          total_amount?: number | null
          total_price?: number | null
          unit_price?: number | null
          visit_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "orders_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_supervisor_id_fkey"
            columns: ["supervisor_id"]
            isOneToOne: false
            referencedRelation: "supervisors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_supervisor_id_fkey"
            columns: ["supervisor_id"]
            isOneToOne: false
            referencedRelation: "vw_daily_kpi_supervisor"
            referencedColumns: ["supervisor_id"]
          },
          {
            foreignKeyName: "orders_supervisor_id_fkey"
            columns: ["supervisor_id"]
            isOneToOne: false
            referencedRelation: "vw_rep_performance"
            referencedColumns: ["supervisor_id"]
          },
          {
            foreignKeyName: "orders_visit_id_fkey"
            columns: ["visit_id"]
            isOneToOne: false
            referencedRelation: "visits"
            referencedColumns: ["id"]
          },
        ]
      }
      planograms: {
        Row: {
          category: string | null
          company_id: string | null
          created_at: string | null
          description: string | null
          id: string
          image_url: string | null
          is_active: boolean | null
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          company_id?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
        }
        Update: {
          category?: string | null
          company_id?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "planograms_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      price_list: {
        Row: {
          company_id: string | null
          created_at: string | null
          customer_type: string | null
          id: string
          is_active: boolean | null
          min_quantity: number | null
          product_id: string | null
          unit_price: number
          valid_from: string | null
          valid_to: string | null
        }
        ComputedFields: never
        Insert: {
          company_id?: string | null
          created_at?: string | null
          customer_type?: string | null
          id?: string
          is_active?: boolean | null
          min_quantity?: number | null
          product_id?: string | null
          unit_price: number
          valid_from?: string | null
          valid_to?: string | null
        }
        Update: {
          company_id?: string | null
          created_at?: string | null
          customer_type?: string | null
          id?: string
          is_active?: boolean | null
          min_quantity?: number | null
          product_id?: string | null
          unit_price?: number
          valid_from?: string | null
          valid_to?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "price_list_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "price_list_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      price_lists: {
        Row: {
          company_id: string
          created_at: string | null
          customer_type: string
          id: string
          product_id: string
          unit_price: number
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string | null
          customer_type?: string
          id?: string
          product_id: string
          unit_price?: number
        }
        Update: {
          company_id?: string
          created_at?: string | null
          customer_type?: string
          id?: string
          product_id?: string
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "price_lists_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "price_lists_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          barcode_1: string | null
          barcode_2: string | null
          carton_price: number | null
          category: string | null
          company_id: string | null
          cost_price: number | null
          created_at: string | null
          crt_per_plt: number | null
          id: string
          image_url: string | null
          is_active: boolean | null
          item_code: string | null
          list_price: number | null
          master_brand: string | null
          name: string
          price: number | null
          sku_code: string | null
          sub_brand: string | null
          unit: string | null
          units_per_carton: number | null
          units_per_crt: number | null
          uom_large: string | null
          uom_small: string | null
        }
        ComputedFields: never
        Insert: {
          barcode_1?: string | null
          barcode_2?: string | null
          carton_price?: number | null
          category?: string | null
          company_id?: string | null
          cost_price?: number | null
          created_at?: string | null
          crt_per_plt?: number | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          item_code?: string | null
          list_price?: number | null
          master_brand?: string | null
          name: string
          price?: number | null
          sku_code?: string | null
          sub_brand?: string | null
          unit?: string | null
          units_per_carton?: number | null
          units_per_crt?: number | null
          uom_large?: string | null
          uom_small?: string | null
        }
        Update: {
          barcode_1?: string | null
          barcode_2?: string | null
          carton_price?: number | null
          category?: string | null
          company_id?: string | null
          cost_price?: number | null
          created_at?: string | null
          crt_per_plt?: number | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          item_code?: string | null
          list_price?: number | null
          master_brand?: string | null
          name?: string
          price?: number | null
          sku_code?: string | null
          sub_brand?: string | null
          unit?: string | null
          units_per_carton?: number | null
          units_per_crt?: number | null
          uom_large?: string | null
          uom_small?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "products_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      push_subscriptions: {
        Row: {
          auth: string
          company_id: string
          created_at: string | null
          endpoint: string
          id: string
          p256dh: string
          supervisor_id: string
        }
        ComputedFields: never
        Insert: {
          auth: string
          company_id: string
          created_at?: string | null
          endpoint: string
          id?: string
          p256dh: string
          supervisor_id: string
        }
        Update: {
          auth?: string
          company_id?: string
          created_at?: string | null
          endpoint?: string
          id?: string
          p256dh?: string
          supervisor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "push_subscriptions_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "push_subscriptions_supervisor_id_fkey"
            columns: ["supervisor_id"]
            isOneToOne: false
            referencedRelation: "supervisors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "push_subscriptions_supervisor_id_fkey"
            columns: ["supervisor_id"]
            isOneToOne: false
            referencedRelation: "vw_daily_kpi_supervisor"
            referencedColumns: ["supervisor_id"]
          },
          {
            foreignKeyName: "push_subscriptions_supervisor_id_fkey"
            columns: ["supervisor_id"]
            isOneToOne: false
            referencedRelation: "vw_rep_performance"
            referencedColumns: ["supervisor_id"]
          },
        ]
      }
      regions: {
        Row: {
          company_id: string
          created_at: string
          id: string
          is_active: boolean
          name: string
          name_en: string | null
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
          name_en?: string | null
        }
        Update: {
          company_id?: string
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          name_en?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "regions_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      routes: {
        Row: {
          branch_id: string | null
          channel: string | null
          company_id: string
          created_at: string | null
          id: string
          is_active: boolean
          name_ar: string
          name_en: string | null
          planned_customers: number | null
          planned_visits: number | null
          route_code: string
        }
        ComputedFields: never
        Insert: {
          branch_id?: string | null
          channel?: string | null
          company_id: string
          created_at?: string | null
          id?: string
          is_active?: boolean
          name_ar: string
          name_en?: string | null
          planned_customers?: number | null
          planned_visits?: number | null
          route_code: string
        }
        Update: {
          branch_id?: string | null
          channel?: string | null
          company_id?: string
          created_at?: string | null
          id?: string
          is_active?: boolean
          name_ar?: string
          name_en?: string | null
          planned_customers?: number | null
          planned_visits?: number | null
          route_code?: string
        }
        Relationships: [
          {
            foreignKeyName: "routes_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "routes_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "vw_branch_performance"
            referencedColumns: ["branch_id"]
          },
          {
            foreignKeyName: "routes_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      seat_activation_logs: {
        Row: {
          company_id: string
          created_at: string
          id: string
          supervisor_id: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          id?: string
          supervisor_id: string
        }
        Update: {
          company_id?: string
          created_at?: string
          id?: string
          supervisor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "seat_activation_logs_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "seat_activation_logs_supervisor_id_fkey"
            columns: ["supervisor_id"]
            isOneToOne: false
            referencedRelation: "supervisors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "seat_activation_logs_supervisor_id_fkey"
            columns: ["supervisor_id"]
            isOneToOne: false
            referencedRelation: "vw_daily_kpi_supervisor"
            referencedColumns: ["supervisor_id"]
          },
          {
            foreignKeyName: "seat_activation_logs_supervisor_id_fkey"
            columns: ["supervisor_id"]
            isOneToOne: false
            referencedRelation: "vw_rep_performance"
            referencedColumns: ["supervisor_id"]
          },
        ]
      }
      shelf_audit: {
        Row: {
          ai_detailed_report: Json | null
          audit_score: number | null
          audit_summary_ar: string | null
          audited_at: string | null
          company_id: string | null
          created_at: string | null
          display_order: string | null
          id: string
          is_present: boolean | null
          photo_url: string | null
          product_id: string | null
          quantity: number | null
          status: string | null
          supervisor_id: string | null
          updated_at: string | null
          visit_id: string | null
        }
        ComputedFields: never
        Insert: {
          ai_detailed_report?: Json | null
          audit_score?: number | null
          audit_summary_ar?: string | null
          audited_at?: string | null
          company_id?: string | null
          created_at?: string | null
          display_order?: string | null
          id?: string
          is_present?: boolean | null
          photo_url?: string | null
          product_id?: string | null
          quantity?: number | null
          status?: string | null
          supervisor_id?: string | null
          updated_at?: string | null
          visit_id?: string | null
        }
        Update: {
          ai_detailed_report?: Json | null
          audit_score?: number | null
          audit_summary_ar?: string | null
          audited_at?: string | null
          company_id?: string | null
          created_at?: string | null
          display_order?: string | null
          id?: string
          is_present?: boolean | null
          photo_url?: string | null
          product_id?: string | null
          quantity?: number | null
          status?: string | null
          supervisor_id?: string | null
          updated_at?: string | null
          visit_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "shelf_audit_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shelf_audit_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shelf_audit_supervisor_id_fkey"
            columns: ["supervisor_id"]
            isOneToOne: false
            referencedRelation: "supervisors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shelf_audit_supervisor_id_fkey"
            columns: ["supervisor_id"]
            isOneToOne: false
            referencedRelation: "vw_daily_kpi_supervisor"
            referencedColumns: ["supervisor_id"]
          },
          {
            foreignKeyName: "shelf_audit_supervisor_id_fkey"
            columns: ["supervisor_id"]
            isOneToOne: false
            referencedRelation: "vw_rep_performance"
            referencedColumns: ["supervisor_id"]
          },
          {
            foreignKeyName: "shelf_audit_visit_id_fkey"
            columns: ["visit_id"]
            isOneToOne: false
            referencedRelation: "visits"
            referencedColumns: ["id"]
          },
        ]
      }
      supervisor_permissions: {
        Row: {
          company_id: string | null
          id: string
          is_enabled: boolean | null
          screen_key: string
          supervisor_id: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          company_id?: string | null
          id?: string
          is_enabled?: boolean | null
          screen_key: string
          supervisor_id?: string | null
          updated_at?: string | null
        }
        Update: {
          company_id?: string | null
          id?: string
          is_enabled?: boolean | null
          screen_key?: string
          supervisor_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "supervisor_permissions_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supervisor_permissions_supervisor_id_fkey"
            columns: ["supervisor_id"]
            isOneToOne: false
            referencedRelation: "supervisors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supervisor_permissions_supervisor_id_fkey"
            columns: ["supervisor_id"]
            isOneToOne: false
            referencedRelation: "vw_daily_kpi_supervisor"
            referencedColumns: ["supervisor_id"]
          },
          {
            foreignKeyName: "supervisor_permissions_supervisor_id_fkey"
            columns: ["supervisor_id"]
            isOneToOne: false
            referencedRelation: "vw_rep_performance"
            referencedColumns: ["supervisor_id"]
          },
        ]
      }
      supervisor_training_progress: {
        Row: {
          company_id: string
          completed_at: string | null
          created_at: string | null
          id: string
          is_completed: boolean | null
          last_watched_seconds: number | null
          lesson_id: string
          supervisor_id: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          company_id: string
          completed_at?: string | null
          created_at?: string | null
          id?: string
          is_completed?: boolean | null
          last_watched_seconds?: number | null
          lesson_id: string
          supervisor_id: string
          updated_at?: string | null
        }
        Update: {
          company_id?: string
          completed_at?: string | null
          created_at?: string | null
          id?: string
          is_completed?: boolean | null
          last_watched_seconds?: number | null
          lesson_id?: string
          supervisor_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "supervisor_training_progress_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supervisor_training_progress_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "training_lessons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supervisor_training_progress_supervisor_id_fkey"
            columns: ["supervisor_id"]
            isOneToOne: false
            referencedRelation: "supervisors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supervisor_training_progress_supervisor_id_fkey"
            columns: ["supervisor_id"]
            isOneToOne: false
            referencedRelation: "vw_daily_kpi_supervisor"
            referencedColumns: ["supervisor_id"]
          },
          {
            foreignKeyName: "supervisor_training_progress_supervisor_id_fkey"
            columns: ["supervisor_id"]
            isOneToOne: false
            referencedRelation: "vw_rep_performance"
            referencedColumns: ["supervisor_id"]
          },
        ]
      }
      supervisors: {
        Row: {
          branch: string | null
          branch_id: string | null
          company_id: string | null
          created_at: string | null
          device_id: string | null
          force_password_change: boolean
          full_name: string
          id: string
          is_active: boolean | null
          password_changed_at: string | null
          phone: string | null
          role: string | null
          supervisor_code: string | null
          updated_at: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          branch?: string | null
          branch_id?: string | null
          company_id?: string | null
          created_at?: string | null
          device_id?: string | null
          force_password_change?: boolean
          full_name: string
          id?: string
          is_active?: boolean | null
          password_changed_at?: string | null
          phone?: string | null
          role?: string | null
          supervisor_code?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          branch?: string | null
          branch_id?: string | null
          company_id?: string | null
          created_at?: string | null
          device_id?: string | null
          force_password_change?: boolean
          full_name?: string
          id?: string
          is_active?: boolean | null
          password_changed_at?: string | null
          phone?: string | null
          role?: string | null
          supervisor_code?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "supervisors_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supervisors_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "vw_branch_performance"
            referencedColumns: ["branch_id"]
          },
          {
            foreignKeyName: "supervisors_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      survey_photos: {
        Row: {
          ai_tags: Json | null
          field_survey_id: string
          id: string
          photo_type: string | null
          photo_url: string | null
          storage_path: string
          uploaded_at: string | null
        }
        ComputedFields: never
        Insert: {
          ai_tags?: Json | null
          field_survey_id: string
          id?: string
          photo_type?: string | null
          photo_url?: string | null
          storage_path: string
          uploaded_at?: string | null
        }
        Update: {
          ai_tags?: Json | null
          field_survey_id?: string
          id?: string
          photo_type?: string | null
          photo_url?: string | null
          storage_path?: string
          uploaded_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "survey_photos_field_survey_id_fkey"
            columns: ["field_survey_id"]
            isOneToOne: false
            referencedRelation: "field_surveys"
            referencedColumns: ["id"]
          },
        ]
      }
      survey_responses: {
        Row: {
          answers: NonNullable<Json>
          company_id: string | null
          id: string
          submitted_at: string | null
          supervisor_id: string | null
          survey_id: string | null
          visit_id: string | null
        }
        ComputedFields: never
        Insert: {
          answers?: NonNullable<Json>
          company_id?: string | null
          id?: string
          submitted_at?: string | null
          supervisor_id?: string | null
          survey_id?: string | null
          visit_id?: string | null
        }
        Update: {
          answers?: NonNullable<Json>
          company_id?: string | null
          id?: string
          submitted_at?: string | null
          supervisor_id?: string | null
          survey_id?: string | null
          visit_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "survey_responses_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "survey_responses_supervisor_id_fkey"
            columns: ["supervisor_id"]
            isOneToOne: false
            referencedRelation: "supervisors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "survey_responses_supervisor_id_fkey"
            columns: ["supervisor_id"]
            isOneToOne: false
            referencedRelation: "vw_daily_kpi_supervisor"
            referencedColumns: ["supervisor_id"]
          },
          {
            foreignKeyName: "survey_responses_supervisor_id_fkey"
            columns: ["supervisor_id"]
            isOneToOne: false
            referencedRelation: "vw_rep_performance"
            referencedColumns: ["supervisor_id"]
          },
          {
            foreignKeyName: "survey_responses_survey_id_fkey"
            columns: ["survey_id"]
            isOneToOne: false
            referencedRelation: "surveys"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "survey_responses_visit_id_fkey"
            columns: ["visit_id"]
            isOneToOne: false
            referencedRelation: "visits"
            referencedColumns: ["id"]
          },
        ]
      }
      surveys: {
        Row: {
          company_id: string | null
          created_at: string | null
          id: string
          is_active: boolean | null
          is_mandatory: boolean | null
          questions: NonNullable<Json>
          target_customer_type: string | null
          title: string
          valid_from: string | null
          valid_to: string | null
        }
        ComputedFields: never
        Insert: {
          company_id?: string | null
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          is_mandatory?: boolean | null
          questions?: NonNullable<Json>
          target_customer_type?: string | null
          title: string
          valid_from?: string | null
          valid_to?: string | null
        }
        Update: {
          company_id?: string | null
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          is_mandatory?: boolean | null
          questions?: NonNullable<Json>
          target_customer_type?: string | null
          title?: string
          valid_from?: string | null
          valid_to?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "surveys_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      targets: {
        Row: {
          actual_audits: number | null
          actual_orders: number | null
          actual_prospects: number
          actual_sales_amount: number
          actual_visits: number | null
          audit_target: number | null
          branch_id: string | null
          company_id: string | null
          created_at: string | null
          criteria: string | null
          id: string
          month: number | null
          orders_target: number | null
          prospects_target: number
          scope_type: string | null
          supervisor_id: string | null
          target_amount: number | null
          target_date: string
          target_sales_amount: number
          target_scope: string | null
          visits_target: number | null
          year: number | null
        }
        ComputedFields: never
        Insert: {
          actual_audits?: number | null
          actual_orders?: number | null
          actual_prospects?: number
          actual_sales_amount?: number
          actual_visits?: number | null
          audit_target?: number | null
          branch_id?: string | null
          company_id?: string | null
          created_at?: string | null
          criteria?: string | null
          id?: string
          month?: never
          orders_target?: number | null
          prospects_target?: number
          scope_type?: string | null
          supervisor_id?: string | null
          target_amount?: number | null
          target_date: string
          target_sales_amount?: number
          target_scope?: string | null
          visits_target?: number | null
          year?: never
        }
        Update: {
          actual_audits?: number | null
          actual_orders?: number | null
          actual_prospects?: number
          actual_sales_amount?: number
          actual_visits?: number | null
          audit_target?: number | null
          branch_id?: string | null
          company_id?: string | null
          created_at?: string | null
          criteria?: string | null
          id?: string
          month?: never
          orders_target?: number | null
          prospects_target?: number
          scope_type?: string | null
          supervisor_id?: string | null
          target_amount?: number | null
          target_date?: string
          target_sales_amount?: number
          target_scope?: string | null
          visits_target?: number | null
          year?: never
        }
        Relationships: [
          {
            foreignKeyName: "targets_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "targets_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "vw_branch_performance"
            referencedColumns: ["branch_id"]
          },
          {
            foreignKeyName: "targets_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "targets_supervisor_id_fkey"
            columns: ["supervisor_id"]
            isOneToOne: false
            referencedRelation: "supervisors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "targets_supervisor_id_fkey"
            columns: ["supervisor_id"]
            isOneToOne: false
            referencedRelation: "vw_daily_kpi_supervisor"
            referencedColumns: ["supervisor_id"]
          },
          {
            foreignKeyName: "targets_supervisor_id_fkey"
            columns: ["supervisor_id"]
            isOneToOne: false
            referencedRelation: "vw_rep_performance"
            referencedColumns: ["supervisor_id"]
          },
        ]
      }
      training_courses: {
        Row: {
          category: string | null
          company_id: string
          created_at: string | null
          description: string | null
          description_ar: string | null
          description_en: string | null
          display_order: number | null
          id: string
          is_published: boolean | null
          thumbnail_url: string | null
          title: string
          title_ar: string | null
          title_en: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          company_id: string
          created_at?: string | null
          description?: string | null
          description_ar?: string | null
          description_en?: string | null
          display_order?: number | null
          id?: string
          is_published?: boolean | null
          thumbnail_url?: string | null
          title: string
          title_ar?: string | null
          title_en?: string | null
          updated_at?: string | null
        }
        Update: {
          category?: string | null
          company_id?: string
          created_at?: string | null
          description?: string | null
          description_ar?: string | null
          description_en?: string | null
          display_order?: number | null
          id?: string
          is_published?: boolean | null
          thumbnail_url?: string | null
          title?: string
          title_ar?: string | null
          title_en?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "training_courses_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      training_lessons: {
        Row: {
          attachment_url: string | null
          company_id: string
          course_id: string
          created_at: string | null
          description: string | null
          description_ar: string | null
          description_en: string | null
          display_order: number | null
          duration_seconds: number | null
          id: string
          is_published: boolean | null
          title: string
          title_ar: string | null
          title_en: string | null
          video_url: string
        }
        ComputedFields: never
        Insert: {
          attachment_url?: string | null
          company_id: string
          course_id: string
          created_at?: string | null
          description?: string | null
          description_ar?: string | null
          description_en?: string | null
          display_order?: number | null
          duration_seconds?: number | null
          id?: string
          is_published?: boolean | null
          title: string
          title_ar?: string | null
          title_en?: string | null
          video_url: string
        }
        Update: {
          attachment_url?: string | null
          company_id?: string
          course_id?: string
          created_at?: string | null
          description?: string | null
          description_ar?: string | null
          description_en?: string | null
          display_order?: number | null
          duration_seconds?: number | null
          id?: string
          is_published?: boolean | null
          title?: string
          title_ar?: string | null
          title_en?: string | null
          video_url?: string
        }
        Relationships: [
          {
            foreignKeyName: "training_lessons_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_lessons_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "training_courses"
            referencedColumns: ["id"]
          },
        ]
      }
      visit_tasks: {
        Row: {
          company_id: string | null
          completed_at: string | null
          created_at: string | null
          id: string
          is_completed: boolean | null
          is_mandatory: boolean | null
          order_num: number | null
          task_type: string | null
          title_ar: string
          visit_id: string | null
        }
        ComputedFields: never
        Insert: {
          company_id?: string | null
          completed_at?: string | null
          created_at?: string | null
          id?: string
          is_completed?: boolean | null
          is_mandatory?: boolean | null
          order_num?: number | null
          task_type?: string | null
          title_ar: string
          visit_id?: string | null
        }
        Update: {
          company_id?: string | null
          completed_at?: string | null
          created_at?: string | null
          id?: string
          is_completed?: boolean | null
          is_mandatory?: boolean | null
          order_num?: number | null
          task_type?: string | null
          title_ar?: string
          visit_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "visit_tasks_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visit_tasks_visit_id_fkey"
            columns: ["visit_id"]
            isOneToOne: false
            referencedRelation: "visits"
            referencedColumns: ["id"]
          },
        ]
      }
      visits: {
        Row: {
          check_in_time: string | null
          check_out_time: string | null
          company_id: string | null
          created_at: string | null
          customer_id: string | null
          geo_distance: number | null
          id: string
          latitude: number | null
          longitude: number | null
          notes: string | null
          on_beat: boolean | null
          status: string | null
          supervisor_id: string | null
          visit_date: string | null
          visit_outcome: string | null
        }
        ComputedFields: never
        Insert: {
          check_in_time?: string | null
          check_out_time?: string | null
          company_id?: string | null
          created_at?: string | null
          customer_id?: string | null
          geo_distance?: number | null
          id?: string
          latitude?: number | null
          longitude?: number | null
          notes?: string | null
          on_beat?: boolean | null
          status?: string | null
          supervisor_id?: string | null
          visit_date?: string | null
          visit_outcome?: string | null
        }
        Update: {
          check_in_time?: string | null
          check_out_time?: string | null
          company_id?: string | null
          created_at?: string | null
          customer_id?: string | null
          geo_distance?: number | null
          id?: string
          latitude?: number | null
          longitude?: number | null
          notes?: string | null
          on_beat?: boolean | null
          status?: string | null
          supervisor_id?: string | null
          visit_date?: string | null
          visit_outcome?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "visits_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visits_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visits_supervisor_id_fkey"
            columns: ["supervisor_id"]
            isOneToOne: false
            referencedRelation: "supervisors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visits_supervisor_id_fkey"
            columns: ["supervisor_id"]
            isOneToOne: false
            referencedRelation: "vw_daily_kpi_supervisor"
            referencedColumns: ["supervisor_id"]
          },
          {
            foreignKeyName: "visits_supervisor_id_fkey"
            columns: ["supervisor_id"]
            isOneToOne: false
            referencedRelation: "vw_rep_performance"
            referencedColumns: ["supervisor_id"]
          },
        ]
      }
    }
    Views: {
      vw_asset_fleet_health: {
        Row: {
          active_count: number | null
          asset_type: string | null
          avg_resolution_hours: number | null
          branch: string | null
          company_id: string | null
          defective_count: number | null
          in_maintenance: number | null
          open_tickets: number | null
          total_assets: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "assets_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      vw_branch_performance: {
        Row: {
          branch_id: string | null
          branch_name: string | null
          company_id: string | null
          completed_visits: number | null
          oor_visits: number | null
          total_order_amount: number | null
          total_orders: number | null
          total_visits: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "branches_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      vw_competitor_heatmap: {
        Row: {
          appearance_rate_pct: number | null
          branch: string | null
          company_id: string | null
          competitor: string | null
          total_appearances: number | null
          unique_outlets: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "competitor_products_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      vw_customer_aging: {
        Row: {
          aging_bucket: string | null
          aging_days: number | null
          amount: number | null
          branch_name: string | null
          company_id: string | null
          credit_limit: number | null
          customer_class: string | null
          customer_id: string | null
          customer_name: string | null
          due_date: string | null
          id: string | null
          outstanding: number | null
          ref_id: string | null
          supervisor_code: string | null
          supervisor_id: string | null
          supervisor_name: string | null
          trans_type: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "customer_ledger_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customer_ledger_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customer_ledger_supervisor_id_fkey"
            columns: ["supervisor_id"]
            isOneToOne: false
            referencedRelation: "supervisors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customer_ledger_supervisor_id_fkey"
            columns: ["supervisor_id"]
            isOneToOne: false
            referencedRelation: "vw_daily_kpi_supervisor"
            referencedColumns: ["supervisor_id"]
          },
          {
            foreignKeyName: "customer_ledger_supervisor_id_fkey"
            columns: ["supervisor_id"]
            isOneToOne: false
            referencedRelation: "vw_rep_performance"
            referencedColumns: ["supervisor_id"]
          },
        ]
      }
      vw_daily_kpi_supervisor: {
        Row: {
          absent_visits: number | null
          avg_pss_score: number | null
          branch: string | null
          company_id: string | null
          dealt_visits: number | null
          full_name: string | null
          not_dealt_visits: number | null
          oor_visits: number | null
          strike_rate_pct: number | null
          supervisor_id: string | null
          total_visits: number | null
          visit_date: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "supervisors_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      vw_oor_analysis: {
        Row: {
          avg_oor_distance_m: number | null
          branch: string | null
          company_id: string | null
          oor_count: number | null
          oor_pct: number | null
          supervisor_name: string | null
          total_visits: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "supervisors_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      vw_perfect_store_index: {
        Row: {
          audits_with_competitors: number | null
          avg_pss_score: number | null
          avg_share_of_shelf_pct: number | null
          branch: string | null
          company_id: string | null
          supervisor_name: string | null
          total_audits: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "supervisors_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      vw_rep_performance: {
        Row: {
          actual_visits: number | null
          branch_name: string | null
          company_id: string | null
          coverage_pct: number | null
          drop_size: number | null
          full_name: string | null
          month: string | null
          net_sales: number | null
          planned_visits: number | null
          positive_visits: number | null
          strike_rate_pct: number | null
          supervisor_code: string | null
          supervisor_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "supervisors_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      admin_update_supervisor: {
        Args: {
          p_branch_id?: string
          p_clear_branch?: boolean
          p_full_name?: string
          p_is_active?: boolean
          p_phone?: string
          p_reset_device?: boolean
          p_role?: string
          p_supervisor_code?: string
          p_supervisor_id: string
        }
        Returns: string
      }
      confirm_collection_with_settlement: {
        Args: { p_collection_id: string }
        Returns: boolean
      }
      create_collection_with_ledger: {
        Args: {
          p_amount?: number
          p_cheque_bank?: string
          p_cheque_date?: string
          p_cheque_no?: string
          p_collection_date?: string
          p_collection_no: string
          p_customer_id?: string
          p_invoice_id?: string
          p_notes?: string
          p_payment_type?: number
          p_supervisor_id?: string
        }
        Returns: string
      }
      delete_supervisor_cascade: {
        Args: { p_supervisor_id: string }
        Returns: boolean
      }
      get_ar_ageing_summary: {
        Args: { p_branch_name?: string; p_supervisor_id?: string }
        Returns: {
          aging_bucket: string
          record_count: number
          total_outstanding: number
        }[]
      }
      get_my_branch_id: { Args: Record<PropertyKey, never>; Returns: string }
      get_my_company_id: { Args: Record<PropertyKey, never>; Returns: string }
      get_my_role: { Args: Record<PropertyKey, never>; Returns: string }
      get_my_supervisor_id: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      manager_set_order_status: {
        Args: { p_new_status: string; p_order_id: string }
        Returns: {
          company_id: string | null
          created_at: string | null
          customer_id: string | null
          delivered_at: string | null
          id: string
          items: Json | null
          notes: string | null
          order_date: string | null
          product_id: string | null
          quantity: number | null
          status: string | null
          supervisor_id: string | null
          total_amount: number | null
          total_price: number | null
          unit_price: number | null
          visit_id: string | null
        }
        SetofOptions: {
          from: "*"
          to: "orders"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      mdn_bind_device_v1: {
        Args: { p_device_id: string; p_supervisor_id: string }
        Returns: boolean
      }
      mdn_claim_ai_attempt_v1: {
        Args: {
          p_company_id: string
          p_max_company_day: number
          p_max_concurrent: number
          p_max_user_hour: number
          p_operation: string
          p_provider: string
          p_record_id: string
          p_supervisor_id: string
        }
        Returns: string
      }
      mdn_finish_ai_attempt_v1: {
        Args: {
          p_attempt_id: string
          p_company_id: string
          p_status: string
          p_supervisor_id: string
        }
        Returns: boolean
      }
      mdn_nearest_customers_v1: {
        Args: { p_lat: number; p_limit?: number; p_lng: number }
        Returns: {
          address: string
          company_id: string
          customer_code: string
          customer_type: string
          distance_km: number
          id: string
          is_active: boolean
          latitude: number
          longitude: number
          name: string
          supervisor_id: string
        }[]
      }
      mdn_save_visit_task_v1: {
        Args: {
          p_is_mandatory: boolean
          p_task_id: string
          p_task_type: string
          p_title_ar: string
          p_visit_id: string
        }
        Returns: string
      }
      mdn_visit_scope_v1: {
        Args: {
          p_company_id: string
          p_customer_id: string
          p_supervisor_id: string
        }
        Returns: boolean
      }
      redeem_license_code: { Args: { p_code: string }; Returns: Json }
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const

