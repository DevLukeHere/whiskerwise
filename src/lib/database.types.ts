// Database types for the WhiskerWise schema.
//
// Hand-authored to match supabase/migrations. Once the migrations are applied,
// regenerate from the live DB (the source of truth) with: `npm run gen:types`.
// Text columns with CHECK constraints type as `string` (matching the generator).

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: { id: string; display_name: string; avatar_url: string | null; created_at: string };
        Insert: {
          id: string;
          display_name: string;
          avatar_url?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          display_name?: string;
          avatar_url?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      groups: {
        Row: { id: string; name: string; created_by: string; created_at: string };
        Insert: { id?: string; name: string; created_by: string; created_at?: string };
        Update: { id?: string; name?: string; created_by?: string; created_at?: string };
        Relationships: [];
      };
      group_members: {
        Row: { group_id: string; user_id: string; role: string; joined_at: string };
        Insert: { group_id: string; user_id: string; role?: string; joined_at?: string };
        Update: { group_id?: string; user_id?: string; role?: string; joined_at?: string };
        Relationships: [];
      };
      group_invites: {
        Row: {
          id: string;
          group_id: string;
          token: string;
          created_by: string;
          expires_at: string | null;
          max_uses: number | null;
          uses: number;
          is_active: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          group_id: string;
          token?: string;
          created_by: string;
          expires_at?: string | null;
          max_uses?: number | null;
          uses?: number;
          is_active?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          group_id?: string;
          token?: string;
          created_by?: string;
          expires_at?: string | null;
          max_uses?: number | null;
          uses?: number;
          is_active?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      expenses: {
        Row: {
          id: string;
          group_id: string;
          payer_id: string;
          amount_cents: number;
          currency: string;
          description: string | null;
          split_type: string;
          recurring_expense_id: string | null;
          incurred_on: string;
          created_by: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          group_id: string;
          payer_id: string;
          amount_cents: number;
          currency?: string;
          description?: string | null;
          split_type?: string;
          recurring_expense_id?: string | null;
          incurred_on?: string;
          created_by: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          group_id?: string;
          payer_id?: string;
          amount_cents?: number;
          currency?: string;
          description?: string | null;
          split_type?: string;
          recurring_expense_id?: string | null;
          incurred_on?: string;
          created_by?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      expense_splits: {
        Row: { expense_id: string; user_id: string; owed_cents: number };
        Insert: { expense_id: string; user_id: string; owed_cents: number };
        Update: { expense_id?: string; user_id?: string; owed_cents?: number };
        Relationships: [];
      };
      recurring_expenses: {
        Row: {
          id: string;
          group_id: string;
          payer_id: string;
          amount_cents: number;
          currency: string;
          description: string | null;
          split_type: string;
          frequency: string;
          interval_count: number;
          start_date: string;
          next_occurrence_date: string;
          end_date: string | null;
          is_active: boolean;
          created_by: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          group_id: string;
          payer_id: string;
          amount_cents: number;
          currency?: string;
          description?: string | null;
          split_type?: string;
          frequency: string;
          interval_count?: number;
          start_date: string;
          next_occurrence_date: string;
          end_date?: string | null;
          is_active?: boolean;
          created_by: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          group_id?: string;
          payer_id?: string;
          amount_cents?: number;
          currency?: string;
          description?: string | null;
          split_type?: string;
          frequency?: string;
          interval_count?: number;
          start_date?: string;
          next_occurrence_date?: string;
          end_date?: string | null;
          is_active?: boolean;
          created_by?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      recurring_expense_splits: {
        Row: { recurring_expense_id: string; user_id: string; owed_cents: number | null };
        Insert: { recurring_expense_id: string; user_id: string; owed_cents?: number | null };
        Update: { recurring_expense_id?: string; user_id?: string; owed_cents?: number | null };
        Relationships: [];
      };
      settlements: {
        Row: {
          id: string;
          group_id: string;
          from_user: string;
          to_user: string;
          amount_cents: number;
          note: string | null;
          settled_at: string;
          created_by: string;
        };
        Insert: {
          id?: string;
          group_id: string;
          from_user: string;
          to_user: string;
          amount_cents: number;
          note?: string | null;
          settled_at?: string;
          created_by: string;
        };
        Update: {
          id?: string;
          group_id?: string;
          from_user?: string;
          to_user?: string;
          amount_cents?: number;
          note?: string | null;
          settled_at?: string;
          created_by?: string;
        };
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: {
      generate_due_recurring: { Args: Record<PropertyKey, never>; Returns: number };
      is_group_member: { Args: { gid: string; uid: string }; Returns: boolean };
      is_group_owner: { Args: { gid: string; uid: string }; Returns: boolean };
      join_group_with_token: { Args: { p_token: string }; Returns: string };
    };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};
