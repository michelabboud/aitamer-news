# Agent instructions for aitamer.news

Static Astro site on Cloudflare Pages. Posts are Markdown in `src/content/posts/`; the schema is `src/content/post-schema.ts`. These rules apply to any coding agent working here.

## Read first
`HANDOFF.md` (points at the current handoff), `docs/guides/post-builder.md`, `docs/guides/bot-content-contract.md`, `PLAN.md`, `BACKLOG.md`.

## Posts
- Valid `section` values: models, dev, tools, devops, rust, general, voices. `news` is not valid.
- Every new hero requires both JPEG and same-name WebP, uploaded create-only and publicly verified before submission. Keep the hashed JPEG URL in `heroImage`; posts select WebP by default and retain JPEG fallback/social images. Follow `docs/guides/hero-procedure.md`; a quality or missing-format failure holds publication. Never ship with only one format.
- Producers choose Habitat (`section`, optional `subsection`) and submit article content. Only the trusted specimen-admission workflow writes permanent `specimen` values and `src/content/specimen-ledger.txt`; people, bots and local agents never allocate, stamp or repair these locally. Existing published identities and `pubDate` values stay fixed. See `docs/guides/workflow-owned-specimens.md` for admission and rollout status.
- Build and validate post files with `scripts/post-builder.mjs`; writers return JSON fields only, code builds the frontmatter. Change a post already on main (fix, correct, update, withdraw, restore) with `scripts/post-edit.mjs` (`docs/guides/editing-posts.md`). Free slots: `npm run preflight -- --next-slot`.
- A post goes live at the first publisher run after its `pubDate`. The publisher is a scheduled GitHub workflow that runs late; if a due post is not live, run `gh workflow run scheduled-publish.yml -R michelabboud/aitamer-news --ref main`.
- Reader text never describes how the site is made or run (no agent, harness or bot names). No em-dashes, no "not X, but Y" framing, no hype words, no invented numbers or quotes. Every claim needs a source the author opened.
- Cursor-written posts use author Caret (`author: caret`), never Mai or another existing author. Mai is a separate author and must not be used by Cursor.

## Gates before a pull request
For article submissions: `npm run preflight -- --files <files>` (add `--news` for news), commit only the article files, fetch main, then `npm run check:candidate -- --base "$(git rev-parse origin/main)"`, `npm run check:media`, `npm test`. Repeat candidate checks after every correction commit; they inspect committed changes. New submissions omit `specimen` and never stage the specimen ledger. Strict `check:posts` and production build gates apply to the workflow-generated numbered tree and ordinary code changes against numbered main. Quote decisive output; do not claim green without running it.

## Git
- Never push to `main` directly; open a pull request from a branch. Never `gh pr edit` an open pull request (it breaks a path check); push a new commit instead.
- Commit identity `29182417+michelabboud@users.noreply.github.com`; end the message with a `Co-Authored-By:` line naming the model.
- Authorized Grok App PRs on same-repository `grok/*` branches and owner-account Cursor PRs on `cursor/*` start trusted publishing admission automatically, without human editorial approval or review; supported publishing assets are described in ADR0055 and the bot content contract. Other publisher lanes retain their existing admission rules. producers never merge an unnumbered source PR. The workflow appends numbering to that same PR; the finalizer normally merges it under strict current-base required certificates. An authorized merge identity may merge only that certified numbered head, never an unnumbered submission.
- For other PRs, merge only when the owner has authorized this agent to merge, and only after checks pass, as a merge commit, never `--admin`. Otherwise stop at the open pull request and report its number.
- Never rewrite published history; never delete files, branches or data you did not create this session without asking.

## Bot image updates

- Bots may propose image-only updates on `images/<description>` branches. A prefix selects observation checks only; it grants no repository authority.
- The owner approves an exact head using **Actions → Approve image PR → Run workflow** on `main`, with the PR number and full commit SHA. See `docs/guides/owner-image-approval.md` for supported assets and the required checks. A new commit or moving main requires a fresh authorization.
- This image path does not authorize unrelated code, article text, author identity, dates or numbering changes. Never broaden article admission to accommodate an image PR.

## Secrets and accounts
Never print, log or commit a secret. No Cloudflare account ids or account details in this public repository. Inspect secrets by name and presence only.

## Skill
The `newsroom-publisher` skill is the step-by-step manual for publishing and managing posts, lessons, series, heroes, narration, video, pins and corrections. It ships in this repo: Claude Code reads `.claude/skills/newsroom-publisher/`, Codex and other Agent Skills readers read `.agents/skills/newsroom-publisher/`, and the table of contents is `docs/bot-manual/README.md`. Edit only the `.claude` copy and run `npm run sync:skills`; `npm test` fails while the copies differ. This file and the guides it names win over the skill when they disagree. The old personal `aitamer-publish` Codex skill predates workflow-owned specimens and must not be used.
