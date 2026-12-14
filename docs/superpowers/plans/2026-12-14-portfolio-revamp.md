# Portfolio Revamp Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the single-page Bootstrap portfolio with a minimalist multi-page Astro site (overview, experience, projects, education, resume, security) with three small live widgets.

**Architecture:** Astro static site in the repo root, all resume content in typed data modules under `src/data/` that every page reads. Widgets are small client scripts; the music widget calls ListenBrainz directly from the browser, the GitHub strip calls a Cloudflare Pages Function (`functions/api/github.ts`) that holds an optional token. Pure logic (data shaping, formatting, fetch wrappers) lives in `src/lib/` and is unit-tested with Vitest; pages are verified by build plus browser checks.

**Tech Stack:** Astro (latest 5.x or newer stable), TypeScript, plain CSS with custom properties, Vitest, Cloudflare Pages + Functions, wrangler (already logged in).

**Spec:** `docs/superpowers/specs/2026-12-14-portfolio-revamp-design.md`

## Global Constraints

- Branch is `astro-revamp`. Never commit to `main`; never merge it.
- Every commit message ends with the line `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`. Git author identity must be configured before the first commit (ask the owner if `git config user.email` is empty; do not invent one).
- Hero line, exact: "I build backends and cloud infrastructure, with a cybersecurity foundation."
- Availability: green dot with "Open to work". Location: "Kolkata, India" with a live IST (`Asia/Kolkata`) clock.
- Do NOT publish the phone number (the +91 mobile number on the resume) or any home address anywhere in `src/`, `public/` or generated HTML. Public contact: email `sujoydeofficial@gmail.com`, `linkedin.com/in/sujoy-de`, `github.com/desujoy`.
- CGPA is 9.01/10 (resume wins over the old site's 8.93).
- Featured projects, in order: `sigremove`, `simple-file-vault`, KeySafe Vault, `docsec`. Old drum-kit, Simon, school and certificate-card content is dropped.
- Music source is ListenBrainz user `sujoyde`, base URL `https://api.listenbrainz.org`. No Last.fm anywhere.
- No WebGL, custom cursor, page transitions, smooth-scroll libraries, jQuery, Bootstrap or Font Awesome kit.
- Default theme dark; toggle persists in `localStorage` key `theme` and respects `prefers-color-scheme` when unset.
- Do not delete or move `index.html`, `assets/`, `vendor/`, `index.original.html`, `manifest.json`, `sitemap.xml` or the Google verification file. The legacy cleanup is gated on owner approval (Task 11).
- Do not deploy to production (`sujoyde.pages.dev` main) or merge. Preview deploys only.

## Review Focus

1. ListenBrainz `playing-now` returns zero listens (the common case): widget shows "last played" instead of a blank or a crash. Tested in Task 8.
2. ListenBrainz stats endpoint returns HTTP 204 (stats not computed yet) or the request fails or times out: widget degrades to a small "music offline" line and the page still renders. Tested in Task 8.
3. Non-ASCII track and artist names (e.g. Japanese "森の小さなレストラン") and very long names: rendered without mojibake, truncated with ellipsis rather than overflowing the card on a 360px screen. Tested in Task 8.
4. GitHub token missing or GitHub returns an error: `/api/github` returns a non-200 and the strip removes itself instead of showing an empty grid. Tested in Task 9.
5. Visitors with JavaScript disabled or `prefers-reduced-motion`: all content is readable, widgets show static fallbacks, no flash of the wrong theme on load. Tested in Tasks 3 and 7.

---

## File Structure

```
package.json, astro.config.mjs, tsconfig.json, vitest.config.ts, .gitignore
public/                          favicon files, SujoyDe_Resume.pdf, robots.txt, og image
functions/api/github.ts          Cloudflare Pages Function (GraphQL proxy)
src/data/types.ts                shared types
src/data/profile.ts              name, hero line, availability, location, links
src/data/experience.ts           3 internships
src/data/projects.ts             featured + more-on-GitHub fallbacks
src/data/education.ts, skills.ts, achievements.ts
src/lib/clock.ts                 formatIst(date): string
src/lib/listenbrainz.ts          fetchNowPlaying/Recent/TopTracks + shaping
src/lib/github.ts                shapeContributions(graphqlJson) used by the Function and tests
src/layouts/Base.astro           html shell, meta, theme boot script
src/components/                  Header, Footer, ThemeToggle, Section, StackTiles, ExperienceItem, ProjectCard
src/components/widgets/          Clock.astro, NowPlaying.astro, GithubStrip.astro
src/styles/global.css            tokens + base styles
src/pages/                       index, experience, projects, education, resume, security, 404
tests/                           vitest specs (data, clock, listenbrainz, github)
```

---

### Task 1: Scaffold Astro and tooling

**Files:**
- Create: `package.json`, `astro.config.mjs`, `tsconfig.json`, `vitest.config.ts`, `.gitignore`, `src/pages/index.astro` (placeholder)
- Modify: none of the legacy files

**Interfaces:**
- Produces: `npm run dev|build|check|test`; `dist/` as the build output directory.

- [ ] **Step 1:** In the repo root run `npm create astro@latest . -- --template minimal --no-install --no-git --typescript strict --yes` (the root contains legacy files; if the CLI refuses a non-empty directory, scaffold in a temp dir and copy only `package.json`, `astro.config.mjs`, `tsconfig.json`, `src/`). Then `npm install` and add `vitest` and `@astrojs/check` as dev dependencies.
- [ ] **Step 2:** Set `site: "https://sujoyde.pages.dev"` in `astro.config.mjs`, `output: "static"`. Add npm scripts `check` (`astro check`) and `test` (`vitest run`).
- [ ] **Step 3:** `.gitignore` must cover `node_modules`, `dist`, `.astro`, `.wrangler`, `.dev.vars`.
- [ ] **Step 4:** Verify `npm run build` exits 0 and `dist/index.html` exists; `npm run test` exits 0 with a trivial `tests/smoke.test.ts` asserting `1 + 1 === 2`, which you delete in Task 2.
- [ ] **Step 5:** Commit `chore: scaffold astro and vitest`.

### Task 2: Data layer

**Files:**
- Create: `src/data/types.ts`, `profile.ts`, `experience.ts`, `projects.ts`, `education.ts`, `skills.ts`, `achievements.ts`
- Test: `tests/data.test.ts`

**Interfaces:**
- Produces (in `types.ts`):
  - `Profile { name: string; hero: string; role: string; availability: { open: boolean; label: string }; location: { label: string; timeZone: string }; email: string; links: { label: string; href: string }[] }`
  - `Experience { company: string; companyUrl?: string; role: string; period: string; place: string; bullets: string[]; stack: string[] }`
  - `Project { slug: string; name: string; blurb: string; stack: string[]; repo: string; demo?: string; featured: boolean }`
  - `Education { school: string; period: string; degree: string; score: string }`
  - `SkillGroup { label: string; items: string[] }`, `Achievement { title: string; detail: string; href?: string }`
  - modules export `profile`, `experience: Experience[]`, `projects: Project[]`, `education: Education[]`, `skillGroups: SkillGroup[]`, `achievements: Achievement[]`.

- [ ] **Step 1: Write failing tests** in `tests/data.test.ts`: (a) `experience.map(e => e.company)` equals `["Kirat IT Solutions","KwkJob AI","Visakwik"]` in that order; (b) each experience has at least 4 bullets; (c) `JSON.stringify` of every data export contains neither `<phone number>` nor `Bally` nor `Howrah`; (d) `education[0].score` contains `9.01`; (e) featured project slugs, in order, are `["sigremove","simple-file-vault","keysafe-vault","docsec"]`; (f) `profile.hero` equals the exact hero line from Global Constraints; (g) `skillGroups` has labels `Languages, Backend, Cloud & DevOps, Automation`.
- [ ] **Step 2:** Run `npm run test`; expect FAIL (modules missing).
- [ ] **Step 3:** Transcribe content from `~/code/resume/SujoyDe_Resume.tex` into the data modules, copying bullets verbatim (strip LaTeX markup). Experience periods: Feb 2026 – Present (Kirat IT Solutions, Backend Developer Intern, Hybrid, Kolkata); Aug 2025 – Feb 2026 (KwkJob AI, Software Engineer Intern, Remote); Mar 2025 – Aug 2025 (Visakwik, SDE Intern, Backend, Remote). Education: VIT Bhopal University 2022–2026 B.Tech CSE, CGPA 9.01/10; Uttarpara Model School (H.S.) 2014–2022, Class XII 94% | Class X 92.8%. Achievements: Apoorv CTF 2024 (40th of 300+ teams, IIIT Kottayam), Cyber Apocalypse 2023 (14 of 74, Hack The Box), Google IT Professional Certificate (96.75%) with the resume's verification links. Project blurbs: write one factual sentence each from the repo READMEs (`gh repo view desujoy/<name>`); KeySafe Vault repo is `keysafe-vault/keysafe-vault` and uses the resume's four bullets as its blurb source; `docsec` pairs with `docsec-contracts`.
- [ ] **Step 4:** Run `npm run test`; expect PASS. Delete `tests/smoke.test.ts`.
- [ ] **Step 5:** Commit `feat: add typed resume data`.

### Task 3: Base layout, theme and global styles

**Files:**
- Create: `src/styles/global.css`, `src/layouts/Base.astro`, `src/components/Header.astro`, `Footer.astro`, `ThemeToggle.astro`, `Section.astro`
- Move: `assets/img/dp.jpeg` → copy to `public/dp.jpeg`; favicons from `assets/img/` → copy into `public/` (copy, not move)

**Interfaces:**
- Consumes: `profile` from `src/data/profile.ts`.
- Produces: `Base.astro` props `{ title: string; description?: string; path: string }` with a default slot; `Section.astro` props `{ title: string; id?: string }` with a default slot. Header nav links: Experience, Projects, Education, Resume, Security, plus the theme toggle; the current page link has `aria-current="page"`.

- [ ] **Step 1:** In `global.css` define CSS custom properties for both themes (`--bg`, `--fg`, `--muted`, `--border`, `--accent`), a monospace stack for labels and a system sans stack for body, content column `max-width: 720px` centred, thin 1px borders, visible `:focus-visible` outlines, and `@media (prefers-reduced-motion: reduce)` disabling all transitions.
- [ ] **Step 2:** `Base.astro` includes an inline blocking script in `<head>` that sets `document.documentElement.dataset.theme` from `localStorage.theme`, falling back to `prefers-color-scheme`, falling back to `dark`, before first paint (prevents a theme flash). Include meta description, canonical URL from `Astro.site`, Open Graph tags, and `<noscript>` safe markup.
- [ ] **Step 3:** `ThemeToggle.astro` is a `<button aria-label="Toggle theme">` that flips `data-theme` and writes `localStorage.theme`.
- [ ] **Step 4:** Verify: `npm run build`, then `npx astro preview` and with chrome-devtools MCP load `/` at 1280px and 360px; confirm no horizontal scroll, toggle works and persists across reload, and no theme flash (reload with `emulate` colorScheme light and dark). Save screenshots to the scratchpad directory.
- [ ] **Step 5:** Commit `feat: base layout, theme toggle, global styles`.

### Task 4: Landing page (static parts)

**Files:**
- Create: `src/components/StackTiles.astro`, `src/pages/index.astro` (replace placeholder)

**Interfaces:**
- Consumes: `profile`, `experience[0]`, featured `projects[0]`, `skillGroups`, `Section`, `Base`.
- Produces: element ids used by Tasks 7–9: `#clock-slot`, `#music-slot`, `#github-slot` inside the landing page.

- [ ] **Step 1:** Layout in order: avatar + name + hero line + "Open to work" green dot; one-paragraph intro (2 sentences, from resume facts only); `StackTiles` grid of 8 tiles (Python, TypeScript, Go, Rust, AWS, Kubernetes, Kafka, PostgreSQL) using inline SVG or plain text tiles, no icon kit; "Now" block (current role at Kirat IT Solutions linking to `/experience`); featured project block (`sigremove`) linking to `/projects`; three empty slot containers with the ids above; footer links.
- [ ] **Step 2:** Verify with `npm run build` and chrome-devtools: the page contains the exact hero line, the dot has accessible text (not colour only), and the page weighs under 100 KB transferred with JS disabled.
- [ ] **Step 3:** Commit `feat: landing page`.

### Task 5: Experience, Education, Resume and Security pages

**Files:**
- Create: `src/components/ExperienceItem.astro`, `src/pages/experience.astro`, `education.astro`, `resume.astro`, `security.astro`, `src/pages/404.astro`
- Create: `public/SujoyDe_Resume.pdf` (copy from `~/code/resume/SujoyDe_Resume.pdf`)

**Interfaces:**
- Consumes: `experience`, `education`, `skillGroups`, `achievements`, `projects`, `profile`, `Section`, `Base`.
- Produces: `ExperienceItem.astro` props `{ item: Experience }`.

- [ ] **Step 1:** `experience.astro` renders each `Experience` with role, company (linked when `companyUrl`), period, place, bullets and a stack chip row. `education.astro` renders `education`. `security.astro` renders `achievements` plus links to the `desujoy/hackthebox` and `desujoy/picoctf` writeup repos.
- [ ] **Step 2:** `resume.astro` renders, in the PDF's section order (Education, Experience, Technical Skills, Projects, Achievements, Certifications), the same data, with a "Download PDF" link to `/SujoyDe_Resume.pdf` and print styles (`@media print`: hide header/footer and toggle, black on white). Projects here are the KeySafe Vault entry only, as on the PDF.
- [ ] **Step 3:** `404.astro` is a short friendly page with a link home.
- [ ] **Step 4:** Verify: build succeeds; `grep -R "<phone number>" dist` returns nothing; the resume page printed via chrome-devtools `emulate` print media fits two pages or fewer.
- [ ] **Step 5:** Commit `feat: experience, education, resume, security pages`.

### Task 6: Projects page

**Files:**
- Create: `src/components/ProjectCard.astro`, `src/pages/projects.astro`

**Interfaces:**
- Consumes: `projects`, `Base`, `Section`.
- Produces: `ProjectCard.astro` props `{ project: Project }`.

- [ ] **Step 1:** Featured projects as cards (name, blurb, stack chips, Source and optional Demo links). A "More on GitHub" list below uses the non-featured entries from `projects` (include `kushiro`, `bento-restro`, `unknown-bot`, `crypto-quest`, `rustic-retouch`, `lifemeter`, `khaborer-sandhane`, each with one-line descriptions), rendered as a compact list; no runtime GitHub API call.
- [ ] **Step 2:** Verify at 360px that long names wrap and nothing overflows horizontally; check with chrome-devtools `resize_page`.
- [ ] **Step 3:** Commit `feat: projects page`.

### Task 7: Clock widget

**Files:**
- Create: `src/lib/clock.ts`, `src/components/widgets/Clock.astro`
- Test: `tests/clock.test.ts`
- Modify: `src/pages/index.astro` (mount into `#clock-slot`)

**Interfaces:**
- Produces: `formatTime(date: Date, timeZone: string): string` returning e.g. `10:46 PM IST`-style 12-hour time with the zone abbreviation; `Clock.astro` takes no props and reads `profile.location`.

- [ ] **Step 1: Write failing tests:** `formatTime(new Date("2026-12-14T17:16:00Z"), "Asia/Kolkata")` contains `10:46` and `PM`; same instant with `"UTC"` contains `5:16` and `PM`.
- [ ] **Step 2:** Run `npm run test -- clock`; expect FAIL.
- [ ] **Step 3:** Implement `formatTime` in `src/lib/clock.ts` using `Intl.DateTimeFormat` with `timeZoneName: "short"`.
- [ ] **Step 4:** `Clock.astro` renders the location label and a server-rendered initial time (build time is stale, so mark it `aria-hidden` until JS runs and show only "Kolkata, India" without JS); a small script updates the time every 30 s (every minute is enough; no per-second ticking, so reduced-motion needs no special case).
- [ ] **Step 5:** Run tests (PASS) and verify in the browser that the displayed time matches `date` in `Asia/Kolkata`. Commit `feat: clock widget`.

### Task 8: ListenBrainz now-playing widget

**Files:**
- Create: `src/lib/listenbrainz.ts`, `src/components/widgets/NowPlaying.astro`
- Test: `tests/listenbrainz.test.ts`
- Modify: `src/pages/index.astro` (mount into `#music-slot`)

**Interfaces:**
- Produces:
  - `type Track = { title: string; artist: string }`
  - `type MusicState = { nowPlaying: Track | null; lastPlayed: Track | null; top: (Track & { count: number })[] }`
  - `getMusicState(user: string, fetchFn?: typeof fetch): Promise<MusicState>` that never throws; on any failure rejects nothing and returns `{ nowPlaying: null, lastPlayed: null, top: [] }`.
  - Endpoints: `GET /1/user/{user}/playing-now`, `GET /1/user/{user}/listens?count=1`, `GET /1/stats/user/{user}/recordings?range=all_time&count=5`. Response shapes: `payload.listens[].track_metadata.{track_name,artist_name}`; `payload.recordings[].{track_name,artist_name,listen_count}`.

- [ ] **Step 1: Write failing tests** with an injected fake `fetchFn`: (a) playing-now has one listen → `nowPlaying` set; (b) playing-now has zero listens and `listens` has one → `nowPlaying` null, `lastPlayed` set; (c) stats returns HTTP 204 with empty body → `top` equals `[]` and the other fields are still filled; (d) a fetch that rejects → returns the all-empty state without throwing; (e) a track named `森の小さなレストラン - Mori no chiisana restaurant` round-trips unchanged; (f) a request that does not resolve within 5 s (use fake timers) aborts and returns the empty state.
- [ ] **Step 2:** Run `npm run test -- listenbrainz`; expect FAIL.
- [ ] **Step 3:** Implement `getMusicState` with `Promise.allSettled` over the three calls, each guarded by `AbortSignal.timeout(5000)`, treating non-2xx and 204 as empty.
- [ ] **Step 4:** `NowPlaying.astro`: a card that, once the page is idle (`requestIdleCallback` with a `setTimeout` fallback), calls `getMusicState("sujoyde")` and renders "Now playing" or "Last played" plus top 3 tracks; without JS or on empty state it shows a one-line "Music: see ListenBrainz" link to `https://listenbrainz.org/user/sujoyde/`. Text uses `text-overflow: ellipsis`, `min-width: 0`, and `lang` attribute untouched so CJK renders.
- [ ] **Step 5:** Run tests (PASS). In the browser with chrome-devtools verify the live card shows real data for `sujoyde` and that blocking `api.listenbrainz.org` (via `list_network_requests` observation plus a failing-host emulation if available) leaves the fallback link. Commit `feat: listenbrainz widget`.

### Task 9: GitHub contribution strip

**Files:**
- Create: `src/lib/github.ts`, `functions/api/github.ts`, `src/components/widgets/GithubStrip.astro`
- Test: `tests/github.test.ts`
- Modify: `src/pages/index.astro` (mount into `#github-slot`)

**Interfaces:**
- Produces:
  - `type Day = { date: string; count: number }`
  - `shapeContributions(json: unknown): Day[]` flattening `data.user.contributionsCollection.contributionCalendar.weeks[].contributionDays[]` (fields `date`, `contributionCount`); returns `[]` for malformed input.
  - `onRequestGet(context: { env: { GITHUB_TOKEN?: string } }): Promise<Response>` in `functions/api/github.ts`: 200 with JSON `Day[]` (last ~26 weeks) and `Cache-Control: public, max-age=3600`; 503 when the token is missing or GitHub errors.

- [ ] **Step 1: Write failing tests:** (a) `shapeContributions` on a fixture with two weeks returns 14 `Day` objects in date order with correct counts; (b) `shapeContributions({})` and `shapeContributions(null)` return `[]`; (c) `onRequestGet` with no `GITHUB_TOKEN` returns status 503; (d) with a mocked global `fetch` returning an error JSON (`{errors:[...]}`) returns 503; (e) with a good fixture returns 200 and the cache header.
- [ ] **Step 2:** Run `npm run test -- github`; expect FAIL.
- [ ] **Step 3:** Implement. GraphQL query: `query { user(login:"desujoy") { contributionsCollection { contributionCalendar { weeks { contributionDays { date contributionCount } } } } } }` posted to `https://api.github.com/graphql` with `Authorization: Bearer ${GITHUB_TOKEN}` and a `User-Agent` header.
- [ ] **Step 4:** `GithubStrip.astro` fetches `/api/github` when idle; on non-200 or empty array it removes its own container; otherwise draws a small heat grid of divs (5 intensity levels via CSS custom properties, each cell `title` = "N contributions on DATE", the container `role="img"` with an `aria-label` summarising the total).
- [ ] **Step 5:** Run tests (PASS). Locally run `npx wrangler pages dev dist` with `.dev.vars` containing `GITHUB_TOKEN` only if the owner supplies one; otherwise verify the 503 path hides the strip. Commit `feat: github contribution strip and function`.

### Task 10: SEO, accessibility and performance pass

**Files:**
- Create: `public/robots.txt`, `public/og.png` (1200x630, simple wordmark), `src/pages/sitemap.xml.ts` or the `@astrojs/sitemap` integration
- Modify: pages as needed

- [ ] **Step 1:** Add sitemap generation covering the six pages; `robots.txt` allows all and points to the sitemap. Keep the Google Search Console verification file (`google98d7f256fd9a6f5d.html`) by copying it into `public/`.
- [ ] **Step 2:** Run `npm run check` (0 errors) and `npm run build`.
- [ ] **Step 3:** With `npx astro preview` running, use chrome-devtools `lighthouse_audit` on `/` and `/experience` for mobile. Goal (not a gate): Performance, Accessibility, SEO above 95. Fix concrete findings (image sizes, contrast, missing alt, tap targets) or record any remaining score under target in the final report.
- [ ] **Step 4:** Verify with JavaScript disabled (chrome-devtools `emulate` or a `curl` of the built HTML) that every page's primary content is present in the HTML.
- [ ] **Step 5:** Commit `chore: seo, a11y and perf pass`.

### Task 11: Preview deploy and hand-off gate

**Files:**
- Create: `wrangler.toml` (name `sujoyde`, `pages_build_output_dir = "dist"`, compatibility date today)
- Modify: `README.md` (replace the stub with: what the site is, `npm` scripts, how widgets and the Function work, how to set `GITHUB_TOKEN` with `npx wrangler pages secret put GITHUB_TOKEN`)

- [ ] **Step 1:** Run `npm run build` then `npx wrangler pages deploy dist --branch astro-revamp` to create a **preview** deployment (not the production branch). Capture the preview URL.
- [ ] **Step 2:** Open the preview URL with chrome-devtools; screenshot `/`, `/experience`, `/projects`, `/resume` at 1280px and 360px; confirm no console errors and the ListenBrainz card shows live data. Save screenshots to the scratchpad directory.
- [ ] **Step 3:** Commit `docs: readme and wrangler config`.
- [ ] **Step 4: STOP.** Report to the owner: the preview URL, screenshots, Lighthouse numbers, which widgets are verified live (clock, ListenBrainz) and which are not (GitHub strip, until a token secret exists). Then ask for explicit approval, separately, for: (a) production deploy, (b) merging `astro-revamp` into `main`, (c) removing the legacy files (`index.html`, `index.original.html`, `assets/`, `vendor/`, old `manifest.json`/`sitemap.xml`). Do none of them without that approval.
