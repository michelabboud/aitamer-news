# Plans

- 2026-11-17: [Homepage series-card repair](docs/plans/2026-11-17-home-feed-series-icons.md), authorized and running. Fix real series-card batch rejection and independently resolve the edge CSP injection error; checked delivery and live verification required.

- 2026-11-15: [Repair and deploy PR469's lesson series upgrade](docs/plans/2026-11-15-lesson-series-repair.md), authorized and running. Parser and cache repairs, independent review, required-check merge, production verification.

Three plans are running. Their documents live in the private operations repository; this file keeps the record of the plan gate.

| Plan | Description | Status | Written | Approved | Updated |
|---|---|---|---|---|---|
| PR404/405/407 corrections | Preserve submitted series/pin features, fix cache and contract parity, correct maintainer submission guidance, add per-part thumbnails requested after preview, and deliver an updated standalone HTML preview before merge | source checked and reviewed; standalone preview before merge | 2026-11-03 | 2026-11-03 | 2026-11-03 |
| Comments and reactions on the data host (plan kept in the private operations repository, `docs/plans/2026-10-24-comments-on-r2.md` there) | Approved comments and reaction totals published to a public data bucket and read in the browser instead of baked into pages: the comments index contract, one renderer with two outputs, browser loading, reaction totals; ADR 0047. This repository's part: pull request A added the code switched off (merged, 0.2.121); the privacy page's two backups sentences were corrected to 7 days on their own (0.2.122); pull request B (0.2.123) flips comments with the approved privacy wording and is merged only at cutover step C4, after the old publisher stops; reactions flip later in pull request C | running; pull request B open, not merged until the cutover | 2026-10-24 | 2026-10-24 (Michel) | 2026-10-25 |
| [Owner-approved bot images](docs/plans/2026-10-20-owner-image-approval.md) | Exact-commit owner approval in GitHub Actions for image assets and image metadata; resolve PR #292 without widening article permissions | done 2026-10-20; owner run39400050864, PR292 merged, deployment39400491915 and exact live portrait hash verified | 2026-10-20 | authorized 2026-10-20 (Michel) | 2026-10-20 |
| [Independent Grok numbering](docs/adr/0035-independent-grok-numbering.md) | Remove owner editorial approval from authorized Grok posting; preserve workflow numbering and technical checks | running | 2026-10-06 | 2026-10-06 (Michel) | 2026-10-06 |
| [Workflow runtime refresh](docs/reports/2026-10-06-workflow-runtime-refresh.md) | Verify stable action pins and workflow Wrangler CLI; Michel's Ubuntu26.04 trial supersedes initial24.04 selection | 0.2.76 bounded local checks passed; existing PR204; successor review, fresh remote CI and merge/deployment pending | 2026-10-06 | 2026-10-06 (Michel) | 2026-10-06 |
| [Single-PR publication](docs/plans/2026-10-05-single-pr-publication.md) | Keep the original PR through automatic owner-review admission, workflow numbering, isolated validation and normal strict merge | 0.2.73 deployed; original197 automatically numbered/certified and normally Grok App-merged; future publication/finalizer auto-merge remain separate; bot instructions and correction handoff in0.2.74 | 2026-10-05 | 2026-10-05 (Michel) | 2026-10-05 |
| [Bestiary redesign](docs/plans/2026-09-25-bestiary-redesign.md) | New site-wide theme, post contract v1 for the bots and the posts MCP, scheduled publishing, search, SEO and LLM-readable output; ends in v0.2.0 | done 2026-09-25 (v0.2.0) | 2026-09-25 | 2026-09-25 | 2026-09-25 |
| Comments and R2 media (plan kept in the private operations repository) | Our own comments in place of Disqus (approved comments baked into pages), hero images on R2 at `media.aitamer.news`, then Google/GitHub sign-in; v0.3.0 at comments + R2, v0.4.0 for sign-in. Heroes on R2 (tasks B2, B3) live since 0.2.45 (merged 2026-09-28, deep review and re-check clear) | running | 2026-09-25 | 2026-09-25 | 2026-09-28 |
| Reactions (plan kept in the private operations repository) | Seven reactions under each story, one per reader, counted by the comments Worker and baked into the page by the desk's publisher; reactions data contract v1, a second lane for the publisher guard, the reactions component behind `REACTIONS_LIVE` | running | 2026-09-26 | 2026-09-26 | 2026-09-26 |
| Posts MCP (plan kept in the private MCP repository) | A posting server for the bots and for Michel: drafts, validation, publishing through a GitHub App, with a human gate by default; its site-side task S4 is the rendered-output gate for bot posts (0.2.30), and the authors lane for its author pull requests (0.2.44, ADR 0018) | running | 2026-09-26 | 2026-09-26 | 2026-09-28 |
| Reading typography (`docs/reports/2026-09-28-reading-typography.md`) | Michel's readability request: larger body text, ~70-character lines, brighter greys, 16:9 cards, Newsreader headlines (ADR 0021) | done 2026-09-28 (0.2.47) | 2026-09-28 | 2026-09-28 | 2026-09-28 |
| Daily 48 (`docs/plans/2026-10-02-daily-48.md`) | One post every 30 minutes, 48 a day, from Mai, Foxy and Quill, balanced across habitats; 8 news slots filled by sweep, 40 evergreen | draft: asked by Michel 2026-10-02 to prepare; nothing scheduled | 2026-10-02 | – | 2026-10-02 |
| Daily 48, day 2 (`docs/plans/2026-10-03-daily-48-day2.md`) | 48 posts from 2026-10-03 12:00 to 2026-10-04 11:30 UTC, 12 each from Mai, Foxy, Ari and Quill, prepared ahead as scheduled posts (pubDate = slot); 3 news slots filled by sweep | approved 2026-10-03 (Michel: "prepare delayed posts") | 2026-10-03 | 2026-10-03 | 2026-10-03 |
| Daily 48, day 3 (`docs/plans/2026-10-03-daily-48-day3.md`) | 48 posts from 2026-10-04 12:00 to 2026-10-05 11:30 UTC, 12 each from Mai, Foxy, Ari and Quill, prepared ahead as scheduled posts (pubDate = slot); 3 news slots filled by sweep; the 2026-10-04 11:30 slot is the Muse news post | approved 2026-10-03 (Michel's standing order) | 2026-10-03 | 2026-10-03 | 2026-10-03 |

| [Reviewed queue publication](docs/adr/0025-reviewed-publication-admission.md) | Review every queued draft, preserve exclusions and source evidence, publish one approved article every 30 minutes with recovery and durable receipts | admission disabled by Michel 2026-10-04; preserve reviewed posts and restore pubDate publishing | 2026-10-04 | 2026-10-04 (Michel) | 2026-10-04 |

When a plan is written it goes under `docs/plans/YYYY-MM-DD-slug.md` and gets a row here. A plan not listed here as approved has no go.

| [Bot hero origin](docs/adr/0028-isolated-bot-hero-origin.md) | Support Michel's isolated bot-media domain and provide exact Grok posting/image/author instructions | implementation checked; review and deployment pending | 2026-10-04 | 2026-10-04 (Michel) | 2026-10-04 |
| [Grok App content pull requests](docs/plans/2026-10-05-grok-app-pr-access.md) | Admit the dedicated Grok App's content PRs from same-repository grok/ branches with append-only specimen history | running; focused tests passed, repository gates/review/PR pending; merge requires explicit owner authorization | 2026-10-05 | 2026-10-05 (Michel) | 2026-10-05 |

| [Workflow-owned specimens](docs/plans/2026-10-05-workflow-owned-specimens.md) | Workflow alone numbers all producers' posts and appends ledger; writers/Desk/bots choose Habitat | planning requested 2026-10-05; Habitat contract confirmed; implementation not started | 2026-10-05 | plan only (Michel) | 2026-10-05 |
| [Top nav, compact masthead and desk pinning](docs/plans/2026-10-31-top-nav-and-pinning.md) | Sections replace writers in the top bar, compact masthead, a two-post pin card; pins and desk publishing through the desk editor App, template work through the desk admin App ([report](docs/reports/2026-10-31-desk-editor-app.md)) | approved 2026-10-31 (Michel; PR #394 merged); code not started: site-code PR, desk publishing PR, admin lane PR | 2026-10-31 | 2026-10-31 (Michel) | 2026-10-31 |

## Publishing recovery · 2026-10-11 · running
Michel authorized publication repair and merging. [Plan](docs/plans/2026-10-11-publishing-recovery.md).

## Next publication reliability · 2026-10-11 · running
Michel authorized verifying and repairing both owner-backed and automatic Grok publication. [Plan](docs/plans/2026-10-11-next-publication-reliability.md).

## Quill App lane · 2026-10-11 · PR 248 conflict repair
Michel requested resolving PR 248's conflicts. The merge candidate preserves the disabled App route from [ADR 0036](docs/adr/0036-quill-app-content-pull-requests.md) and main's publication reliability fixes. Local checks passed at 0.2.86; independent review, branch push/checkpoint and remote CI are pending. The coordinator may merge the PR after accepted reviews and exact-head remote checks under Michel's subsequent instruction. App creation, identity pinning and activation remain outside this task. [Resolution report](docs/reports/2026-10-11-quill-pr248-conflict-resolution.md).


## Reviewed WebP integration · 2026-10-18

Dev mode: production. Authorized by Michel: validate the open PR code and allow it if correct. Integrate PRs284,285,261 through a maintainer code PR, preserving their commits and all required checks. Fix the reviewed fallback and guide inconsistencies, validate the combined candidate, merge normally and verify deployment. No workflow or trust-rule changes; no existing article, image object, date or specimen changes. Bot X PR283 is merged. Status: source validated and independently accepted at ad0537a6; maintainer PR288 is open for required current-head checks, normal merge and deployment. Remote receipts are recorded in GitHub and the private task receipt.


## All post heroes use verified WebP · 2026-10-18

[Execution plan](docs/plans/2026-10-18-all-posts-webp.md). Authorized by Michel to update all posts. Source complete and independently accepted at 5d20a6a7; all 907 post twins verified, 1037 tests and 1815 media checks passed. PR289 owns normal required-check merge and deployment; final receipts are in GitHub and the private run evidence.


## Future dual-format hero workflow · 2026-10-18

[Plan](docs/plans/2026-10-18-dual-format-hero-workflow.md). Michel requires both uploads and WebP default display for future posts, plus a publisher procedure copy. Source validated with 1038 tests and 1815 media checks; both reviews accepted source and the focused upload-guide correction at 2aa8f6db. PR290 owns normal required-check merge and deployment. The publisher reference copy is pinned after merge.

## Deferred reader scripts · 2026-10-23

Dev mode: production. Michel authorized SEO fixes after backup branches for both repos and template refresh. [Plan](docs/plans/2026-10-23-deferred-reader-scripts.md): bounded comment/analytics loading change, protected DOM-name integration, full local checks, independent production review, then required PR checks and normal deployment. PR314 merged and the interaction-triggered loader was verified across all 995 live sitemap posts. Follow-up: restore automatic analytics after page load with a five-second fallback, retaining deferred comment verification. Candidate checks, independent review and verified deployment precede completion.

## Canonical author profiles and security headers · running 2026-10-23

[Execution plan](docs/plans/2026-10-23-author-profiles-security-headers.md). Michel authorized finishing the paired template experiment and shipping through a normal news PR. Runtime source passed full production checks and local response/browser validation. Final reviewers accepted with one documentation finding, corrected in0.2.99. Current review/check/deployment status is recorded on [PR319](https://github.com/michelabboud/aitamer-news/pull/319).

## Michel profile and responsive image delivery · running 2026-10-23

Michel requested finishing his profile and optimizing the reported first-load WebP images while keeping JPEG fallback for all posts. Profile update is an independently validated bounded PR; image delivery is a separate template-first experiment, preserving JPEG originals/social metadata and measuring bytes/browser selection/Lighthouse before claiming improvement.

| [Author directory and bounded homepage](docs/plans/2026-10-23-author-directory-home-feed.md) | All-author cards, canonical Michel profile and independent 12/12/5 automatic feed settings | local implementation and focused reviews passed; final production review and public acceptance pending | 2026-10-23 | authorized 2026-10-23 (Michel) | 2026-10-23 |

| [Prepared responsive images](docs/plans/2026-10-24-prepared-responsive-images.md) | Local quality preparation and create-only derivative publication; routine GitHub verifies/reuses without FFmpeg | local qualification passed; PR/live acceptance pending | 2026-10-24 | authorized 2026-10-24 (Michel: fix it) | 2026-10-24 |

## CSP enforcement · running 2026-10-26

Michel authorized [enforcement through apps SSH staging](docs/plans/2026-10-26-csp-enforcement.md), without a custom staging domain. Template enforcement is under security review. Public integration, deployment guard, full artifact/browser qualification, protected merge and actual live acceptance are pending. No provider/cache changes.

## Automatic Grok and Cursor publishing (2026-11-15)

Dev mode: production (existing public site).
Threat sketch: publishing inputs are untrusted data; trusted main owns code, credentials, numbering and certification. Only pinned producer identities on same-repository publishing branches qualify. Never execute submitted source with privileged credentials. Bind binary assets to exact blob identities, preserve existing content and refuse deletions/stale overwrites. Required automated checks and current-base merge proofs stay enabled. Human editorial approvals/reviews are removed from these routes by the owner's explicit instruction.

Implement Cursor automatic admission, admit bounded publishing assets, verify identity/binary/tamper/refusal cases, land normal source PR, then exercise PR483 through the automatic finalizer. Article-only receipts remain compatible. See ADR0055. Source and hosted acceptance results are recorded in the task report.

## Monthly sitemaps

Use the existing Astro sitemap eligibility and dates. Group each listed post
by normalized habitat and UTC publication month. Keep the global index flat
and advertise parallel habitat indexes through robots.txt, alongside dedicated
authors, series, other pages, cover images and the unchanged News feed.
Keep original numbered maps available for existing clients. Verify parity,
rollovers, base paths and production checks before submitting the PR.
