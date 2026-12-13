# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Editorial travel-photography portfolio (Next.js 16, React 19, Tailwind 4). Public site is organised by
destinations (countries with optional regions), long-form stories, and themed galleries. A password-protected
"Studio" at `/admin` manages everything. Images live on Cloudinary, data in Neon Postgres. Deployed on Vercel:
every push to `master` goes live. The previous dark/gold design is preserved on the `v1-dark-gold` branch.

## Commands

```bash
npm run dev      # dev server
npm run build    # production build (prerenders public pages, so it needs a database)
npm run lint
npx tsc --noEmit
```

## Architecture

- `src/app/(site)/` public pages, sharing header/footer via `(site)/layout.tsx`:
  `/`, `/destinations`, `/destinations/[slug]`, `/stories`, `/stories/[slug]`, `/galleries`, `/galleries/[theme]`, `/about`.
  Old `/portfolio/:id` URLs redirect to `/destinations/:id` (next.config.ts).
- `src/app/admin/` Studio. `login/` is public; everything in `(studio)/` is protected by `src/proxy.ts`.
- `src/app/actions.ts` all mutations. **Every action must call `requireAdmin()` first**, then `refresh()`
  (revalidates the whole site, since public pages are static).
- `src/lib/data.ts` queries. `getSite()` loads everything in one go (small dataset) and intentionally throws on
  DB errors so a failed build or revalidation never publishes an empty site.
- `src/lib/db.ts` connection + append-only migrations (tracked in `schema_version`, serialized with an advisory
  lock). Migrations must stay additive and idempotent.
- `src/lib/site-helpers.ts` pure helpers (tree of destinations, covers, captions, themes).
- `src/lib/image-loader.ts` next/image loader that resizes via Cloudinary URL transforms (`f_auto,q_auto,w_…`).
  `quality={100}` → `q_auto:best` (use on anything shown large); default → `q_auto:good` (grid thumbnails).
- `src/components/site/Lightbox.tsx` photo viewer with zoom (click / double-tap / pinch / Ctrl+wheel, drag to pan).
  It fetches a rendition sized to the screen, then the full-resolution original on first zoom.
- `src/config/site.ts` site copy (intro, about text, contact links) and the list of gallery themes.

### Data model

- `categories` = destinations. `parent_id` makes a destination a region of another. Also `subtitle`, `description`, `cover_image`.
- `photos` with `width`/`height` (needed for justified galleries; backfilled from Cloudinary via the Studio),
  `themes TEXT[]` (ids from `site.themes`), `featured` (home hero), `caption`, `description` (private notes),
  `exif JSONB` (camera, lens, focal, aperture, shutter, iso, takenAt; NULL = not read yet, `{}` = none in file).
  Read in the browser on upload (`src/lib/exif-read.ts`, before any resize strips it) or backfilled from the first
  256 KB of the Cloudinary original. GPS is never read. Pure helpers/formatters in `src/lib/exif.ts`;
  `site.showCameraDetails` toggles the line in the viewer.
- `stories`: `blocks JSONB` of `text | photo | row`; images are copied into the block (src + dimensions + caption).
  Text blocks are plain text (blank line = paragraph, `## ` heading, `> ` pull quote), rendered without HTML.

Captions that look like camera filenames (`DSC03225`, `1000083565`) are hidden on the public site (`displayCaption`).

## Design system

Tokens in `globals.css` (`@theme`): warm paper (`paper`, `paper-2/3`), ink (`ink`, `ink-2/3`), `night` for dark
bands, one terracotta `accent`. Fonts: Newsreader (serif display + story text, `.display`) and Hanken Grotesk
(UI, `.eyebrow` labels). Galleries use a CSS-only justified layout (`.justified`, items get `--ar`). Scroll reveals
via `data-reveal` + `RevealObserver` (hidden only when JS runs).

## Environment Variables

```
POSTGRES_URL or DATABASE_URL   Neon connection
AUTH_SECRET                    NextAuth secret
ADMIN_PASSWORD                 Studio password
CLOUDINARY_CLOUD_NAME / CLOUDINARY_API_KEY / CLOUDINARY_API_SECRET   signed uploads
NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME   fallback for unsigned "portfolio_upload" preset
NEXT_PUBLIC_SITE_URL           optional, canonical URL for sitemap/OG (defaults to the vercel.app URL)
```

## Local development without touching production

Run Postgres plus the Neon HTTP proxy in Docker, and point the app at it:

```bash
docker network create pp-dev
docker run -d --name pp-pg --network pp-dev -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=main -p 5433:5432 postgres:17-alpine
docker run -d --name pp-neon --network pp-dev -e PG_CONNECTION_STRING=postgres://postgres:postgres@pp-pg:5432/main \
  -p 4444:4444 ghcr.io/timowilhelm/local-neon-http-proxy:main
```

`.env.local`:

```
NEON_LOCAL_PROXY=1
DATABASE_URL=postgres://postgres:postgres@db.localtest.me:5432/main
AUTH_SECRET=<any random string>
AUTH_TRUST_HOST=true
ADMIN_PASSWORD=<anything>
```

Path alias: `@/*` → `./src/*`.
