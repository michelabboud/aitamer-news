---
name: newsroom-publisher
description: Full operating manual for publishing and managing a static Astro news site on the newsroom platform standard (first site aitamer.news). Use when posting news or articles, correcting or withdrawing a live post, adding a lesson or a lesson kit, creating or extending a series, adding narration, a podcast or a video, uploading hero images, pinning breaking news, working with comments or reactions, choosing a Git branch/PR lane, running preflight checks, or bootstrapping a new news site on the same standard.
---

# Newsroom publisher

You are working on a static news site built to the **newsroom platform standard**: Astro, Markdown posts in Git, a strict frontmatter contract, images on R2, protected `main`, bot lanes that only ever open pull requests, and a trusted workflow that numbers and merges content. This skill has two layers:

1. **Platform layer** (this file and `references/01`–`14`): rules that hold for every site on the standard. The chapters use aitamer.news, the first site, as their worked example: its paths, hosts and identities are examples, and another site takes its own values from its site config.
2. **Site layer** (`references/sites/<site>.md`): the concrete values for one site (domain, repo, buckets, sections, App identities, routines). `references/sites/aitamer-news.md` is the first one. A new site copies `references/site-config.template.md`.

**Always load the site config before acting.** If the site has none, stop and ask the owner for it; never guess buckets, branch prefixes, actor ids or section names.

## Non-negotiable rules (all sites)

1. **Never lower quality** to save time or usage. Stop cleanly and save partial work instead.
2. **Never push to `main`.** Every change is a pull request from a branch cut fresh from current `origin/main`. Never force-push, never `--admin`, never `gh pr edit` an open PR (push a new commit instead).
3. **Never assign identity numbers.** On aitamer.news: never write `specimen`, never edit `src/content/specimen-ledger.txt`, never run `npm run stamp`. The admission workflow owns them.
4. **Never bypass Legal** for anything public. Never ship a public post without a verified hero (`heroImage` + `heroAlt`).
5. **Never invent** a source, number, price, date, quote, test result or hands-on experience. Every claim needs a source you opened; vendor claims are attributed.
6. **Never change the site template** (pages, layouts, components, styles, scripts, workflows, config) from a content lane. Template work is an owner-lane PR with the owner's consent.
7. **Never overwrite or delete** a bucket object. Uploads are create-only (`If-None-Match: *`). A 412 means stop.
8. **Never print, commit or paste secrets** (tokens, keys, account ids, private emails). Refer to env var names only.
9. **Never claim "published"** until the merge commit's deploy succeeded and the live URL answers 200 with the right hero. Merged is not live; scheduled is not live.
10. **Never post to social media.** X/social output is a draft or an intent link that the owner posts.
11. Reader text never describes how the site is made (no bot, agent, harness or pipeline names, no working notes, no task codes).

## Pick the task, then read the chapter

| Task | Read |
|---|---|
| Understand roles, gates and the publish path | `references/01-platform-model.md` |
| Post news / an article (research, evidence, frontmatter, scheduling) | `references/02-posting-news.md` |
| Add a lesson (code rails, diagrams, lesson kits, QR PDFs) | `references/03-lessons.md` |
| Create or extend a series | `references/04-series.md` |
| Make and upload a hero image | `references/05-heroes-and-art.md` |
| Add narration or a podcast | `references/06-narration-and-podcast.md` |
| Add a video (YouTube embed or self-hosted) | `references/07-video.md` |
| Find where any file lives | `references/08-storage-map.md` |
| Comments and reactions | `references/09-comments-and-reactions.md` |
| Choose a branch, identity and PR lane; merge rules | `references/10-git-lanes-and-identities.md` |
| Run local checks and preflight | `references/11-checks-and-preflight.md` |
| Fix / correct / update / withdraw / restore a live post; pin breaking news | `references/12-editing-corrections-pins.md` |
| SEO, JSON-LD, feeds, sitemaps, social teasers | `references/13-seo-feeds-social.md` |
| Something failed | `references/14-failure-modes.md` |
| Launch a new news site on this standard | `references/site-config.template.md` + the repo's `docs/bot-manual/new-site-bootstrap.md` |

## The 12-step happy path for one news post (aitamer.news values)

1. Read `AGENTS.md`, `POST.md`, `docs/guides/bot-content-contract.md` from **fresh `main`** (they win over this skill if they differ; report the difference).
2. Dedupe: `rg -il "<keyword>" src/content/posts`, open PRs, the live site.
3. Research: open every primary source; write an evidence record per claim (ch. 02).
4. Write `fields.json` (title, description, section, tags, body, sources, wildness, verdict; optional series + series_order). No YAML, no pubDate, no specimen.
5. Hero: generate clean art, pack 1600×900, `node scripts/stamp-hero.mjs`, make the 960-wide WebP (SSIM ≥ 0.95), upload JPEG then WebP create-only, read both back (ch. 05).
6. Build: `npm run post-builder -- --fields ... --author <id> --pubDate <UTC Z> --hero <jpg url> --heroAlt "..." --type news --slug <slug> --attempt 1 --min-words 250 --max-words 800 [--news] --ledger <private jsonl> --out src/content/posts/<slug>.md`.
7. Optional blocks: `narration`, `selfHostedVideo`, `video`, `lessonKit` (ch. 06, 07, 03).
8. `npm run preflight -- --files src/content/posts/<slug>.md [--news]`.
9. Commit only the article files, then `git fetch origin main && npm run check:candidate -- --base "$(git rev-parse origin/main)" && npm run check:media && npm test`.
10. Push on your lane's branch (`grok/…` for the Grok App, `cursor/…` for owner-account Cursor, an ordinary branch for the owner) and open one PR with evidence in the body.
11. Wait: admission appends the numbering commit to the same PR; required certificates `check`, `publisher-paths`, `specimen-integrity` must be green on the **current numbered head**; the finalizer (or the lane's App with `--match-head-commit`) merges.
12. Verify the deploy run whose `headSha` equals the merge commit, then `curl -I https://aitamer.news/posts/<slug>/` (200), hero bytes, specimen shown. Only then share the link / X intent link.

## Keeping this skill in sync

Edit only `.claude/skills/newsroom-publisher/`. `.agents/skills/newsroom-publisher/` (Codex and other Agent Skills readers) is a generated copy: run `npm run sync:skills` to write it, and `npm test` fails while the two differ. A portable copy for another site is made from the `.claude/` folder of fresh `main`, never edited by hand. The repo's own docs (`AGENTS.md`, `POST.md`, `docs/guides/`, `docs/adr/`) are the source of truth; this skill is a map onto them.
