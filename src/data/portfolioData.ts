export type ProjectCategory =
  | 'All'
  | 'Hackathon'
  | 'Web & Systems';

export interface ProjectItem {
  id: string;
  index: string;
  title: string;
  subtitle: string;
  status: string;
  year: string;
  category: Exclude<ProjectCategory, 'All'>;
  context: string;
  artworkVariant: 'auction' | 'portfolio' | 'metrology';
  imageAlt: string;
  summary: string;
  explored: string;
  approach: string;
  takeaways: string;
  focusAreas: string[];
  tools: string[];
  highlights: { label: string; value: string }[];
  liveUrl?: string;
}

export interface ExploringGroup {
  group: string;
  note: string;
  items: string[];
}

export interface TimelineEntry {
  period: string;
  title: string;
  institution: string;
  detail: string;
}

export const PROFILE = {
  name: 'Neelesh Paira',
  shortName: 'NEELESH.PAIRA',
  email: 'neeleshpaira@gmail.com',
  location: 'Kolkata, West Bengal, India',
  university: 'KIIT University, Bhubaneswar',
  degree: 'B.Tech in Computer Science & Engineering',
  graduationYear: '2030',
  school: 'The Heritage School, Kolkata',
  higherEdGoals: 'Germany & Singapore',
  role: 'B.Tech CSE Student · KIIT University',
  socials: [
    { label: 'GitHub', href: 'https://github.com/GITNeelcode' },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/in/neelesh-paira-06209a426/' },
    { label: 'Instagram', href: 'https://www.instagram.com/n.laarp/' },
  ],
};

export const PROJECT_CATEGORIES: ProjectCategory[] = [
  'All',
  'Hackathon',
  'Web & Systems',
];

export const PROJECTS: ProjectItem[] = [
  {
    id: 'sih-legal-metrology',
    index: '01',
    title: 'Legal Metrology Verification',
    subtitle: 'Smart India Hackathon project for online verification workflows',
    status: 'Live · Built',
    year: '2026',
    category: 'Web & Systems',
    context: 'Smart India Hackathon',
    artworkVariant: 'metrology',
    imageAlt: 'Clean geometric balance line and verification grid motif illustrating legal metrology verification',
    liveUrl: 'https://lmovs.vercel.app/',
    summary:
      'Built for a Smart India Hackathon problem statement focused on modernizing Legal Metrology verification processes through structured online workflows.',
    explored:
      'How digital submission, record tracking, and clear status verification flows can reduce manual friction inside public compliance systems.',
    approach:
      'Mapped out the core verification steps and user roles involved, then built and deployed a working web interface at lmovs.vercel.app to make the workflow tangible and testable.',
    takeaways:
      'Built stronger appreciation for practical software engineering focused on real civic workflows, clarity of data states, and structured system design.',
    focusAreas: [
      'Workflow Analysis',
      'Civic Tech Research',
      'Verification Architecture',
      'Web Implementation',
    ],
    tools: ['Web Application', 'Process Mapping', 'Online Verification'],
    highlights: [
      { label: 'Status', value: 'Live Demo' },
      { label: 'Initiative', value: 'SIH Problem' },
      { label: 'Domain', value: 'Online Systems' },
    ],
  },
];

export const EXPLORING_GROUPS: ExploringGroup[] = [
  {
    group: 'Languages',
    note: 'Building fundamentals',
    items: ['Python', 'C', 'C++', 'JavaScript', 'TypeScript'],
  },
  {
    group: 'Web Development',
    note: 'Frontend to full-stack',
    items: ['HTML', 'CSS', 'React', 'Next.js', 'Node.js', 'Tailwind CSS'],
  },
  {
    group: 'AI & Automation',
    note: 'Curious & experimenting',
    items: ['LLM APIs', 'Agentic AI', 'MCP Servers', 'Claude & ChatGPT', 'AI Coding Agents', 'Intelligent Workflows'],
  },
  {
    group: 'Developer Tools',
    note: 'Daily environment',
    items: ['Git & GitHub', 'VS Code', 'Antigravity', 'Linux & Ubuntu', 'Command Line'],
  },
];

export const ACADEMIC_TIMELINE: TimelineEntry[] = [
  {
    period: '2026 — 2030',
    title: 'B.Tech in Computer Science & Engineering',
    institution: 'KIIT University, Bhubaneswar',
    detail: 'Studying core engineering and CS fundamentals while experimenting with AI, programming, and building practical projects.',
  },
  {
    period: 'Schooling',
    title: 'Senior Secondary Education',
    institution: 'The Heritage School, Kolkata',
    detail: 'Built curiosity across technology and competitive sport before beginning university.',
  },
  {
    period: 'Looking Ahead',
    title: 'Higher Education & Research Interests',
    institution: 'Germany & Singapore',
    detail: 'Exploring future graduate opportunities focused on AI engineering, software systems, and real-world research.',
  },
];

export const ARCHERY_HIGHLIGHTS = [
  'Competitive archery background beyond the screen',
  'CISCE National-level participation',
  'National-level second-place medal',
  'Represented West Bengal and the North East',
];

export const PERSONAL_TRAITS = [
  'Curious',
  'Experimental',
  'Ambitious',
  'Versatile',
  'Builder-oriented',
  'Learning-focused',
];

export const LONG_TERM_GOALS = [
  'Build strong software engineering fundamentals instead of relying blindly on generated code.',
  'Develop practical depth in AI engineering, LLM integrations, and agentic AI.',
  'Participate in more hackathons, collaborative builds, and open-source projects.',
  'Grow a real GitHub profile backed by finished, working applications.',
  'Explore research and higher education opportunities in Germany and Singapore.',
];

