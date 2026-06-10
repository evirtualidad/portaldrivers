export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      audit_logs: {
        Row: {
          action: string;
          created_at: string;
          entity_id: string | null;
          entity_type: string;
          id: string;
          metadata: Json;
          updated_at: string;
          user_id: string | null;
        };
        Insert: {
          action: string;
          created_at?: string;
          entity_id?: string | null;
          entity_type: string;
          id?: string;
          metadata?: Json;
          updated_at?: string;
          user_id?: string | null;
        };
        Update: {
          action?: string;
          created_at?: string;
          entity_id?: string | null;
          entity_type?: string;
          id?: string;
          metadata?: Json;
          updated_at?: string;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "audit_logs_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      candidate_documents: {
        Row: {
          candidate_id: string;
          created_at: string;
          document_type: string;
          file_url: string;
          id: string;
          rejection_reason: string | null;
          reviewed_at: string | null;
          reviewed_by: string | null;
          status: Database["public"]["Enums"]["document_status"];
          updated_at: string;
        };
        Insert: {
          candidate_id: string;
          created_at?: string;
          document_type: string;
          file_url: string;
          id?: string;
          rejection_reason?: string | null;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          status?: Database["public"]["Enums"]["document_status"];
          updated_at?: string;
        };
        Update: {
          candidate_id?: string;
          created_at?: string;
          document_type?: string;
          file_url?: string;
          id?: string;
          rejection_reason?: string | null;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          status?: Database["public"]["Enums"]["document_status"];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "candidate_documents_candidate_id_fkey";
            columns: ["candidate_id"];
            isOneToOne: false;
            referencedRelation: "candidates";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "candidate_documents_reviewed_by_fkey";
            columns: ["reviewed_by"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      candidate_comments: {
        Row: {
          author_id: string;
          candidate_id: string;
          comment: string;
          created_at: string;
          id: string;
          updated_at: string;
        };
        Insert: {
          author_id: string;
          candidate_id: string;
          comment: string;
          created_at?: string;
          id?: string;
          updated_at?: string;
        };
        Update: {
          author_id?: string;
          candidate_id?: string;
          comment?: string;
          created_at?: string;
          id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "candidate_comments_author_id_fkey";
            columns: ["author_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "candidate_comments_candidate_id_fkey";
            columns: ["candidate_id"];
            isOneToOne: false;
            referencedRelation: "candidates";
            referencedColumns: ["id"];
          },
        ];
      };
      candidate_status_history: {
        Row: {
          candidate_id: string;
          changed_by: string | null;
          comment: string | null;
          created_at: string;
          id: string;
          new_status: Database["public"]["Enums"]["candidate_status"];
          previous_status: Database["public"]["Enums"]["candidate_status"] | null;
          updated_at: string;
        };
        Insert: {
          candidate_id: string;
          changed_by?: string | null;
          comment?: string | null;
          created_at?: string;
          id?: string;
          new_status: Database["public"]["Enums"]["candidate_status"];
          previous_status?: Database["public"]["Enums"]["candidate_status"] | null;
          updated_at?: string;
        };
        Update: {
          candidate_id?: string;
          changed_by?: string | null;
          comment?: string | null;
          created_at?: string;
          id?: string;
          new_status?: Database["public"]["Enums"]["candidate_status"];
          previous_status?: Database["public"]["Enums"]["candidate_status"] | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "candidate_status_history_candidate_id_fkey";
            columns: ["candidate_id"];
            isOneToOne: false;
            referencedRelation: "candidates";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "candidate_status_history_changed_by_fkey";
            columns: ["changed_by"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      candidate_email_notifications: {
        Row: {
          attempts: number;
          available_at: string;
          candidate_id: string;
          claimed_at: string | null;
          created_at: string;
          event_key: string;
          id: string;
          last_error: string | null;
          notification_type: Database["public"]["Enums"]["candidate_notification_type"];
          payload: Json;
          provider_message_id: string | null;
          recipient_email: string;
          sent_at: string | null;
          status: Database["public"]["Enums"]["email_notification_status"];
          subject: string;
          updated_at: string;
        };
        Insert: {
          attempts?: number;
          available_at?: string;
          candidate_id: string;
          claimed_at?: string | null;
          created_at?: string;
          event_key: string;
          id?: string;
          last_error?: string | null;
          notification_type: Database["public"]["Enums"]["candidate_notification_type"];
          payload?: Json;
          provider_message_id?: string | null;
          recipient_email: string;
          sent_at?: string | null;
          status?: Database["public"]["Enums"]["email_notification_status"];
          subject: string;
          updated_at?: string;
        };
        Update: {
          attempts?: number;
          available_at?: string;
          candidate_id?: string;
          claimed_at?: string | null;
          created_at?: string;
          event_key?: string;
          id?: string;
          last_error?: string | null;
          notification_type?: Database["public"]["Enums"]["candidate_notification_type"];
          payload?: Json;
          provider_message_id?: string | null;
          recipient_email?: string;
          sent_at?: string | null;
          status?: Database["public"]["Enums"]["email_notification_status"];
          subject?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "candidate_email_notifications_candidate_id_fkey";
            columns: ["candidate_id"];
            isOneToOne: false;
            referencedRelation: "candidates";
            referencedColumns: ["id"];
          },
        ];
      };
      candidates: {
        Row: {
          can_change_fleet: boolean;
          city_id: string;
          created_at: string;
          current_status: Database["public"]["Enums"]["candidate_status"];
          dni: string;
          email: string | null;
          fleet_id: string;
          full_name: string;
          id: string;
          license_number: string;
          phone: string;
          previous_fleet_exit_date: string | null;
          previous_fleet_id: string | null;
          updated_at: string;
          user_id: string;
          vehicle_plate: string;
          vehicle_type: string;
        };
        Insert: {
          can_change_fleet?: boolean;
          city_id: string;
          created_at?: string;
          current_status?: Database["public"]["Enums"]["candidate_status"];
          dni: string;
          email?: string | null;
          fleet_id: string;
          full_name: string;
          id?: string;
          license_number: string;
          phone: string;
          previous_fleet_exit_date?: string | null;
          previous_fleet_id?: string | null;
          updated_at?: string;
          user_id: string;
          vehicle_plate: string;
          vehicle_type: string;
        };
        Update: {
          can_change_fleet?: boolean;
          city_id?: string;
          created_at?: string;
          current_status?: Database["public"]["Enums"]["candidate_status"];
          dni?: string;
          email?: string | null;
          fleet_id?: string;
          full_name?: string;
          id?: string;
          license_number?: string;
          phone?: string;
          previous_fleet_exit_date?: string | null;
          previous_fleet_id?: string | null;
          updated_at?: string;
          user_id?: string;
          vehicle_plate?: string;
          vehicle_type?: string;
        };
        Relationships: [
          {
            foreignKeyName: "candidates_city_id_fkey";
            columns: ["city_id"];
            isOneToOne: false;
            referencedRelation: "cities";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "candidates_fleet_id_fkey";
            columns: ["fleet_id"];
            isOneToOne: false;
            referencedRelation: "fleets";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "candidates_previous_fleet_id_fkey";
            columns: ["previous_fleet_id"];
            isOneToOne: false;
            referencedRelation: "fleets";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "candidates_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: true;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      cities: {
        Row: {
          created_at: string;
          id: string;
          name: string;
          status: Database["public"]["Enums"]["record_status"];
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          name: string;
          status?: Database["public"]["Enums"]["record_status"];
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          name?: string;
          status?: Database["public"]["Enums"]["record_status"];
          updated_at?: string;
        };
        Relationships: [];
      };
      fleets: {
        Row: {
          city_id: string;
          created_at: string;
          id: string;
          name: string;
          status: Database["public"]["Enums"]["record_status"];
          supervisor_id: string | null;
          updated_at: string;
        };
        Insert: {
          city_id: string;
          created_at?: string;
          id?: string;
          name: string;
          status?: Database["public"]["Enums"]["record_status"];
          supervisor_id?: string | null;
          updated_at?: string;
        };
        Update: {
          city_id?: string;
          created_at?: string;
          id?: string;
          name?: string;
          status?: Database["public"]["Enums"]["record_status"];
          supervisor_id?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "fleets_city_id_fkey";
            columns: ["city_id"];
            isOneToOne: false;
            referencedRelation: "cities";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "fleets_supervisor_id_fkey";
            columns: ["supervisor_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      fleet_cities: {
        Row: {
          city_id: string;
          created_at: string;
          fleet_id: string;
        };
        Insert: {
          city_id: string;
          created_at?: string;
          fleet_id: string;
        };
        Update: {
          city_id?: string;
          created_at?: string;
          fleet_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "fleet_cities_city_id_fkey";
            columns: ["city_id"];
            isOneToOne: false;
            referencedRelation: "cities";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "fleet_cities_fleet_id_fkey";
            columns: ["fleet_id"];
            isOneToOne: false;
            referencedRelation: "fleets";
            referencedColumns: ["id"];
          },
        ];
      };
      internal_requests: {
        Row: {
          admin_response: string | null;
          candidate_id: string;
          created_at: string;
          current_status: Database["public"]["Enums"]["internal_request_status"];
          description: string;
          id: string;
          request_type: Database["public"]["Enums"]["internal_request_type"];
          requested_by: string;
          resolved_at: string | null;
          resolved_by: string | null;
          target_city_id: string | null;
          target_fleet_id: string | null;
          updated_at: string;
        };
        Insert: {
          admin_response?: string | null;
          candidate_id: string;
          created_at?: string;
          current_status?: Database["public"]["Enums"]["internal_request_status"];
          description: string;
          id?: string;
          request_type: Database["public"]["Enums"]["internal_request_type"];
          requested_by: string;
          resolved_at?: string | null;
          resolved_by?: string | null;
          target_city_id?: string | null;
          target_fleet_id?: string | null;
          updated_at?: string;
        };
        Update: {
          admin_response?: string | null;
          candidate_id?: string;
          created_at?: string;
          current_status?: Database["public"]["Enums"]["internal_request_status"];
          description?: string;
          id?: string;
          request_type?: Database["public"]["Enums"]["internal_request_type"];
          requested_by?: string;
          resolved_at?: string | null;
          resolved_by?: string | null;
          target_city_id?: string | null;
          target_fleet_id?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "internal_requests_candidate_id_fkey";
            columns: ["candidate_id"];
            isOneToOne: false;
            referencedRelation: "candidates";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "internal_requests_requested_by_fkey";
            columns: ["requested_by"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "internal_requests_resolved_by_fkey";
            columns: ["resolved_by"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      users: {
        Row: {
          created_at: string;
          email: string;
          full_name: string;
          id: string;
          phone: string | null;
          role: Database["public"]["Enums"]["user_role"];
          status: Database["public"]["Enums"]["user_status"];
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          email: string;
          full_name: string;
          id: string;
          phone?: string | null;
          role?: Database["public"]["Enums"]["user_role"];
          status?: Database["public"]["Enums"]["user_status"];
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          email?: string;
          full_name?: string;
          id?: string;
          phone?: string | null;
          role?: Database["public"]["Enums"]["user_role"];
          status?: Database["public"]["Enums"]["user_status"];
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      add_candidate_comment: {
        Args: { target_candidate_id: string; target_comment: string };
        Returns: string;
      };
      admin_create_city: {
        Args: {
          target_actor_id: string;
          target_name: string;
          target_status: Database["public"]["Enums"]["record_status"];
        };
        Returns: string;
      };
      admin_create_fleet: {
        Args: {
          target_actor_id: string;
          target_city_ids: string[];
          target_name: string;
          target_status: Database["public"]["Enums"]["record_status"];
          target_supervisor_id: string | null;
        };
        Returns: string;
      };
      admin_delete_city: {
        Args: { target_actor_id: string; target_city_id: string };
        Returns: undefined;
      };
      admin_delete_fleet: {
        Args: { target_actor_id: string; target_fleet_id: string };
        Returns: undefined;
      };
      admin_update_city: {
        Args: {
          target_actor_id: string;
          target_city_id: string;
          target_name: string;
          target_status: Database["public"]["Enums"]["record_status"];
        };
        Returns: undefined;
      };
      admin_update_fleet: {
        Args: {
          target_actor_id: string;
          target_city_ids: string[];
          target_fleet_id: string;
          target_name: string;
          target_status: Database["public"]["Enums"]["record_status"];
          target_supervisor_id: string | null;
        };
        Returns: undefined;
      };
      can_access_candidate: {
        Args: { target_candidate_id: string };
        Returns: boolean;
      };
      current_user_role: {
        Args: Record<PropertyKey, never>;
        Returns: Database["public"]["Enums"]["user_role"];
      };
      claim_candidate_email_notifications: {
        Args: { batch_size?: number };
        Returns: Database["public"]["Tables"]["candidate_email_notifications"]["Row"][];
      };
      is_admin: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
      resolve_internal_request: {
        Args: {
          resolution_response?: string | null;
          resolution_status: Database["public"]["Enums"]["internal_request_status"];
          target_request_id: string;
        };
        Returns: undefined;
      };
      replace_fleet_cities: {
        Args: {
          target_city_ids: string[];
          target_fleet_id: string;
        };
        Returns: undefined;
      };
      is_candidate_fleet_change_eligible: {
        Args: { target_candidate_id: string };
        Returns: boolean;
      };
      record_candidate_document_upload: {
        Args: {
          target_document_type: string;
          target_file_url: string;
          target_user_id: string;
        };
        Returns: Json;
      };
      register_candidate_profile: {
        Args: {
          target_city_id: string;
          target_dni: string;
          target_email: string;
          target_fleet_id: string;
          target_full_name: string;
          target_license_number: string;
          target_phone: string;
          target_user_id: string;
          target_vehicle_plate: string;
          target_vehicle_type: string;
        };
        Returns: string;
      };
      review_candidate_document: {
        Args: {
          review_comment?: string | null;
          review_status: Database["public"]["Enums"]["document_status"];
          target_document_id: string;
        };
        Returns: undefined;
      };
      update_fleet_configuration: {
        Args: {
          target_city_ids: string[];
          target_fleet_id: string;
          target_name: string;
          target_status: Database["public"]["Enums"]["record_status"];
          target_supervisor_id: string | null;
        };
        Returns: undefined;
      };
      update_candidate_profile: {
        Args: {
          target_dni: string;
          target_full_name: string;
          target_license_number: string;
          target_phone: string;
          target_user_id: string;
          target_vehicle_plate: string;
          target_vehicle_type: string;
        };
        Returns: boolean;
      };
      submit_internal_request: {
        Args: {
          request_description: string;
          requested_city_id?: string | null;
          requested_fleet_id?: string | null;
          target_candidate_id: string;
          target_request_type: Database["public"]["Enums"]["internal_request_type"];
        };
        Returns: string;
      };
      transition_candidate_status: {
        Args: {
          decision_comment: string | null;
          target_candidate_id: string;
          target_status: Database["public"]["Enums"]["candidate_status"];
        };
        Returns: undefined;
      };
      supervises_fleet: {
        Args: { target_fleet_id: string };
        Returns: boolean;
      };
    };
    Enums: {
      candidate_notification_type:
        | "status_changed"
        | "document_observation"
        | "document_resubmitted";
      candidate_status:
        | "nuevo"
        | "perfil_incompleto"
        | "documentos_enviados"
        | "en_revision"
        | "observado"
        | "aprobado"
        | "rechazado"
        | "bloqueado"
        | "activado";
      document_status: "pending" | "approved" | "rejected";
      email_notification_status: "pending" | "processing" | "sent" | "failed";
      internal_request_status:
        | "pending"
        | "in_review"
        | "approved"
        | "rejected"
        | "cancelled";
      internal_request_type:
        | "city_change"
        | "fleet_change"
        | "unblock"
        | "special_review";
      record_status: "active" | "inactive";
      user_role: "CANDIDATE" | "FLEET_SUPERVISOR" | "ADMIN";
      user_status: "pending" | "active" | "inactive" | "blocked";
    };
    CompositeTypes: Record<string, never>;
  };
};

type PublicSchema = Database["public"];

export type Tables<
  TableName extends keyof PublicSchema["Tables"],
> = PublicSchema["Tables"][TableName]["Row"];

export type TablesInsert<
  TableName extends keyof PublicSchema["Tables"],
> = PublicSchema["Tables"][TableName]["Insert"];

export type TablesUpdate<
  TableName extends keyof PublicSchema["Tables"],
> = PublicSchema["Tables"][TableName]["Update"];

export type Enums<
  EnumName extends keyof PublicSchema["Enums"],
> = PublicSchema["Enums"][EnumName];
