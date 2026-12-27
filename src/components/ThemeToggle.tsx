import { Moon, Sun } from 'lucide-react';

interface ThemeToggleProps {
  isDark: boolean;
  onToggle: () => void;
}

/**
 * Tactile Apple-inspired liquid glass theme toggle switch.
 */
export function ThemeToggle({ isDark, onToggle }: ThemeToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      onClick={onToggle}
      className="relative inline-flex h-9 w-[62px] shrink-0 cursor-pointer items-center rounded-full border border-black/10 bg-black/[0.06] p-1 shadow-[inset_0_1px_2px_rgba(0,0,0,0.08)] backdrop-blur-md transition-colors duration-300 dark:border-white/15 dark:bg-white/[0.08] dark:shadow-[inset_0_1px_2px_rgba(0,0,0,0.45)]"
    >
      <Sun
        className={`pointer-events-none ml-1 h-3.5 w-3.5 transition-opacity duration-200 ${
          isDark ? 'text-[#9B9A95] opacity-60' : 'opacity-0'
        }`}
        aria-hidden="true"
      />
      <Moon
        className={`pointer-events-none ml-auto mr-1 h-3.5 w-3.5 transition-opacity duration-200 ${
          isDark ? 'opacity-0' : 'text-[#5A5954] opacity-60'
        }`}
        aria-hidden="true"
      />

      <span
        data-theme-thumb=""
        className={`pointer-events-none absolute top-1 left-1 flex h-7 w-7 items-center justify-center rounded-full border transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          isDark
            ? 'translate-x-[26px] border-white/25 bg-gradient-to-b from-[#2E1A16]/95 to-[#140C0B]/95 text-[#FF6B2B] shadow-[inset_0_1px_0_rgba(255,255,255,0.26),0_2px_6px_rgba(0,0,0,0.5)]'
            : 'translate-x-0 border-black/10 bg-gradient-to-b from-[#FFFBF6] to-[#ECE2D6] text-[#B80088] shadow-[inset_0_1px_0_rgba(255,255,255,1),0_2px_6px_rgba(11,10,12,0.16)]'
        }`}
      >
        {isDark ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
      </span>
    </button>
  );
}
