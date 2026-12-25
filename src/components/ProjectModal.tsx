import { useEffect } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, Bookmark, X } from 'lucide-react';
import { ProjectItem } from '../data/portfolioData';
import { ProjectArtwork } from './ProjectArtwork';

interface ProjectModalProps {
  project: ProjectItem | null;
  allProjects: ProjectItem[];
  isBookmarked: boolean;
  onToggleBookmark: (id: string) => void;
  onClose: () => void;
  onSelectProject: (project: ProjectItem) => void;
  onDiscuss: (projectTitle: string) => void;
}

export function ProjectModal({
  project,
  allProjects,
  isBookmarked,
  onToggleBookmark,
  onClose,
  onSelectProject,
  onDiscuss,
}: ProjectModalProps) {
  useEffect(() => {
    if (!project) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const rawIdx = allProjects.findIndex((p) => p.id === project.id);
    const currentIdx = rawIdx >= 0 ? rawIdx : 0;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight' && allProjects.length > 1) {
        onSelectProject(allProjects[(currentIdx + 1) % allProjects.length]);
      } else if (e.key === 'ArrowLeft' && allProjects.length > 1) {
        onSelectProject(allProjects[(currentIdx - 1 + allProjects.length) % allProjects.length]);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [project, allProjects, onClose, onSelectProject]);

  if (!project) return null;

  const rawIdx = allProjects.findIndex((p) => p.id === project.id);
  const currentIdx = rawIdx >= 0 ? rawIdx : 0;
  const prevProject = allProjects[(currentIdx - 1 + allProjects.length) % allProjects.length];
  const nextProject = allProjects[(currentIdx + 1) % allProjects.length];

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 p-3 backdrop-blur-md dark:bg-black/80 sm:p-6 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="case-study-title"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-black/10 bg-[#F4ECE2] shadow-2xl dark:border-white/10 dark:bg-[#0F0B0B] animate-modal-rise"
      >
        <div className="flex shrink-0 items-center justify-between gap-4 border-b border-black/10 px-5 py-4 dark:border-white/10 sm:px-8">
          <div className="flex items-center gap-3 font-mono text-xs text-black/60 dark:text-white/60 truncate">
            <span className="tabular-nums text-[#B80088] dark:text-[#FF6B2B]">{project.index}</span>
            <span aria-hidden="true">/</span>
            <span>{project.category}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{project.year}</span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onToggleBookmark(project.id)}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                isBookmarked
                  ? 'border-[#E000A8]/40 bg-[#E000A8]/12 text-[#A00076] dark:border-[#F46E10]/50 dark:bg-[#E0240A]/15 dark:text-[#FF6B2B]'
                  : 'border-black/15 bg-transparent text-[#0B0A0C] hover:border-black/35 dark:border-white/15 dark:text-[#F0EFEF] dark:hover:border-white/35'
              }`}
            >
              <Bookmark className="h-3.5 w-3.5" fill={isBookmarked ? 'currentColor' : 'none'} />
              <span>{isBookmarked ? 'Saved' : 'Save'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close project details"
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-black/15 text-[#0B0A0C] transition-colors hover:border-[#E000A8] hover:text-[#B80088] dark:border-white/15 dark:text-[#F0EFEF] dark:hover:border-[#F46E10] dark:hover:text-[#FF8547]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-7 sm:px-8 sm:py-10">
          <div className="max-w-3xl">
            <h2
              id="case-study-title"
              className="text-3xl font-bold tracking-tight text-[#0B0A0C] dark:text-[#F0EFEF] sm:text-5xl text-balance"
            >
              {project.title}
            </h2>
            <p className="mt-3 font-serif italic text-xl text-black/65 dark:text-white/65 sm:text-2xl">
              {project.subtitle}
            </p>
          </div>

          <dl className="mt-8 grid grid-cols-2 gap-x-8 gap-y-4 border-y border-black/10 py-5 text-sm dark:border-white/10 sm:grid-cols-3">
            <div>
              <dt className="font-mono text-[11px] uppercase tracking-wide text-black/50 dark:text-white/50">
                Context
              </dt>
              <dd className="mt-1 font-medium text-[#0B0A0C] dark:text-[#F0EFEF]">
                {project.context}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[11px] uppercase tracking-wide text-black/50 dark:text-white/50">
                Status
              </dt>
              <dd className="mt-1 font-medium text-[#B80088] dark:text-[#FF6B2B]">
                {project.status}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[11px] uppercase tracking-wide text-black/50 dark:text-white/50">
                Year
              </dt>
              <dd className="mt-1 font-mono text-[13px] tabular-nums text-[#0B0A0C] dark:text-[#F0EFEF]">
                {project.year}
              </dd>
            </div>
          </dl>

          <div className="mt-8 aspect-[16/9] w-full overflow-hidden rounded-xl border border-black/10 dark:border-white/10">
            <ProjectArtwork project={project} interactiveZoom={false} />
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 border-b border-black/10 pb-8 dark:border-white/10 sm:grid-cols-3">
            {project.highlights.map((item) => (
              <div key={item.label}>
                <p className="font-mono text-xl font-medium text-[#B80088] dark:text-[#FF6B2B] sm:text-2xl">
                  {item.value}
                </p>
                <p className="mt-1 text-xs uppercase tracking-wide text-black/55 dark:text-white/55">
                  {item.label}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-10 grid grid-cols-1 gap-10 md:grid-cols-12">
            <div className="space-y-8 md:col-span-8">
              <section>
                <h3 className="font-mono text-xs uppercase tracking-wide text-black/50 dark:text-white/50">
                  Overview
                </h3>
                <p className="mt-2.5 max-w-[68ch] text-[15px] leading-relaxed text-[#1E1F1E] dark:text-white/85">
                  {project.summary}
                </p>
              </section>
              <section>
                <h3 className="font-mono text-xs uppercase tracking-wide text-black/50 dark:text-white/50">
                  What I Explored
                </h3>
                <p className="mt-2.5 max-w-[68ch] text-[15px] leading-relaxed text-black/70 dark:text-white/70">
                  {project.explored}
                </p>
              </section>
              <section>
                <h3 className="font-mono text-xs uppercase tracking-wide text-black/50 dark:text-white/50">
                  How I Approached It
                </h3>
                <p className="mt-2.5 max-w-[68ch] text-[15px] leading-relaxed text-black/70 dark:text-white/70">
                  {project.approach}
                </p>
              </section>
              <section>
                <h3 className="font-mono text-xs uppercase tracking-wide text-black/50 dark:text-white/50">
                  Key Takeaways
                </h3>
                <p className="mt-2.5 max-w-[68ch] text-[15px] leading-relaxed text-[#0B0A0C] dark:text-[#F0EFEF]">
                  {project.takeaways}
                </p>
              </section>
            </div>

            <aside className="space-y-8 md:col-span-4">
              <div>
                <h3 className="font-mono text-xs uppercase tracking-wide text-black/50 dark:text-white/50">
                  Areas Involved
                </h3>
                <ul className="mt-3 space-y-2 border-t border-black/10 pt-3 text-sm text-[#1E1F1E] dark:border-white/10 dark:text-white/85">
                  {project.focusAreas.map((item) => (
                    <li
                      key={item}
                      className="border-b border-black/8 pb-2 dark:border-white/8"
                    >
                      {item}
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="font-mono text-xs uppercase tracking-wide text-black/50 dark:text-white/50">
                  Tools &amp; Concepts
                </h3>
                <p className="mt-3 font-mono text-xs leading-relaxed text-black/70 dark:text-white/70">
                  {project.tools.join(' · ')}
                </p>
              </div>

              <div className="space-y-2.5 pt-2">
                {project.liveUrl && (
                  <a
                    href={project.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="liquid-cta inline-flex w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold whitespace-nowrap"
                  >
                    <span>Visit live site</span>
                    <ArrowUpRight className="h-4 w-4" />
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onDiscuss(project.title);
                  }}
                  className={
                    project.liveUrl
                      ? 'inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-black/15 bg-transparent px-5 py-3 text-sm font-medium text-[#0B0A0C] transition-colors hover:border-[#E000A8] hover:text-[#B80088] dark:border-white/15 dark:text-[#F0EFEF] dark:hover:border-[#F46E10] dark:hover:text-[#FF8547] whitespace-nowrap'
                      : 'liquid-cta inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold whitespace-nowrap'
                  }
                >
                  <span>Talk about this</span>
                  <ArrowUpRight className="h-4 w-4" />
                </button>
              </div>
            </aside>
          </div>
        </div>

        {allProjects.length > 1 && (
          <div className="flex shrink-0 items-center justify-between gap-4 border-t border-black/10 bg-[#ECE2D6] px-5 py-4 dark:border-white/10 dark:bg-[#0A0808] sm:px-8">
            <button
              type="button"
              onClick={() => onSelectProject(prevProject)}
              className="group inline-flex min-w-0 cursor-pointer items-center gap-2 text-left text-sm text-black/60 transition-colors hover:text-[#0B0A0C] dark:text-white/60 dark:hover:text-[#F0EFEF]"
            >
              <ArrowLeft className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:-translate-x-1" />
              <span className="truncate">{prevProject.title}</span>
            </button>

            <button
              type="button"
              onClick={() => onSelectProject(nextProject)}
              className="group inline-flex min-w-0 cursor-pointer items-center gap-2 text-right text-sm text-black/60 transition-colors hover:text-[#0B0A0C] dark:text-white/60 dark:hover:text-[#F0EFEF]"
            >
              <span className="truncate">{nextProject.title}</span>
              <ArrowRight className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-1" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
