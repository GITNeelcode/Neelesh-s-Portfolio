import { ReactNode, useEffect, useRef, useState } from 'react';

export type RevealVariant = 'rise' | 'curtain' | 'slide-left' | 'slide-right' | 'scale';

interface RevealProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  variant?: RevealVariant;
}

const VARIANT_CLASSES: Record<RevealVariant, { hidden: string; shown: string }> = {
  rise: {
    hidden: 'opacity-0 translate-y-8',
    shown: 'opacity-100 translate-y-0',
  },
  curtain: {
    hidden: 'opacity-0 translate-y-4 [clip-path:inset(0_0_100%_0)]',
    shown: 'opacity-100 translate-y-0 [clip-path:inset(0_0_0%_0)]',
  },
  'slide-left': {
    hidden: 'opacity-0 translate-x-9',
    shown: 'opacity-100 translate-x-0',
  },
  'slide-right': {
    hidden: 'opacity-0 -translate-x-9',
    shown: 'opacity-100 translate-x-0',
  },
  scale: {
    hidden: 'opacity-0 scale-[0.94] translate-y-4',
    shown: 'opacity-100 scale-100 translate-y-0',
  },
};

/**
 * Scroll-triggered reveal with distinct GPU-composited choreography variants.
 * Observes an unclipped outer wrapper so clip-path variants never deadlock
 * IntersectionObserver, and reveals immediately if scrolled into or past view.
 */
export function Reveal({
  children,
  className = '',
  delay = 0,
  variant = 'rise',
}: RevealProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setVisible(true);
      return;
    }

    const node = ref.current;
    if (!node) return;

    const revealIfInView = () => {
      const rect = node.getBoundingClientRect();
      // Reveal if entering viewport or already scrolled past (e.g. fast scrollbar drag)
      if (rect.top < window.innerHeight * 0.98) {
        setVisible(true);
        return true;
      }
      return false;
    };

    if (revealIfInView()) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.01, rootMargin: '0px 0px -12px 0px' }
    );

    observer.observe(node);

    const onScrollCheck = () => {
      if (revealIfInView()) {
        observer.disconnect();
        window.removeEventListener('scroll', onScrollCheck);
      }
    };
    window.addEventListener('scroll', onScrollCheck, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', onScrollCheck);
    };
  }, []);

  const styles = VARIANT_CLASSES[variant];

  return (
    <div ref={ref} className={className}>
      <div
        style={{ transitionDelay: `${delay}ms` }}
        className={`transition-[opacity,transform,clip-path] duration-[820ms] ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform ${
          visible ? styles.shown : styles.hidden
        }`}
      >
        {children}
      </div>
    </div>
  );
}
