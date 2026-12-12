# Launching a new news site on the newsroom platform standard

Use aitamer.news as the reference implementation. Every step is owner work unless marked bot.

## 0. Decide
- Name, domain, beat, sections (5–7), audience, cadence, owner timezone.
- Which bots/desks the site gets and which App identities publish.
- Fill `references/site-config.template.md` into `references/sites/<site-id>.md` in the skill.

## 1. Repository
- Create `<owner>/<site>` from aitamer.news's structure: Astro static, `src/content/posts/`, `src/content/authors/`, strict `post-schema.ts` (copy and trim sections/fields), `src/data/series.json`, `src/data/pins.json`, `scripts/` checks, `docs/adr/`.
- Keep the contracts: strict schema, published JSON Schema at `/contract/`, machine-author plain-Markdown allowlist, reader-text check, diagrams checker, hero media check.
- Protect `main`: PRs only, required checks (`check`, `publisher-paths`, plus an identity check if you use numbering), no bypass for bots, merge commits.
- Add `AGENTS.md`, `POST.md`, `docs/posting-standards.md`, `docs/bot-manual/`, and the skill in `.claude/skills/` and `.agents/skills/`.

## 2. Cloudflare
- Pages project (production branch `main`, build `npm run build`, output `dist`), custom domain, HSTS.
- R2: one bot bucket and one original-media bucket, each on its own custom domain, immutable caching; bucket-scoped S3 keys per lane (create-only usage by convention, `If-None-Match: *`).
- Optional: contact Worker (copy `workers/contact/`), Turnstile, comments Worker + public data bucket.
- Secrets only as Pages/Worker/GitHub secrets; `check:dist` guards the build.

## 3. GitHub Apps and lanes
- One content App per bot family (like `grok-bots-app`), one editor App for pins (like `aitamer-desk-editor`), numeric ids in repo variables (`*_ACTOR_ID`), branch rulesets per prefix (`grok/*`, `series/*`, `diagrams/*`, `eic/*`, `cursor/*`).
- Port `scripts/check-publisher-paths.mjs` lanes and, if you want permanent numbers, the specimen admission/finalize workflows (ADR 0031/0033/0035/0055).

## 4. House style
- Hero prompt file and site mark; port `scripts/stamp-hero.mjs` with the new mark text.
- Voice rules, Wildness-style rating if wanted, ending section, banned words; encode them in `bot-preflight.mjs`.
- Narration voice and disclosure lines approved by Legal.

## 5. Ops (bot side)
- Ops repo/workspace: seek and ship routines, evidence record format, dedupe log, embed allow-list, series rotation, run folders.
- Routines: seek twice a day, ship after each seek, series lanes; caps are ceilings.

## 6. Verify before launch
- `npm test`, `check:posts`, `build`, build checks, `check:media` green on an empty site plus one sample post.
- Dry-run a bot PR on each lane and confirm the wrong lanes fail.
- First real post end to end: evidence → gates → hero → PR → admission → deploy → live 200.

## Checklist
- [ ] site-config filled  - [ ] repo + protections  - [ ] Pages + domain  - [ ] R2 buckets + scoped keys
- [ ] Apps + variables + rulesets  - [ ] lanes ported and tested  - [ ] hero stamp ported
- [ ] skill copied and in sync  - [ ] ops routines created  - [ ] first post verified live
