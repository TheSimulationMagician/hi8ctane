# Working on Hi8ctane: rules for every Claude session

Two Claude accounts work on this repo. Read this first, then `docs/HANDOFF.md`.

## Who does what

- **Builder** (the main account): ships the live site. Branch names describe the change (`surf-indoor`, `tv-home`).
- **Explorer** (the second account): landing-page explorations, other looks, new features to try.
  - Works only on branches named `explore/<topic>`, made from the latest `main`.
  - Opens draft PRs only, titled `[explore] …`.
  - Design explorations go in its own Design canvases (artifacts). It doesn't put them on the test site.

## Never, from either account

- Push to `main`. Changes reach `main` only through a PR that Francisco merges with "merge PR N".
- Push to `preview` (the test site at hi8ctane.com/preview/). Only the builder updates it, and only when Francisco asks.
- Force-push, rebase or delete a branch the other account made.
- Run Supabase migrations, or use or ask for keys. Francisco runs every migration himself. Keys never go through chat.
- Change production settings (Pages workflow, domain, Supabase project) without Francisco's explicit OK.
- Remove existing functionality without naming the trade-off and getting his OK.
- Restore a known security hole.
- Put fake crews, riders or numbers on the live site. Design examples are labelled as examples.
- Put membership pricing on anything public.
- Use photography (the brand is illustration), or a video Francisco didn't make or get permission to show.
- Share Francisco's email address with an outside service without asking him first.

## Before you start

1. `git fetch origin` and branch from the latest `origin/main`.
2. Check open PRs (`gh pr list`). If another PR touches the same files, say so and keep your change small.
3. Migrations: take the next free number in `supabase/migrations/`, and say in the PR that Francisco must run it.

## How the site works

- Static app in `site/`: `index.html`, `app.js`, `app.css`, `fx.js` (forecast ratings), `hi8.js` (spots, cities, Supabase calls), `tv/` (Hi8 TV blog).
- Backend: Supabase (`supabase/migrations`, `supabase/functions`). `supabase/security_check.sql` should return no rows.
- Hosting: GitHub Pages. `.github/workflows/pages.yml` builds `main` to hi8ctane.com and the `preview` branch to /preview/. It stamps `?v=<sha>`, minifies, and adds a CSP (`scripts/csp.mjs`).
- Local test: `node test/live/serve.mjs site 8801 live` (stand-in forecast, no database). Unit tests: `node test/unit/fx_test.mjs` (needs the local server running).

## Commits and PRs

Commit messages end with the Co-Authored-By and Claude-Session lines your session gives you. PR bodies end with the "Generated with Claude Code" line and the session link.
