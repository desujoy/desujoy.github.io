# sujoyde.pages.dev

Personal portfolio: a minimalist multi-page site built with [Astro](https://astro.build) and deployed to Cloudflare Pages.

Pages: overview (`/`), `/experience`, `/projects`, `/education`, `/resume`, `/security`.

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

All resume content lives in `src/data/` (profile, experience, projects, education, skills, achievements) and feeds every page, including `/resume`. Edit those files, not the pages.

The downloadable resume is `public/SujoyDe_Resume.pdf`, built from the LaTeX source with the phone number removed:

```sh
scripts/build-public-resume.sh   # reads ~/code/resume/SujoyDe_Resume.tex
```

## Live widgets

- **Clock:** `Intl.DateTimeFormat` in `Asia/Kolkata`, updates every 30 s.
- **Music:** the browser calls the public [ListenBrainz](https://listenbrainz.org) API for user `sujoyde` (now playing, last played, top tracks once ListenBrainz computes stats). No key needed. On any failure the card falls back to a link.
- **GitHub activity:** `functions/api/github.ts` is a Cloudflare Pages Function that queries the GitHub GraphQL API and caches for an hour. It needs a token:

  ```sh
  npx wrangler pages secret put GITHUB_TOKEN --project-name sujoyde
  ```

  Without the token the endpoint returns 503 and the strip removes itself.

## Deploy

```sh
npm run build
npx wrangler pages deploy dist --project-name sujoyde --branch <branch>
```

Any branch other than `main` is a preview deployment. `main` is production.

The old single-page site is still in the repo root (`index.html`, `assets/`, `vendor/`) until it is retired.
