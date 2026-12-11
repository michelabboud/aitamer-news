# 10. Git, branches, PR identities and merging

> Reference implementation: aitamer.news. Paths, hosts, identities, ids and ADR numbers in this chapter are that site's. On another site, take each value from its `sites/<site>.md` and treat the rule, not the name, as the standard.

Repo truth: `AGENTS.md` ("Git"), `scripts/check-publisher-paths.mjs` (the lanes as code), `.github/workflows/check-publisher-pr.yml`, `check-posts.yml`, `check-specimen-pr.yml`, `specimen-admission.yml`, `specimen-finalize.yml`; ADRs 0007, 0018, 0030, 0031, 0033, 0035, 0036, 0050, 0054, 0055; `docs/guides/workflow-owned-specimens.md`.

## These lanes are interim

The GitHub Apps, rulesets and path lanes below are today's route. The owner plans for the desk to run publishing and pins on its own server without GitHub (Michel, 31 Oct 2026). Keep data formats, commands and validation independent of GitHub, and do not build new process on the Apps or rulesets alone.

## Universal rules

- Branch fresh from current `origin/main`; one purpose per PR; never merge one bot branch into another (a criss-cross history fails).
- Never push `main`, force-push, `--admin`, or `gh pr edit` an open PR (it breaks the path check; push a commit instead).
- Never dispatch workflows unless your role explicitly owns that recovery (see below).
- Never rebase or push to a branch while admission is running on it: a new push restarts numbering.
- Commit identity and trailer: use the noreply identity in `AGENTS.md` and end the message with a `Co-Authored-By:` line naming the model.
- Merge commits only (`--merge`), pinned to the exact head (`--match-head-commit <sha>`).

## Required checks and their observation twins

| Required certificate | Workflow | On bot/admission branches it is named |
|---|---|---|
| `check` | `check-posts.yml` (tests, `check:posts`, media, build, bodies, CSP, links, diagrams) | `check-observation` |
| `publisher-paths` | `check-publisher-pr.yml` (`pull_request_target`, runs main's copy of `check-publisher-paths.mjs`) | `publisher-paths-observation` |
| `specimen-integrity` | `check-specimen-pr.yml` | `specimen-integrity-observation` |

Branches routed to observation names: `specimens/run-*`, `grok/*`, `cursor/*`, `images/*`, `quill/*`, `desk/posts-*`, or label `workflow-numbering`. Observations are information; only the three certificates on the **current numbered head** (GitHub Actions integration id 15368, bound to the admission run) authorize a merge.

## Lane table (aitamer.news)

| Lane | Identity (numeric id var) | Branch | May change | Merge |
|---|---|---|---|---|
| **Owner** | `michelabboud` (`MAINTAINER_ID`) | any non-bot name (e.g. `docs/...`, `fix/...`, `authors/...`) | Anything incl. code, workflows, config, `series.test.ts`, pins, docs. Article PRs still go through admission (owner review of the exact head starts it). | Owner, after checks; never `--admin`. |
| **Grok App content** | Grok Newsroom App `grok-bots-app` (`GROK_ACTOR_ID`) | `grok/<slug>-<UTC stamp>` | Added/modified plain `src/content/posts/<slug>.md`; plus (ADR 0055) `src/lessonkits/<slug>.json`, `public/lessonkits/<slug>-*.pdf`, `public/diagrams/<post-slug>/*.svg`, `src/data/series.json`. No MDX, author files, deletes, renames, executables, code. | Automatic admission → finalizer merges, or the App merges its own PR with the head pinned after certificates. |
| **Cursor (owner account)** | Michel's account, opened by Cursor (pinned numeric id in admission) | `cursor/<task>` | Same publishing data as Grok (ADR 0055). | Admission + finalizer merge automatically (ADR 0055). **House rule (owner, not enforced in the repo): the EIC never merges a `cursor/` PR by hand.** The Grok App cannot write `cursor/*` (branch ruleset). |
| Grok series | Grok App | `series/<name>` (suffix ≤ 64, lowercase-hyphen) | Exactly `src/data/series.json`, modified | Grok App merge after green |
| Grok diagrams | Grok App | `diagrams/<post-slug>` | 1–40 files `public/diagrams/<that slug>/*.svg`; post must be on main | Grok App merge after green |
| **Desk editor pins** | `aitamer-desk-editor` (`EIC_ACTOR_ID`) | `eic/pins-<suffix>` | Exactly `src/data/pins.json` (added/modified, mode 100644) | Normal merge after checks |
| Quill App | `QUILL_ACTOR_ID` | `quill/*` | Posts by author `quill` only; article-only | Automatic admission |
| Posts App authors | `POSTS_ACTOR_ID` | `desk/authors-<desk>-<16hex>-<id>` | One `src/content/authors/<id>.md`, AI/bot only, kind/name unchanged | Normal |
| Image updates | any bot, owner approves | `images/<description>` | Supported raster/SVG assets + image metadata | Owner runs **Approve image PR** with PR number + full SHA |
| Retired publisher | `PUBLISHER_ACTOR_ID` | `desk/comments-*` | **Nothing** (closed by ADR 0047) | — |

Anything else (a bot touching `src/data/pins.json`, `src/lib/*`, a test, a workflow) fails `publisher-paths`. A `cursor/` PR is always held to the path rule even though Michel's account opened it ("the head branch is a bot branch").

## The admission flow (articles and publishing assets)

1. Producer pushes the unnumbered source branch and opens one PR. New posts omit `specimen`; the ledger is untouched.
2. Trusted main discovers it (Grok/Quill/Cursor automatically; other lanes after the owner approves the exact head in a PR review) and runs `specimen-admission.yml` (allocation concurrency group).
3. It appends a non-force numbering commit to **the same branch** (strips submitted specimens, restores existing identities, allocates from main's ledger in date/slug order), validates the exact tree, certifies `check`, `publisher-paths`, `specimen-integrity`.
4. `specimen-finalize.yml` (every 5 minutes and on workflow completion) merges only a fully certified current head on the current base. Stale bases are recomputed.
5. Verify: merge SHA → matching `deploy-pages.yml` run → live page.

Do not dispatch `specimen-admission.yml` yourself (Grok needs no Actions-write). Recovery dispatches (`scheduled-publish.yml`, `deploy-pages.yml`) belong to the owner/editor with their own authorization; bots report instead. Do not merge an unnumbered or uncertified head.

## Owner lane recipe (Claude Code / Codex running as Michel)

```bash
git fetch origin main && git switch -c docs/bot-manual-$(date -u +%Y%m%d) origin/main
# edit ...
npm ci && npm test && npm run check:posts && npm run build   # plus the build checks in ch. 11
git add <files> && git commit -m "docs: ..." -m "Co-Authored-By: <model>"
git push -u origin HEAD && gh pr create -R michelabboud/aitamer-news --base main --fill
# merge only with Michel's authorization, after checks: gh pr merge <n> --merge --match-head-commit <sha>
```

Site-code and template changes always need Michel's consent and review. Article PRs from the owner lane still need admission (owner approval review on the exact head starts it).

## Bot lane recipe (Grok App)

Use the App's installation credential supplied privately by the publishing environment (never a personal token, never minted locally; `scripts/workflow-app-token.mjs` is CI-only). If the credential is missing, write a handoff bundle (`git diff --binary` patch + evidence) and stop; never fall back to another identity (`cursor-github`, `michelabboud`).
