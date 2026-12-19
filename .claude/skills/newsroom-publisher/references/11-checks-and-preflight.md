# 11. Local verification and preflight

> Reference implementation: aitamer.news. Paths, hosts, identities, ids and ADR numbers in this chapter are that site's. On another site, take each value from its `sites/<site>.md` and treat the rule, not the name, as the standard.

Setup: Node ≥ 22.18 (CI uses 24; `.nvmrc`), `npm ci`. For hero tests: ffmpeg with drawtext, ffprobe, DejaVu/Liberation Sans. Lesson kits: Chrome (`CHROME_PATH`) and Poppler for checks. `npm run dev` → http://localhost:4321 (search only after `npm run build && npm run preview`).

## Content submission (bot or owner article)

```bash
npm run preflight -- --files src/content/posts/<slug>.md [--news]   # house style + hero + slot
git add src/content/posts/<slug>.md [assets] && git commit ...
git fetch origin main
npm run check:candidate -- --base "$(git rev-parse origin/main)"   # committed changes, no numbering
npm run check:media                                               # network: JPEG + WebP 200, types
npm test                                                          # all unit tests
npm run check:diagrams                                            # if diagrams changed
npm run check:pins                                                # if pins changed (-- --strict)
```

Re-run candidate checks after every correction commit (they read commits, not the working tree).

## What each command catches

| Command | Catches |
|---|---|
| `npm run preflight` (`scripts/bot-preflight.mjs`) | Hero present on the media host with `heroAlt`; `pubDate` on the 30-minute grid and free (or `--news`); em dashes; title < 120, description < 260, wildness lines < 110; sources present; notes on "not X but Y", question headings, hype. `--next-slot N` prints free UTC slots. Exit 1 on a problem. |
| `npm run check:candidate` | Committed article changes against the base; allows pending workflow identity; still enforces sources, rendering, media rules. |
| `npm run check:posts` | Numbered-tree gate (main/admission): `check:times`, `check:specimens`, comments, reactions, authors, diagrams, rendered bot bodies, reader-text leaks (warning), series, teasers (warning). |
| `npm run check:times` / `check:specimens` | Full UTC times, refuses repo hero paths / ledger consistency. Read-only `--check` modes. |
| `npm run check:bodies` / `check:bodies:build` | Bot posts render to the exact HTML allowlist; build output equals the checker's render. |
| `scripts/check-series.mjs` (inside check:posts) / `npm run check:teasers` | Catalog slug, unique `series_order`, arc plan; teaser lines in lesson bodies. |
| `npm run check:diagrams` / `check:diagrams:dist` | Unsafe or oversize SVG, folder without a post. |
| `npm run check:media` | Every live post's and series row's hero (both formats) is really on the owned host. |
| `npm run build` | Strict schema, rails, related generation, prepared heroes, Pagefind, CSP. |
| `npm run check:csp` | CSP names every inline script (after build). |
| `npm run check:dist` | No secret names/values in `dist/`. |
| `npm run check:files` | Under Cloudflare's per-deploy file cap. |
| `npm run check:links` | Every internal link on built pages resolves (missing diagram = red deploy). |
| `npm run check:pins` | `pins.json` schema; `--strict` also fails active pins on unpublished posts. |
| `npm run test:site`, `test:images` | Site smoke tests; image pipeline tests. |
| `npm run build:lesson-kits` | Builds kit PDFs (not part of the site build). |

**Never run** `npm run stamp` (workflow-only). `post-builder` and `post-edit` write files; `pin`/`unpin`/`approve-pin` write `pins.json` (lane-restricted).

## Code changes (owner lane), as CI does

```bash
npm test && npm run check:posts && npm run build && npm run check:bodies:build \
  && npm run check:csp && npm run check:dist && npm run check:files && npm run check:links && npm run check:media
```

## Browser review

After admission produces the numbered head, a reviewer may check it out in a separate clone, `npm run build && npm run preview`, and inspect desktop + narrow mobile (headline wrap, byline, hero crop, sources, diagrams, kit box). Until done, report browser review as **pending**. Quote decisive output; never claim green without running it.
