# Portfolio revamp: design

Date: 2026-12-14. Branch: `astro-revamp`. Owner: Sujoy De.

## Intent and why

Replace the current single-page Bootstrap/jQuery portfolio (Matrix-green hero, "Cybersecurity Researcher", skill percentages, nine certificate cards) with a minimalist multi-page site aimed at **recruiters and hiring companies**. The owner's recent work is backend and AWS (three internships). The degree is cybersecurity. The site should read as "backend engineer with a security background", be skimmable in under a minute, and carry the resume in a better UI than the PDF. A small "fun" corner shows live personal data.

Inspiration: duyle.dev (one narrow centred column, status dot, live clock, tech tiles, playful widgets, little animation). Awwwards portfolios were reviewed, and heavy WebGL / 3D concept sites were explicitly **not** wanted.

## Goals

- Landing page is an overview: who, what role, availability, stack tiles, current job, one featured project, live widgets.
- Separate pages: Experience, Projects, Education, Resume. A Security page (CTF writeups, achievements) is a small extra.
- One data source for resume content (`src/data/*`) feeding every page and the resume page; no duplicated copy.
- Fast and light: near-zero JS except widgets; accessible; dark and light mode.
- Live widgets read public APIs. The only secret-bearing call (GitHub GraphQL) goes through a tiny server function so no token reaches the browser.
- Deploy to the existing Cloudflare Pages project (`sujoyde.pages.dev`); wrangler is already logged in locally.

## Non-goals

- No WebGL / Three.js / custom cursor / page transitions / smooth-scroll hijacking.
- No blog or CMS in this round.
- No contact form (mailto and links only).
- No analytics beyond what Cloudflare gives by default.

## Anti-goals (a failure even if it works)

- Reads as "cybersecurity student" first.
- Looks like a template or a dashboard of gimmicks; widgets overpower the experience section.
- Leaks the phone number or home address.
- Widgets break the page when an API is down.

## Constraints

- Static output (Astro) plus Cloudflare Pages Functions for the live endpoints.
- The repo is `desujoy.github.io` and currently serves a no-build site. The new site must build to a static `dist/` and still deploy to Cloudflare Pages. GitHub Pages is secondary (decide at deploy time).
- Current files (`index.html`, `assets/`, `vendor/`) move to a `legacy/` folder or are removed once the new site ships. They must not be deleted before the new site is verified.
- Resume source of truth: `~/code/resume/SujoyDe_Resume.tex`. Where the old site disagrees (CGPA 8.93 vs 9.01), the resume wins.

## Approaches considered

1. **Astro static + Cloudflare Pages Functions (chosen by owner).** Per-page files, shared layout, content data file, near-zero JS, widgets as small islands calling cached functions. Cost: a build step.
2. Next.js. Most room for rich interaction, but heavy for a minimal site.
3. Hand-written multi-page HTML, no build. Closest to today, but header/footer and resume data would be duplicated.

## Decided

- Framework: Astro, with TypeScript. Content in typed data files (or Astro content collections). Builder's call on which.
- Hosting: Cloudflare Pages with a Function for `/api/github`. The music widget calls ListenBrainz directly from the browser (its API sends `access-control-allow-origin: *`); an optional cached `/api/music` proxy is the builder's call.
- Pages: `/` overview, `/experience`, `/projects`, `/education`, `/resume`, plus `/security` (small).
- Resume page: renders the same data as the web pages, with a "Download PDF" link to the existing LaTeX-built PDF (copied in at build time or committed).
- Music: **ListenBrainz**, user `sujoyde` (verified: public, 1,865 listens, no API key needed to read). Widget shows now playing (`/1/user/sujoyde/playing-now`), last played, and top tracks. About five months of history, so no elaborate charts and no albums. Last.fm was rejected: its profile page sits behind a bot challenge, so scraping fails, and its API needs a key.
- Hero positioning: backend engineer, AWS, Kafka, Airflow, Terraform/EKS; security as a supporting line. Hero line: "I build backends and cloud infrastructure, with a cybersecurity foundation." Availability: green dot, "Open to work". Location: Kolkata, India, with a live IST clock.
- Contact: email and LinkedIn and GitHub only.

## My calls (accepted by the owner on 2026-12-14)

Proposed by me and accepted as written. The owner chose `docsec` as the fourth featured project and confirmed: open to work, Kolkata, hero line "I build backends and cloud infrastructure, with a cybersecurity foundation."

- **Visual style:** near-black / off-white, one accent colour, a monospace accent for labels and a clean sans for body, narrow centred column (about 720px), thin borders, subtle hover states. No terminal cosplay.
- **Featured projects (4):** `sigremove` (Rust + WASM, in-browser PDF cleaner), `simple-file-vault` (GraphQL API), KeySafe Vault (team of 5), and `docsec` (Web3, with `docsec-contracts`). Everything else goes in a compact "More on GitHub" list pulled from the GitHub API. Old drum-kit, Simon, and school projects are dropped.
- **Certificates:** collapsed into Education / Security as a short list (Google IT certificate, CTF results). The nine certificate image cards are dropped.
- **Widgets, in priority order:** (1) live clock with "Kolkata" and availability dot, (2) ListenBrainz now playing / top tracks, (3) GitHub contribution strip. Further ideas, to be added later if wanted: a coding-time tracker (WakaTime), a "stack I use" tile grid with hover, a keyboard-shortcut nav.
- **Google Health:** probably not available; Google Fit's web API is being shut down and Health Connect is Android-only. Not part of this round. The builder should verify and, if a web API turns out to exist, propose it separately.
- **Phone and home address:** not published.
- **Dark mode:** default dark, with a toggle that respects `prefers-color-scheme` and persists.

## Builder-check answers (my calls, marked as such)

- **Content source:** transcribe `~/code/resume/SujoyDe_Resume.tex` by hand into `src/data/*` (Kirat IT Solutions, KwkJob AI, Visakwik, skills, KeySafe Vault, achievements, certification). No parser. Copy `SujoyDe_Resume.pdf` into `public/` and commit it. The web resume page follows the PDF's section order and wording; where the old site differs, the resume wins.
- **Deploy gate:** the build stops at a verified local build plus a Cloudflare *preview* deploy. Deploying to production (`sujoyde.pages.dev`), merging `astro-revamp` into `main`, and removing or moving the legacy files each need the owner's explicit go-ahead.
- **Secrets:** the music widget needs none. The GitHub contribution strip uses the GraphQL API with an optional token set as a Cloudflare Pages secret, and hides itself if the call fails or the token is missing. Every widget needs a graceful offline state.
- **Lighthouse above 95 on mobile:** a goal, not a hard gate. Widgets load lazily after the main content.

## Left to the builder

- Astro version, content-collections vs plain data modules, styling approach (plain CSS vs Tailwind), icon source (the old Font Awesome kit returns 403, so do not reuse it).
- Exact copy for the hero line and project blurbs, drawn from the resume and GitHub READMEs.
- Caching TTLs, error fallbacks, and the widget's loading states.
- The mechanism for the resume PDF and its filename.
- Deployment commands and whether to keep GitHub Pages in parallel.

## Success

A recruiter opens the site, understands in ten seconds that Sujoy is a backend engineer with AWS and security depth, can open Experience and Projects in one click each, can download or view the resume, and finds one or two small playful details (now playing, live clock) that feel intentional. Lighthouse performance, accessibility and SEO scores above 95 on mobile.
