import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Lenis from 'lenis';
import {
  ArrowUpRight,
  Bookmark,
  Check,
  Copy,
  LayoutGrid,
  List,
  Menu,
  X,
} from 'lucide-react';
import {
  PhotoItem,
  PROFILE,
  PROJECT_CATEGORIES,
  PROJECTS,
  ProjectCategory,
  ProjectItem,
} from './data/portfolioData';
import { AmbientField } from './components/AmbientField';
import { HeroMannequin3D } from './components/HeroMannequin3D';
import { Preloader } from './components/Preloader';
import { ScrollProgress } from './components/ScrollProgress';
import { ArcherySightline } from './components/ArcherySightline';
import { Magnetic } from './components/Magnetic';
import { Reveal } from './components/Reveal';
import { ScrollRevealText } from './components/ScrollRevealText';
import { ParallaxProjectCard } from './components/ParallaxProjectCard';
import { PinnedStatement } from './components/PinnedStatement';
import { ProjectArtwork } from './components/ProjectArtwork';
import { ThemeToggle } from './components/ThemeToggle';
import { LiquidNav, NavItem } from './components/LiquidNav';
import { LiftOffFooter } from './components/LiftOffFooter';
import { AboutSection } from './components/AboutSection';
import type { Session } from '@supabase/supabase-js';
import { DepthStage } from './components/DepthStage';
import { SleekCursor } from './components/SleekCursor';
import { supabase } from './lib/supabase';
import {
  fetchPublishedProjects,
  fetchUserBookmarks,
  setProjectBookmark,
} from './lib/portfolioApi';

const ProjectModal = lazy(() =>
  import('./components/ProjectModal').then((m) => ({ default: m.ProjectModal }))
);
const ContactDrawer = lazy(() =>
  import('./components/ContactDrawer').then((m) => ({ default: m.ContactDrawer }))
);
const OwnerInboxModal = lazy(() =>
  import('./components/OwnerInboxModal').then((m) => ({ default: m.OwnerInboxModal }))
);
const MediaLightbox = lazy(() =>
  import('./components/MediaLightbox').then((m) => ({ default: m.MediaLightbox }))
);

const BOOKMARKS_KEY = 'neelesh_portfolio_saved_v1';
const THEME_KEY = 'neelesh_portfolio_theme_v1';

const NAV_LINKS: NavItem[] = [
  { id: 'home', label: 'Home', href: '#top' },
  { id: 'about', label: 'About', href: '#about' },
  { id: 'work', label: 'Work', href: '#work' },
  { id: 'process', label: 'Journey', href: '#process' },
  { id: 'contact', label: 'Contact', href: '#contact' },
];

let themeSwitchRaf = 0;

function applyThemeClassInstant(dark: boolean): void {
  const root = document.documentElement;
  if (root.classList.contains('dark') === dark) return;
  root.classList.add('theme-switching');
  root.classList.toggle('dark', dark);
  // Flush the new palette synchronously while transitions are frozen (except toggle thumb)
  void root.offsetHeight;
  if (themeSwitchRaf) window.cancelAnimationFrame(themeSwitchRaf);
  themeSwitchRaf = window.requestAnimationFrame(() => {
    themeSwitchRaf = window.requestAnimationFrame(() => {
      root.classList.remove('theme-switching');
      themeSwitchRaf = 0;
    });
  });
}

// Asymmetric editorial 12-col staggered offsets for the 4 authentic entries
const GALLERY_OFFSETS = [
  { gridClass: 'lg:col-span-8 lg:col-start-3', aspect: 'aspect-[16/10]', speed: 52 },
  { gridClass: 'lg:col-span-7 lg:col-start-6', aspect: 'aspect-[4/3]', speed: 62 },
  { gridClass: 'lg:col-span-7 lg:col-start-1', aspect: 'aspect-[4/3]', speed: 46 },
  { gridClass: 'lg:col-span-8 lg:col-start-4', aspect: 'aspect-[16/10]', speed: 56 },
];

function formatISTTime(date: Date): string {
  try {
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(date);
  } catch {
    return '00:00';
  }
}

function getSavedTheme(): 'light' | 'dark' | null {
  try {
    const raw = window.localStorage.getItem(THEME_KEY);
    return raw === 'light' || raw === 'dark' ? raw : null;
  } catch {
    return null;
  }
}

