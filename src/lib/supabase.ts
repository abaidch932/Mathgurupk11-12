import {createClient, type SupabaseClient} from '@supabase/supabase-js';
import type {SiteSettings} from '../types/database';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? '';
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ?? '';

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
      },
    })
  : null;

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  id: 1,
  site_name: 'Math Guru PK',
  logo_url: null,
  logo_path: null,
  hero_title: 'Master Class 9 & 10 Mathematics with Clarity',
  hero_subtitle:
    'Complete Punjab Board (PCTB New Syllabus) exercise-wise PDF solutions, step-by-step questions, and video lectures.',
  syllabus_note: 'Updated for Punjab Curriculum & Textbook Board (PCTB) New Syllabus.',
  youtube_url: 'https://www.youtube.com/@Mathgurupk9',
  whatsapp_url: 'https://whatsapp.com/channel/0029VbDJqOe2kNFjlrSMfP2x',
  facebook_url: 'https://www.facebook.com/mathwithguru01',
  privacy_policy:
    'Math Guru PK respects your privacy.\n\n1. Information We Collect\nWe do not require student registration or collect personal information to browse classes, chapters, exercises, PDFs, or video solutions.\n\n2. Cookies & Embedded Media\nVideo solutions are embedded from YouTube (youtube-nocookie.com) and external social links point to our official YouTube, WhatsApp, and Facebook channels. Those third-party platforms operate under their own privacy policies.\n\n3. Contact\nFor questions regarding this Privacy Policy, please reach out through our official Math Guru PK channels.',
  disclaimer:
    'Educational Purpose Only\n\nAll PDF notes, exercise solutions, and video lectures published on Math Guru PK are prepared purely for educational support for Class 9 and Class 10 students following the Punjab Curriculum & Textbook Board (PCTB) syllabus.\n\nWhile every effort is made to ensure accuracy in every step and formula, Math Guru PK does not guarantee error-free content and advises students to verify critical board exam preparations alongside official PCTB textbooks and classroom teachers.',
};
