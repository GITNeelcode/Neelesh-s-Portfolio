import { PROJECTS, type ProjectItem } from '../data/portfolioData';
import {
  isSupabaseConfigured,
  supabase,
  type ContactMessageRow,
  type MessageStatus,
  type ProfileRow,
  type ProjectRow,
} from './supabase';

export const ALLOWED_SCOPES = [
  'Hackathon Team',
  'Project Collab',
  'Open Source',
  'Just Say Hi',
] as const;

export const ALLOWED_ATTACHMENT_TYPES = [
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
] as const;

export const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024; // 5 MB

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function sanitizeFilename(name: string): string {
  const cleaned = name
    .trim()
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .replace(/\.{2,}/g, '.')
    .slice(0, 80);
  return cleaned || 'attachment';
}

function isSafeHttpUrl(url: string | null | undefined): string | undefined {
  if (!url) return undefined;
  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return undefined;
  } catch {
    return undefined;
  }
}

function mapProjectRow(row: ProjectRow): ProjectItem {
  return {
    id: row.id,
    index: row.index_label,
    title: row.title,
    subtitle: row.subtitle,
    status: row.status,
    year: row.year,
    category: row.category,
    context: row.context,
    artworkVariant: row.artwork_variant,
    imageAlt: row.image_alt,
    liveUrl: isSafeHttpUrl(row.live_url),
    summary: row.summary,
    explored: row.explored,
    approach: row.approach,
    takeaways: row.takeaways,
    focusAreas: Array.isArray(row.focus_areas) ? row.focus_areas : [],
    tools: Array.isArray(row.tools) ? row.tools : [],
    highlights: Array.isArray(row.highlights) ? row.highlights : [],
  };
}

export async function fetchPublishedProjects(): Promise<ProjectItem[]> {
  if (!supabase) return PROJECTS;

  try {
    const { data, error } = await supabase
      .from('projects')
      .select(
        'id, index_label, title, subtitle, status, year, category, context, artwork_variant, image_alt, live_url, summary, explored, approach, takeaways, focus_areas, tools, highlights, sort_order, is_published'
      )
      .eq('is_published', true)
      .order('sort_order', { ascending: true });

    if (error || !data || data.length === 0) {
      return PROJECTS;
    }

    return (data as ProjectRow[]).map(mapProjectRow);
  } catch {
    return PROJECTS;
  }
}

export interface ContactSubmissionInput {
  name: string;
  email: string;
  scope: string;
  message: string;
  attachment?: File | null;
}

export interface ContactSubmissionResult {
  ok: boolean;
  mode: 'supabase' | 'local';
  error?: string;
}

export async function submitContactMessage(
  input: ContactSubmissionInput
): Promise<ContactSubmissionResult> {
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  const scope = input.scope.trim();
  const message = input.message.trim();

  if (!name || name.length > 100) {
    return {
      ok: false,
      mode: isSupabaseConfigured ? 'supabase' : 'local',
      error: 'Please enter your name (under 100 characters).',
    };
  }
  if (!email || email.length > 254 || !EMAIL_REGEX.test(email)) {
    return {
      ok: false,
      mode: isSupabaseConfigured ? 'supabase' : 'local',
      error: 'Please enter a valid email address.',
    };
  }
  if (!(ALLOWED_SCOPES as readonly string[]).includes(scope)) {
    return {
      ok: false,
      mode: isSupabaseConfigured ? 'supabase' : 'local',
      error: 'Please choose a valid project focus.',
    };
  }
  if (message.length < 12 || message.length > 2500) {
    return {
      ok: false,
      mode: isSupabaseConfigured ? 'supabase' : 'local',
      error: 'Please write between 12 and 2,500 characters.',
    };
  }

  if (input.attachment) {
    if (input.attachment.size > MAX_ATTACHMENT_BYTES) {
      return {
        ok: false,
        mode: isSupabaseConfigured ? 'supabase' : 'local',
        error: 'Attachment must be 5 MB or smaller.',
      };
    }
    if (!(ALLOWED_ATTACHMENT_TYPES as readonly string[]).includes(input.attachment.type)) {
      return {
        ok: false,
        mode: isSupabaseConfigured ? 'supabase' : 'local',
        error: 'Only PDF, PNG, JPG, or WEBP attachments are supported.',
      };
    }
  }

  // Graceful local fallback while Supabase env vars are not yet connected
  if (!supabase) {
    return { ok: true, mode: 'local' };
  }

  try {
    let attachmentPath: string | null = null;
    let attachmentName: string | null = null;

    if (input.attachment) {
      const safeName = sanitizeFilename(input.attachment.name);
      const uniqueKey =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      const objectPath = `submissions/${uniqueKey}-${safeName}`;

      const { error: uploadError } = await supabase.storage
        .from('contact-attachments')
        .upload(objectPath, input.attachment, {
          contentType: input.attachment.type,
          upsert: false,
        });

      if (uploadError) {
        return {
          ok: false,
          mode: 'supabase',
          error: 'Could not upload the attachment. Please try again without the file or retry in a moment.',
        };
      }

      attachmentPath = objectPath;
      attachmentName = safeName;
    }

    const { error: insertError } = await supabase.from('contact_messages').insert({
      sender_name: name,
      sender_email: email,
      scope,
      message,
      attachment_path: attachmentPath,
      attachment_name: attachmentName,
      status: 'new',
    });

    if (insertError) {
      return {
        ok: false,
        mode: 'supabase',
        error: 'Unable to send right now. Please check your connection or use the email link directly.',
      };
    }

    return { ok: true, mode: 'supabase' };
  } catch {
    return {
      ok: false,
      mode: 'supabase',
      error: 'Unable to send right now. Please try again shortly.',
    };
  }
}

