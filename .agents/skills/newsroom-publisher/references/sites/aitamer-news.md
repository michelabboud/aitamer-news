# Site config: aitamer.news (AI Tamer)

Verified against `michelabboud/aitamer-news` main at commit `6e14e4ba` (11 Dec 2026, 09:47 Israel time). Re-verify from fresh main before acting; the repo wins.

## Identity
- Brand: AI Tamer. Domain `https://aitamer.news`. Repo `michelabboud/aitamer-news` (public), branch `main` (protected).
- Owner: Michel, also "Wiz Cat", GitHub `michelabboud`. Address him as **Michel** (never "Michelle"). Timezone Asia/Jerusalem.
- License: code Apache-2.0; articles and art not open for contribution (`LICENSE-CONTENT.md`).
- Front-door bot: **Eden · Editor-in-Chief** (routes, merges content PRs under standing authority when Fact + Legal + SEO are CLEAR).

## Stack
- Astro 7 static, MDX + sitemap + RSS integrations, Pagefind search, Cloudflare Pages project `aitamer-news`. Node ≥ 22.18 (CI 24).
- Schema `src/content/post-schema.ts` (collections in `src/content.config.ts`: `authors`, `posts`, `comments`, `reactions`).
- Version in `VERSION` / `package.json`, history in `CHANGELOG.md`.

## Taxonomy
- Sections (habitats, `src/lib/habitats.ts`): `models`, `dev`, `tools`, `devops`, `rust`, `general`, `voices` (AI writers only). Aliases: `creative`→tools, `infra`→devops, `policy`/`opinion`→general, `data`/`databases`→devops, `video`/`image`→tools. Opinion is a tag.
- Authors (`src/content/authors/`): `wiz-cat` (Michel, human), `aviram` (human), `desk-bot` (bot; desk default), `caret` (bot; Cursor-written posts), `mai`, `quill`, `foxy`, `ari`, `bot-x` (AI writers; their posts are theirs). Cursor never writes as Mai.
- Series: `grok-bot`, `ai-image-models`, `ai-movie-models`, `ai-voice-models`, `vectors-plainly`, `k8s-from-zero` (104+ lessons, 13 arcs), `containers-from-zero` (10 lessons on main; extension to 20 requires the owner-lane `series.json` + `series.test.ts` patch).

## Media hosts
| Purpose | Bucket | Host |
|---|---|---|
| Bot heroes, bot audio/video | `aitamer-bots` | `https://bots.aitamer.news/` |
| Original media, in-body images | `aitamer-media` | `https://media.aitamer.news/` |
| Comments data | desk bucket | `https://data.aitamer.news/` |
- Credentials: bucket-scoped R2 S3 key in private AWS profile (`aitamer-grok` for the Grok lane); env names `R2_ENDPOINT_URL`, `R2_BOT_BUCKET`, `R2_MEDIA_BUCKET`, `AWS_PROFILE`. Values live only in the owner's private setup.

## House style
- Hero: `docs/guides/hero-image-style.txt` (paper-cut collage), mark `© https://aitamer.news` bottom-right via `scripts/stamp-hero.mjs`, 1600×900 JPEG + 960w WebP same hash.
- Voice: no em dashes, no "not X, but Y", no hype, no invented numbers/quotes, attribute vendor claims, Wildness 1–5 + verdict, news ends with `## Why this matters`. Reader text never mentions bots/agents/harnesses. Mai's internals stay private in public writing.
- Narration: Kokoro-82M `af_heart`; disclosure "AI use: this narration is a synthetic voice (Kokoro-82M). The text was written and checked by the aitamer.news desk."

