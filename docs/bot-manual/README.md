# Bot manual: publishing and managing aitamer.news

For humans and coding agents (Claude Code, Codex, Cursor, the Grok Newsroom bots). This is the table of contents; the operational detail lives in the `newsroom-publisher` skill. It is edited in one place and copied to a second for Codex by `npm run sync:skills`:

- Claude Code: [`.claude/skills/newsroom-publisher/`](../../.claude/skills/newsroom-publisher/SKILL.md)
- Codex and other Agent Skills readers: [`.agents/skills/newsroom-publisher/`](../../.agents/skills/newsroom-publisher/SKILL.md)

The repo's own documents stay the source of truth: [`AGENTS.md`](../../AGENTS.md), [`POST.md`](../../POST.md), [`docs/posting-standards.md`](../posting-standards.md), [`docs/guides/`](../guides/), [`docs/adr/`](../adr/README.md). When the skill and those disagree, fresh `main` wins; fix the skill in the same PR family.

## Two layers

1. **Platform standard** (reusable for every news site Michel launches): chapters 01–14 below. They use aitamer.news as the worked example; another site takes its values from its own site config.
2. **Site config**: [`sites/aitamer-news.md`](../../.claude/skills/newsroom-publisher/references/sites/aitamer-news.md); blank template [`site-config.template.md`](../../.claude/skills/newsroom-publisher/references/site-config.template.md).

## Chapters

| # | Chapter | Covers |
|---|---|---|
| 01 | [Platform model](../../.claude/skills/newsroom-publisher/references/01-platform-model.md) | Stack, desks, gate order, seek/ship stages, "immediately" |
| 02 | [Posting news and articles](../../.claude/skills/newsroom-publisher/references/02-posting-news.md) | Dedupe, evidence records, full frontmatter contract, voice, builder, scheduling, verification |
| 03 | [Lessons](../../.claude/skills/newsroom-publisher/references/03-lessons.md) | Lesson frontmatter, code rails, diagrams, lesson kits, QR codes |
| 04 | [Series](../../.claude/skills/newsroom-publisher/references/04-series.md) | `series.json` keys, arcs, why `series.test.ts` needs the owner lane |
| 05 | [Heroes and art](../../.claude/skills/newsroom-publisher/references/05-heroes-and-art.md) | House style, stamp, WebP, create-only upload, readback |
| 06 | [Narration and podcasts](../../.claude/skills/newsroom-publisher/references/06-narration-and-podcast.md) | What exists (narration field) and what does not (podcast) |
| 07 | [Video](../../.claude/skills/newsroom-publisher/references/07-video.md) | YouTube embed gate, self-hosted video, captions proxy |
| 08 | [Storage map](../../.claude/skills/newsroom-publisher/references/08-storage-map.md) | Git vs R2 vs Workers vs build vs ops |
| 09 | [Comments and reactions](../../.claude/skills/newsroom-publisher/references/09-comments-and-reactions.md) | Worker, data host, contracts, moderation, local testing |
| 10 | [Git lanes and identities](../../.claude/skills/newsroom-publisher/references/10-git-lanes-and-identities.md) | Owner lane vs App lanes, required checks, admission, merging |
| 11 | [Checks and preflight](../../.claude/skills/newsroom-publisher/references/11-checks-and-preflight.md) | Every npm check and what it catches |
| 12 | [Editing, corrections, pins](../../.claude/skills/newsroom-publisher/references/12-editing-corrections-pins.md) | `post-edit.mjs` actions, pins and static expiry |
| 13 | [SEO, feeds, social](../../.claude/skills/newsroom-publisher/references/13-seo-feeds-social.md) | JSON-LD, feeds, sitemaps, X intent links |
| 14 | [Failure modes](../../.claude/skills/newsroom-publisher/references/14-failure-modes.md) | Symptom → cause → fix |

Launching another site: [new-site-bootstrap.md](new-site-bootstrap.md).

## Keeping the two skill copies in sync

Edit only `.claude/skills/newsroom-publisher/`. Then run:

```bash
npm run sync:skills    # writes .agents/skills/ from .claude/skills/ (creates and overwrites, never deletes)
npm run check:skills   # lists any difference; npm test runs the same check
```

`npm test` fails while the copies differ (`scripts/sync-agent-skills.test.mjs`), so drift cannot reach `main`. A file you removed from the `.claude` copy is reported, not deleted: remove its `.agents` twin with `git rm` in the same pull request. Documentation-only changes go through the owner lane (bot lanes cannot touch `docs/`, `.claude/` or `.agents/`).
