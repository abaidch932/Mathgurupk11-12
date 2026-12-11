import {createClient, type SupabaseClient} from '@supabase/supabase-js';
import type {SiteSettings} from '../types/database';

function cleanEnvValue(raw: string | undefined): string {
  if (!raw) return '';
  return raw.trim().replace(/^['"]+|['"]+$/g, '').trim();
}

function parseSupabaseConfig(): {
  url: string;
  anonKey: string;
  error: string | null;
} {
  const rawUrl = cleanEnvValue(import.meta.env.VITE_SUPABASE_URL as string | undefined);
  const anonKey = cleanEnvValue(import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined);

  if (!rawUrl && !anonKey) {
    return {url: '', anonKey: '', error: null};
  }
  if (!rawUrl || !anonKey) {
    return {
      url: '',
      anonKey: '',
      error: 'Both VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are required.',
    };
  }

  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return {
        url: '',
        anonKey: '',
        error: 'VITE_SUPABASE_URL must start with https:// (example: https://your-project.supabase.co).',
      };
    }

    const host = parsed.hostname.toLowerCase();
    if (host === 'supabase.com' || host.endsWith('.supabase.com')) {
      return {
        url: '',
        anonKey: '',
        error:
          'VITE_SUPABASE_URL points to the Supabase Dashboard instead of your Project API URL. Copy the Project URL (https://<project-ref>.supabase.co) from Project Settings > Data API.',
      };
    }

    // Always strip trailing slashes or extra paths so @supabase/supabase-js never sends //rest/v1 or invalid paths
    return {url: parsed.origin, anonKey, error: null};
  } catch {
    return {
      url: '',
      anonKey: '',
      error:
        'VITE_SUPABASE_URL is not a valid URL. Expected format: https://<project-ref>.supabase.co',
    };
  }
}

const parsedConfig = parseSupabaseConfig();

export const supabaseConfigError = parsedConfig.error;
export const isSupabaseConfigured = Boolean(parsedConfig.url && parsedConfig.anonKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(parsedConfig.url, parsedConfig.anonKey, {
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