export interface AboutLens {
  id: 'snapshot' | 'mindset' | 'beyond';
  label: string;
  lead: string;
  caption: string;
}

export const ABOUT_LENSES: AboutLens[] = [
  {
    id: 'snapshot',
    label: 'Snapshot',
    lead: 'I’m from Kolkata and currently pursuing my B.Tech in Computer Science and Engineering at KIIT University. Rather than boxing myself into a single niche too early, I like exploring across AI, programming, automation, and the web to see how systems fit together.',
    caption: 'B.Tech CSE · Class of 2030 · Kolkata → Bhubaneswar',
  },
  {
    id: 'mindset',
    label: 'How I Learn',
    lead: 'I care about building real fundamentals instead of relying blindly on generated code. AI tools help me move faster and ask better questions, while reading docs, debugging by hand, and shipping small projects keep my understanding grounded.',
    caption: 'Fundamentals first · Experiment often · Stay honest about what I know',
  },
  {
    id: 'beyond',
    label: 'Beyond Tech',
    lead: 'Away from the terminal, competitive archery has shaped how I handle pressure and patience. Representing West Bengal and the North East at CISCE Nationals taught me to slow down, trust repetition, and focus on the next shot.',
    caption: 'CISCE National-level archery · National 2nd place medal',
  },
];

export const TRAIT_NOTES: Record<string, string> = {
  Curious: 'Always pulling threads across AI, web design, systems, and developer tools.',
  Experimental: 'Happy to try an unfamiliar framework or workflow just to see how it feels.',
  Ambitious: 'Working steadily toward strong software builds and higher studies in Germany or Singapore.',
  Versatile: 'Comfortable learning across frontend visuals, backend logic, and AI integrations.',
  'Builder-oriented': 'Turning ideas into working software matters more to me than keeping endless notes.',
  'Learning-focused': 'Optimizing for deep fundamentals rather than pretending to be an expert early.',
};

export const TOOL_NOTES: Record<string, string> = {
  Python: 'Go-to language for fundamentals, scripting, and AI experiments.',
  C: 'Learning low-level logic, memory concepts, and structured problem solving.',
  'C++': 'Building algorithmic thinking and sharper programming fundamentals.',
  JavaScript: 'Powering interactive behavior across the web apps I experiment with.',
  TypeScript: 'Adding safer structure to React projects so code stays clear as it grows.',
  HTML: 'Semantic markup and accessible structure as the base of every interface.',
  CSS: 'Layout craft, responsive design, and smooth motion without heavy overhead.',
  React: 'Component-driven UI thinking — powering this interactive portfolio.',
  'Next.js': 'Exploring modern full-stack routing and production web patterns.',
  'Node.js': 'Connecting frontends to backend routes and real application logic.',
  'Tailwind CSS': 'Rapid, consistent styling while keeping custom design tokens crisp.',
  'LLM APIs': 'Understanding how language models integrate cleanly into practical apps.',
  'Agentic AI': 'Fascinated by how autonomous workflows plan, call tools, and collaborate.',
  'MCP Servers': 'Exploring Model Context Protocol integrations that expand coding agents.',
  'Claude & ChatGPT': 'Daily learning companions for brainstorming, debugging, and code review.',
  'AI Coding Agents': 'Studying agent-assisted workflows while verifying and owning the code.',
  'Intelligent Workflows': 'Connecting automation with software to remove repetitive manual steps.',
  'Git & GitHub': 'Version control, collaborating on hackathon builds, and documenting progress.',
  'VS Code': 'Primary workspace for writing, reading, and debugging code every day.',
  Antigravity: 'Exploring modern agentic development environments and coding tools.',
  'Linux & Ubuntu': 'Getting comfortable with developer environments beyond standard GUIs.',
  'Command Line': 'Building faster habits with shell workflows and tooling basics.',
};

export const MARQUEE_ITEMS = [
  'Generalist by curiosity',
  'Kolkata · KIIT ’30',
  'Agentic AI & LLMs',
  'Web craft & motion',
  'Strong fundamentals',
  'Competitive archery',
  'Hackathon builder',
  'Always experimenting',
];

export interface PhotoItem {
  id: string;
  src: string;
  alt: string;
  caption?: string;
  focalPoint?: 'top' | 'center';
  objectPosition?: string;
  aspect?: 'portrait' | 'landscape' | 'square';
}

/**
 * Real photo registry — portrait slot holds Neelesh's About portrait;
 * archery slot holds Neelesh's real CISCE Nationals podium and medal photos.
 */
export const PORTFOLIO_PHOTOS: {
  portrait: PhotoItem[];
  archery: PhotoItem[];
} = {
  portrait: [
    {
      id: 'about-portrait',
      src: '/assets/aistudio/about_9ea1a27e.jpeg',
      alt: 'Portrait of Neelesh Paira wearing glasses and a black kurta with gold embroidery',
      caption: 'Neelesh Paira · Kolkata',
      objectPosition: '45% 28%',
      aspect: 'portrait',
    },
  ],
  archery: [
    {
      id: 'cisce-podium',
      src: '/assets/aistudio/stand_2930ce76.jpg',
      alt: 'CISCE Archery Nationals medal podium at Mar Athanasius International School',
      caption: 'CISCE Archery Nationals · Podium · Mar Athanasius International School',
      objectPosition: '36% 12%',
      aspect: 'landscape',
    },
    {
      id: 'cisce-medals',
      src: '/assets/aistudio/medals_6e37c1d1.jpg',
      alt: 'Neelesh Paira holding two national-level archery medals',
      caption: 'National-level archery medals · West Bengal & North East',
      objectPosition: '50% 24%',
      aspect: 'portrait',
    },
  ],
};