export async function signInWithMagicLink(
  email: string
): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) {
    return { ok: false, error: 'Supabase credentials are not configured yet.' };
  }
  const normalized = email.trim().toLowerCase();
  if (!EMAIL_REGEX.test(normalized)) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }

  const { error } = await supabase.auth.signInWithOtp({
    email: normalized,
    options: {
      emailRedirectTo: window.location.origin,
    },
  });

  if (error) {
    return { ok: false, error: error.message };
  }
  return { ok: true };
}

export async function signOutSupabase(): Promise<void> {
  if (!supabase) return;
  await supabase.auth.signOut();
}

export async function fetchCurrentProfile(userId: string): Promise<ProfileRow | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('profiles')
    .select('id, email, full_name, role')
    .eq('id', userId)
    .maybeSingle();

  if (error || !data) return null;
  return data as ProfileRow;
}

export async function fetchOwnerMessages(): Promise<{
  messages: ContactMessageRow[];
  error?: string;
}> {
  if (!supabase) {
    return { messages: [], error: 'Supabase credentials are not configured yet.' };
  }
  const { data, error } = await supabase
    .from('contact_messages')
    .select(
      'id, sender_name, sender_email, scope, message, attachment_path, attachment_name, status, created_at'
    )
    .order('created_at', { ascending: false })
    .limit(100);

  if (error) {
    return { messages: [], error: 'Unable to load messages. Confirm your account has owner access.' };
  }
  return { messages: (data ?? []) as ContactMessageRow[] };
}

export async function updateOwnerMessageStatus(
  id: string,
  status: MessageStatus
): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: 'Supabase is not configured.' };
  const { error } = await supabase.from('contact_messages').update({ status }).eq('id', id);
  if (error) return { ok: false, error: 'Could not update message status.' };
  return { ok: true };
}

export async function deleteOwnerMessage(
  msg: ContactMessageRow
): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: 'Supabase is not configured.' };
  const { error } = await supabase.from('contact_messages').delete().eq('id', msg.id);
  if (error) return { ok: false, error: 'Could not delete message.' };
  if (msg.attachment_path) {
    await supabase.storage.from('contact-attachments').remove([msg.attachment_path]);
  }
  return { ok: true };
}

export async function createAttachmentSignedUrl(path: string): Promise<string | null> {
  if (
    !supabase ||
    !path.startsWith('submissions/') ||
    path.includes('..') ||
    path.includes('\\') ||
    path.includes('\0')
  ) {
    return null;
  }
  const { data, error } = await supabase.storage
    .from('contact-attachments')
    .createSignedUrl(path, 60);
  if (error || !data?.signedUrl) return null;
  return isSafeHttpUrl(data.signedUrl) ?? null;
}

export async function fetchUserBookmarks(userId: string): Promise<string[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('project_bookmarks')
    .select('project_id')
    .eq('user_id', userId);
  if (error || !data) return [];
  return data.map((row: { project_id: string }) => row.project_id);
}

export async function setProjectBookmark(
  userId: string,
  projectId: string,
  shouldSave: boolean
): Promise<boolean> {
  if (!supabase) return false;
  if (shouldSave) {
    const { error } = await supabase
      .from('project_bookmarks')
      .upsert(
        { user_id: userId, project_id: projectId },
        { onConflict: 'user_id,project_id', ignoreDuplicates: true }
      );
    return !error;
  }
  const { error } = await supabase
    .from('project_bookmarks')
    .delete()
    .eq('user_id', userId)
    .eq('project_id', projectId);
  return !error;
}
