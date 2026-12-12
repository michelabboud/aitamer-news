# 01. The platform model: roles, gates and the publish path

Applies to every site on the standard. Concrete names for aitamer.news are in `sites/aitamer-news.md`.

> Reference implementation: aitamer.news. Paths, hosts, identities, ids and ADR numbers in this chapter are that site's. On another site, take each value from its `sites/<site>.md` and treat the rule, not the name, as the standard.

## The stack, in one paragraph

A site is a **static Astro build** deployed to **Cloudflare Pages**. Every article is one Markdown file in Git (`src/content/posts/<slug>.md`), validated by a **strict zod schema** (an unknown key fails the build). Images, audio and video never live in Git: they live in **R2 buckets** behind custom domains, uploaded create-only. `main` is protected. Every producer, human or bot, opens a **pull request**; a trusted GitHub workflow assigns permanent identities, re-validates the exact tree, certifies it and merges it. A post is live when `draft` is false and `pubDate <= build time`; a scheduled workflow rebuilds when a post falls due. Comments are a separate Worker plus a public data host read in the browser. There is no CMS and no database behind the pages.

## Two layers of instructions

| Layer | Where | Holds |
|---|---|---|
| Platform standard | this skill, `references/01`–`14` | Rules true for every site: lanes, gates, create-only media, no secrets, evidence, verification. |
| Site config | `references/sites/<site>.md` | Domain, repo, buckets, hosts, sections, authors, App identities, routines, cadence, house voice. |
| Repo truth | the site repo's `AGENTS.md`, `POST.md`, `docs/guides/`, `docs/adr/` | The authoritative, enforced rules. When a repo doc and this skill disagree, **the repo on fresh `main` wins**; report the gap. |

## Newsroom roles (desks)

The owner (Michel / Wiz Cat on aitamer.news) runs a desk of bots. Roles, not people:

| Role | Does | Never does |
|---|---|---|
| Editor-in-Chief (EIC) | Classifies requests, routes to one desk (fan out to 2–3 at most), merges content PRs once Fact + Legal + SEO are CLEAR, owns pins (via its own App). | Merge site code, bypass Legal, claim "published" without Git/live proof. |
| Beat desks (Models, Dev Tools & CLIs, Image Gen, Video Gen, Data & RAG, Databases, Rust in AI, YouTube) | Find stories, write evidence records, draft. | Publish directly. |
| Fact / Source | Checks every claim against the source it cites; writes a ruling. | Edit the post itself. |
| Legal & Rights | Gate before any public post: licences, fair use, embeds, disclosures, quotes, named people. | Get skipped. |
| Writer | House voice, structure, length, "Why this matters". | Add facts the evidence does not support. |
| Art Desk | Hero and house art. **Hard gate** after Legal + Writer, before SEO and ship. | Ship stock photos, vendor images, logos, text in art. |
| SEO & Machine-Readable | Title, description, tags, JSON-LD sanity, feeds. | Change the template. |
| IT / Git release | Opens the PR on the approved identity, watches checks, verifies deploy. | Use `--admin`, push `main`, borrow personal tokens. |
| Cloudflare DevOps | Pages, DNS, R2, Workers (owner-provisioned). | Put account ids or keys in the repo. |

## Gate order (publish path)

```
Beat (lead + evidence) -> Fact + Legal -> Writer -> Art (heroImage CLEAR) -> SEO
  -> IT opens PR on an approved lane -> admission numbers + certifies -> merge
  -> deploy (verified preview, production, smoke test, rollback on failure) -> live check
```

Every gate writes a verdict: **CLEAR**, **CLEAR with conditions**, **FIX**, **HOLD**, **STOP**. A story moves only on CLEAR (or after its conditions/fixes are applied and re-checked). A merge needs Fact + Legal + SEO CLEAR; on aitamer.news the EIC holds standing merge authority for content PRs under that condition, the owner merges site-code and `cursor/` PRs.

## Two ops stages (how the desk produces)

The site repo enforces format; the **ops workspace** (outside the repo) holds the production pipeline. On aitamer.news it is two routines:

- **Seek** (find and draft, never publishes): gather leads, cheap public X search (leads only), dedupe against main, open PRs and recent runs, choose keepers (cap is a ceiling, not a quota), write `evidence/<slug>.json`, draft, hero, write `STATE.md` + carryover. No PR.
- **Ship** (finish and submit): evidence gate, finish heroes, schedule (score 8+ = immediate, else staggered 30 minutes apart inside a 180-minute window), run checks, open **one batch PR** on the approved identity, report only merges or real blockers.

Both are **ops-side**: their folders (`/workspace/seek-<date>/`, `/workspace/ship-<date>/` on the box) are not in the repo.

## Words the owner uses

- **"Immediately"**: `pubDate` = now (UTC), no drip slot, but **every gate, check and quality step still runs**.
- **"Pause"**: no new PRs, no merges, until the EIC says go.
- **"Breaking"**: publish immediately and consider a pin (ch. 12).
