import { useEffect, useRef } from 'react';

export function ScrollProgress() {
  const barRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let rafId = 0;
    const update = () => {
      const bar = barRef.current;
      if (bar) {
        const scrollTop = window.scrollY;
        const docHeight = document.documentElement.scrollHeight - window.innerHeight;
        const ratio = docHeight > 0 ? Math.min(Math.max(scrollTop / docHeight, 0), 1) : 0;
        bar.style.transform = `scaleX(${ratio.toFixed(4)})`;
      }
      rafId = 0;
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(update);
      }
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed top-0 left-0 right-0 z-[70] h-[2px] bg-transparent">
      <div
        ref={barRef}
        className="h-full w-full origin-left bg-[#E000A8] will-change-transform dark:bg-gradient-to-r dark:from-[#740202] dark:via-[#E00A0A] dark:to-[#F46E10]"
        style={{ transform: 'scaleX(0)' }}
      />
    </div>
  );
}
