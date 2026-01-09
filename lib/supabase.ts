import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder-anon-key';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true,
    flowType: 'pkce',
    storage: typeof window !== 'undefined' ? window.localStorage : undefined,
  },
});

export { supabaseUrl };

export type Database = {
  public: {
    Tables: {
      users: {
        Row: {
          id: string;
          full_name: string;
          email: string;
          phone: string | null;
          city: string;
          profile_image_url: string | null;
          preferred_language: 'en' | 'ar';
          is_admin: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['users']['Row'], 'created_at' | 'updated_at'>;
        Update: Partial<Database['public']['Tables']['users']['Insert']>;
      };
      listings: {
        Row: {
          id: string;
          user_id: string;
          offered_category: string;
          offered_title: string;
          offered_description: string;
          offered_photos: string[];
          offered_location: string;
          offered_value: number | null;
          desired_category: string;
          desired_description: string;
          desired_value: number | null;
          is_active: boolean;
          expires_at: string;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['listings']['Row'], 'id' | 'created_at' | 'updated_at' | 'expires_at'> & {
          id?: string;
          expires_at?: string;
        };
        Update: Partial<Database['public']['Tables']['listings']['Insert']>;
      };
      matches: {
        Row: {
          id: string;
          user1_id: string;
          user2_id: string;
          listing1_id: string;
          listing2_id: string;
          matched_at: string;
        };
      };
      messages: {
        Row: {
          id: string;
          match_id: string;
          sender_id: string;
          content: string | null;
          image_url: string | null;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['messages']['Row'], 'id' | 'created_at'>;
      };
      netbadel_requests: {
        Row: {
          id: string;
          from_user_id: string;
          to_user_id: string;
          from_listing_id: string;
          to_listing_id: string;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['netbadel_requests']['Row'], 'id' | 'created_at'>;
      };
      notifications: {
        Row: {
          id: string;
          user_id: string;
          type: 'netbadel_request' | 'match' | 'message';
          title: string;
          message: string;
          link_url: string | null;
          is_read: boolean;
          created_at: string;
        };
        Update: {
          is_read?: boolean;
        };
      };
    };
  };
};
