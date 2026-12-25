import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export type MessageStatus = 'new' | 'read' | 'archived';

export interface ProjectRow {
  id: string;
  index_label: string;
  title: string;
  subtitle: string;
  status: string;
  year: string;
  category: 'Hackathon' | 'Web & Systems';
  context: string;
  artwork_variant: 'auction' | 'portfolio' | 'metrology';
  image_alt: string;
  live_url: string | null;
  summary: string;
  explored: string;
  approach: string;
  takeaways: string;
  focus_areas: string[];
  tools: string[];
  highlights: { label: string; value: string }[];
  sort_order: number;
  is_published: boolean;
}

export interface ContactMessageRow {
  id: string;
  sender_name: string;
  sender_email: string;
  scope: string;
  message: string;
  attachment_path: string | null;
  attachment_name: string | null;
  status: MessageStatus;
  created_at: string;
}

export interface ProfileRow {
  id: string;
  email: string;
  full_name: string | null;
  role: 'visitor' | 'owner';
}

const rawUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? '';
const rawPublishableKey =
  (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined)?.trim() ||
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ||
  '';

function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function isSecretSupabaseKey(key: string): boolean {
  if (!key) return false;
  if (key.startsWith('sb_secret_')) return true;
  const parts = key.split('.');
  if (parts.length === 3) {
    try {
      const normalized = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
      const payload = JSON.parse(atob(padded)) as { role?: unknown };
      if (payload.role === 'service_role') return true;
    } catch {
      // Ignore malformed non-JWT keys
    }
  }
  return false;
}

const isSafeBrowserKey =
  rawPublishableKey.length > 0 &&
  !rawPublishableKey.includes('MY_') &&
  !isSecretSupabaseKey(rawPublishableKey);

export const isSupabaseConfigured = isValidHttpUrl(rawUrl) && isSafeBrowserKey;

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(rawUrl, rawPublishableKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;