function getSystemPrefersDark(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

export default function App() {
  const [themePreference, setThemePreference] = useState<'system' | 'light' | 'dark'>(() => {
    if (typeof window === 'undefined') return 'system';
    return getSavedTheme() ?? 'system';
  });
  const [systemDark, setSystemDark] = useState<boolean>(() => getSystemPrefersDark());
  const isDark = themePreference === 'system' ? systemDark : themePreference === 'dark';
  const [ready, setReady] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [overWarp, setOverWarp] = useState(false);
  const [activeNavId, setActiveNavId] = useState<string>('home');
  const navLockRef = useRef<number | null>(null);
  const lenisRef = useRef<Lenis | null>(null);

  const heroStageRef = useRef<HTMLElement | null>(null);
  const heroVeilRef = useRef<HTMLDivElement | null>(null);
  const heroLeftRef = useRef<HTMLDivElement | null>(null);
  const heroRightRef = useRef<HTMLDivElement | null>(null);
  const heroMetaRef = useRef<HTMLDivElement | null>(null);
  const heroGlowRef = useRef<HTMLDivElement | null>(null);
  const contactInnerRef = useRef<HTMLDivElement | null>(null);
  const [istTime, setIstTime] = useState<string>(() => formatISTTime(new Date()));
  const coordsRef = useRef<HTMLSpanElement | null>(null);

  const [activeCategory, setActiveCategory] = useState<ProjectCategory>('All');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [showSavedOnly, setShowSavedOnly] = useState(false);
  const [savedIds, setSavedIds] = useState<string[]>(() => {
    try {
      const raw = window.localStorage.getItem(BOOKMARKS_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed)
        ? parsed.filter((id): id is string => typeof id === 'string' && id.length > 0 && id.length <= 64)
        : [];
    } catch {
      return [];
    }
  });

  const [projects, setProjects] = useState<ProjectItem[]>(PROJECTS);
  const [session, setSession] = useState<Session | null>(null);
  const syncedUserIdRef = useRef<string | null>(null);
  const projectsLoadedRef = useRef(false);
  const projectsRef = useRef<ProjectItem[]>(projects);
  useEffect(() => {
    projectsRef.current = projects;
  }, [projects]);
  const [activeProject, setActiveProject] = useState<ProjectItem | null>(null);
  const [contactOpen, setContactOpen] = useState(false);
  const [inboxOpen, setInboxOpen] = useState(false);
  const [contactSubject, setContactSubject] = useState('');
  const [lightbox, setLightbox] = useState<{ items: PhotoItem[]; index: number } | null>(null);
  const [copied, setCopied] = useState(false);

  const [hoveredListProject, setHoveredListProject] = useState<ProjectItem | null>(null);
  const previewRef = useRef<HTMLDivElement | null>(null);
  const previewTarget = useRef({ x: 0, y: 0 });
  const previewPos = useRef({ x: 0, y: 0 });

  const handlePreloaderComplete = useCallback(() => {
    setReady(true);
  }, []);

  // Initialize silky Lenis inertia smooth scrolling on desktop (phones use native 120Hz touch scroll)
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isTouchMobile =
      window.matchMedia('(pointer: coarse)').matches && window.innerWidth < 1024;
    if (reduced || isTouchMobile) return;

    const lenis = new Lenis({
      lerp: 0.068,
      smoothWheel: true,
      wheelMultiplier: 0.92,
      touchMultiplier: 1.3,
    });
    lenisRef.current = lenis;

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = window.requestAnimationFrame(raf);
    };
    rafId = window.requestAnimationFrame(raf);

    return () => {
      window.cancelAnimationFrame(rafId);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  // Pause Lenis cleanly while modal, drawer, inbox, or lightbox is open
  useEffect(() => {
    const lenis = lenisRef.current;
    if (!lenis) return;
    if (activeProject || contactOpen || inboxOpen || lightbox) {
      lenis.stop();
    } else {
      lenis.start();
    }
  }, [activeProject, contactOpen, inboxOpen, lightbox]);

  // Load published projects & subscribe to Supabase Auth session when configured
  useEffect(() => {
    let active = true;
    void fetchPublishedProjects().then((rows) => {
      if (!active) return;
      projectsLoadedRef.current = true;
      setProjects(rows);
      const validIds = new Set(rows.map((p) => p.id));
      setSavedIds((prev) => {
        const pruned = prev.filter((id) => validIds.has(id));
        return pruned.length === prev.length ? prev : pruned;
      });
    });

    if (!supabase) return () => { active = false; };

    void supabase.auth.getSession().then(({ data }) => {
      if (active) setSession(data.session ?? null);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (active) setSession(nextSession);
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  // Sync saved bookmarks from Supabase once per signed-in user
  useEffect(() => {
    const uid = session?.user?.id ?? null;
    if (!uid) {
      syncedUserIdRef.current = null;
      return;
    }
    if (syncedUserIdRef.current === uid) return;

    let active = true;
    void fetchUserBookmarks(uid).then((remoteIds) => {
      if (!active) return;
      syncedUserIdRef.current = uid;
      if (remoteIds.length === 0) return;
      if (!projectsLoadedRef.current) {
        setSavedIds((prev) => Array.from(new Set([...prev, ...remoteIds])));
        return;
      }
      const validIds = new Set(projectsRef.current.map((p) => p.id));
      setSavedIds((prev) =>
        Array.from(new Set([...prev, ...remoteIds])).filter((id) => validIds.has(id))
      );
    });
    return () => {
      active = false;
    };
  }, [session?.user?.id]);

  // Listen for live device theme changes & cross-tab preference updates
  useEffect(() => {
    if (!window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handleMediaChange = (e: MediaQueryListEvent) => {
      setSystemDark(e.matches);
    };
    const handleStorage = (e: StorageEvent) => {
      if (e.key !== THEME_KEY) return;
      if (e.newValue === 'light' || e.newValue === 'dark') {
        setThemePreference(e.newValue);
      } else if (e.newValue === null) {
        setThemePreference('system');
      }
    };

    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', handleMediaChange);
    } else if (typeof mq.addListener === 'function') {
      mq.addListener(handleMediaChange);
    }
    window.addEventListener('storage', handleStorage);

    return () => {
      if (typeof mq.removeEventListener === 'function') {
        mq.removeEventListener('change', handleMediaChange);
      } else if (typeof mq.removeListener === 'function') {
        mq.removeListener(handleMediaChange);
      }
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  // Sync theme class on <html>, persist only manual overrides, update browser theme-color
  useEffect(() => {
    applyThemeClassInstant(isDark);

    if (themePreference === 'light' || themePreference === 'dark') {
      try {
        window.localStorage.setItem(THEME_KEY, themePreference);
      } catch {
        // Ignore storage errors
      }
    }

    const themeColor = isDark ? '#0A0808' : '#F4ECE2';
    document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => {
      meta.setAttribute('content', themeColor);
    });
  }, [isDark, themePreference]);

  const handleToggleTheme = useCallback(() => {
    const nextDark = !isDark;
    applyThemeClassInstant(nextDark);
    setThemePreference(nextDark ? 'dark' : 'light');
  }, [isDark]);

  // Live IST clock
  useEffect(() => {
    const id = window.setInterval(() => {
      setIstTime(formatISTTime(new Date()));
    }, 15000);
    return () => window.clearInterval(id);
  }, []);

  // Keyboard shortcuts ('t' -> top, 'b' -> bottom when not typing)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (activeProject || contactOpen || inboxOpen || lightbox) return;

      const key = e.key.toLowerCase();
      if (key === 't') {
        setMobileMenuOpen(false);
        setActiveNavId('home');
        navLockRef.current = Date.now() + 900;
        if (lenisRef.current) {
          lenisRef.current.scrollTo(0, { lerp: 0.09 });
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      } else if (key === 'b') {
        setMobileMenuOpen(false);
        setActiveNavId('contact');
        navLockRef.current = Date.now() + 900;
        const maxY = document.documentElement.scrollHeight;
        if (lenisRef.current) {
          lenisRef.current.scrollTo(maxY, { lerp: 0.09 });
        } else {
          window.scrollTo({ top: maxY, behavior: 'smooth' });
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeProject, contactOpen, inboxOpen, lightbox]);

  // Live pointer coordinate readout (desktop fine pointers only)
  useEffect(() => {
    if (!window.matchMedia('(pointer: fine)').matches) return;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || !coordsRef.current) return;
      const x = String(Math.max(0, Math.round(e.clientX))).padStart(4, '0');
      const y = String(Math.max(0, Math.round(e.clientY))).padStart(4, '0');
      coordsRef.current.textContent = `${x} X  ${y} Y`;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, []);

  // Persist bookmarked projects
  useEffect(() => {
    try {
      window.localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(savedIds));
    } catch {
      // Ignore storage errors
    }
  }, [savedIds]);

  // Hero scroll drift + sticky header state + Scroll-Spy for elastic nav pill
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;
    let lastSpyAt = 0;

    const handleScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        const y = window.scrollY;
        const vh = window.innerHeight || 1;
        setScrolled(y > 24);
        const warpEl = document.getElementById('process');
        if (warpEl && warpEl.getAttribute('data-immersive-dark') === 'true') {
          const wr = warpEl.getBoundingClientRect();
          setOverWarp(wr.top <= 48 && wr.bottom >= 88);
        } else {
          setOverWarp(false);
        }

        const isNarrow = window.innerWidth < 768;
        if (!reduced && y < vh * 1.35) {
          const t = Math.min(Math.max(y / vh, 0), 1);
          const easeT = t * t * (3 - 2 * t);

          if (heroStageRef.current) {
            const stageScale = 1 - easeT * (isNarrow ? 0.04 : 0.085);
            const stageY = easeT * (isNarrow ? 24 : 42);
            heroStageRef.current.style.transform = isNarrow
              ? `translate3d(0, ${stageY.toFixed(2)}px, 0) scale(${stageScale.toFixed(4)})`
              : `perspective(1550px) translate3d(0, ${stageY.toFixed(2)}px, ${(-easeT * 120).toFixed(
                  1
                )}px) rotateX(${(easeT * -4.5).toFixed(2)}deg) scale(${stageScale.toFixed(4)})`;
          }

          if (heroVeilRef.current) {
            heroVeilRef.current.style.opacity = (easeT * 0.34).toFixed(3);
          }

          if (heroLeftRef.current) {
            heroLeftRef.current.style.transform = `translate3d(0, ${(easeT * (isNarrow ? -44 : -88)).toFixed(
              2
            )}px, 0) scale(${(1 - easeT * (isNarrow ? 0.02 : 0.045)).toFixed(4)})`;
            heroLeftRef.current.style.opacity = Math.max(0, 1 - t * 1.35).toFixed(3);
          }

          if (heroRightRef.current) {
            // Subtle dolly counter-parallax so the 3D robot feels suspended in real space
            heroRightRef.current.style.transform = isNarrow
              ? `translate3d(0, ${(easeT * 26).toFixed(2)}px, 0)`
              : `translate3d(${(easeT * 26).toFixed(2)}px, ${(easeT * 48).toFixed(2)}px, 0) scale(${(
                  1 +
                  easeT * 0.065
                ).toFixed(4)})`;
            heroRightRef.current.style.opacity = Math.max(0, 1 - Math.max(0, t - 0.15) * 1.28).toFixed(3);
          }

          if (heroMetaRef.current) {
            heroMetaRef.current.style.transform = `translate3d(0, ${(easeT * 22).toFixed(2)}px, 0)`;
            heroMetaRef.current.style.opacity = Math.max(0, 1 - t * 2.1).toFixed(3);
          }

          if (heroGlowRef.current && !isNarrow) {
            heroGlowRef.current.style.transform = `translate3d(0, ${(easeT * 75).toFixed(
              2
            )}px, 0) scale(${(1 + easeT * 0.16).toFixed(4)})`;
          }
        }

        // Closing Contact section 3D Z-axis emergence right after the warp tunnel
        if (!reduced && !isNarrow && contactInnerRef.current) {
          const rect = contactInnerRef.current.getBoundingClientRect();
          const enter = Math.min(Math.max((vh - rect.top) / (vh * 0.88), 0), 1);
          const eased = 1 - Math.pow(1 - enter, 3);
          const inv = 1 - eased;
          const scale = 0.89 + eased * 0.11;
          const cy = inv * 52;
          contactInnerRef.current.style.transform = `perspective(1500px) translate3d(0, ${cy.toFixed(
            2
          )}px, ${(-inv * 110).toFixed(1)}px) rotateX(${(inv * 6.5).toFixed(2)}deg) scale(${scale.toFixed(4)})`;
        }

        const now = performance.now();
        if ((!navLockRef.current || Date.now() > navLockRef.current) && (!isNarrow || now - lastSpyAt > 90)) {
          lastSpyAt = now;
          const nearBottom =
            y > 120 && window.innerHeight + y >= document.documentElement.scrollHeight - 80;
          if (nearBottom) {
            setActiveNavId('contact');
          } else {
            const probeY = y + Math.min(window.innerHeight * 0.34, 280);
            const sectionIds = ['contact', 'process', 'work', 'about'];
            let matched = 'home';
            for (const id of sectionIds) {
              const el = document.getElementById(id);
              if (el) {
                // Use document-absolute top so relative wrappers (e.g. PinnedStatement) never report offsetTop = 0
                const docTop = el.getBoundingClientRect().top + y;
                if (docTop <= probeY) {
                  matched = id;
                  break;
                }
              }
            }
            setActiveNavId(matched);
          }
        }
        rafId = 0;
      });
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  // Smooth spring follow loop for List view preview card (desktop fine pointers only, while hovering)
  useEffect(() => {
    if (viewMode !== 'list' || !hoveredListProject) return;
    if (!window.matchMedia('(pointer: fine) and (hover: hover)').matches || window.innerWidth < 1024) {
      return;
    }
    let rafId = 0;
    const tick = () => {
      previewPos.current.x += (previewTarget.current.x - previewPos.current.x) * 0.14;
      previewPos.current.y += (previewTarget.current.y - previewPos.current.y) * 0.14;
      if (previewRef.current) {
        previewRef.current.style.transform = `translate3d(${previewPos.current.x + 28}px, ${
          previewPos.current.y - 110
        }px, 0)`;
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [viewMode, hoveredListProject]);

  const filteredProjects = useMemo(() => {
    return projects.filter((project) => {
      const matchesCat = activeCategory === 'All' || project.category === activeCategory;
      const matchesSaved = !showSavedOnly || savedIds.includes(project.id);
      return matchesCat && matchesSaved;
    });
  }, [projects, activeCategory, showSavedOnly, savedIds]);

  const toggleBookmark = (id: string) => {
    const shouldSave = !savedIds.includes(id);
    setSavedIds((prev) => (shouldSave ? [...prev, id] : prev.filter((item) => item !== id)));
    if (session?.user) {
      void setProjectBookmark(session.user.id, id, shouldSave);
    }
  };

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(PROFILE.email);
    } catch {
      const input = document.createElement('input');
      input.value = PROFILE.email;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2200);
  };

  const handleListPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!hoveredListProject) {
      previewPos.current.x = e.clientX;
      previewPos.current.y = e.clientY;
    }
    previewTarget.current.x = e.clientX;
    previewTarget.current.y = e.clientY;
  };

  const openContactWithSubject = (subject = '') => {
    setContactSubject(subject);
    setContactOpen(true);
    setMobileMenuOpen(false);
  };

  const navLinks = NAV_LINKS;

  const handleOpenLightbox = useCallback((items: PhotoItem[], index: number) => {
    setLightbox({ items, index });
  }, []);

  const handleScrubTo = useCallback((top: number) => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(top, { immediate: true, force: true });
    } else {
      window.scrollTo({ top, behavior: 'auto' });
    }
  }, []);

  const handleSmoothJumpTo = useCallback((top: number) => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(top, { lerp: 0.085 });
    } else {
      window.scrollTo({ top, behavior: 'smooth' });
    }
  }, []);

  const handleNavSelect = useCallback((item: NavItem) => {
    setActiveNavId(item.id);
    setMobileMenuOpen(false);
    navLockRef.current = Date.now() + 1400;

    if (item.id === 'home') {
      if (lenisRef.current) {
        lenisRef.current.scrollTo(0, {
          lerp: 0.072,
          onComplete: () => {
            navLockRef.current = null;
          },
        });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }

    const el = document.getElementById(item.id);
    if (el) {
      if (lenisRef.current) {
        lenisRef.current.scrollTo(el, {
          lerp: 0.072,
          offset: 0,
          onComplete: () => {
            navLockRef.current = null;
          },
        });
      } else {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  }, []);

  return (
    <div className="relative min-h-screen bg-[#0B0A0C] text-[#0B0A0C] dark:bg-[#050404] dark:text-[#F0EFEF]">
      <a
        href="#about"
        onClick={(e) => {
          e.preventDefault();
          handleNavSelect(navLinks[1]);
        }}
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[120] focus:rounded-full focus:bg-[#0B0A0C] focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-[#F4ECE2] focus:shadow-lg dark:focus:bg-[#F46E10] dark:focus:text-[#0A0808]"
      >
        Skip to content
      </a>
      <ScrollProgress />
      <SleekCursor isDark={isDark} />
      <ArcherySightline
        items={navLinks}
        activeId={activeNavId}
        onSelect={handleNavSelect}
        onScrub={handleScrubTo}
      />
      <Preloader onComplete={handlePreloaderComplete} />

      {/* Sleek open floating header: bare signature wordmark, compact glass nav island, right controls */}
      <header
        className={`pointer-events-none fixed top-0 left-0 right-0 z-50 px-5 pt-4 pb-6 transition-[background-image] duration-300 sm:px-8 md:px-10 md:pt-5 lg:px-14 xl:px-20 2xl:px-24 ${
          overWarp
            ? 'bg-gradient-to-b from-[#0B090C]/82 via-[#0B090C]/36 to-transparent dark:from-[#050404]/82 dark:via-[#050404]/36 dark:to-transparent'
            : scrolled
              ? 'bg-gradient-to-b from-[#F4ECE2]/90 via-[#F4ECE2]/48 to-transparent dark:from-[#0A0808]/88 dark:via-[#0A0808]/45 dark:to-transparent'
              : 'bg-transparent'
        }`}
      >
        <div className="mx-auto flex h-11 max-w-[1840px] items-center justify-between gap-4 md:grid md:grid-cols-[1fr_auto_1fr]">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              handleNavSelect(navLinks[0]);
            }}
            className={`pointer-events-auto justify-self-start font-serif italic text-[27px] font-normal leading-none tracking-[-0.015em] transition-colors whitespace-nowrap shrink-0 md:text-[31px] ${
              overWarp
                ? 'text-[#F4ECE2] hover:text-[#FF2DC8] dark:text-[#F0EFEF] dark:hover:text-[#FF8547]'
                : 'text-[#0B0A0C] hover:text-[#B80088] dark:text-[#F0EFEF] dark:hover:text-[#FF8547]'
            }`}
          >
            Neelesh
          </a>

          <div className="pointer-events-auto hidden md:flex items-center justify-self-center">
            <LiquidNav
              items={navLinks}
              activeId={activeNavId}
              onSelect={handleNavSelect}
              scrolled={scrolled}
            />
          </div>

          <div className="pointer-events-auto flex items-center justify-self-end gap-2.5 shrink-0">
            <ThemeToggle isDark={isDark} onToggle={handleToggleTheme} />

            <Magnetic strength={0.16} className="hidden md:inline-block">
              <button
                type="button"
                onClick={() => openContactWithSubject('')}
                className="liquid-cta cursor-pointer rounded-full px-4.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0"
              >
                Say Hello
              </button>
            </Magnetic>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileMenuOpen}
              className="liquid-glass inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-[#0B0A0C] dark:text-[#F0EFEF] md:hidden"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="liquid-glass liquid-glass-scrolled pointer-events-auto mx-auto mt-2.5 max-w-[1380px] rounded-3xl px-5 py-5 md:hidden animate-fade-in">
            <nav aria-label="Mobile" className="flex flex-col space-y-1.5">
              {navLinks.map((link) => {
                const isActive = link.id === activeNavId;
                return (
                  <a
                    key={link.id}
                    href={link.href}
                    onClick={(e) => {
                      e.preventDefault();
                      handleNavSelect(link);
                    }}
                    className={`rounded-full px-4 py-2.5 text-base font-medium transition-colors ${
                      isActive
                        ? 'bg-black/[0.07] text-[#0B0A0C] dark:bg-white/[0.12] dark:text-[#F0EFEF]'
                        : 'liquid-pill-btn text-black/65 dark:text-white/70'
                    }`}
                  >
                    {link.label}
                  </a>
                );
              })}
              <button
                type="button"
                onClick={() => openContactWithSubject('')}
                className="liquid-cta mt-3 inline-flex w-full cursor-pointer items-center justify-center rounded-full px-4 py-3 text-sm font-semibold"
              >
                Say Hello
              </button>
            </nav>
          </div>
        )}
      </header>

      <main
        id="top"
        className="relative z-20 overflow-clip rounded-b-[28px] bg-[#F4ECE2] shadow-[0_16px_36px_-10px_rgba(11,10,12,0.35)] dark:bg-[#0A0808] dark:shadow-[0_16px_36px_-10px_rgba(0,0,0,0.68)] md:rounded-b-[44px] md:shadow-[0_38px_100px_-18px_rgba(11,10,12,0.5)] md:dark:shadow-[0_38px_100px_-18px_rgba(0,0,0,0.92)]"
      >
        {/* Contained sticky ambient dot-lattice canvas that lifts off cleanly with the main sheet */}
        <div
          aria-hidden="true"
          className="pointer-events-none sticky top-0 left-0 right-0 z-0 -mb-[100svh] h-[100svh] overflow-hidden"
        >
          <AmbientField isDark={isDark} contained paused={!ready} />
        </div>

        {/* Opening Hero with interactive 3D translucent Fresnel + halftone mannequin figure */}
        <div className="relative z-10 overflow-hidden">
          {/* Dark-mode Emberline molten ember-orange, scarlet & oxblood horizon atmosphere */}
          <div
            ref={heroGlowRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-0 hidden dark:block md:will-change-transform"
            style={{
              background:
                'radial-gradient(58% 48% at 68% 66%, rgba(244, 110, 16, 0.24) 0%, rgba(224, 10, 10, 0.22) 34%, rgba(116, 2, 2, 0.34) 58%, rgba(10, 8, 8, 0) 80%), radial-gradient(46% 32% at 58% 98%, rgba(244, 110, 16, 0.20) 0%, rgba(224, 10, 10, 0.14) 42%, transparent 76%), radial-gradient(48% 40% at 14% 18%, rgba(116, 2, 2, 0.28) 0%, transparent 72%)',
            }}
          />
          {/* Atmospheric receding veil dimming the Hero gently as About rises forward in Z-space */}
          <div
            ref={heroVeilRef}
            aria-hidden="true"
            style={{ opacity: 0 }}
            className="pointer-events-none absolute inset-0 z-20 bg-[#0B0A0C]/45 dark:bg-black/72"
          />
          <section
            ref={heroStageRef}
            className="relative z-10 mx-auto flex min-h-[100svh] max-w-[1840px] origin-bottom flex-col justify-between px-6 pt-28 pb-8 will-change-transform md:px-10 md:pt-32 md:pb-10 lg:px-14 xl:px-20 2xl:px-24"
          >
            <div className="my-auto grid grid-cols-1 items-center gap-12 py-6 md:py-8 lg:grid-cols-12 lg:gap-10 xl:gap-14">
              {/* Left column — Typographic anchor & actions (recedes gently upward on scroll) */}
              <div ref={heroLeftRef} className="will-change-transform lg:col-span-7">
                <p
                  className={`font-mono text-xs tracking-wide uppercase text-black/55 dark:text-white/55 ${
                    ready ? 'hero-stagger' : 'opacity-0'
                  }`}
                  style={{ animationDelay: '60ms' }}
                >
                  {PROFILE.role} · {PROFILE.location}
                </p>

                <h1 className="mt-5 font-display text-[clamp(2.9rem,6.2vw,7.6rem)] font-bold leading-[0.94] tracking-[-0.045em] text-[#0B0A0C] text-balance dark:text-[#F0EFEF]">
                  <ScrollRevealText
                    text="Code, AI &"
                    immediate
                    active={ready}
                    delayMs={100}
                    staggerMs={80}
                  />
                  <br />
                  <ScrollRevealText
                    text="Curiosity."
                    immediate
                    active={ready}
                    delayMs={240}
                    staggerMs={80}
                    wordClassName="font-serif italic font-normal text-[1.12em] leading-[0.9] text-[#E000A8] dark:text-[#FF6B2B]"
                  />
                </h1>

                <div
                  className={`mt-8 space-y-4 md:mt-10 ${ready ? 'hero-stagger' : 'opacity-0'}`}
                  style={{ animationDelay: '340ms' }}
                >
                  <p className="text-xl font-medium tracking-tight text-[#0B0A0C] dark:text-[#F0EFEF] md:text-2xl">
                    Minimal on the surface, curious underneath.
                  </p>
                  <p className="max-w-[54ch] text-[15px] leading-relaxed text-black/62 dark:text-white/62 md:text-base 2xl:max-w-[60ch] 2xl:text-lg">
                    I’m Neelesh Paira — pursuing a B.Tech in Computer Science &amp; Engineering at
                    KIIT University (Class of 2030). I’m early in my journey, exploring AI
                    engineering, automation, and software development by learning fundamentals and
                    building things along the way.
                  </p>
                </div>

                <div
                  className={`mt-8 flex flex-wrap items-center gap-4 ${
                    ready ? 'hero-stagger' : 'opacity-0'
                  }`}
                  style={{ animationDelay: '390ms' }}
                >
                  <Magnetic strength={0.2}>
                    <button
                      type="button"
                      onClick={() => handleNavSelect(navLinks[2])}
                      className="liquid-cta inline-flex cursor-pointer items-center gap-2 rounded-full px-6 py-3.5 text-sm font-semibold whitespace-nowrap shrink-0"
                    >
                      <span>Explore work</span>
                      <ArrowUpRight className="h-4 w-4" />
                    </button>
                  </Magnetic>

                  <button
                    type="button"
                    onClick={handleCopyEmail}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-black/15 bg-black/[0.03] px-5 py-3.5 font-mono text-xs font-medium text-[#0B0A0C] transition-colors hover:border-[#E000A8] hover:text-[#B80088] dark:border-white/15 dark:bg-white/[0.04] dark:text-[#F0EFEF] dark:hover:border-[#F46E10] dark:hover:text-[#FF8547] whitespace-nowrap shrink-0"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#B80088] dark:text-[#FF6B2B]" />
                        <span>Copied</span>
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

              {/* Right column — Interactive 3D Fresnel + halftone mannequin shader (counter-drifts forward) */}
              <div ref={heroRightRef} className="will-change-transform lg:col-span-5">
                <HeroMannequin3D isDark={isDark} ready={ready} />
              </div>
            </div>

          <div
            ref={heroMetaRef}
            className={`flex items-center justify-between gap-4 border-t border-black/10 pt-5 font-mono text-[11px] tabular-nums tracking-[0.06em] uppercase text-black/60 will-change-transform dark:border-white/10 dark:text-white/60 ${
              ready ? 'hero-stagger' : 'opacity-0'
            }`}
            style={{ animationDelay: '420ms' }}
          >
            <div className="flex items-center gap-4">
              <span>{istTime} IST IN</span>
              <span className="hidden sm:inline" aria-hidden="true">
                ·
              </span>
              <span ref={coordsRef} className="hidden sm:inline">
                0000 X  0000 Y
              </span>
            </div>
            <button
              type="button"
              onClick={() => handleNavSelect(navLinks[1])}
              className="cursor-pointer transition-colors hover:text-[#B80088] dark:hover:text-[#FF8547]"
            >
              Scroll ↓
            </button>
          </div>
          </section>
        </div>

        {/* Interactive About, Academics, Archery & Currently Exploring */}
        <AboutSection
          projects={projects}
          onOpenProject={setActiveProject}
          onOpenLightbox={handleOpenLightbox}
        />

        {/* Asymmetric 3D-Tilt & Parallax Projects + Explorations inside 3D Z-Axis Camera Stack */}
        <DepthStage className="z-10" tiltDeg={4.5} recedeScale={0.055} darkExitVeil>
        <section
          id="work"
          className="relative z-10 mx-auto max-w-[1840px] scroll-mt-24 px-6 py-24 md:px-10 md:py-32 lg:px-14 xl:px-20 2xl:px-24"
        >
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <p className="font-mono text-xs uppercase tracking-wide text-[#B80088] dark:text-[#FF6B2B]">
                Projects &amp; Explorations
              </p>
              <h2 className="mt-3 text-[clamp(2.1rem,4.1vw,4.5rem)] font-bold leading-[1.04] tracking-[-0.03em] text-[#0B0A0C] dark:text-[#F0EFEF]">
                <ScrollRevealText text="Turning ideas into working code." staggerMs={45} />
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center rounded-full border border-black/10 bg-black/[0.04] p-1 dark:border-white/10 dark:bg-white/[0.05]">
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  aria-label="Gallery view"
                  aria-pressed={viewMode === 'grid'}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    viewMode === 'grid'
                      ? 'bg-[#FFFBF6] text-[#0B0A0C] shadow-sm dark:bg-[#241816] dark:text-[#F0EFEF]'
                      : 'text-black/60 hover:text-[#0B0A0C] dark:text-white/60 dark:hover:text-[#F0EFEF]'
                  }`}
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                  <span>Gallery</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  aria-label="Index view"
                  aria-pressed={viewMode === 'list'}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    viewMode === 'list'
                      ? 'bg-[#FFFBF6] text-[#0B0A0C] shadow-sm dark:bg-[#241816] dark:text-[#F0EFEF]'
                      : 'text-black/60 hover:text-[#0B0A0C] dark:text-white/60 dark:hover:text-[#F0EFEF]'
                  }`}
                >
                  <List className="h-3.5 w-3.5" />
                  <span>Index</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setShowSavedOnly((prev) => !prev)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                  showSavedOnly
                    ? 'border-[#E000A8] bg-[#E000A8] text-white dark:border-[#F46E10] dark:bg-[#E0240A] dark:text-white'
                    : 'border-black/12 text-black/65 hover:border-black/35 dark:border-white/12 dark:text-white/65 dark:hover:border-white/35'
                }`}
              >
                <Bookmark className="h-3.5 w-3.5" fill={showSavedOnly ? 'currentColor' : 'none'} />
                <span className="font-mono tabular-nums">{savedIds.length}</span>
              </button>
            </div>
          </div>

          {projects.length > 1 && (
            <div
              role="tablist"
              aria-label="Filter projects by category"
              className="mt-8 flex flex-wrap items-center gap-1.5 border-y border-black/10 py-3.5 dark:border-white/10"
            >
              {PROJECT_CATEGORIES.map((category) => {
                const active = activeCategory === category && !showSavedOnly;
                return (
                  <button
                    key={category}
                    role="tab"
                    type="button"
                    aria-selected={active}
                    onClick={() => {
                      setShowSavedOnly(false);
                      setActiveCategory(category);
                    }}
                    className={`cursor-pointer rounded-full px-4 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[#0B0A0C] text-[#F4ECE2] dark:bg-[#E0240A] dark:text-white'
                        : 'text-black/60 hover:bg-black/[0.05] hover:text-[#0B0A0C] dark:text-white/60 dark:hover:bg-white/[0.08] dark:hover:text-[#F0EFEF]'
                    }`}
                  >
                    {category}
                  </button>
                );
              })}
            </div>
          )}

          {filteredProjects.length === 0 ? (
            <div className="mt-14 rounded-2xl border border-black/10 bg-[#ECE2D6]/75 px-6 py-20 text-center dark:border-white/10 dark:bg-[#140F0E]">
              <p className="font-serif italic text-2xl text-[#0B0A0C] dark:text-[#F0EFEF]">
                {showSavedOnly ? 'No saved entries yet.' : 'No entries in this category yet.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setShowSavedOnly(false);
                  setActiveCategory('All');
                }}
                className="mt-5 cursor-pointer rounded-full bg-[#0B0A0C] px-5 py-2.5 text-xs font-semibold text-[#F4ECE2] transition-colors hover:bg-[#E000A8] hover:text-white dark:bg-[#F0EFEF] dark:text-[#0A0808] dark:hover:bg-[#F46E10] dark:hover:text-white"
              >
                Show all entries
              </button>
            </div>
          ) : viewMode === 'grid' ? (
            <div className="mt-16 grid grid-cols-1 gap-y-20 md:mt-20 md:gap-y-28 lg:grid-cols-12 lg:gap-x-8">
              {filteredProjects.map((project, idx) => {
                const layout = GALLERY_OFFSETS[idx % GALLERY_OFFSETS.length];
                return (
                  <div key={project.id} className={layout.gridClass}>
                    <ParallaxProjectCard
                      project={project}
                      isSaved={savedIds.includes(project.id)}
                      onOpen={(p) => setActiveProject(p)}
                      onToggleSave={toggleBookmark}
                      aspectClass={layout.aspect}
                      parallaxStrength={layout.speed}
                      orderIndex={idx}
                    />
                  </div>
                );
              })}
            </div>
          ) : (
            <div
              onPointerMove={handleListPointerMove}
              onPointerLeave={() => setHoveredListProject(null)}
              className="relative mt-6 divide-y divide-black/10 border-b border-black/10 dark:divide-white/10 dark:border-white/10"
            >
              {filteredProjects.map((project) => {
                const isSaved = savedIds.includes(project.id);
                return (
                  <div
                    key={project.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => setActiveProject(project)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setActiveProject(project);
                      }
                    }}
                    onPointerEnter={() => setHoveredListProject(project)}
                    className="group grid cursor-pointer grid-cols-1 items-center gap-4 py-7 transition-colors hover:bg-black/[0.03] dark:hover:bg-white/[0.03] sm:grid-cols-12 sm:px-4"
                  >
                    <div className="flex items-center gap-5 sm:col-span-6">
                      <span className="font-mono text-xs tabular-nums text-[#B80088] dark:text-[#FF6B2B]">
                        {project.index}
                      </span>
                      <h3 className="text-xl font-semibold tracking-tight text-[#0B0A0C] transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-1.5 group-hover:text-[#B80088] dark:text-[#F0EFEF] dark:group-hover:text-[#FF8547] sm:text-2xl truncate">
                        {project.title}
                      </h3>
                    </div>

                    <div className="text-xs text-black/55 dark:text-white/55 sm:col-span-3">
                      {project.category} · {project.status}
                    </div>

                    <div className="flex items-center justify-between gap-4 sm:col-span-3 sm:justify-end">
                      {project.liveUrl && (
                        <a
                          href={project.liveUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Open live site for ${project.title}`}
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-wider text-[#B80088] transition-opacity hover:opacity-75 dark:text-[#FF6B2B]"
                        >
                          <span>Live</span>
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </a>
                      )}
                      <span className="font-mono text-sm tabular-nums text-black/60 dark:text-white/60">
                        {project.year}
                      </span>
                      <button
                        type="button"
                        aria-label={
                          isSaved
                            ? `Remove ${project.title} from saved`
                            : `Save ${project.title}`
                        }
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleBookmark(project.id);
                        }}
                        className={`cursor-pointer p-1 transition-colors ${
                          isSaved
                            ? 'text-[#B80088] dark:text-[#FF6B2B]'
                            : 'text-black/55 hover:text-[#0B0A0C] dark:text-white/55 dark:hover:text-[#F0EFEF]'
                        }`}
                      >
                        <Bookmark className="h-4 w-4" fill={isSaved ? 'currentColor' : 'none'} />
                      </button>
                      <ArrowUpRight className="h-4 w-4 text-black/55 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#B80088] dark:text-white/55 dark:group-hover:text-[#FF8547]" />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
        </DepthStage>

        {/* Sticky Horizontal Scroll-Cinema Journey */}
        <div className="relative z-10">
          <PinnedStatement onJumpTo={handleSmoothJumpTo} />
        </div>

        {/* Closing Contact Section with optical zoom-settle before Lift-Off Curtain Footer */}
        <section id="contact" className="relative z-10 scroll-mt-24 px-6 py-28 md:px-10 md:py-36 lg:px-14 xl:px-20 2xl:px-24">
          <div ref={contactInnerRef} className="mx-auto max-w-[1840px] origin-bottom md:will-change-transform">
            <h2 className="text-[clamp(2.6rem,6.8vw,7.8rem)] font-bold leading-[0.96] tracking-[-0.04em] text-[#0B0A0C] dark:text-[#F0EFEF]">
              <ScrollRevealText text="Always open to" staggerMs={60} />
              <br />
              <ScrollRevealText
                text="learn, build & collaborate."
                delayMs={180}
                staggerMs={65}
                wordClassName="font-serif italic font-normal text-[1.12em] leading-[0.9] text-[#E000A8] dark:text-[#FF6B2B]"
              />
            </h2>

            <Reveal delay={180} variant="scale">
              <p className="mt-8 max-w-[54ch] text-base leading-relaxed text-black/62 dark:text-white/62 md:text-lg 2xl:max-w-[60ch]">
                Reach out about hackathons, open-source ideas, AI experiments, or just to connect
                with another student who enjoys building things.
              </p>

              <div className="mt-10 flex flex-wrap items-center gap-4">
                <Magnetic strength={0.2}>
                  <button
                    type="button"
                    onClick={() => openContactWithSubject('')}
                    className="liquid-cta inline-flex cursor-pointer items-center gap-2 rounded-full px-7 py-4 text-sm font-semibold whitespace-nowrap shrink-0"
                  >
                    <span>Start a conversation</span>
                    <ArrowUpRight className="h-4 w-4" />
                  </button>
                </Magnetic>

                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-black/15 bg-[#ECE2D6] px-6 py-4 font-mono text-xs font-medium text-[#0B0A0C] transition-colors hover:border-[#E000A8] hover:text-[#B80088] dark:border-white/15 dark:bg-[#140F0E] dark:text-[#F0EFEF] dark:hover:border-[#F46E10] dark:hover:text-[#FF8547] whitespace-nowrap shrink-0"
                >
                  {copied ? (
                    <>
                      <Check className="h-4 w-4 text-[#B80088] dark:text-[#FF6B2B]" />
                      <span>Copied to clipboard</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4 opacity-60" />
                      <span>{PROFILE.email}</span>
                    </>
                  )}
                </button>
              </div>
            </Reveal>
          </div>
        </section>
      </main>

      {/* Lift-Off Curtain Reveal Footer */}
      <LiftOffFooter
        istTime={istTime}
        navLinks={navLinks}
        onNavigate={handleNavSelect}
        onOpenContact={() => openContactWithSubject('')}
        onOpenInbox={() => setInboxOpen(true)}
        onCopyEmail={handleCopyEmail}
        copied={copied}
      />

      <div
        ref={previewRef}
        aria-hidden="true"
        className={`pointer-events-none fixed top-0 left-0 z-40 hidden h-[210px] w-[300px] overflow-hidden rounded-xl border border-black/15 bg-[#FFFFFF] shadow-2xl transition-opacity duration-200 dark:border-white/20 dark:bg-[#140F0E] lg:block ${
          viewMode === 'list' && hoveredListProject ? 'opacity-100' : 'opacity-0'
        }`}
      >
        {hoveredListProject && (
          <ProjectArtwork project={hoveredListProject} interactiveZoom={false} />
        )}
      </div>

      <Suspense fallback={null}>
        {activeProject && (
          <ProjectModal
            project={activeProject}
            allProjects={projects}
            isBookmarked={savedIds.includes(activeProject.id)}
            onToggleBookmark={toggleBookmark}
            onClose={() => setActiveProject(null)}
            onSelectProject={(project) => setActiveProject(project)}
            onDiscuss={(title) => openContactWithSubject(title)}
          />
        )}

        {contactOpen && (
          <ContactDrawer
            open={contactOpen}
            initialSubject={contactSubject}
            onClose={() => setContactOpen(false)}
          />
        )}

        {inboxOpen && (
          <OwnerInboxModal
            open={inboxOpen}
            session={session}
            onClose={() => setInboxOpen(false)}
          />
        )}

        {lightbox && (
          <MediaLightbox
            items={lightbox.items}
            index={lightbox.index}
            onChangeIndex={(nextIndex) =>
              setLightbox((prev) => (prev ? { ...prev, index: nextIndex } : null))
            }
            onClose={() => setLightbox(null)}
          />
        )}
      </Suspense>
    </div>
  );
}
