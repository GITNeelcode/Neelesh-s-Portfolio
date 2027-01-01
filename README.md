# Neelesh Paira — Personal Portfolio

Personal portfolio of **Neelesh Paira**, a B.Tech Computer Science & Engineering student at KIIT University (Class of 2030) based in Kolkata, India — exploring AI engineering, automation, and software development.

**Live Site:** [neelesh-s-portfolio.vercel.app](https://neelesh-s-portfolio.vercel.app/)

---

## Highlights

- **Adaptive Dual-Mode Theme:** Automatically matches the visitor's device color scheme (`prefers-color-scheme`), with a manual override saved in `localStorage` and instant single-frame switching across **Light** (warm cream & orchid) and **Dark — Emberline** (obsidian, scarlet & ember orange).
- **Archery Sightline Preloader:** Canvas-based concentric target reticle that locks onto ring `10` and opens via a circular iris transition (tap/click or press `Space`/`Enter`/`Esc` to skip; respects `prefers-reduced-motion`).
- **Interactive 3D Turnaround Hero:** Draggable 4-angle armored suit showcase (Front, Right, Back, Left) with studio-background cutout, inertia coasting, orbital rings, and live core glow.
- **About & Exploration Workbench:** Switchable narrative lenses (*Snapshot*, *How I Learn*, *Beyond Tech*), interactive traits, scroll-linked academic timeline, CISCE National Archery photo gallery with lightbox, and a filterable list of tools and concepts currently being explored.
- **Work Showcase:** Toggle between asymmetric **Gallery** and compact **Index** views, filter by category, bookmark entries, inspect full project modals, and jump directly to live demos (featuring the Smart India Hackathon **Legal Metrology Verification** app at [lmovs.vercel.app](https://lmovs.vercel.app/)).
- **Journey Warp Tunnel:** Scroll-choreographed manifesto experience with arrow-split curtains, radial warp streaks, concentric sightline rings, and clickable beat anchors.
- **Contact Drawer & Optional Supabase Backend:** Slide-over contact drawer with optional attachment upload, project bookmark syncing, and a protected owner inbox modal (works cleanly with local fallback data even when Supabase environment variables are not set).
- **Mobile-First Performance:** Uses native touch scrolling on phones, a lightweight CSS dot grid instead of a sticky canvas on touch devices, lazy processing of secondary hero angles after initial reveal, simplified effects and GPU layer usage on narrow screens, and reduced-motion fallbacks everywhere.

---

## Tech Stack

- **Frontend:** [React 19](https://react.dev/), [TypeScript 7](https://www.typescriptlang.org/), [Vite 8](https://vite.dev/)
- **Styling:** [Tailwind CSS v4](https://tailwindcss.com/) (`@tailwindcss/vite`)
- **Smooth Scrolling (Desktop):** [Lenis](https://lenis.darkroom.engineering/)
- **Icons:** [Lucide React](https://lucide.dev/)
- **Backend (Optional):** [Supabase](https://supabase.com/) (`@supabase/supabase-js` — Postgres, RLS, Auth, Storage)
- **Hosting:** [Vercel](https://vercel.com/)

---

## Project Structure

```text
├── public/
│   ├── assets/               # Hero turnaround frames, portrait & archery photos
│   ├── favicon.svg
│   ├── og-preview.jpg        # Social share / OpenGraph preview image
│   ├── robots.txt
│   └── sitemap.xml
├── src/
│   ├── components/           # UI sections, modals, preloader, 3D hero & animations
│   ├── data/
│   │   └── portfolioData.ts  # Profile, projects, timeline, tools & photo registry
│   ├── lib/
│   │   ├── portfolioApi.ts   # Data fetching, bookmarks & contact submission helpers
│   │   └── supabase.ts       # Safe browser Supabase client (optional)
│   ├── App.tsx
│   ├── index.css             # Tailwind v4 theme tokens, glass styles & motion rules
│   └── main.tsx
├── supabase/
│   └── schema.sql            # Database schema, RLS policies & storage bucket setup
├── .env.example              # Safe template for environment variables
├── index.html                # SEO meta tags, JSON-LD & flash-free theme boot script
├── vercel.json               # SPA rewrites & security headers
└── vite.config.ts
```

---

## Getting Started

### Prerequisites

- **Node.js** `>= 22.0.0`
- **npm** (or **bun**)

### Local Setup

```bash
# 1. Clone the repository
git clone https://github.com/GITNeelcode/<your-repo-name>.git
cd <your-repo-name>

# 2. Install dependencies
npm install

# 3. Start the dev server (runs on http://localhost:3000)
npm run dev
```

### Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Starts the Vite dev server on port `3000` |
| `npm run build` | Builds the production bundle into `dist/` |
| `npm run preview` | Previews the production build locally |
| `npm run lint` | Runs TypeScript type-checking (`tsc --noEmit`) |
| `npm run clean` | Removes `dist/` and temporary build output |

---

## Optional: Supabase Setup

The portfolio works out of the box without any backend credentials. To enable database-backed projects, cloud bookmark syncing, the contact form backend, and the owner inbox:

1. Create a Supabase project and run [`supabase/schema.sql`](./supabase/schema.sql) in the **SQL Editor**.
2. Copy `.env.example` to `.env.local` (already gitignored) and fill in your public client values:

   ```env
   VITE_SUPABASE_URL="https://your-project.supabase.co"
   VITE_SUPABASE_PUBLISHABLE_KEY="your-publishable-or-anon-key"
   ```

3. Add the same two variables in your **Vercel → Project Settings → Environment Variables** and redeploy.

> **Security note:** Never put a `SUPABASE_SERVICE_ROLE_KEY` or `sb_secret_` key in any `VITE_*` variable. The client in `src/lib/supabase.ts` explicitly rejects secret keys in the browser.

---

## Keyboard Shortcuts

- `T` — Smooth scroll to top
- `B` — Smooth scroll to bottom
- `Space` / `Enter` / `Esc` — Skip the preloader animation

---

## Deployment

This project is configured for **Vercel** via `vercel.json` (SPA fallback rewrites + security headers including `X-Content-Type-Options`, `Referrer-Policy`, and `Permissions-Policy`).

Push changes to your connected GitHub branch and Vercel will automatically build (`npm run build`) and publish `dist/`.

---

## Connect

- **Portfolio:** [neelesh-s-portfolio.vercel.app](https://neelesh-s-portfolio.vercel.app/)
- **GitHub:** [@GITNeelcode](https://github.com/GITNeelcode)
- **LinkedIn:** [Neelesh Paira](https://www.linkedin.com/in/neelesh-paira-06209a426/)
- **Instagram:** [@n.laarp](https://www.instagram.com/n.laarp/)
- **Email:** [neeleshpaira@gmail.com](mailto:neeleshpaira@gmail.com)
