import { FormEvent, useCallback, useEffect, useState } from 'react';
import {
  Archive,
  ArrowUpRight,
  Check,
  Inbox,
  Loader2,
  LogOut,
  Mail,
  Paperclip,
  Trash2,
  X,
} from 'lucide-react';
import type { Session } from '@supabase/supabase-js';
import { PROFILE } from '../data/portfolioData';
import {
  createAttachmentSignedUrl,
  deleteOwnerMessage,
  fetchCurrentProfile,
  fetchOwnerMessages,
  signInWithMagicLink,
  signOutSupabase,
  updateOwnerMessageStatus,
} from '../lib/portfolioApi';
import {
  isSupabaseConfigured,
  supabase,
  type ContactMessageRow,
  type MessageStatus,
  type ProfileRow,
} from '../lib/supabase';

interface OwnerInboxModalProps {
  open: boolean;
  session: Session | null;
  onClose: () => void;
}

type StatusFilter = 'all' | MessageStatus;

const FILTERS: { id: StatusFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'new', label: 'New' },
  { id: 'read', label: 'Read' },
  { id: 'archived', label: 'Archived' },
];

export function OwnerInboxModal({ open, session, onClose }: OwnerInboxModalProps) {
  const [profile, setProfile] = useState<ProfileRow | null>(null);
  const [messages, setMessages] = useState<ContactMessageRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<StatusFilter>('all');

  const [emailInput, setEmailInput] = useState(PROFILE.email);
  const [authSending, setAuthSending] = useState(false);
  const [authSent, setAuthSent] = useState(false);
  const [openingFileId, setOpeningFileId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadInbox = useCallback(async (userId: string) => {
    setLoading(true);
    setError('');
    try {
      const prof = await fetchCurrentProfile(userId);
      setProfile(prof);
      if (prof?.role === 'owner') {
        const res = await fetchOwnerMessages();
        if (res.error) setError(res.error);
        setMessages(res.messages);
      } else {
        setMessages([]);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!open) {
      setAuthSent(false);
      setError('');
      return;
    }
    if (!session?.user) {
      setProfile(null);
      setMessages([]);
      return;
    }
    void loadInbox(session.user.id);
  }, [open, session, loadInbox]);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  const handleMagicLink = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setAuthSending(true);
    try {
      const res = await signInWithMagicLink(emailInput);
      if (!res.ok) {
        setError(res.error || 'Could not send sign-in link.');
        return;
      }
      setAuthSent(true);
    } finally {
      setAuthSending(false);
    }
  };

  const handleStatusChange = async (id: string, nextStatus: MessageStatus) => {
    if (busyId === id) return;
    setError('');
    setBusyId(id);
    try {
      const res = await updateOwnerMessageStatus(id, nextStatus);
      if (!res.ok) {
        setError(res.error || 'Failed to update status.');
        return;
      }
      setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, status: nextStatus } : m)));
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (msg: ContactMessageRow) => {
    if (busyId === msg.id) return;
    setError('');
    setBusyId(msg.id);
    try {
      const res = await deleteOwnerMessage(msg);
      if (!res.ok) {
        setError(res.error || 'Failed to delete message.');
        return;
      }
      setMessages((prev) => prev.filter((m) => m.id !== msg.id));
    } finally {
      setBusyId(null);
    }
  };

  const handleOpenAttachment = async (msg: ContactMessageRow) => {
    if (!msg.attachment_path) return;
    setError('');
    setOpeningFileId(msg.id);
    try {
      const signed = await createAttachmentSignedUrl(msg.attachment_path);
      if (!signed || !/^https?:\/\//i.test(signed)) {
        setError('Could not generate a download link for this attachment.');
        return;
      }
      const a = document.createElement('a');
      a.href = signed;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } finally {
      setOpeningFileId(null);
    }
  };

  const filteredMessages =
    filter === 'all' ? messages : messages.filter((m) => m.status === filter);

  return (
    <div
      className="fixed inset-0 z-[88] flex items-center justify-center bg-black/50 p-3 backdrop-blur-md dark:bg-black/80 sm:p-6 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="owner-inbox-title"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-black/10 bg-[#F4ECE2] shadow-2xl dark:border-white/10 dark:bg-[#0F0B0B] animate-modal-rise"
      >
        <div className="flex shrink-0 items-center justify-between gap-4 border-b border-black/10 px-6 py-4 dark:border-white/10 sm:px-8">
          <div className="flex items-center gap-2.5">
            <Inbox className="h-4 w-4 text-[#B80088] dark:text-[#FF6B2B]" />
            <h2
              id="owner-inbox-title"
              className="text-base font-semibold tracking-tight text-[#0B0A0C] dark:text-[#F0EFEF]"
            >
              Owner Inbox
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {session && supabase && (
              <button
                type="button"
                onClick={() => void signOutSupabase()}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-black/15 px-3 py-1.5 text-xs font-medium text-black/70 transition-colors hover:border-[#E000A8] hover:text-[#B80088] dark:border-white/15 dark:text-white/70 dark:hover:border-[#F46E10] dark:hover:text-[#FF8547]"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign out</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close owner inbox"
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-black/15 text-[#0B0A0C] transition-colors hover:border-[#E000A8] hover:text-[#B80088] dark:border-white/15 dark:text-[#F0EFEF] dark:hover:border-[#F46E10] dark:hover:text-[#FF8547]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-7 sm:px-8">
          {!isSupabaseConfigured ? (
            <div className="space-y-3 py-6 text-center">
              <p className="font-serif italic text-2xl text-[#0B0A0C] dark:text-[#F0EFEF]">
                Connect Supabase to activate your inbox.
              </p>
              <p className="mx-auto max-w-md text-sm leading-relaxed text-black/60 dark:text-white/60">
                Add <code className="font-mono text-xs">VITE_SUPABASE_URL</code> and{' '}
                <code className="font-mono text-xs">VITE_SUPABASE_PUBLISHABLE_KEY</code> to your
                environment and run <code className="font-mono text-xs">supabase/schema.sql</code>{' '}
                in your Supabase SQL Editor.
              </p>
            </div>
          ) : !session ? (
            <div className="mx-auto max-w-md space-y-5 py-4">
              <div>
                <h3 className="font-serif italic text-3xl text-[#0B0A0C] dark:text-[#F0EFEF]">
                  Sign in with a magic link
                </h3>
                <p className="mt-2 text-sm text-black/60 dark:text-white/60">
                  Access to submitted contact messages is restricted to your verified owner account (
                  <span className="text-[#0B0A0C] dark:text-[#F0EFEF]">{PROFILE.email}</span>).
                </p>
              </div>

              {authSent ? (
                <div className="space-y-3">
                  <div className="rounded-xl border border-[#E000A8]/30 bg-[#E000A8]/8 p-4 text-sm text-[#0B0A0C] dark:border-[#F46E10]/35 dark:bg-[#F46E10]/10 dark:text-[#F0EFEF]">
                    Check your inbox for a one-time sign-in link sent to{' '}
                    <span className="font-medium">{emailInput}</span>.
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthSent(false);
                      setError('');
                    }}
                    className="cursor-pointer text-xs font-medium text-[#B80088] hover:underline dark:text-[#FF6B2B]"
                  >
                    Use a different email or resend
                  </button>
                </div>
              ) : (
                <form onSubmit={handleMagicLink} className="space-y-4">
                  <input
                    type="email"
                    required
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    placeholder={PROFILE.email}
                    className="w-full rounded-xl border border-black/12 bg-[#FFFBF6] px-4 py-3 text-sm text-[#0B0A0C] placeholder:text-black/52 focus:border-[#E000A8] focus:outline-none dark:border-white/12 dark:bg-[#1B1413] dark:text-[#F0EFEF] dark:placeholder:text-white/52 dark:focus:border-[#F46E10]"
                  />
                  {error && (
                    <p role="alert" className="text-xs font-medium text-[#B80088] dark:text-[#FF6B2B]">
                      {error}
                    </p>
                  )}
                  <button
                    type="submit"
                    disabled={authSending}
                    className="liquid-cta inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold disabled:opacity-65"
                  >
                    {authSending ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Sending link…</span>
                      </>
                    ) : (
                      <>
                        <Mail className="h-4 w-4" />
                        <span>Send sign-in link</span>
                      </>
                    )}
                  </button>
                </form>
              )}
            </div>
          ) : loading ? (
            <div className="flex items-center justify-center py-16 text-sm text-black/55 dark:text-white/55">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Loading messages…
            </div>
          ) : profile?.role !== 'owner' ? (
            <div className="space-y-2 py-10 text-center">
              <p className="font-serif italic text-2xl text-[#0B0A0C] dark:text-[#F0EFEF]">
                Owner access only
              </p>
              <p className="text-sm text-black/60 dark:text-white/60">
                Signed in as <span className="font-medium">{session.user.email}</span>. Your saved
                project bookmarks still sync automatically to your account.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  {FILTERS.map((tab) => {
                    const active = filter === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setFilter(tab.id)}
                        className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                          active
                            ? 'border-[#E000A8] bg-[#E000A8] text-white dark:border-[#F46E10] dark:bg-[#E0240A] dark:text-white'
                            : 'border-black/12 bg-transparent text-black/65 hover:border-black/30 dark:border-white/12 dark:text-white/65 dark:hover:border-white/30'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
                <span className="font-mono text-xs tabular-nums text-black/50 dark:text-white/50">
                  {filteredMessages.length} message{filteredMessages.length === 1 ? '' : 's'}
                </span>
              </div>

              {error && (
                <p role="alert" className="text-xs font-medium text-[#B80088] dark:text-[#FF6B2B]">
                  {error}
                </p>
              )}

              {filteredMessages.length === 0 ? (
                <p className="py-12 text-center text-sm text-black/50 dark:text-white/50">
                  No messages in this view yet.
                </p>
              ) : (
                <ul className="space-y-4">
                  {filteredMessages.map((msg) => (
                    <li
                      key={msg.id}
                      className="rounded-xl border border-black/10 bg-[#FFFBF6] p-5 dark:border-white/10 dark:bg-[#1B1413]"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="font-semibold text-[#0B0A0C] dark:text-[#F0EFEF]">
                            {msg.sender_name}{' '}
                            <span className="font-mono text-xs font-normal text-black/50 dark:text-white/50">
                              · {msg.scope}
                            </span>
                          </p>
                          <a
                            href={`mailto:${msg.sender_email}?subject=${encodeURIComponent(
                              `Re: ${msg.scope}`
                            )}`}
                            className="mt-0.5 inline-flex items-center gap-1 text-xs text-[#B80088] hover:underline dark:text-[#FF6B2B]"
                          >
                            <span>{msg.sender_email}</span>
                            <ArrowUpRight className="h-3 w-3" />
                          </a>
                        </div>
                        <span className="font-mono text-[11px] uppercase tracking-wide text-black/60 dark:text-white/60">
                          {new Date(msg.created_at).toLocaleDateString()} · {msg.status}
                        </span>
                      </div>

                      <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-black/75 dark:text-white/80">
                        {msg.message}
                      </p>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-black/8 pt-3 dark:border-white/8">
                        <div className="flex flex-wrap items-center gap-2">
                          {msg.attachment_path && (
                            <button
                              type="button"
                              onClick={() => void handleOpenAttachment(msg)}
                              disabled={openingFileId === msg.id}
                              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-black/12 px-3 py-1 text-xs font-medium text-black/70 transition-colors hover:border-[#E000A8] hover:text-[#B80088] dark:border-white/12 dark:text-white/70 dark:hover:border-[#F46E10] dark:hover:text-[#FF8547]"
                            >
                              <Paperclip className="h-3 w-3" />
                              <span>{msg.attachment_name || 'Attachment'}</span>
                            </button>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          {msg.status !== 'read' && (
                            <button
                              type="button"
                              disabled={busyId === msg.id}
                              onClick={() => void handleStatusChange(msg.id, 'read')}
                              title="Mark as read"
                              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-black/12 px-2.5 py-1 text-xs text-black/70 hover:border-[#E000A8] hover:text-[#B80088] disabled:opacity-50 dark:border-white/12 dark:text-white/70 dark:hover:border-[#F46E10] dark:hover:text-[#FF8547]"
                            >
                              <Check className="h-3 w-3" />
                              <span>Read</span>
                            </button>
                          )}
                          {msg.status !== 'archived' && (
                            <button
                              type="button"
                              disabled={busyId === msg.id}
                              onClick={() => void handleStatusChange(msg.id, 'archived')}
                              title="Archive"
                              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-black/12 px-2.5 py-1 text-xs text-black/70 hover:border-black/35 disabled:opacity-50 dark:border-white/12 dark:text-white/70 dark:hover:border-white/35"
                            >
                              <Archive className="h-3 w-3" />
                              <span>Archive</span>
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={busyId === msg.id}
                            onClick={() => void handleDelete(msg)}
                            title="Delete"
                            aria-label="Delete message"
                            className="inline-flex cursor-pointer items-center rounded-full border border-black/12 p-1.5 text-black/50 hover:border-red-500/50 hover:text-red-500 disabled:opacity-50 dark:border-white/12 dark:text-white/50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
