# sujoyde.pages.dev

Personal portfolio: a minimalist multi-page site built with [Astro](https://astro.build) and deployed to Cloudflare Pages.

Pages: overview (`/`), `/experience`, `/projects`, `/education`, `/security`; the resume is a download button in the header (`/resume` redirects to the PDF).

## Develop

```sh
npm install
npm run dev      # local dev server
npm run build    # static site into dist/
npm run preview  # serve dist/ locally
npm run check    # astro type-check
npm test         # vitest
```

## Content

All resume content lives in `src/data/` (profile, experience, projects, education, skills, achievements) and feeds every page. Edit those files, not the pages.

The downloadable resume is `public/SujoyDe_Resume.pdf`, built from the LaTeX source with the phone number removed:

```sh
scripts/build-public-resume.sh   # reads ~/code/resume/SujoyDe_Resume.tex
```

## Live widgets

- **Map banner:** self-hosted images in `public/map/` (OpenStreetMap tiles, built once with `python3 scripts/build-map.py [near|far|india|all]`, needs Pillow). Until all three images for the current theme are downloaded and decoded (`src/lib/mapLoad.ts`) the banner shows a quiet "Loading map" state, and neither the zoom nor the hero highlight sequence has started; it gives up waiting after 15 s so it can never hang. Then it zooms from all of India (zoom 4) through Bengal (zoom 8) to Kolkata (zoom 11) on a cubic-bezier curve, then clouds drift and real aircraft appear. Aircraft come from free ADS-B feeds (adsb.lol, falling back to adsb.fi) through `functions/api/aircraft.ts`, which caches for 10 s; the page polls every 15 s while visible, rotates each plane to its true heading and dead-reckons it between updates. The contrail is real too: each plane's reported positions are remembered and drawn as a fading ~110 px trail along the path it actually flew (on first sight the last ~2 minutes of its real track are fetched through `functions/api/trail.ts`, so the trail is there immediately; if that fails it just grows). Hover a plane (or click/tap it to pin the label, which then follows the plane; click elsewhere or press Escape to dismiss) for "ORG-DST · CALLSIGN" (route from adsb.lol standing data, then adsbdb.com, then hexdb.io, via `functions/api/route.ts`; the page names the leg the plane is on and drops any route the plane is plainly not flying, e.g. a stale or reused callsign, so it is just the callsign when no trustworthy route is known). If the feed is down the map just stays plane-free. Aircraft outside the banner are not drawn, so there are often only 0-3 at a time. Drag the map to look around (clamped to the edge of the close-up image); clouds hide while dragging and return after 1 s idle; the mouse adds a small parallax. All motion is CSS and is off under `prefers-reduced-motion`.
- **Credits:** the map (OpenStreetMap, ODbL), weather (Open-Meteo, CC BY 4.0) and flights (adsb.lol, ODbL) each require credit. It is shown in the footer of the home page (`src/components/Footer.astro`); `tests/credits.test.ts` fails if it is removed.
- **Hero highlight:** "Backends", "Cloud Infrastructure" and "Cybersecurity" (`src/lib/hero.ts`, styled in `src/pages/index.astro`) look like selected text on the map-dot blue: same glyphs, only background and ink change. After the map zoom ends (4 s) they sweep on one by one, then the "Open to work" dot pulses three times. The finished look is the base style, so reduced motion just shows it.
- **Open to work:** the status under the heading is a `mailto:` link to the public email. On hover or keyboard focus the label swaps to "Reach out" and an envelope slides out; touch screens (no hover) always show the envelope, and a tap opens an email. The heading's top is level with the photo (side by side on phones too).
- **Clock:** `Intl.DateTimeFormat` in `Asia/Kolkata`; it flips exactly on the minute, and pauses in hidden tabs. On small screens the "GMT+5:30" part is hidden.
- **Music:** the browser calls the public [ListenBrainz](https://listenbrainz.org) API for user `sujoyde` (now playing, last played, top tracks once ListenBrainz computes stats). Song name on one line (wrapping in full), artist on the next, with a small cover from the [Cover Art Archive](https://coverartarchive.org) when ListenBrainz knows the release (the image is requested straight from there with no referrer; no cover or a failed load just leaves the text). No key needed. On any failure the card falls back to a link.
- **GitHub activity:** `functions/api/github.ts` is a Cloudflare Pages Function that queries the GitHub GraphQL API and caches for an hour. It needs a token:

  ```sh
  npx wrangler pages secret put GITHUB_TOKEN --project-name sujoyde
  ```

  Without the token the endpoint returns 503 and the strip removes itself. The strip shows the last 26 whole (Sunday-first) weeks.

  **Current state:** the Production secret was set from the GitHub CLI login (`gh auth token`), whose scopes are `repo`, `workflow`, `gist` and `read:org`. That is far more than this endpoint needs (it only reads public contribution counts), so replace it when convenient with a fine-grained personal access token that has no extra permissions (public data only), using the command above. Preview deployments use a separate secret environment that is not set, so the strip is hidden on `astro-revamp.sujoyde.pages.dev`; locally, put the token in a git-ignored `.dev.vars` for `wrangler pages dev`.

## Deploy

```sh
npm run build
npx wrangler pages deploy dist --project-name sujoyde --branch <branch>
```

Any branch other than `main` is a preview deployment. `main` is production.

### Before merging to `main`

The Cloudflare Pages project `sujoyde` is **Git-connected**, and GitHub Pages also serves `main` from the repo root. A merge triggers both, so do this first:

1. **Cloudflare build settings** (already applied to the project): build command `npm run build`, output `dist`. The Node version comes from the repo (`.node-version` and `[vars]` in `wrangler.toml`), because a `wrangler.toml` makes Cloudflare ignore dashboard variables.
2. **Set the `GITHUB_TOKEN` secret** for Production if you want the GitHub strip (see above).
3. **GitHub Pages** still publishes `main` at `desujoy.github.io` as plain static files (`.nojekyll` turns Jekyll off, which otherwise fails on the `---` block in `.astro` files). The root `index.html` and `404.html` redirect every visitor to `https://sujoyde.pages.dev/`. They are not part of the Astro build.
4. **Pushing a branch also starts a Git build.** A push of `astro-revamp` can replace the direct-upload preview at `astro-revamp.sujoyde.pages.dev`, so fix step 1 before pushing too.
5. **Squash-merge.** Early commits on this branch contained the owner's phone number in test and plan files; a squash merge keeps that out of `main`'s history.

The previous single-page site is archived in `legacy/v1/` (phone number redacted); it is not part of the build.