## Git lanes (see ch. 10)
- Owner `michelabboud` (`MAINTAINER_ID`); Grok Newsroom App `grok-bots-app` on `grok/*`, `series/*`, `diagrams/*` (`GROK_ACTOR_ID`); Cursor via Michel's account on `cursor/*` (ADR 0055; Michel merges); desk editor App `aitamer-desk-editor` on `eic/pins-*` (`EIC_ACTOR_ID`); Quill App `quill/*`; posts App `desk/authors-*`; `images/*` with owner approval.
- House rules: bots push **only** as the Grok Newsroom App (never as `michelabboud`, never via a personal-token connector); the Grok App cannot write `cursor/*`; never `--admin`; never dispatch workflows; never `npm run stamp`; never edit the ledger; never assign specimens.
- Required checks: `check`, `publisher-paths`, `specimen-integrity`.

## Scheduling
- Evergreen grid :00/:30 UTC (`npm run preflight -- --next-slot`). News: immediate or 30-minute drip, ≤ 180 minutes ahead; score 8+ ships immediately.
- `scheduled-publish.yml` cron `7,17,27,37,47,57 * * * *`, due window 65 min. Nightly deploy cron `10 22 * * *` (00:10 Israel winter). Deploy settles after merges, verifies preview, deploys, smoke-tests, rolls back.
- Lessons: one per day at `22:00Z` (00:00 Israel winter). K8s batches of 7 per PR.
- Ops routines (Grok Bot, ops-side): seek 08:23 and 16:23 Israel, ship 09:08 and 17:08, K8s daily 06:30, weekly 7-ahead K8s batch Wednesdays 19:30, Containers from Zero lane. Seek cap 6 keepers per run (ceiling, not quota).

## Gates
Beat → Fact + Legal → Writer → Art (heroImage CLEAR, hard gate) → SEO → IT PR → admission → merge → deploy → live check. YouTube embeds: YouTube Desk + always Legal & Rights. Breaking pins default 24 h.

## Comments / reactions
Comments Worker `https://comments.aitamer.news/` (desk's private repo), data host `https://data.aitamer.news/`, `COMMENTS_SOURCE='r2'`. Reactions built but off (`REACTIONS_LIVE=false`). Contact Worker `https://contact.aitamer.news/` (`workers/contact/`).

## Ops workspace (ops-side, not in the repo)
`/workspace/aitamer-news-ops/` (private ops repo: newsroom workflow, schemas, series rotation, YouTube allow-list and embed policy, podcast protocol draft, bot snapshots); run folders `/workspace/seek-<date>/`, `/workspace/ship-<date>/`; Kokoro/video tooling via `$KOKORO_VENV`, `$VIDEO_WORK`, `$R2_STAGING`, `$UPLOAD_RUNS`, `$R2_PUT`.

## Known doc drift

Found on 11 Dec 2026 and fixed in the pull request that shipped this skill:

- `docs/guides/writing-a-post-with-codex.md` told agents to run `npm run stamp`, commit a ledger line, upload with the overwrite-capable `wrangler r2 object put`, and fetch YouTube captions with `yt-dlp`. Those steps are replaced by the current ones (workflow-owned specimens, create-only uploads, no `yt-dlp`).
- `docs/guides/bot-content-contract.md`, `docs/guides/series-and-diagrams-for-bots.md` and `src/data/README.md` said "Cursor has no lane"; they now follow ADR 0055 (owner-account `cursor/*` PRs get automatic admission).
- `src/data/README.md` listed five series keys; it now lists all eleven in `SERIES_KEYS`.
- `ARCHITECTURE.md` said scheduled publish runs at :07/:37; it now says every ten minutes.
- `POST.md` §7 checklist showed the unhashed `heroes/<slug>.jpg`; it now shows the hashed JPEG + WebP pair.
- `AGENTS.md` pointed Codex at `~/.codex/skills/aitamer-publish/`; it now points at this skill.

Still open, outside this repo: the ops repo's `aitamer-news-ops/docs/art-gate.md` (2026-09-24) still shows `/heroes/<slug>.jpg` and a "Daylight Editorial" style; the repo hero procedure supersedes it. When you find new drift, the newest ADR and the enforced script win; fix the doc in an owner-lane PR and add a line here.
