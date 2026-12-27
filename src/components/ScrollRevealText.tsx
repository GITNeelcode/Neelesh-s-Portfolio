import { useEffect, useRef, useState } from 'react';

interface ScrollRevealTextProps {
  text: string;
  className?: string;
  wordClassName?: string;
  delayMs?: number;
  staggerMs?: number;
  /** If true, trigger immediately when `active` becomes true instead of waiting for IntersectionObserver */
  immediate?: boolean;
  active?: boolean;
}

/**
 * Masked word-by-word upward slide reveal (compositor transform only),
 * giving display headlines a crisp editorial settling cadence.
 */
export function ScrollRevealText({
  text,
  className = '',
  wordClassName = '',
  delayMs = 0,
  staggerMs = 55,
  immediate = false,
  active = true,
}: ScrollRevealTextProps) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setVisible(true);
      return;
    }

    if (immediate) {
      if (active) {
        setVisible(true);
      }
      return;
    }

    const node = ref.current;
    if (!node) return;

    const revealIfInView = () => {
      const rect = node.getBoundingClientRect();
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
  }, [immediate, active]);

  const words = text.split(' ');

  return (
    <span ref={ref} className={`inline-flex flex-wrap ${className}`}>
      {words.map((word, idx) => (
        <span
          key={`${word}-${idx}`}
          className="inline-block overflow-hidden align-bottom pb-[0.1em] -mb-[0.1em] mr-[0.26em] last:mr-0"
        >
          <span
            style={{
              transitionDelay: `${delayMs + idx * staggerMs}ms`,
              transform: visible ? 'translate3d(0, 0, 0)' : 'translate3d(0, 110%, 0)',
              opacity: visible ? 1 : 0,
            }}
            className={`inline-block transition-[transform,opacity] duration-[520ms] ease-[cubic-bezier(0.22,1,0.36,1)] md:duration-[780ms] ${
              visible ? '' : 'will-change-transform'
            } ${wordClassName}`}
          >
            {word}
          </span>
        </span>
      ))}
    </span>
  );
}
