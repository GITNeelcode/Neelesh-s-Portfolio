import { useEffect, useLayoutEffect, useRef } from 'react';

export interface NavItem {
  id: string;
  label: string;
  href: string;
}

interface LiquidNavProps {
  items: NavItem[];
  activeId: string;
  onSelect: (item: NavItem) => void;
  scrolled?: boolean;
}

interface PillBounds {
  left: number;
  width: number;
}

/**
 * Apple-inspired liquid glass navigation bar with a two-phase elastic pill indicator:
 * Phase 1 stretches across the distance between old and new tabs with slight vertical squash;
 * Phase 2 contracts smoothly onto the destination tab to settle like liquid glass.
 */
export function LiquidNav({ items, activeId, onSelect, scrolled = false }: LiquidNavProps) {
  const containerRef = useRef<HTMLElement | null>(null);
  const pillRef = useRef<HTMLSpanElement | null>(null);
  const itemRefs = useRef<Record<string, HTMLAnchorElement | null>>({});
  const prevBoundsRef = useRef<PillBounds | null>(null);
  const settleTimerRef = useRef<number | null>(null);

  const measureItem = (id: string): PillBounds | null => {
    const el = itemRefs.current[id];
    const container = containerRef.current;
    if (!el || !container) return null;
    const elRect = el.getBoundingClientRect();
    const containerRect = container.getBoundingClientRect();
    return {
      left: elRect.left - containerRect.left,
      width: elRect.width,
    };
  };

  // Two-phase stretch -> settle animation when activeId changes
  useLayoutEffect(() => {
    const pill = pillRef.current;
    if (!pill) return;

    const target = measureItem(activeId);
    if (!target) return;

    if (settleTimerRef.current !== null) {
      window.clearTimeout(settleTimerRef.current);
      settleTimerRef.current = null;
    }

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const containerRect = containerRef.current?.getBoundingClientRect();
    let prev = prevBoundsRef.current;

    if (prev && containerRect && pill.style.opacity === '1') {
      const liveRect = pill.getBoundingClientRect();
      prev = {
        left: liveRect.left - containerRect.left,
        width: liveRect.width,
      };
    }

    if (!prev || reduced || (Math.abs(prev.left - target.left) < 1 && Math.abs(prev.width - target.width) < 1)) {
      pill.style.transition = 'none';
      pill.style.transform = `translate3d(${target.left}px, 0, 0) scaleY(1)`;
      pill.style.width = `${target.width}px`;
      pill.style.opacity = '1';
      prevBoundsRef.current = target;
      return;
    }

    // Compute union span so the pill stretches smoothly across old & new tab
    const stretchLeft = Math.min(prev.left, target.left);
    const stretchRight = Math.max(prev.left + prev.width, target.left + target.width);
    const stretchWidth = stretchRight - stretchLeft;

    // Slight proportional cap so long jumps (e.g. Home -> Contact) feel elastic rather than stiff
    const maxStretch = Math.min(stretchWidth, Math.max(prev.width, target.width) + (stretchWidth - Math.max(prev.width, target.width)) * 0.88);
    const movingRight = target.left >= prev.left;
    const phase1Left = movingRight ? prev.left : Math.max(target.left, prev.left + prev.width - maxStretch);

    // Phase 1: Stretch forward quickly with subtle vertical squash (volume preservation)
    pill.style.transition =
      'transform 170ms cubic-bezier(0.32, 0.72, 0, 1), width 170ms cubic-bezier(0.32, 0.72, 0, 1)';
    pill.style.transform = `translate3d(${phase1Left}px, 0, 0) scaleY(0.92)`;
    pill.style.width = `${maxStretch}px`;
    pill.style.opacity = '1';

    // Phase 2: Contract and settle elastically onto the destination tab
    settleTimerRef.current = window.setTimeout(() => {
      if (!pillRef.current) return;
      pillRef.current.style.transition =
        'transform 380ms cubic-bezier(0.22, 1, 0.36, 1), width 380ms cubic-bezier(0.22, 1, 0.36, 1)';
      pillRef.current.style.transform = `translate3d(${target.left}px, 0, 0) scaleY(1)`;
      pillRef.current.style.width = `${target.width}px`;
      prevBoundsRef.current = target;
      settleTimerRef.current = null;
    }, 150);

    return () => {
      if (settleTimerRef.current !== null) {
        window.clearTimeout(settleTimerRef.current);
        settleTimerRef.current = null;
      }
    };
  }, [activeId]);

  const activeIdRef = useRef(activeId);
  useEffect(() => {
    activeIdRef.current = activeId;
  }, [activeId]);

  // Keep pill aligned cleanly on viewport resize & initial font swap without interrupting stretch transitions
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let lastWidth = container.getBoundingClientRect().width;
    let disposed = false;

    const syncBounds = () => {
      if (disposed) return;
      if (settleTimerRef.current !== null) {
        window.clearTimeout(settleTimerRef.current);
        settleTimerRef.current = null;
      }
      const target = measureItem(activeIdRef.current);
      if (!target || !pillRef.current) return;
      pillRef.current.style.transition = 'none';
      pillRef.current.style.transform = `translate3d(${target.left}px, 0, 0) scaleY(1)`;
      pillRef.current.style.width = `${target.width}px`;
      pillRef.current.style.opacity = '1';
      prevBoundsRef.current = target;
    };

    let rafId = 0;
    const scheduleSyncBounds = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        syncBounds();
      });
    };

    const observer = new ResizeObserver((entries) => {
      const nextWidth = entries[0]?.contentRect.width ?? container.getBoundingClientRect().width;
      if (Math.abs(nextWidth - lastWidth) < 0.5) return;
      lastWidth = nextWidth;
      scheduleSyncBounds();
    });
    observer.observe(container);
    window.addEventListener('resize', scheduleSyncBounds);
    if (document.fonts?.ready) {
      document.fonts.ready.then(scheduleSyncBounds).catch(() => {});
    }
    return () => {
      disposed = true;
      observer.disconnect();
      window.removeEventListener('resize', scheduleSyncBounds);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <nav
      ref={containerRef}
      aria-label="Primary"
      className={`liquid-glass relative hidden md:flex items-center gap-0.5 rounded-full p-1 transition-[background-color,box-shadow] duration-300 ${
        scrolled ? 'liquid-glass-scrolled' : ''
      }`}
    >
      {/* Elastic stretching liquid-glass active indicator pill */}
      <span
        ref={pillRef}
        aria-hidden="true"
        className="pointer-events-none absolute top-1 bottom-1 left-0 rounded-full border border-black/[0.06] bg-gradient-to-b from-white/95 to-[#F4ECE2]/90 opacity-0 shadow-[inset_0_1px_0_rgba(255,255,255,1),0_3px_10px_-3px_rgba(11,10,12,0.16)] will-change-[transform,width] dark:border-white/20 dark:bg-gradient-to-b dark:from-white/[0.18] dark:to-white/[0.08] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_4px_14px_-4px_rgba(0,0,0,0.65)]"
      />

      {items.map((item) => {
        const isActive = item.id === activeId;
        return (
          <a
            key={item.id}
            ref={(node) => {
              itemRefs.current[item.id] = node;
            }}
            href={item.href}
            aria-current={isActive ? 'page' : undefined}
            onClick={(e) => {
              e.preventDefault();
              onSelect(item);
            }}
            className={`relative z-10 rounded-full px-4 py-1.5 text-[13px] font-medium transition-colors duration-200 whitespace-nowrap shrink-0 ${
              isActive
                ? 'text-[#0B0A0C] dark:text-[#F4F3EF]'
                : 'text-[#5A5250] hover:text-[#0B0A0C] dark:text-[#A9A8A2] dark:hover:text-[#F4F3EF]'
            }`}
          >
            {item.label}
          </a>
        );
      })}
    </nav>
  );
}
