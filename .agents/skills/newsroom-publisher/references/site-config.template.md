# Site config: <SITE NAME>

Copy this file to `references/sites/<site-id>.md` and fill every field. Bots load it before any action. Never put secret values here: only env var **names** and where the owner keeps them.

## Identity
- Site name / brand:
- Domain (canonical URL):
- Repo (`owner/name`), default branch:
- Owner (human) and how bots address them:
- Timezone for "today", slots and pin expiry:
- License for code / content:

## Stack
- Framework + version (standard: Astro static):
- Host (standard: Cloudflare Pages project name):
- Node version (`.nvmrc`):
- Content schema file:
- Post folder / slug rule (standard: `src/content/posts/<slug>.md`, lowercase-hyphen, ≤ 120):

## Taxonomy
- Sections (enum) and what each covers:
- Deprecated aliases:
- Subsection conventions:
- Tag conventions:
- Authors (id, kind human/bot/ai, who may use it):

## Media hosts (create-only)
| Purpose | Bucket | Public host | Key pattern | Writers |
|---|---|---|---|---|
| Bot heroes/audio/video | | | `heroes/<slug>-<hash8>.{jpg,webp}` | |
| Original media | | | | |
| Comments data | | | `v1/...` | |
- Upload credential env var names (e.g. `AWS_PROFILE`, `R2_ENDPOINT_URL`, `R2_BOT_BUCKET`):

## House style
- Hero style prompt file:
- Site mark text and placement:
- Hero sizes (standard 1600×900 JPEG + 960w WebP, SSIM ≥ 0.95):
- Voice rules (banned words/forms, ending section such as "Why this matters"):
- Narration voice + disclosure line:
- Video disclosure line:

## Git lanes
| Lane | Identity + numeric id variable | Branch prefix | Allowed paths | Who merges |
|---|---|---|---|---|
| Owner | | | everything | owner |
| Primary bot App | | | posts + publishing data | admission/finalizer |
| Coding agent | | | | |
| Pins/editor App | | | pins file only | |
- Required checks names:
- Identity-number workflow (if any) and the files it owns:
- Commit identity + co-author trailer rule:

## Scheduling
- Evergreen grid (standard: :00/:30 UTC):
- News drip interval / max horizon:
- Scheduled-publish cron and due window:
- Nightly rebuild time:
- Series cadence and slot:

## Gates and roles
- Desks and routing map:
- Who may merge content / code:
- Pause rule:

## Comments / reactions
- Worker URL, data host, moderation tool location, live flags:

## Ops workspace
- Location of seek/ship run folders, evidence records, dedupe log, allow-lists:
- Routines and their schedules:

## Known doc drift / open decisions
-
