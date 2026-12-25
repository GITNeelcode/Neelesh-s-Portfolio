import { ChangeEvent, FormEvent, useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Check, Loader2, Paperclip, X } from 'lucide-react';
import { PROFILE } from '../data/portfolioData';
import {
  ALLOWED_ATTACHMENT_TYPES,
  ALLOWED_SCOPES,
  MAX_ATTACHMENT_BYTES,
  submitContactMessage,
} from '../lib/portfolioApi';

interface ContactDrawerProps {
  open: boolean;
  initialSubject?: string;
  onClose: () => void;
}

const STORAGE_KEY = 'portfolio_contact_draft_v1';

interface DraftData {
  name: string;
  email: string;
  scope: string;
  message: string;
}

function readInitialDraft(): DraftData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<DraftData>;
      return {
        name: typeof parsed.name === 'string' ? parsed.name : '',
        email: typeof parsed.email === 'string' ? parsed.email : '',
        scope:
          parsed.scope && (ALLOWED_SCOPES as readonly string[]).includes(parsed.scope)
            ? parsed.scope
            : 'Project Collab',
        message: typeof parsed.message === 'string' ? parsed.message : '',
      };
    }
  } catch {
    // Ignore storage access errors
  }
  return { name: '', email: '', scope: 'Project Collab', message: '' };
}

