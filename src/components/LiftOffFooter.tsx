import { useEffect, useRef, useState } from 'react';
import { ArrowUp, ArrowUpRight, Check, Copy } from 'lucide-react';
import { PROFILE } from '../data/portfolioData';
import type { NavItem } from './LiquidNav';

interface LiftOffFooterProps {
  istTime: string;
  navLinks: NavItem[];
  onNavigate: (item: NavItem) => void;
  onOpenContact: () => void;
  onOpenInbox?: () => void;
  onCopyEmail: () => void;
  copied: boolean;
}

/**
 * Curtain-reveal ("lift-off") footer: sits sticky beneath the opaque rounded
 * bottom edge of <main> and unveils smoothly with scroll-linked depth,
 * parallax wordmark lift, and a fading shadow veil as the page lifts off.
 */
export function LiftOffFooter({
  istTime,
  navLinks,
  onNavigate,
  onOpenContact,
  onOpenInbox,
  onCopyEmail,
  copied,
}: LiftOffFooterProps) {
  const footerRef = useRef<HTMLElement | null>(null);
  const innerRef = useRef<HTMLDivElement | null>(null);
  const wordmarkRef = useRef<HTMLButtonElement | null>(null);
  const veilRef = useRef<HTMLDivElement | null>(null);
  const [allowSticky, setAllowSticky] = useState(true);

  // Gracefully fall back to normal flow on very short viewports so no link is clipped
  useEffect(() => {
    let rafId = 0;
    const checkHeight = () => {
      const el = footerRef.current;
      if (!el) return;
      setAllowSticky(el.offsetHeight < window.innerHeight * 0.92);
    };
    const scheduleCheck = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        checkHeight();
      });
    };
    checkHeight();
    const ro = new ResizeObserver(scheduleCheck);
    if (footerRef.current) ro.observe(footerRef.current);
    window.addEventListener('resize', scheduleCheck, { passive: true });
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', scheduleCheck);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  // Scroll-linked lift-off reveal physics
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || !allowSticky) {
      if (innerRef.current) {
        innerRef.current.style.transform = '';
        innerRef.current.style.opacity = '1';
      }
      if (wordmarkRef.current) {
        wordmarkRef.current.style.transform = '';
      }
      if (veilRef.current) {
        veilRef.current.style.opacity = '0';
      }
      return;
    }

    let rafId = 0;

    const update = () => {
      const footer = footerRef.current;
      if (!footer) {
        rafId = 0;
        return;
      }

      const footerHeight = Math.max(footer.offsetHeight, 1);
      const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      const remaining = Math.max(0, maxScroll - window.scrollY);
      // 0 = completely hidden under <main>, 1 = fully lifted off & revealed
      const progress = Math.min(1, Math.max(0, 1 - remaining / footerHeight));
      const eased = 1 - Math.pow(1 - progress, 2.2);

      if (innerRef.current) {
        const y = (1 - eased) * 52;
        const z = (1 - eased) * -96;
        const rotX = (1 - eased) * 4.8;
        const scale = 0.935 + eased * 0.065;
        innerRef.current.style.transformOrigin = 'center top';
        innerRef.current.style.transform = `perspective(1450px) translate3d(0, ${y.toFixed(
          1
        )}px, ${z.toFixed(1)}px) rotateX(${rotX.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
        innerRef.current.style.opacity = (0.48 + eased * 0.52).toFixed(3);
      }

      if (wordmarkRef.current) {
        const wy = (1 - eased) * 34;
        const tracking = -0.02 + (1 - eased) * 0.035;
        wordmarkRef.current.style.transform = `translate3d(0, ${wy.toFixed(1)}px, 0)`;
        wordmarkRef.current.style.letterSpacing = `${tracking.toFixed(4)}em`;
      }

      if (veilRef.current) {
        veilRef.current.style.opacity = ((1 - progress) * 0.62).toFixed(3);
      }

      rafId = 0;
    };

    const schedule = () => {
      if (!rafId) rafId = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });

    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [allowSticky]);

  const sectionNav = navLinks.filter((item) => item.id !== 'contact');

  return (
    <footer
      ref={footerRef}
      aria-label="Site footer"
      className={`${
        allowSticky ? 'sticky bottom-0' : 'relative'
      } z-10 overflow-hidden bg-[#0B0A0C] text-[#F4ECE2] dark:bg-[#050404] dark:text-[#F0EFEF]`}
    >
      {/* Ambient curtain-shadow veil that clears as <main> lifts off */}
      <div
        ref={veilRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20 bg-black transition-opacity duration-75"
        style={{ opacity: 0 }}
      />

      {/* Subtle architectural dot texture echoing the canvas above */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.14]"
        style={{
          backgroundImage: 'radial-gradient(rgba(244, 236, 226, 0.45) 1px, transparent 1px)',
          backgroundSize: '36px 36px',
        }}
      />

      <div
        ref={innerRef}
        className="relative z-10 mx-auto flex max-w-[1840px] flex-col justify-between px-6 pt-16 pb-8 will-change-transform md:px-10 md:pt-20 md:pb-10 lg:px-14 xl:px-20 2xl:px-24"
      >
        {/* Top Utility Columns */}
        <div className="flex flex-col justify-between gap-10 border-b border-white/10 pb-10 lg:flex-row lg:items-start">
          <div className="space-y-2.5">
            <p className="font-mono text-[11px] uppercase tracking-[0.11em] text-[#FF2DC8] dark:text-[#FF6B2B]">
              {PROFILE.location} · {istTime} IST
            </p>
            <p className="text-sm text-white/65">
              {PROFILE.university} · Class of {PROFILE.graduationYear}
            </p>
          </div>

          <div className="flex flex-wrap items-start gap-x-12 gap-y-6">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.11em] text-white/60">
                Navigate
              </p>
              <nav aria-label="Footer navigation" className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
                {sectionNav.map((item) => (
                  <a
                    key={item.id}
                    href={item.href}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(item);
                    }}
                    className="text-sm text-white/75 transition-colors hover:text-[#FF2DC8] dark:hover:text-[#FF8547] whitespace-nowrap"
                  >
                    {item.label}
                  </a>
                ))}
              </nav>
            </div>

            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.11em] text-white/60">
                Elsewhere
              </p>
              <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
                {PROFILE.socials.map((social) => (
                  <a
                    key={social.label}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-sm text-white/75 transition-colors hover:text-[#FF2DC8] dark:hover:text-[#FF8547] whitespace-nowrap"
                  >
                    <span>{social.label}</span>
                    <ArrowUpRight className="h-3.5 w-3.5 opacity-60" />
                  </a>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => onNavigate(navLinks[0])}
              aria-label="Back to top"
              className="group inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/15 bg-white/[0.05] px-4 py-2 font-mono text-xs text-[#F4ECE2] transition-colors hover:border-[#E000A8] hover:bg-[#E000A8] hover:text-white dark:text-[#F0EFEF] dark:hover:border-[#F46E10] dark:hover:bg-[#F46E10] dark:hover:text-white whitespace-nowrap shrink-0"
            >
              <span>Back to top</span>
              <ArrowUp className="h-3.5 w-3.5 transition-transform duration-300 group-hover:-translate-y-0.5" />
            </button>
          </div>
        </div>

        {/* Monumental Lift-Off Wordmark */}
        <div className="py-10 md:py-14">
          <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.11em] text-white/60">
            Thanks for scrolling — let’s build something
          </p>
          <button
            ref={wordmarkRef}
            type="button"
            onClick={onOpenContact}
            aria-label="Open contact drawer"
            className="group block w-full cursor-pointer text-left will-change-transform focus-visible:outline-[#FF2DC8] dark:focus-visible:outline-[#FF6B2B]"
          >
            <span className="block font-display text-[clamp(2.8rem,10.8vw,12.5rem)] font-bold leading-[0.88] uppercase text-[#F4ECE2] transition-colors duration-300 group-hover:text-[#FF2DC8] dark:text-[#F0EFEF] dark:group-hover:text-[#FF8547]">
              Neelesh{' '}
              <span className="font-serif italic font-normal lowercase text-[1.12em] text-[#FF2DC8] transition-colors duration-300 group-hover:text-[#F4ECE2] dark:text-[#FF6B2B] dark:group-hover:text-[#F0EFEF]">
                paira
              </span>
            </span>
          </button>
        </div>

        {/* Quiet Bottom Colophon */}
        <div className="flex flex-col items-start justify-between gap-4 border-t border-white/10 pt-6 font-mono text-xs text-white/62 sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className="font-semibold text-[#F4ECE2] dark:text-[#F0EFEF]">
              © 2026 {PROFILE.name}
            </span>
            <span aria-hidden="true">·</span>
            <span>Built with curiosity &amp; code</span>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            {onOpenInbox && (
              <button
                type="button"
                onClick={onOpenInbox}
                className="cursor-pointer text-white/60 transition-colors hover:text-[#FF2DC8] dark:hover:text-[#FF8547] whitespace-nowrap"
              >
                Inbox
              </button>
            )}
            <button
              type="button"
              onClick={onCopyEmail}
              className="inline-flex cursor-pointer items-center gap-2 text-white/75 transition-colors hover:text-[#FF2DC8] dark:hover:text-[#FF8547] whitespace-nowrap"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#FF2DC8] dark:text-[#FF6B2B]" />
                  <span className="text-[#FF2DC8] dark:text-[#FF6B2B]">Email copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 opacity-60" />
                  <span>{PROFILE.email}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