export function ContactDrawer({ open, initialSubject = '', onClose }: ContactDrawerProps) {
  const [name, setName] = useState(() => readInitialDraft().name);
  const [email, setEmail] = useState(() => readInitialDraft().email);
  const [scope, setScope] = useState(() => readInitialDraft().scope);
  const [message, setMessage] = useState(() => readInitialDraft().message);
  const [attachment, setAttachment] = useState<File | null>(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitMode, setSubmitMode] = useState<'supabase' | 'local'>('local');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open && initialSubject) {
      setSubmitted(false);
      setMessage((prev) =>
        prev.includes(initialSubject)
          ? prev
          : `Hi Neelesh, I loved your work on ${initialSubject} and would like to discuss a similar collaboration.`
      );
    }
  }, [open, initialSubject]);

  useEffect(() => {
    if (submitted) return;
    try {
      const draft: DraftData = { name, email, scope, message };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
    } catch {
      // Ignore storage errors
    }
  }, [name, email, scope, message, submitted]);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    if (!file) {
      setAttachment(null);
      return;
    }
    if (file.size > MAX_ATTACHMENT_BYTES) {
      setError('Attachment must be 5 MB or smaller.');
      e.target.value = '';
      return;
    }
    if (!(ALLOWED_ATTACHMENT_TYPES as readonly string[]).includes(file.type)) {
      setError('Only PDF, PNG, JPG, or WEBP files are supported.');
      e.target.value = '';
      return;
    }
    setError('');
    setAttachment(file);
  };

  const clearAttachment = () => {
    setAttachment(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    setError('');
    setSubmitting(true);

    try {
      const result = await submitContactMessage({
        name,
        email,
        scope,
        message,
        attachment,
      });

      if (!result.ok) {
        setError(result.error || 'Could not send your message. Please try again.');
        return;
      }

      setSubmitMode(result.mode);
      setSubmitted(true);
      clearAttachment();
      try {
        window.localStorage.removeItem(STORAGE_KEY);
      } catch {
        // Ignore storage errors
      }
    } finally {
      setSubmitting(false);
    }
  };

  const mailtoHref = `mailto:${PROFILE.email}?subject=${encodeURIComponent(
    `${scope} inquiry from ${name || 'Website Visitor'}`
  )}&body=${encodeURIComponent(message)}`;

  return (
    <div
      className="fixed inset-0 z-[85] flex justify-end bg-black/45 backdrop-blur-sm dark:bg-black/75 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="contact-drawer-title"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-lg flex-col border-l border-black/10 bg-[#F4ECE2] shadow-2xl dark:border-white/10 dark:bg-[#0F0B0B] animate-drawer-slide"
      >
        <div className="flex items-center justify-between border-b border-black/10 px-6 py-5 dark:border-white/10 sm:px-8">
          <h2
            id="contact-drawer-title"
            className="text-lg font-semibold tracking-tight text-[#0B0A0C] dark:text-[#F0EFEF]"
          >
            Say hello
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close contact drawer"
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-black/15 text-[#0B0A0C] transition-colors hover:border-[#E000A8] hover:text-[#B80088] dark:border-white/15 dark:text-[#F0EFEF] dark:hover:border-[#F46E10] dark:hover:text-[#FF8547]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-8 sm:px-8">
          {submitted ? (
            <div className="flex h-full flex-col justify-center space-y-6">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#E000A8] text-white dark:bg-[#E0240A] dark:text-white">
                <Check className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-serif italic text-3xl text-[#0B0A0C] dark:text-[#F0EFEF]">
                  {submitMode === 'supabase'
                    ? `Message received, ${name.trim().split(/\s+/)[0] || 'there'}.`
                    : `Draft ready, ${name.trim().split(/\s+/)[0] || 'there'}.`}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-black/60 dark:text-white/60">
                  {submitMode === 'supabase' ? (
                    <>
                      Thanks for reaching out — your note is safely stored in Neelesh’s inbox. You
                      can also send a copy directly via email to{' '}
                      <span className="text-[#0B0A0C] dark:text-[#F0EFEF]">{PROFILE.email}</span>.
                    </>
                  ) : (
                    <>
                      Your message is ready to send. Open your email client below to reach{' '}
                      <span className="text-[#0B0A0C] dark:text-[#F0EFEF]">{PROFILE.email}</span>{' '}
                      directly.
                    </>
                  )}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <a
                  href={mailtoHref}
                  className="liquid-cta inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold whitespace-nowrap"
                >
                  <span>Open in email app</span>
                  <ArrowUpRight className="h-4 w-4" />
                </a>
                <button
                  type="button"
                  onClick={() => {
                    setSubmitted(false);
                    setName('');
                    setEmail('');
                    setMessage('');
                    clearAttachment();
                  }}
                  className="cursor-pointer rounded-full border border-black/15 px-5 py-2.5 text-sm font-medium text-[#0B0A0C] transition-colors hover:border-black/35 dark:border-white/15 dark:text-[#F0EFEF] dark:hover:border-white/35 whitespace-nowrap"
                >
                  Send another
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6" noValidate>
              <p className="text-sm leading-relaxed text-black/65 dark:text-white/65">
                Whether it’s a hackathon idea, a project collaboration, feedback on something I’m
                building, or just talking about AI and code — I’d love to hear from you.
              </p>

              <div className="space-y-2">
                <label className="block font-mono text-[11px] uppercase tracking-wide text-black/55 dark:text-white/55">
                  Project focus
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {ALLOWED_SCOPES.map((item) => {
                    const active = scope === item;
                    return (
                      <button
                        key={item}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setScope(item)}
                        className={`cursor-pointer rounded-full border px-3.5 py-2.5 text-left text-xs font-medium transition-colors whitespace-nowrap ${
                          active
                            ? 'border-[#E000A8] bg-[#E000A8] text-white dark:border-[#F46E10] dark:bg-[#E0240A] dark:text-white'
                            : 'border-black/12 bg-[#ECE2D6] text-black/75 hover:border-black/30 dark:border-white/12 dark:bg-[#1B1413] dark:text-white/75 dark:hover:border-white/30'
                        }`}
                      >
                        {item}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="contact-name"
                  className="block font-mono text-[11px] uppercase tracking-wide text-black/55 dark:text-white/55"
                >
                  Your name
                </label>
                <input
                  id="contact-name"
                  type="text"
                  maxLength={100}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex Rivera"
                  className="w-full rounded-xl border border-black/12 bg-[#FFFBF6] px-4 py-3 text-sm text-[#0B0A0C] placeholder:text-black/52 transition-colors focus:border-[#E000A8] focus:outline-none dark:border-white/12 dark:bg-[#1B1413] dark:text-[#F0EFEF] dark:placeholder:text-white/52 dark:focus:border-[#F46E10]"
                />
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="contact-email"
                  className="block font-mono text-[11px] uppercase tracking-wide text-black/55 dark:text-white/55"
                >
                  Email address
                </label>
                <input
                  id="contact-email"
                  type="email"
                  maxLength={254}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="alex@studio.com"
                  className="w-full rounded-xl border border-black/12 bg-[#FFFBF6] px-4 py-3 text-sm text-[#0B0A0C] placeholder:text-black/52 transition-colors focus:border-[#E000A8] focus:outline-none dark:border-white/12 dark:bg-[#1B1413] dark:text-[#F0EFEF] dark:placeholder:text-white/52 dark:focus:border-[#F46E10]"
                />
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="contact-message"
                  className="block font-mono text-[11px] uppercase tracking-wide text-black/55 dark:text-white/55"
                >
                  Project details
                </label>
                <textarea
                  id="contact-message"
                  rows={5}
                  maxLength={2500}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Share goals, target launch window, or links..."
                  className="w-full resize-none rounded-xl border border-black/12 bg-[#FFFBF6] px-4 py-3 text-sm leading-relaxed text-[#0B0A0C] placeholder:text-black/52 transition-colors focus:border-[#E000A8] focus:outline-none dark:border-white/12 dark:bg-[#1B1413] dark:text-[#F0EFEF] dark:placeholder:text-white/52 dark:focus:border-[#F46E10]"
                />
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="contact-attachment"
                  className="block font-mono text-[11px] uppercase tracking-wide text-black/55 dark:text-white/55"
                >
                  Optional brief / image (PDF, PNG, JPG, WEBP · max 5 MB)
                </label>
                <input
                  ref={fileInputRef}
                  id="contact-attachment"
                  type="file"
                  accept="application/pdf,image/png,image/jpeg,image/webp"
                  onChange={handleFileChange}
                  className="sr-only"
                />
                {attachment ? (
                  <div className="flex items-center justify-between gap-3 rounded-xl border border-black/12 bg-[#FFFBF6] px-4 py-2.5 text-xs text-[#0B0A0C] dark:border-white/12 dark:bg-[#1B1413] dark:text-[#F0EFEF]">
                    <span className="flex min-w-0 items-center gap-2">
                      <Paperclip className="h-3.5 w-3.5 shrink-0 text-[#B80088] dark:text-[#FF6B2B]" />
                      <span className="truncate">{attachment.name}</span>
                    </span>
                    <button
                      type="button"
                      onClick={clearAttachment}
                      aria-label="Remove attachment"
                      className="cursor-pointer p-1 text-black/60 transition-colors hover:text-[#B80088] dark:text-white/60 dark:hover:text-[#FF8547]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-black/20 px-4 py-2.5 text-xs font-medium text-black/65 transition-colors hover:border-[#E000A8] hover:text-[#B80088] dark:border-white/20 dark:text-white/65 dark:hover:border-[#F46E10] dark:hover:text-[#FF8547]"
                  >
                    <Paperclip className="h-3.5 w-3.5" />
                    <span>Attach a file</span>
                  </button>
                )}
              </div>

              {error && (
                <p role="alert" className="text-xs font-medium text-[#B80088] dark:text-[#FF6B2B]">
                  {error}
                </p>
              )}

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="liquid-cta inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold whitespace-nowrap disabled:opacity-65 disabled:cursor-not-allowed"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Sending…</span>
                    </>
                  ) : (
                    <>
                      <span>Send message</span>
                      <ArrowUpRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
