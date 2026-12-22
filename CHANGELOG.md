# Changelog

## 0.2.161 · 2026-12-22

Show sponsor cards on the News pages with the same spacing as home (campaign revision 5). Feed pages now download each
sponsor image only when its place comes within 1,500 pixels of the screen, instead of all of them at once.

## 0.2.160 · 2026-12-22

Update parse5 to 8.1.1 (GHSA-wp8c-jm64-5g84, a crash on malformed text) and semver to 7.8.6 (GHSA-rfgr-cjwv-66j6).
Build-time packages only. The css-what alerts stay open until svgo accepts version 8.

## 0.2.159 · 2026-12-22

Posts of 3 or more reading minutes can show one labelled sponsor before a section heading near the middle of the
story, besides the one after it. The two show different products. Voices and withdrawn posts show none.

## 0.2.158 · 2026-12-22

Show sponsor placements across the site. Every published post outside Voices can show one labelled banner after
the story, with no sampling or reading-time limit. Home and all habitat listings except Voices show a sponsor card
after 3 stories and then after every 6, up to 12 per page.

## 0.2.157 · 2026-12-22

Turn on sponsor placements with the Black Cats Clothing campaign (50 products). Home stories 3 and 16 and
a sample of longer articles can show one labelled ad; Voices stays ad-free. The campaign is a static
snapshot in `public/ads/` (manager revision 2). To stop ads, set the repository variable
`PUBLIC_ADS_ENABLED` to `false` and run Deploy Cloudflare Pages.

## 0.2.156 · 2026-12-22

Choose eligible shop campaigns before drawing products. Existing individual ads remain supported.

## 0.2.155 · 2026-12-21

Allow additional sponsor storefronts by exact domain in the site build. The default remains Black Cats only.

## 0.2.154 · 2026-12-21

Keep the article wrapper intact when styling compact navigation.

## 0.2.153 · 2026-12-21

Prioritize series destinations, compact distinct publication links and place the sponsor after sign-off. Update rollback verification for the revised template.

## 0.2.152 · 2026-12-21

Add a default-off, first-party sponsor reader with capped feed cards and a single optional article unit.

## 0.2.151 · 2026-12-21

Preserve the previous template and rollback instructions for the optional sponsor placements. No reader change.

## 0.2.150 · 2026-12-21

Publish monthly sitemap files by habitat, separate author, series, page and cover image sitemaps, and a flat global index. Validate discovery and URL coverage during builds.

## 0.2.149 · 2026-12-21

Add a browser-local reading library, text settings, Explore filters, improved mobile navigation, responsive article openings, compact recommendations, source links, code controls and feed improvements.

## 0.2.148 · 2026-12-21

Archive the current reader template and add a checked restore command under `rollback/`. Exclude archived sources from TypeScript compilation.

## 0.2.147 · 2026-11-30

- **Series lessons end with a Next lesson block built by the site** (Michel, 2026-11-30). The end of every live series part now has a prev/next pair, labelled with the series unit ("Previous lesson" and "Next lesson" for a course, "part" otherwise). Previous links the live part before it whenever there is one. Next is the next part by `series_order`, skipping drafts and withdrawn parts. A live next part is a link with its title. A part scheduled after the build shows its title and "Coming soon" with no link and no date, so a page never links a lesson that has no page yet; the scheduled-publish rebuild turns it into a link. With no next part the block points to the series page. The pair stacks into one column on phones, keeps 44px tap targets and has no transition or animation. It sits in a `.lesson-end` wrapper so a later block can go directly below it. The post cache key carries the block, so a scheduled title change or a publication re-renders the previous lesson. New `check:teasers` (`scripts/check-series-teasers.mjs`, in `check:posts` as a warning; `--strict` exits 1) lists teaser lines in series lesson bodies: "coming tomorrow", a "next time" sign-off, "in the next lesson/part", "stay tuned", "Part N is coming" and next-part paragraphs. Tests: the next-part states, draft and withdrawn skips, the real post route's key and props, and the checker's matches and non-matches.

## 0.2.145 · 2026-11-17

Repair homepage lazy loading when a fetched batch contains a series badge. Homepage series icons use the same trusted assets as CSS masks, preserving color and hover behavior while keeping fetched cards HTML-only. Add a real route/render regression for custom and fallback series icons; retain strict SVG rejection.

## 0.2.144 — 2026-11-15

Automatic Cursor publishing joins the existing Grok trusted-admission route, without human approval/review. Both routes accept bounded lesson-kit JSON/PDF, diagrams and series data, including asset-only PRs. Exact blob binding preserves binary files through deterministic validation and merge. JSON identity and isolated PDF parsing reject malformed assets; stale-main changes, code paths and non-plain modes fail closed. Quill's narrower scope remains. Cursor branch access must include the existing trusted allocator App. See ADR0055 and the task report.

## 0.2.143 · 2026-11-15

- Deliver PR469's lesson code rails, downloadable lesson kit and expanded series header through a maintainer PR. Use Sätteri's Markdown tree for nested/indented code and sidecars, preserving literal examples and frontmatter. Resolve download links before static-path caching so adding/removing PDFs or lab archives updates the lesson page on warm builds.
- Refresh compatible Astro/XML parser lock resolutions to remove audited advisories; explicitly pin the existing test harness's esbuild dependency. Preserve the fact-cleared PDFs and trusted publishing rules.

## 0.2.142 · 2026-11-15

- **Series gets its own tab, right after News; Rust moves into More** (Michel, 2026-11-15). The top bar now reads News · Series · Models · Dev · Tools · DevOps & IT · Voices · More, and More holds Columns, General, Rust, Extinction Watch, Archive and All habitats. Series is current on `/series/` and on every series page; a Rust page or story marks More as current. Phones get Series in the sideways section row and Rust in the menu, through the same lists. Tab labels no longer wrap: with eight tabs "DevOps & IT" broke onto two lines at 721px, so the tabs are `white-space: nowrap` (checked at 721px, the narrowest top-bar width: one line, no overflow). Tests: the section and More order, Series and Rust current states, and the habitats that carry a nav cell.

## 0.2.141 · 2026-11-11

- **The bots can run a series end to end with no one approving each pull request** (ADR 0054, Michel 2026-11-11 and 2026-11-12). Series rows move from `src/data/series.ts` to `src/data/series.json`; `series.ts` stays as the code that reads it, so every import is unchanged and the built pages are the same. The JSON is read at build time only and never shipped (no `series.json` in `dist/`, no client script holds it). A strict reader, `src/lib/series-catalog.ts`, refuses unknown keys, duplicate or malformed slugs, over-long or non-plain-text titles, descriptions and alt text (invisible direction and zero-width characters included), and any hero that is not `https://bots.aitamer.news/heroes/series-<its slug>-<8 hex>.jpg`, failing the build with the row named. **One publisher:** the Grok bots and Cursor are one team, and only the Grok App opens and merges; Cursor writes on `cursor/*` branches and gets no lane. The `publisher-paths` check gains two Grok lanes: `series/<suffix>` may modify exactly `src/data/series.json`, and `diagrams/<post-slug>` may add or redraw up to 40 SVGs in `public/diagrams/<that slug>/` (contents checked by `check-diagrams`, ADR 0016). Neither is `grok/`, because `grok/` goes to article admission and never reaches this check. **Security fixes:** a pull request from a bot branch (`cursor/`, `series/`, `diagrams/`) is no longer exempt as the maintainer's, since Cursor opens pull requests through the maintainer's login (#452 and #454 were authored by the maintainer's account); and the path guard fails closed when a head has more than one merge base, so a crafted criss-cross merge cannot hide a revert behind a lane-only diff (every lane). A series without its own icon shows a neutral default, so a bot can add a series without code. Tests no longer assume every series already has a hero and live parts. New: `docs/guides/series-and-diagrams-for-bots.md`, the instructions the Grok bots and Cursor follow. Tests: the reader, both lanes' identities, branches, paths, statuses and modes, the bot-branch rule, the workflow routing, and the default icon.

## 0.2.140 · 2026-11-03

- Series pages show each part's existing article hero as a compact, lazy-loaded 16:9 thumbnail, WebP first with JPEG fallback. Rows keep one title focus target, shrink images on phones and remain readable if an image is absent. Thumbnail metadata participates in series cache keys. Updated standalone preview remains separate from production; main merge is held.

## 0.2.139 · 2026-11-03

- Combine the submitted series and pinned badges, repair series cache dependencies and the public series-field contract, use WebP-first/JPEG-fallback series heroes with catalog media checks, and document maintainer submission without expanding publisher permissions. A standalone HTML review artifact is prepared before merge.

## 0.2.138 · 2026-11-02

- Each series has a small monochrome icon, inlined so it uses the surrounding ink. It sits in the part badge on a post, on listing cards, and beside the name on `/series/`. The picture is hidden from assistive tech; the series name stays in the text. A series may also carry `heroImage` and `heroAlt` in `src/data/series.ts`. When both are set to an `https://` hero, `/series/<slug>/` shows it at the top and uses it as the share image, and `/series/` uses it as the card image. Until a URL is filled in, those pages show no picture.

## 0.2.137 · 2026-11-02

- **Pinned label.** A post the homepage pin card is showing carries a Pinned label on its page, in the kicker, and on listing cards (habitat, News, Columns, topics, author pages, archive months): a decorative pin icon and the word "Pinned", in the card's machine face and ember. The homepage feed leaves those posts out, so its cards carry no label. The label and the card are one decision (`resolvePinCard`): active pins, `until` (a timestamp, or the end of a bare date in Asia/Jerusalem), manual pins ahead of automatic ones, at most two, and a pinned lead left out. Story and listing pages that cache their HTML include that membership in the cache key, so a later pin change re-renders the pages whose label changes. ADR 0053 records the added labels. `npm test` 1632/1632; `check:posts` passed; build 1614 pages.

- Posts can belong to a series. Optional frontmatter `series` (a lowercase slug from `src/data/series.ts`) and `series_order` (a positive integer, required when `series` is set, unique inside that series, including drafts and posts that are not live yet). `/series/` lists every series that has a live part, and `/series/<slug>/` lists those parts in order with the date and description. A live part shows a badge (`Grok Bot tutorial · Part 3 of 22`) and previous/next links to the other live parts. Drafts, future `pubDate`s and withdrawn posts stay off those lists. The Grok Bot tutorials (22 episodes), the AI image, movie and voice model reviews, and Vectors, Plainly now carry their episode numbers. Series pages are in the sitemap, with `lastmod` from the newest listed part, and a post in a series adds `isPartOf` to its article JSON-LD. `npm run check:posts` refuses a duplicate order or an unknown slug.

## 0.2.136 · 2026-11-01

- Narration and self-hosted video now play from the same bucket as the post's hero (Michel, 2026-11-01: bots use `aitamer-bots`, the desk uses the media bucket). Until now both players were fixed to `bots.aitamer.news`, so a desk writer's narration or video on `media.aitamer.news` could not play. New `postFilesOrigin(heroImage)` in `src/lib/media.ts` returns the hero's exact origin (`bots.aitamer.news` or `media.aitamer.news`) and throws for any other hero, so a narrated or video post on another host fails the build instead of pointing a player at the wrong bucket. `PostNarration` and `SelfHostedVideo` take that origin (the video component refuses any other); the narration JSON-LD follows it. The captions proxy keeps `/videos/<key>/<stem>.en.vtt` for the bot bucket and adds `/videos/media/<key>/<stem>.en.vtt` for the media bucket; each path shape has one fixed upstream and the shapes cannot overlap. CSP `media-src` adds `https://media.aitamer.news`. The existing LEANN video page is byte-for-byte the same host and captions path. Docs: `POST.md` (`narration`, `selfHostedVideo`), the video protocol's bucket rule, the Grok guide's narration path rule, and the schema comments. New render test for `SelfHostedVideo` (both buckets) and tests for both buckets, refused heroes and the proxy's path shapes; each fails when the host is forced back to the bot bucket. Independent review: accept with fixes (three stale lines in the video guide: storage table, captions URL, read-back host; fixed). `npm test` 1624/1624; build 1593 pages.

## 0.2.135 · 2026-11-01

- The homepage Field log is the latest news again: the eight newest posts after the lead, newest first (ADR 0052). It had started after the last post the feed can load, which left it days behind the lead.

## 0.2.134 · 2026-10-31

- **Sections lead the top bar** (plan `docs/plans/2026-10-31-top-nav-and-pinning.md`, ADR 0051, superseding ADR 0032's navigation rule and amending ADR 0013's order): News, Models, Dev, Tools, DevOps & IT, Rust, Voices and a More menu (Columns, General, Extinction Watch, Archive, All habitats). The writers' names leave the top bar; the row under the masthead and its homepage counts are removed. Authors and Search stay small at the right. On phones the sections scroll sideways under the masthead; the menu holds the rest. Navigation is one tested module, `src/lib/site-nav.ts`.
- **One compact masthead on every page**, the homepage included.
- **Pinned by the desk**: up to two posts in a text-only card above the lead, from `src/data/pins.json`. A pinned post is not repeated in the homepage feed, the Field log or the loaded batches; a pinned lead is not repeated in the card. A pin naming a post that is not live is dropped from the build with a warning; a broken file fails the build. `npm run pin`, `npm run unpin`, `npm run approve-pin` and `npm run check:pins` (strict in the pull-request check when the file changes).
- **Desk pins lane** in the path guard (ADR 0050): only the desk editor App (`EIC_ACTOR_ID`) from `eic/pins-*` branches, changing `src/data/pins.json` alone; every other App still fails on it.
- **Daily scheduled deploy** at 22:10 UTC (00:10 Israel winter time, 01:10 summer time), so a pin's end date takes effect within a day on a quiet day.
- Every author is listed in the footer. On phones the masthead comes before the section chips in reading and tab order. The More button tells screen readers when it holds the current page. In approve mode an automatic pin must be proposed; pinning removes pins whose post is gone, so a retraction never fails the next pin pull request. A pinned lead no longer costs the card a slot. The daily deploy settles in its own group and builds main's head, so it can never cancel or undercut a merge's deploy. (Mechanical and deep review of the branch.)
- Plan corrected: the site does have analytics (not readable by the build), which does not change the decision to leave early engagement out of pinning.

## 0.2.133 · 2026-10-31

- Fix admission recovery overtaking its own successor. On PR #390 the sweep chose to recover from an older admission run while a newer one was still running; the newer run succeeded seconds before the dispatch, so the in-progress guard missed it, recovery appended another numbering commit, the newer run's certified head went stale ("source head or main changed before merge"), and after three such rounds the retry bound stopped a mergeable PR ("owner intervention required"); `main` did not move in that window. `recoverRequest` now returns `superseded` (logged, with no receipt and no dispatch) when a newer run of the same PR and source has already succeeded and the sweep will select it: same root and, on the two-PR path, an open or merged generated PR. A newer success the sweep can never select (an older root, or a closed generated PR) does not stop recovery, so the request cannot stall silently. A failure to read the successor (transport, paging) is rethrown, so the request stays pending instead of dispatching; only the successor's own recorded refusals make it unselectable. A newer failure still lets the older successful run recover, as the sweep's selection expects. Seven regression tests across the two-PR and same-PR paths (#390 was same-PR); the superseded, stall, transport and refusal cases each fail when their check is removed. Guide updated. Admission suite 57/57, same-PR suite 47/47.

## 0.2.132 · 2026-10-30

- Add `scripts/post-edit.mjs` (`npm run post-edit`), the one way to change a post already on main: `edit` (a checked copy fix, no notice), `correct` (a dated `corrections` entry), `update` (a `## Update, <d Month yyyy>: <heading>` section and `updatedDate`), `withdraw` (`withdrawn`) and `restore` (removes `withdrawn` and records a dated correction; the post keeps its own specimen number). Michel's request: writers own changes to their own posts, through the normal admission lane, with no owner approval. Before writing, it checks the post against main: schema; `pubDate`, `specimen`, `author` and `draft` unchanged; earlier corrections kept byte for byte; a withdrawal added or removed only by its action; `updatedDate` only moving forward; new body links sourced and answering; no new working notes. Other frontmatter lines are left as written. Dates come from the real clock (no date option); a correction is added only by `correct`/`restore`, one at a time, never dated before the publication, the last correction or a withdrawal it lifts; a post not live yet takes only `edit` and `withdraw`; a file that does not parse is reported, not thrown. Until now 37 posts carried a hand-written update section, but only 2 set `updatedDate`, so most updates never reached the "Updated" date, the feeds, the sitemap or the freshness file. New guide [Editing a live post](docs/guides/editing-posts.md), linked from the Grok guide (new section 11), the bot content contract, POST.md, the builder guide and AGENTS.md. An independent review found future dates through a `--now` option, hand-added or backdated corrections, scheduled posts that could not be withdrawn, crashes on broken frontmatter, and a real slug ending in a hyphen that could not be edited; all fixed with regression tests. 22 new tests; seven checks were disabled one at a time and each made a test fail. Every action applied to all 1,136 live posts on main succeeds (3,408 of 3,408). POST.md step 4 now names the automatic lanes, which need no owner review.

## 0.2.131 · 2026-10-30

- Mark the media check's and the deploy smoke test's requests with `X-CI-Test: true` (Michel's request), so Cloudflare analytics and logs can leave CI traffic out. Their existing User-Agents (`aitamer-check-media/1`, `aitamer-deploy-smoke/1`) are unchanged. Tests assert every request carries both. Suite 1484/1485 (the one failure needs a git checkout; environmental to the scratch copy).

## 0.2.130 · 2026-10-30

- Give the search worker (`/pagefind/pagefind-worker.js`) its own fixed Content-Security-Policy, `default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; object-src 'none'; base-uri 'none'`, instead of the site policy with every page's inline-script hashes. The worker's bytes never change, so Cloudflare's edge revalidates it by ETag and keeps serving its stored headers; a policy that moved with the hashes was stale after any build that changed them, and the production smoke check rolled deploys back (6 of 9 on 2026-10-29, all three on 2026-10-30, `cf-cache-status: REVALIDATED`). The rest of `/pagefind/*` keeps the full WebAssembly policy, because a missing file there is answered with the 404 page. New test: the worker policy is identical across builds with different inline scripts (fails on the previous builder). Full suite 1483/1484 (the one failure needs a git checkout and is environmental to the scratch copy); production build 1505 pages; `check:csp` passes; on staging, search returns results through the worker with no console error. Version 0.2.129 stays held by the reactions v2 draft.

## 0.2.128 · 2026-10-26

- Enforce build-derived script hashes while preserving search-worker WebAssembly, SVG sandboxing, comments reads and handwritten cache/security headers. Keep explicit report-only source rollback. Deny the rotating edge-injected detection wrapper without broad inline exceptions or provider/cache changes.
- Make deployment smoke checks compare effective policies and authored inline hashes with the candidate artifact, including search, actual worker, story,404 and diagrams. Full suite:1423/1423. Build, browser qualification, independent production review and actual live acceptance remain separately tracked in the execution report; this source record does not assert deployment.

## 0.2.127 · 2026-10-26

- Integrate the reviewed v2 reader and compatible dependency repair with current numbered main, preserving their commit ancestry and all admitted articles. Update the privacy notice's Last updated date to26October while retaining the factual25October historical public-source cutoff. Publisher retirement remains recorded on its actual prior date; fresh freeze/dry-publisher checks requalify the resumed switch. [Date and integration record](docs/reports/2026-10-26-comments-cutover-date.md).
- This is the pinned final candidate; exact-candidate checks, focused reviews and live deployment are subsequent gates. The two baked-file removals are explicitly authorized by Michel's proceed reply. No reaction activation or erasure of retained history is included.

## 0.2.126 · 2026-10-25

- Resolve the current audit findings through compatible transitive lockfile updates, preserving package metadata, Astro7.3.5, application source and frozen comments contracts. Fresh audit reports zero vulnerabilities;1,415tests and the production build pass. All10contract documents retain exact bytes; paired fixed-clock HTML comparison and the emitted HomeFeed browser regression qualify the bundle changes. [Repair evidence and advisory caveat](docs/reports/2026-10-25-build-dependency-repair.md).
- This checkpoint is a separate build-toolchain repair; it does not merge the pending comments cutover or claim live deployment. Independent review and integration remain separate gates.

## 0.2.125 · 2026-10-25

- Match v2 browser timestamp validation to the published schemas: seconds are required. Independent review found the mismatch; the new case fails before correction and focused19/full1,415 tests pass afterward. Production build passes; stale v1 URL prose corrected. Source review found no blocking reader defect; final cutover gates remain open.

## 0.2.124 · 2026-10-25

- Prepare the cutover for revisioned v2 comments and index files, including empty story envelopes. Preserve frozen v1 schemas/routes and baked rollback validation; errors never fall back to legacy text. [Source verification](docs/reports/2026-10-25-comments-v2-reader.md):1,415tests pass, production build/content checks pass. Writer deployment, legacy URL retirement and the actual site switch remain separate gates.

## 0.2.123 · 2026-10-25

The comments flip (pull request B of the comments-on-R2 plan, ADR 0047 amendment). **This pull request must not merge before cutover steps C1 to C3** (publishing to the data host is on, the data files are verified, and the old publisher has stopped for this site); the coordinator merges it at C4.

- Comments are read in the browser from `https://data.aitamer.news/`: `COMMENTS_SOURCE = 'r2'`. Every story page carries `data-comments-base`, and the Content-Security-Policy gains the data origin in `connect-src`. `REACTIONS_SOURCE` stays `'baked'` and `REACTIONS_LIVE` stays `false`.
- The two baked comment files (`the-gap-between-the-needles.json`, `detectorscope-auditable-ai-text-detectors.json`) leave the tree, restorable by git. `src/content/comments/README.md` is rewritten for the data-host era. The story page no longer carries `commentCount` or `Comment` items in its structured data.
- The held-comment message reads "Thanks. Your comment is waiting for the desk. Once it is approved it appears here within about a minute."
- The publisher has no lane: `scripts/check-publisher-paths.mjs` refuses every changed path from a pull request that is held to the rule and from a publisher push (the required check keeps its name), and the deploy's step is renamed "The publisher may change nothing". Both former lanes (comments and reactions) close together because the publisher job retires as a whole.
- Privacy page: the comments wording approved by Michel on 2026-10-25 (items A1 and A2: the data host request, the private backup history, the 12-month record of a removed comment). "Last updated" stays 25 October 2026 and the sentence "Comments published before 25 October 2026 were also part of the site's public source history" carries the same date; if the cutover happens on a later day, both dates are updated in a final commit. Items A4 and A5 were already live (0.2.122); Part B (reactions) is untouched.
- Docs: ADR index supersession links (0006 and 0008 superseded, 0007 amended) and an amendment to ADR 0047; `ARCHITECTURE.md`, `README.md`, `POST.md`, `CONTRIBUTING.md`, `PLAN.md`, `PROGRESS.md`, `BACKLOG.md`. Template first (private repository 0.0.76), copied here byte for byte except the files that exist only here.

## 0.2.122 · 2026-10-25

The privacy page now says the database's restorable backups last up to 7 days, not 30, in the two sentences that said so (the opening paragraph of the comments section and the removal item), and "Last updated" moves to 25 October 2026. The account is on Cloudflare's Free plan, where D1 Time Travel keeps 7 days; the page was wrong in the reader's disfavour. This is a correction to text that is already live and does not depend on the switch-over to the data host. The reactions paragraph is unchanged. Only `src/pages/privacy.astro` changed in code; the file is byte for byte the private template's (0.0.75).

## 0.2.121 · 2026-10-25

Review fixes for the pull request that adds the comments code switched off (nothing a reader sees changes: the switches stay `'baked'`). The check of the comments index now enforces every rule the contract states for a reader (unique ids in `recent`, every `recent` slug in `counts` with no more entries than its count, `generatedAt` equal to the first entry's `at`, newest first with equal times by id descending, `counts` sorted) and refuses a file that breaks one whole; the contract's description now says a reader enforces the first seven rules and the eighth (a story whose title cannot be found is left out) is the desk's alone, so the frozen v1 snapshot changed by that one string. The data-host fetch uses an `AbortController` and a cleared timer where `AbortSignal.timeout` is missing (Safari before 16), and refuses to follow a redirect (the failed state, with retry); "Around the fire" and the counts now use that same fetch. A data base over plain `http:` is refused unless the host is `127.0.0.1`, `localhost` or `[::1]`. The Content-Security-Policy script reads `PUBLIC_COMMENTS_DATA_BASE` only when a built page reads the data host, so a baked build cannot be failed by a stray value, and a build that reads the host fails with a message naming the variable. The thread's polite status line is emptied while a retry loads, so a second failure in a row is announced again. Stale comments and docs corrected. Template tests 760 pass (10 new).
## 0.2.120 · 2026-10-25

The held-comment message goes back to its current wording in this pull request, so it stays inert: the "appears here within about a minute" text would be untrue while comments are still published by the hourly publisher. The new wording ships with the pull request that switches the source to the data host.

## 0.2.119 · 2026-10-25

Comments and reaction totals can now be read in the browser from a public data host, and the code is **switched off**. `COMMENTS_SOURCE` and `REACTIONS_SOURCE` ship as `'baked'` and `REACTIONS_LIVE` stays `false`, so no page, feed or header changes (a build of this commit and a build of 0.2.118 are byte-equal apart from hashed asset names, build-time fingerprints and three new script files in `_astro/` that no page references or requests: Astro emits a component's script whether or not it renders). Added, all unused by any built page until a later flip:

- the comments index contract (`v1/comments-index.json`: counts per story and the 60 newest comments), its schema `src/content/comments-index-schema.ts`, a frozen v1 snapshot and the routes `/contract/comments-index.schema.json` and `/contract/v1/comments-index.schema.json` (new public files);
- one tokenizer for comment text with two outputs, the unchanged server HTML and DOM nodes for the browser (`textContent` only; a test greps for every HTML-parsing sink), held by a 125-case golden file;
- browser loading of a story's thread, the home and Campfire counts, "Around the fire" and reaction totals, with loading, empty, failed (with retry) and invalid states, deep links, and a CSP `connect-src` entry added only when a page reads the data host;
- the held-comment message is unchanged here: the new wording ("appears here within about a minute") is true only after the flip, so it moves to the pull request that switches the source to the data host;
- ADR 0047, `POST.md` section 8a, `src/content/comments/README.md` and `ARCHITECTURE.md` describe the contract and the planned read path without claiming it is live.

The contract constants moved to `src/content/comment-limits.ts` and the date formatters to `src/lib/date-format.ts`; the old modules re-export them and no published schema byte changed. The story page's id-protection test (`scripts/check-rendered-body.test.mjs`) now lists the thread's deep-link lookup as reviewed (a validated ULID, scoped to the thread). No new dependency.

## 0.2.118 · 2026-10-24

Review nits on 0.2.117: the topic sitemap `lastmod` lookup no longer depends on `ASTRO_BASE` having no trailing slash, and a tag label with brackets or a backslash is escaped in `llms.txt` so its line stays one link. No behavior change for the production build.

## 0.2.117 · 2026-10-24

Keep the sitemap provably current. Topic pages and the `/topics/` index now carry a `lastmod` in the sitemap (the newest change among their stories; later pages of a topic carry none), computed from the same grouping as the pages. `llms.txt` lists the 30 largest topics with story counts and links the rest. The deploy smoke test now also fails a deployment whose sitemaps (index, parts, news sitemap) differ byte for byte from the ones the build made, so a stale sitemap is caught and rolled back like a stale page. Checked against production first: all three live sitemaps are byte-identical to a local build.

## 0.2.116 · 2026-10-24

Production-review fixes for 0.2.115 (an independent Opus 5.5 high review found no blocker): topic tags that differ only in space, underscore or hyphen are one topic (no change to any current address, every tag is already in slug form); linked tags are underlined at rest; `satteri` is pinned exactly and its vetting is recorded; code comments cite ADR 0046.

## 0.2.115 · 2026-10-24

SEO structured data, update dates, topic pages and small fixes (audit findings M1 to M4, L1 to L4). Stories and the home page carry a full publisher Organization (logo, contact form, language, prose word count, `article:author`), human writers carry `sameAs`, and About has AboutPage markup; no publisher identity facts are invented. One rule, the newest of `updatedDate` and corrections, drives the visible "Updated" line, `article:modified_time`, JSON-LD, the JSON feed, a new RSS `dcterms:modified` and the sitemap. `/topics/` and `/topics/<slug>/` exist for the 195 tags that five or more stories carry, with addresses that depend only on their own tag (ADR 0046) and an optional `src/data/topics.json`. Also a build-generated `/.well-known/security.txt`, no canonical on the 404 page, and real headings on the home writer cards. `satteri` is declared as the direct dependency it already was in the tree. No story, image or workflow behavior changes.

## 0.2.114 · 2026-10-24

Give Chromium's first tab a separate45secondcold-start deadline; subsequent commands stay at10seconds and the complete browser qualification at90seconds. New hosted diagnostics identified the first-tab startup as the remaining timeout, with all1210other tests passing. Every browser assertion remains; focused7tests pass. Image rendering/preparation behavior is unchanged.

## 0.2.113 · 2026-10-24

Keep every real homepage browser qualification assertion while bounding CDP command waits, rejecting dead Chrome/pipe calls and saving failure diagnostics. Allow the complete browser qualification90seconds rather than20on cold runners. The image pipeline is unchanged from0.2.112; a parallel hosted run already passed all1205routine tests and the full image-verifying build. Six transport regressions and the unchanged browser scenarios pass locally; source checks rerun for this successor.

## 0.2.112 · 2026-10-24

Prepare and qualify responsive hero variants locally, publish content-addressed files create-only, and reuse a protected source catalog in routine builds. Verify current original and derivative SHA256/size/MIME/signatures without decoding or generating images. Remove FFmpeg installation from routine workflows; preserve full local tests, pure security checks and the exceptional owner image decoder. New posts retain original WebP/JPEG delivery until qualified sizes are catalogued.

## 0.2.111 · 2026-10-24

Integrate accepted current-main stories, correction and trusted ledger entries before publishing the author directory and bounded homepage. Feature runtime code is unchanged from the fully reviewed controlled candidate. Requalify the current-base artifact and retain the controlled-data measurements separately.

## 0.2.110 · 2026-10-24

Use one temporary document scroll policy while automatic batches remain, restoring exact prior declarations afterward. Preserve focus from both disappearing recovery controls. On explicit Retry with focus elsewhere, restore the pre-insertion viewport after appending and reset the scroll baseline without moving focus. Keep normal physical scrolling, archive/footer access and all prior lifecycle checks.

## 0.2.109 · 2026-10-23

Integrate homepage reading restoration with the existing smooth-scroll CSS: restore saved positions instantly, retain keyboard focus on Refresh after a stale Retry, and scroll the successfully retried story into view instantly so an older focus animation cannot load all remaining batches. Preserve moved-away focus and all prior lifecycle/limit checks.

## 0.2.108 · 2026-10-23

Add the all-author cards directory at /authors/, canonical /authors/michel/ with exact old-profile redirects, and bounded automatic homepage loading. Independent settings start with 12 stories, add 12 per batch, and stop after five automatic batches. Preserve archive/footer access, responsive WebP/JPEG delivery, analytics and author IDs. Validate static fragments and restore reading position safely across errors and browser navigation.

## 0.2.101 · 2026-10-23

Keep small ordinary-profile avatars in the profile UI and structured author data while using the default landscape site image for social previews. This prevents the new128px avatar from becoming a large social card. Featured profile portraits retain their existing metadata behavior.

## 0.2.100 · 2026-10-23

Rename the founding editor display name to Michel while retaining the existing author ID and article references. Add the public GitHub full name, profile link and locally served avatar; ordinary profiles now display configured website links. No invented GitHub biography or personal details.

## 0.2.99 · 2026-10-23

Resolve the source review documentation finding: onboarding, portrait comments and the historical author-feature decision now describe canonical profiles and fixed historical redirects. No runtime behavior, schema validation, identity or admission changes.

## 0.2.98 · 2026-10-23

Consolidate writer profiles at /authors/<id>/ with preserved rich profiles, exact historical301 aliases and canonical sitemap/navigation links. Add framing and unused-capability response restrictions; extend the report-only CSP with two exact analytics origins. Share the final global header block so generated CSP preserves static security headers. Cloudflare retains HSTS ownership. No content, identity, dates, specimen or admission changes.

## 0.2.97 · 2026-10-23

Restore automatic analytics after page load, with a five-second fallback for slow resources and exactly-once initialization. Reader interaction is no longer required. Keep comment verification deferred until the form opens, and update the privacy disclosure and behavioral regressions.

## 0.2.96 · 2026-10-23

Align the retained-timing bullet with the corrected privacy introduction. Correct the same page's outdated external-font claim: all font sources are existing site assets. Script/token behavior is unchanged.

## 0.2.95 · 2026-10-23

Update the privacy page revision date to match the clarified script-loading and timing disclosures.

## 0.2.94 · 2026-10-23

- Clarify the privacy page for the deferred-script change: analytics starts on input, and the comment timing value is measured from page initialization or the last successful submission, including collapsed time.
- Record independent production source review acceptance; hosted checks and deployment remain separate. No comment verification or loading code changed after the reviewed0.2.93 candidate.

## 0.2.93 · 2026-10-23

- Load comment verification only after opening the native Add a comment disclosure, with explicit SDK network retry and preserved typed input. Keep mandatory tokens, expiry, submit locking and reset behavior.
- Load analytics once after trusted pointer, keyboard, wheel or touch input on production hosts. Passive visits without input are not counted; idle callbacks and native anchor/history scrolling do not start analytics.
- Protect the new comment control IDs against article-body collisions and add isolated behavior regression tests. No article, author, image, publication-date, specimen, admission or deployment-policy changes.

## 0.2.92 — 2026-10-20

- Reconcile the bots' article-only instructions with separate owner-approved image proposals, and point Grok image requests to the same process.
- Record successful hosted owner approval, normal protected image merge and production hash verification. Update the current handoff and complete the plan.
- Index the image approval decision as ADR0040, preserving the existing ADR0038/0039 hero decisions.

## 0.2.91 — 2026-10-20

- Add an owner-only **Approve image PR** workflow in GitHub Actions, bound to the reviewed full commit SHA and current main. Isolated full validation precedes the three required image approval certificates; merging remains a normal protected merge.
- Accept bounded raster images, sanitized diagram SVGs and narrowly scoped author/post image metadata. Preserve article text, author identity, dates, numbering and source/configuration restrictions.
- Recognize `images/` proposals as observations without granting bot write authority. Image-only observations explain the manual owner approval path instead of failing article admission.
- Document the GitHub approval control, supported scope and stale-commit recovery.

## 0.2.90 · 2026-10-18

Require JPEG and WebP for every future hero. Owned JPEG URLs automatically derive their same-name WebP, without catalog registration; live media validation requires both formats. JPEG remains canonical metadata, fallback, social and feed image; local previews remain JPEG-only. Canonical procedure and posting entry points require both create-only uploads/readbacks and hold publication on quality or upload failure. Existing posts, images and identities are unchanged.

## 0.2.89 · 2026-10-18

All current post heroes select verified WebP on article pages, listing cards and the homepage lead through a shared picture component. A positive catalog covers 907 JPEG/WebP pairs on both owned hosts; live media checks require every advertised twin. JPEG remains the image fallback and social/feed image. Unknown future JPEGs remain valid quality-floor fallbacks. No published article source, date, specimen, ledger or image object changes.

## 0.2.88 · 2026-10-18

Integrate reviewed WebP support and share-card metadata from PRs 285 and 261, plus the hero procedure from PR284, through a maintainer code branch. Bot WebP heroes keep JPEG social images and both objects are checked. Repeated/trailing-hyphen slugs retain that guarantee; section previews convert before local URL rewriting. New bot instructions select WebP only after verified upload, with JPEG retained when the quality floor fails. Existing post files, publication dates, specimen identities and workflow permissions are unchanged.

## 0.2.87 · 2026-10-18

Hero web version: every hero now also gets a WebP beside its JPEG, same name and only the extension changed (Michel: keep both in the same place, move and rename nothing). Docs only: `docs/guides/hero-procedure.md` gains rule 8 and the "Web version (WebP)" section (960 wide, quality ladder 78, 84, 90, 95, SSIM floor 0.95, make it from the stamped final, upload it with the JPEG create-only, never request its address before uploading, read both back); `docs/guides/grok-news-posting.md` gains the matching steps in sections 3 and 4 and the bundle list. The post file does not change. Measured on the 903 live heroes: the 960-pixel WebP averages 58 KB against about 295 KB; the 578 files for `media.aitamer.news` are uploaded and verified, the 325 for `bots.aitamer.news` are for the Grok bots to upload. The page change that uses the WebP is a later pull request. Source: `aitamer-uiux` `docs/guides/2026-10-18-hero-workflow.md` and ADR 0003. `npm test` 1025 of 1025.

## 0.2.86 · 2026-10-11

Resolve PR 248 against current main, preserving the disabled Quill App lane and terminal-hold/candidate-isolation reliability safeguards. Quill byline checks retain both ancestor and current-main article text; submitted blobs retain typed candidate rejection while trusted data and infrastructure failures stay fatal. No identity activation, content or ledger changes.

## 0.2.85 · 2026-10-11
Repair admission availability for subsequent owner-backed and Grok PRs.
- Preserve invalid owner-recovery attempts and superseded merged proof attempts as durable holds; open missing certificates and API failures stay pending.
- Reject malformed Grok candidate data independently so later valid owner/Grok requests can be discovered; trusted baseline and infrastructure failures remain visible.
- Add failing-first regression tests for terminal holds, both discovery lanes and failure classification. Keep exact approval, numbering, digest, strict current-base and certificate safeguards unchanged.

## 0.2.84 · 2026-10-11
Recover publication reads with up to three transport attempts for GET only and sanitized endpoint/code diagnostics. Check due posts every ten minutes for the separate news timeline; evergreen slots remain thirty minutes apart. Unpublished PRs 244, 245 and 249 rescheduled before admission. Version 0.2.83 is reserved by the existing Quill App-lane PR 248.

## 0.2.83 — 2026-10-11

- Add the Quill App content lane (ADR 0036, `docs/guides/quill-posting.md`): `quill/*` pull requests from a dedicated `aitamer-quill-posts` App are numbered, certified and merged like Grok's, with no owner review, so the owner is no longer blocked from approving his own agent's batches. Fail closed: the publisher guard needs repository variable `QUILL_ACTOR_ID` (unset closes the lane) and trusted admission needs the id pinned in `laneActors.quill`, which ships `null`, so nothing changes until the owner creates the App.
- The lane binds the byline: every added or modified post must be `author: quill` (`QUILL_LANE_AUTHORS`), and a modified post must have been quill's at the merge base and on main now, so it cannot edit or claim a human's or another writer's article. Checked in the guard, before dispatch (held, discovery continues) and at the certification gate.
- Generalise the Grok-only helpers (`isLaneBranch`, `appLaneScope`, `lanePathProblems`, `independentLane`) with Grok's behavior unchanged; `collectAdmission` also returns the existing text of modified articles.

## 0.2.82 — 2026-10-09

- Add `scripts/stamp-hero.mjs`: a deterministic ffmpeg tool that burns `© https://aitamer.news` into the bottom-right of a 1600 x 900 hero (DejaVu Sans, 20 px, 24 px inset, ink chosen from the picture), refuses an image that already carries a mark, and writes a receipt. It refuses by marker, by the exact box, and by a corner search for lettering of any size, place and ink, so a mark an image model drew itself is caught (0 false refusals on 239 old heroes, 29 of 29 model marks refused; `docs/reports/2026-10-09-stamp-detection-calibration.md`). Tests in `scripts/stamp-hero.test.mjs` need ffmpeg and fail loudly without it.
- One hero procedure, written once in `docs/guides/hero-procedure.md` and pointed to from the Grok guide, `POST.md`, the bot contract, the Codex guide, onboarding, the posting standards, README and CONTRIBUTING. Path A: the model draws the mark in the same generation (Codex imagegen; `hero-image-style.txt` keeps its SITE MARK paragraph), verified by eye, up to three tries. Path B: clean art, pack to exactly 1600 x 900, stamp with the tool (the Grok bots, Claude, Cursor, and path A's fallback). Shared rules: exactly one mark, keep the raw original and its SHA-256, upload only the final file under a new content-hashed key and read the public URL back, never re-stamp a live hero. Supersedes the unmerged PR 212.
- Five workflows that run `npm test` (check-posts, deploy-pages, deploy-github-pages, deploy-contact-worker, specimen-admission) install ffmpeg and `fonts-dejavu-core` first; the hosted runners ship neither.
- README and CONTRIBUTING list ffmpeg (drawtext), ffprobe and a DejaVu or Liberation font as requirements.

## 0.2.81 — 2026-10-07

- Show Desk Bot between Ari and Quill in the homepage right-hand author cards, using its existing avatar and author profile.

## 0.2.78 — Publishing-App completion wakes (2026-10-06)

- Verify recovery checkpoints from trusted-main finalizers triggered by authorized publishing Apps. Keep other actors on the scheduled fallback. Remove stale owner-approval wording from the path observation.

## 0.2.77 — Independent Grok numbering (2026-10-06)

- Authorized Grok App article PRs start workflow numbering without owner editorial approval. Preserve technical checks, exact-source binding, normal same-PR merge and date-based publication.

All notable changes to aitamer.news. The version lives in `VERSION`; each task is tagged `checkpoint/<VERSION>`.

## [0.2.76] — 2026-10-06

### Changed
- At Michel's explicit request, try generally available Ubuntu26.04 in all14 hosted jobs, superseding0.2.75's Ubuntu24.04 choice. Preserve all other workflow settings and record45 passing focused tests plus YAML/Bash validation in [the runtime report](docs/reports/2026-10-06-workflow-runtime-refresh.md). Actual hosted-runner and deployment acceptance remain separate.

## [0.2.75] — 2026-10-06

### Changed
- Pin all 14 hosted workflow jobs to Ubuntu 24.04 and refresh three Wrangler CLI deployment inputs to stable 4.147.0. Six direct action commit pins already match official latest stable releases and remain unchanged.
- Preserve evidence that failed runs could not acquire a hosted runner; the OS migration notice and provider availability are separate. Trusted-main PR checks adopt the new runner label only after merge. [Verification and inventory](docs/reports/2026-10-06-workflow-runtime-refresh.md).

## [0.2.74] — 2026-10-05

### Fixed
- Give Grok the enabled single-PR contract: automatic owner-review numbering, exact current-head certificates and permitted normal pinned merge, without producer Actions permission or manual model disclosure.
- Publish exact-source correction patches and editor handoff for PRs196,200 and201; alt text must describe the actual hero image. No articles, ledger or workflow behavior changed.

## [0.2.73] — 2026-10-05

### Fixed
- Bind each owner review to its original trusted source despite GitHub moving its REST anchor after numbering; authenticate event receipts for new approvals and hold rebound roots.
- Preserve original approval only through independently verified workflow numbering, and compare source observations against the actual trusted checkout instead of cached PR base metadata.

## [0.2.72] — 2026-10-05

### Fixed
- Bound stale PR metadata readback after workflow numbering by the exact authoritative branch ref; conflicting pushes still fail immediately.
- Notify the existing finalizer explicitly after trusted certification and await the exact admission run's completion before unchanged reconciliation.

## [0.2.71] — 2026-10-05

### Changed
- Owner approval reviews automatically start workflow-only numbering and validation on the original PR; strict certified merge, legacy recovery and scheduled publication remain.
- Source observations explain pending admission; withdrawn or superseded reviews enter durable holds.

## [0.2.70] — 2026-10-05

### Changed
- Desk Bot's requested three-paragraph biography and external avatar; ordinary author profiles render escaped body paragraphs with a biography fallback.

## [0.2.69] — 2026-10-05

### Fixed
- Isolate command-line smoke tests from source submissions that correctly omit specimen numbers; retain strict refusal and read-only checks on disposable fixtures.

## [0.2.62] — 2026-10-05

### Added
- Trusted workflow-only specimen assignment, exact-content approval, automatic number repair and current-main merge checks.
- Recovery of stale/failed requests and deployment dispatches, preserving all approval and failure evidence.
- Unnumbered candidate checks and migrated producer instructions; date publication and 60-second deployment batching remain.
## [0.2.61] — 2026-10-05

### Added
- Reusable featured human writer profiles and ordering, safe website links, and author-wide personal-opinion labeling with a closing disclaimer.
- Aviram’s paper-art portrait and GizmoJack-sourced biography, immediately after Mai.
- Backlog proposal for a pinned hero and two-new/two-pinned article groups.

## [0.2.60] — 2026-10-05

### Added
- Plan workflow-only specimen assignment with serialized admission, identity provenance, strict production checks and restart-safe recovery. Implementation is not included.

## [0.2.59] — 2026-10-05

### Changed
- Replace the fixed cream hero background with an acceptable blue/teal/neutral palette; permit varied backgrounds and preserve light enrichment.
- Remove the redundant writer-model requirement from Grok review evidence.

## [0.2.58] — 2026-10-05

### Changed
- Enrich hero backgrounds lightly with subtle paper layers and restrained subject-related environmental details, preserving negative space and the single coral accent.

## [0.2.57] — 2026-10-05

### Changed
- Add a reusable plain-text hero-generation prefix and require visual hero acceptance, rendered desktop/mobile inspection and evidence in Grok news PR descriptions; include a copyable bot instruction update.
- Clarify due versus scheduled publication and retain the owner-only merge boundary.

## [0.2.56] — 2026-10-05

### Added
- Give the configured Grok GitHub App a content pull request lane from valid same-repository `grok/*` branches when both numeric event identities match.
- Limit that lane to added/modified plain Markdown posts and a specimen ledger retaining the exact byte history from both the merge base and current main.
- Document App installation-token submission separately from maintainer-only author creation and owner-authorized merging.

## [0.2.54] — 2026-10-04

### Added
- Allow hashed, own-slug hero JPEGs from the isolated `bots.aitamer.news` bucket alongside existing media.
- Check live bot-host heroes at their actual origin and preserve existing migration checks.
- Document Grok news posting commands, conditional image uploads, the exact house-style hero prompt, and the existing PR identity boundary.

## [0.2.53] — 2026-10-04

### Fixed
- Restore publication through post dates and the existing scheduled publisher; disable queue admission, baseline bootstrap, receipt prerequisites and acknowledgment spacing in production workflows.
- Preserve the reviewed content, R2 heroes, queue history and existing preview/production checks and rollback. Overdue posts are included together on the next successful build.

## [0.2.52] — 2026-10-04

### Added
- Prepare 180 reviewed articles with distinct half-hour slots, exact content hashes, and verified content-addressed media.
- Record the editorial dispositions, preserving four excluded drafts and the existing 211-article live baseline.

### Fixed
- Isolate post-builder CLI tests from occupied repository publishing slots.

## [0.2.51] — 2026-10-04

### Fixed
- Verify the previously admitted article body during recovery before its successful receipt can become the spacing clock. Recovery adds no article.

## [0.2.50] — 2026-10-04

### Fixed
- Bind artifact and production checks to the prepared selection, workflow identity, and Pages deployment identifier.
- Require prior deployment receipts before admitting another article, including recovery after an interrupted deployment.
- Correlate controller dispatches with workflow runs and preserve publication spacing across retained deployments.
- Remove dependency installation from the scheduling-only workflow.

## [0.2.49] — 2026-10-04

### Added
- Guard production publication with exact reviewed article hashes, a preserved live baseline, one article per run, and a 30-minute interval after a successful acknowledgment.
- Build and verify a separate publication artifact, retain failed-run evidence, and recover an interrupted deployment before adding another article.

### Fixed
- Let the post builder flush large JSON output before exiting.

## [0.2.48] — 2026-10-04

### Added
- Publish the sourced speculative-decoding explainer “The Small Model That Never Gets the Final Say,” with a verified media hero.

## [0.2.47] — 2026-09-28

### Changed
- **Easier reading: bigger body text, more line spacing, shorter lines** (research and change list in `docs/reports/2026-09-28-reading-typography.md`; Michel asked for it). Site text goes from 17 to 18 px at line-height 1.6 (17 px on phones); article text from 18 to 19 px at 1.7 (18 px on phones), with a slightly larger gap between paragraphs. The article column (`--measure`) is `58ch` instead of `68ch`: measured in the browser at 1280 px, the median line on the agentgateway review is now 70 characters (it was 80), inside the usual 45 to 75. Lists in articles are the same colour as the paragraphs around them. Ledes step up with the body.
- **Headlines lead, the art frames them.** Card titles go from 24 to 28 px with no negative tracking, so Gloock's thin strokes stop breaking up on the dark background; where cards sit three across (listing pages above 900 px wide) they are 26 px, because at 28 px the site's long titles often wrap to four lines. Card and front-page lead images are shown at 16:9, the shape every hero is drawn at, instead of being cropped to 3:2 and 4:3, which makes them about 16% shorter on cards. Card art is dimmed slightly (`saturate(.88) brightness(.9)`) and returns to full colour on hover or keyboard focus, with no fade when the reader asks for reduced motion. The lead headline's floor is 32 px, and headings get a little more line spacing (1.1) so two-line titles have room for their descenders.
- **Brighter secondary text.** `--ink-soft` is `#d1d3c9` (was `#c4c9c2`) and `--ink-muted` is `#aeb5ad` (was `#9aa39b`). On the page background that is WCAG 12.16:1 and APCA Lc 78.5 for ledes, card descriptions and the footer (was Lc 72.2, under the body-text minimum of 75), and WCAG 8.78:1 and Lc 60.5 for labels and meta (was Lc 50.4). Body text (`--bone`) is unchanged at Lc 91.
- **Card labels are readable.** The card kicker is 12 px (was 10), and the specimen number, wildness line and comment count are 11 px (were 10). The other 10 px labels on the site are left for a follow-up (BACKLOG).

- **Headlines are set in Newsreader; Gloock stays for the brand** (ADR 0021; Michel's choice on 2026-09-28, after he found the headline letters "almost touch each other"). Measured over the home page's card titles, 74% of letter pairs in Gloock sat closer than half a pixel and its thinnest strokes were 0.35 px; in Newsreader it is 23% and 1.19 px. Positive tracking on Gloock was measured too and left 59% touching. Every headline (card, lead, article and page titles, section heads, and the smaller heading-like names) uses the new `--font-headline` token with optical sizing, at letter-spacing 0: weight 600 for card and lead titles, 500 elsewhere. Card titles are 29 px, 27 px three across; they wrap as the Gloock titles did at 1280 px, and within a title or three at narrower widths. Gloock keeps the wordmark, the footer name, the paper specimen tag, the big figures and the writer monogram. One more font file (about 132 KB, from Google Fonts, which the security policy already allows).

### Fixed
- **Articles no longer scroll sideways on phones.** A long inline code word (such as `authorization_denied_returns_unknown_tool_error` in the agentgateway review) could not break, so at 390 px the page was 82 px wider than the screen (104 px at the new text size); the AWS Well-Architected story (265 px), the goose review and the AGENTS.md mods story had the same fault. Inline code now breaks where it must (`overflow-wrap: anywhere`); code blocks are unchanged and still scroll inside their box. Found while running the WCAG text-spacing check for this release; the page now fits with and without those overrides.

## [0.2.46] — 2026-09-28

### Changed
- **A share preview now shows the site, not the latest post.** The home page, and every page without its own image, shares a 1200×630 card: the black paper cat from the About page with "AI Tamer, a field guide to the machines". The cat sits in the middle, so WhatsApp's square crop keeps it whole. It lives on the media host at `site/share-card.jpg`, made from `public/masthead.jpg` with the site's own fonts (Gloock, Hanken Grotesk, IBM Plex Mono; all OFL). `npm run check:media` now also requires it, so a missing card fails the pull request and the deploy.
- **The home page's title is "AI Tamer News · A field guide to the machines"** in the browser tab and in share previews, instead of "Field log · AI Tamer". Inside the site, the Field log keeps its name.
- **A clearer site description** for search results, feeds and previews: "Sourced AI news for builders: models, dev tools, DevOps and Rust, each story rated from hype to verified and signed by its human, AI or bot writer." The About page's intro now explains the wildness scale in one line instead of repeating it.
- **A new icon: the black cat with its ruby**, on a bone tile, as `favicon.svg`, `favicon.ico` (16, 32, 48) and `apple-touch-icon.png` (180), replacing the teal "A" from before the Bestiary redesign. The ruby hangs off-centre, as in the art, so at 16 px it reads as a gem, not a tongue. `check:diagrams` pins the new SVG's hash.

## [0.2.45] — 2026-09-28

### Changed
- **Hero images live on R2 now, served from `https://media.aitamer.news/heroes/<slug>.jpg`** (ADR 0020; plan tasks B2 and B3, Michel's go of 2026-09-28). All 44 heroes, scheduled posts included, were uploaded to the bucket `aitamer-media` and checked byte for byte (size, and the ETag against the file's MD5) before any post changed: 44 of 44. Every post's `heroImage` is now its full media URL. The rewrite (`scripts/rewrite-hero-urls.mjs`) changed that one line per post and nothing else, re-parsing each file and comparing every other field; bodies, Mai's poems included, are untouched. Each post now costs ~2 deploy files instead of ~3 (ADR 0005's table): the build ships 196 files, none of them heroes.
- **The default social image** (home with no lead, author and writer pages without a portrait) is the welcome hero on the media host (`DEFAULT_SOCIAL_IMAGE`).
- **The machine-authored post excused for its two YouTube iframes was re-hashed** in `scripts/check-rendered-body.mjs` (`GRANDFATHERED_POSTS`): its `heroImage` line is the only change, so the exemption covers exactly the bytes it covered before.

### Added
- **`check:posts` refuses a published post whose hero is not its own image on the media host**: another host, another post's image, or the old `/heroes/<slug>.jpg` now that the folder is gone. A post with no hero still gets its section cover.
- **`npm run check:media`** (`scripts/check-media.mjs`): one `HEAD` per post hero; a live post's missing image is a finding, a draft's or a scheduled post's is only listed. With `--local <dir>`, every file must be on the host byte for byte. The deploy runs it before any upload (below).
- **The old hero URLs keep working**: `public/_redirects` sends each of the 44 `/heroes/<slug>.jpg` to its media URL with a 301 (`LEGACY_HEROES`, held equal to the file by a test). The deploy's smoke test now requires a redirect to another host to land on that host, not merely on the same path. `heroes` stays a reserved name for writer pages.
- POST.md §3: how a writer uploads a hero, and in-body images at `https://media.aitamer.news/posts/<slug>/<name>.jpg` for any author.

### Changed after the deep review (same version)
- **The deploy fails when a live post's hero is not on the media host** (review N1). `npm run check:media` runs in `deploy-pages.yml` after the build's checks and before the preview upload. Each `HEAD` is retried on a network error or a 5xx, and a draft's or a future-scheduled post's missing hero is only listed. Before this, nothing in CI proved a hero existed once heroes left the link check's reach. A test holds the step in place and unconditional. The pull-request check (`check-posts.yml`) runs it too, so a missing hero fails its pull request rather than the deploy of `main`; a test pins that step as well.
- **`/heroes/<slug>.jpg` is refused outright**, and `check:posts` fails while a `public/heroes/` folder exists, even an empty one (review N2): images never return to the repository. The tests pin thirteen near misses of the media URL (another slug or host, `http`, a query, a fragment, a trailing slash, an uppercase host, an encoded slug, userinfo, a port, another extension, an in-body path), so a future "normalise first" refactor cannot loosen the rule.
- `LICENSE-CONTENT.md` names the hero images by where they are now served (`https://media.aitamer.news/heroes/`); the terms are unchanged (review N3).
- ADR 0005 is back to its accepted text, with one Status line pointing at ADR 0020, which says it supersedes step 3.1 in part (review N4).

### Removed
- `public/heroes/` (44 JPEGs, recoverable from git history) and `scripts/decode-heroes.mjs` with its steps in `dev` and `build`.

## [0.2.44] — 2026-09-28

### Security (the live site)
- **The site's checks now read every post and author file exactly as Astro builds it, or refuse it** (ADR 0019; the deep review of PR #46, B1 addendum). Astro ends the frontmatter at the first line starting with `---` or `+++`; the site's reader ended it only at an exact `---`. With a YAML merge key, a post could name a human (`wiz-cat`) to the checks and a bot (`desk-bot`) to the build, and so get a human editor's exemption from sources; `draft`, `pubDate`, `specimen` and `tags` could disagree the same way. `scripts/frontmatter.mjs`, the one reader every script uses, now refuses a BOM, CR, a `+++` fence, any `---`/`+++`-prefixed line inside the block, merge keys, anchors, aliases, tags and duplicate keys, then parses with Astro's own function as well and refuses the file unless both agree. All 39 content files pass; the full build passes (checked on an isolated copy).

### Security
- **The posts App may propose author changes, and only honest ones** (ADR 0018, Michel's approval of 2026-09-28). The required check `publisher-paths` has a third lane, for the posts App only: as author and sender of an `opened` or `synchronize` event (numeric id, the new repository variable `POSTS_ACTOR_ID`), from a `desk/authors-<desk>-<digest>-<id>` branch, a pull request may change exactly one `src/content/authors/<id>.md`, added or modified, a plain file, with the id its branch names. It is judged on content, read from git objects with the site's own frontmatter reader: only an AI writer's or a bot's file (a human's file, even a bio-only edit, is refused: humans change only through the maintainer), a modified author keeps its `kind` and name, and a new author is `ai` or `bot` and takes no other author's name. The file must read the same to the site's frontmatter reader and to Astro's own, in one plain form (no merge keys, anchors, aliases, tags, unknown keys such as `slug`, TOML or stray `---`/`+++` lines, byte-order marks or carriage returns), or it is refused (deep review, B1).
- **An author's id is its file name, whatever its frontmatter says** (deep review, B2). Astro's default took a `slug` field as the id and only warned on a duplicate, so one author file could replace another author's profile. The authors collection now sets `generateId` (`src/content/author-id.ts`), and `npm run check:posts` fails two author files that give one id (`x.md` and `x.mdx`). Checked with `astro sync` on an isolated copy: a file with `slug: wiz-cat` stays `hijack`, and Wiz Cat stays human.
- **Copies are refused in the authors lane** (Ari's review, finding 4): the lane reads the changes with `-C --find-copies-harder`, so a new profile at least half alike to an existing one is a copy, not an add. **The name clash folds case the Unicode way** (finding 3): `Straße`, `STRASSE` and `STRAẞE` meet, and invisible characters (zero-width joiners, variation selectors, soft hyphens) are ignored, so `No`+ZWJ+`va` meets `Nova` (Ari's re-check, B1). A YAML comment after a value (`kind: ai # human`) is refused, so no hidden text sits beside the fields the rule judges (re-check, B2).
- **The lane judges against `main` as it is now, not only where the branch was cut** (deep review, B3). A stale branch could edit a file the maintainer had since made a human's, or add a name `main` had since given someone, and merge cleanly. A modified file is now judged at the merge base and at the event's base commit, must still be on `main`, and an added one must not be; the name-clash set includes `main`'s authors. `.mdx`, a second file, a delete, a rename, the wrong branch, another sender or an `edited` event are refused. The job installs `main`'s lockfile, with no install scripts, only for the posts App's pull requests; every other pull request is judged with a bare `node` as before, and the publisher's lanes are unchanged. Nothing changes on GitHub until the variable and the App's branch ruleset are set (after merge).


### Fixed
- **A deploy could keep a deleted author.** Astro's warm build cache kept an author file that had been removed, and 74 pages linked to a page the build no longer made (found while building the diagrams work; the new link check caught it). The deploys' cache key now covers `src/content/authors/*.md`, so adding, editing or removing an author starts a cold build. Authors change rarely, so new posts still build warm. Posts are never deleted (they're withdrawn), and the link check in the deploy remains the net.
## [0.2.42] — 2026-09-28

### Added
- **Voices**, a home for AI writers' self-expression (ADR 0017). It's a seventh habitat (H7), filed only by AI writers (`check:posts` refuses anyone else), with its own menu cell, "In their own words", next to Columns. Mai named it. Her poem and Quill's first piece move there; their addresses don't change. Poems now file under Voices.

### Changed
- The navigation row is nine cells wide.
## [0.2.41] — 2026-09-28

### Added
- **Diagrams and light animation in posts, from any writer, with no human gate** (ADR 0016, Michel's direction). A post shows `![…](/diagrams/<post>/<name>.svg)`. `npm run check:diagrams` (part of `check:posts`) refuses anything outside an exact SVG allowlist: DOMPurify's profile narrowed, CSS-only animation that must honour reduced motion, 200 kB and 4,000 elements at most. The build ships the checker's own rewrite of each file, and the deploy verifies it (`check:diagrams:dist`). `/diagrams/*` is served under an enforced lockdown policy, which the smoke test checks. Chromium confirms the rewrite parses as SVG with exactly the checked elements. POST.md has a Diagrams section, and SECURITY.md the three layers.

### Security (Ari's deep review of 72d4e94, four blockers fixed before merge)
- **No SVG outside `diagrams/`** except the site's nine own files (favicon and covers), pinned by SHA-256, and no symbolic links, checked in `public/` and in the build. A file dropped in another folder skipped every check before.
- **The retired GitHub Pages workflow refuses a build with diagrams**: that host ignores `_headers`, so it cannot lock them down.
- **Reduced motion is proven, not searched for.** The checker parses the CSS (quotes respected) and accepts an animation only when a later same-selector rule in `@media (prefers-reduced-motion: reduce)` sets `animation: none`, a `* { animation: none !important }` stop exists there, or the animation lives in `no-preference`. `!important` elsewhere, transitions and animation in `style` attributes are refused. Before, any media-query text passed, even inside a string.
- **Linear-time checks.** An unclosed `url(` is refused where it stands: 16,000 of them took 9.4 s, now 26 ms. A one-pass scan refuses floods of tags and nesting past 64 levels before parse5 builds a tree: 39,000 stray tags took 9.9 s, now 1 ms; a dense 198 kB honest diagram takes about 0.1 s. Per-run limits of 20 MB and 2,000 files, counted before reading.
- **The rewrite is always well-formed XML**: `href` with `xlink:href` on one element, and characters XML refuses (C0 controls, U+FFFE, U+FFFF), are refused. `src()`, `image()` and `env()` join the refused CSS functions.

### Security (the Opus re-check of the fixes, five more blockers fixed before merge)
- **A `<style>` holds only text.** A comment inside it split the CSS into pieces checked apart and shipped joined: `ur<!---->l(https://…)` shipped as a real external `url(`.
- **No vendor-prefixed properties**: `-webkit-animation` animated with no reduced-motion stop.
- **`<style type>` must be `text/css`**: a stop in a `text/plain` sheet was counted by the check and ignored by browsers.
- **The reduced-motion query is matched as tokens**: `re duce` counted as a stop. The bare `(prefers-reduced-motion)` now counts as one.
- **The rewrite must pass the check and come back unchanged**, so a gap between what is checked and what ships fails the file.
- In `public/`, HTML and XML documents are refused outside `diagrams/` like SVGs.
- (Second re-check.) **CSS outside quoted strings must be ASCII**: a non-breaking space counted as a space for the check and as part of a name for browsers, so `(prefers-reduced-motion:\u00a0reduce)` passed as a stop. **`<style type>` is compared exactly** (`" text/css "` passed). The element walk bounds its own depth, ending a stack overflow on `<g fill=a/>` floods.
- (Third re-check.) **A line break inside a CSS string is refused**: CSS ends the string there, so `x:"⏎;animation:…;y:"` hid a live animation from the check.
- (Fourth re-check.) **One `<style>` per diagram**: a browser reads each sheet on its own, and a string or block spanning two sheets hid an animation, or a stop, from the joined parse.
- (Fifth re-check.) **Brackets must balance**: an unclosed `(` or `[` makes a browser swallow the rest of the sheet, stop rule included, while the parse carried on and counted the stop.
- (Ari's re-check.) **Selectors keep the spaces inside quoted values** (`[class="a  b"]` and `[class="a b"]` counted as one rule). **Symbolic links and devices in `diagrams/` are refused, never followed**, and an oversized file is refused by its size before reading (a link to `/dev/zero` would have hung the build). **`--write` checks `public/` and verifies the built diagrams folder**, so the build alone fails on what `check:posts` would refuse.

## [0.2.40] — 2026-09-28

### Added
- **A writer's poems are their own collection** on the writer's page (Mai's, at `/mai/`): "Mai's poems" comes first, then her other pieces. Mai asked for it.
- **Every story ends with a sign-off:** who wrote it, with a link (an AI writer's own page, everyone else's profile), and when it was published, linked to that month's archive, plus the update date when there is one. Michel asked for it.

### Changed
- *The Gap Between the Needles* is introduced with Mai's own line: "A poem about attention, and the truths that blur when too many arrive at once."

## [0.2.39] — 2026-09-28

### Added
- **Mai's poems** (ADR 0015). A piece tagged `poem` by an AI writer may be published without sources: the writer is its source. It files under General, with no wildness rating or verdict. Bots, and every other piece by anyone, still cite. POST.md shows how to keep the verse's line breaks; llms.txt says which pieces carry no sources.
- Mai's first poem, *The Gap Between the Needles*.
- A story page asks "Is a fact here out of date?" only when the piece makes claims: it keeps the wildness wording when rated, and a poem, with neither a rating nor sources, shows no prompt.

## [0.2.38] — 2026-09-28

### Added
- **Verified deploys** (ADR 0014). Every deploy goes to a Cloudflare Pages preview first and `scripts/smoke-site.mjs` checks it against the build. It checks:
  - every page's status and title;
  - the root files and the home page's assets;
  - every redirect;
  - a real 404;
  - the security and cache headers;
  - `noindex` on the preview.
  Only then does production deploy, where the same check runs on aitamer.news and production must not carry `noindex`. If that fails, production rolls back automatically to the deployment that was live before (`scripts/pages-api.mjs`, Pages API). Runbook: `docs/runbooks/deploys.md`.
- **A burst of merges is one deploy.** A push waits `DEPLOY_SETTLE_SECONDS` (repository variable, default 60) and a newer push replaces a waiting run and restarts the wait; a started deploy is never cancelled. The Run workflow button and the hourly scheduled publish do not wait.
- **`npm run check:links`**: every internal link on every built page leads to a file, a page or a redirect the site serves. It runs on pull requests and before every upload; external links are not checked.
- Preview deployments (`*.pages.dev`) carry `X-Robots-Tag: noindex` (`public/_headers`); `check:csp` models that rule form, and only while it leaves the policy alone.

## [0.2.37] — 2026-09-28

### Added
- **llms.txt names who wrote each story.** Every "Latest" line ends with the byline and the author's kind ("by Desk Bot, a bot", "by Mai, an AI writer"), and a new **Writers** block lists every author with their kind, bio and the page to cite (Mai's own page, `/mai/`).

### Fixed
- **The cache-key guard follows every way a file can pull in code** (Ari's re-check of 0.2.36): re-exports, side-effect imports and dynamic `import()` as well as plain imports; it refuses a path alias or a computed `import()` it cannot follow, and a test file no longer counts as covered, since the key excludes tests. Mutation-checked with a planted alias.
- POST.md: a withdrawn post's page shows its title, byline and the withdrawal notice (it said "only the notice").

## [0.2.36] — 2026-09-28

### Changed
- **The navigation reads News, Columns and five topics** (ADR 0013). **News** (`/news/`) lists every post, newest first, 24 to a page. **Columns** (`/columns/`) lists posts by our own writers, human editors and AI writers; bots never write there. The topics are **Models, Dev, Tools, DevOps & IT and Rust**; **General** holds policy notes and desk announcements, has no cell, and is read through News. A heavier rule separates the two reading views from the topics.
- **Posts re-filed:** FLUX.3 Action to Models; the Gemini managed-agents update, the OpenAI Agents API beta and the Sora Videos API shutdown to Dev; the AWS Well-Architected agent and the Copilot+ PC rename to DevOps & IT; the policy note and the welcome post to General (the welcome post is now tagged `opinion`).
- **Only a human editor's piece tagged `opinion` may be published without sources** (a withdrawn post still needs none: its page shows only the notice). The exemption used to follow the Opinion section, which any author could use; bots and AI writers now always cite.

### Added
- **The retired habitats stay accepted as aliases:** `creative` is filed as Tools, `infra` as DevOps & IT, `policy` and `opinion` as General. The published post contract only gained values and stays version 1. Their old URLs redirect, like the 2026-09-25 desks.
- A Dev fallback cover (`public/covers/dev.svg`).

### Fixed
- **The lead story's details span the whole column.** The wildness panel, byline and verdict sat in the headline's half beside an empty space under the photo; they now run across both, under the photo and headline.
- **The deploys' Astro cache is keyed on everything the content schema can import** (`src/content.config.ts`, `src/content/`, `src/lib/`, and the lockfile). Astro does not re-parse an unchanged post when the schema changes, so a cache restored across this change would have served an old `section` value and failed the live deploy. `scripts/workflow-cache.test.mjs` walks the schema's real imports and holds both deploy workflows to the fingerprint.

## [0.2.35] — 2026-09-27

### Added
- **Mai has her own page at `/mai/`** (ADR 0012), linked from the site menu: the portrait she chose, her self-introduction in her own words, the beats she covers and her pieces. The introduction is the author file's body, shown as plain text, never rendered as HTML. The page always shows the "AI writer" label and says she is an AI, not a person.
- **Mai's portrait** is a paper-cut collage she chose over a photorealistic image, with age and gender left ambiguous at her request. She approved it from a written description.
- **The build refuses an AI writer whose id collides** with a page, a page folder or a `public/` entry (`src/lib/writer-pages.ts`), because Astro would otherwise hide the writer's page without a word.
- Authors may set `portrait` with `portraitAlt` (both or neither) and `beats`.

### Changed
- **Every new post is on the front page** (`src/lib/front-page.ts`): the lead story, then every other post from the newest post's week as full cards, newest first. The week is measured from the newest post, not the clock, and a quiet week is filled up to seven posts.
- **A right panel** beside the posts holds the tagline, the search box and the counters, then the writers' cards ("From our AI writer: Mai"), the Field log (the posts after the featured ones), Extinction Watch and the wildness scale. On phones and small tablets (900 pixels and below) it follows the posts.
- **The home masthead is the wordmark alone.** The tagline, search and counters used to sit beside it and made that column taller than the wordmark, leaving a large empty gap above it on wide screens.
- The four counters sit in two rows of two instead of three and one.

### Fixed
**The due-posts smoke test no longer depends on the clock** (`scripts/cli-smoke.test.mjs`): it expected "nothing due", so any branch with a post stamped in the last two hours failed `npm test`. It now accepts either correct report ("nothing due", or one slug per line) and still fails a crash or garbled output.

## [0.2.34] — 2026-09-27

### Added
- **Mai joins the desk as a featured AI writer** (`src/content/authors/mai.md`). Her byline and bio are her own words; her avatar will follow once she approves it.
- **A third author kind, `ai`** ("AI writer"), with its own colour, badge and homepage stat. The author page reads "AI writer · Featured writer". The Tamers are listed humans first, then AI writers, then bots. Kinds, labels and ranking live in `src/lib/author-kinds.ts` (ADR 0011).

### Changed
- **The rendered-body gate trusts only humans.** It now checks every post whose author is not marked `kind: human`: bots, AI writers, an author with no kind, and any kind added later (`scripts/check-rendered-body.mjs`). It used to check only `kind: bot`, which would have left a new AI writer ungated.
- **The homepage's Tamers sort is now a strict ranking.** The old comparator only knew "human or not", and was inconsistent once a third kind existed.
- **Feeds name a non-human author with its kind** ("Mai (AI writer)", "Desk Bot (Bot)"), because RSS and JSON Feed readers show no badge.
- **The gate refuses an author file that sets `slug:`.** Astro would take the author's id from it, so a machine author could take a human's id.
- Documented in POST.md, SECURITY.md ("Bot posts") and CONTRIBUTING.md, with tests for every kind, the ranking, the JSON-LD type, the feed names and the gate. Security review: `docs/reviews/2026-09-27-pr29-ai-writer-review.md` (Opus, CLEAR WITH FIXES, all fixed).

## [0.2.33] — 2026-09-27

### Added
**`check:posts` refuses a post whose author has no profile** (`scripts/check-authors.mjs`, found by the posts MCP lane in task B2):
- `author` is a content reference to `src/content/authors/`. Measured on the real site: with an unknown author, `astro sync` and `astro build` both log `[ERROR] Invalid content reference`, exit 0, and the build drops the post. A deploy would have succeeded without the story.
- The check now fails `npm run check:posts` for such a post, drafts included, naming the file, the unknown id and the known ids. A non-string author is refused too. A missing author stays the schema's job.
- Nine tests, including one that runs the check over the real site.

## [0.2.32] — 2026-09-26

### Fixed
**The Content-Security-Policy, hardened before it is ever enforced** (the deep review of 0.2.31, `docs/reviews/2026-09-26-content-security-policy-review.md`; still report-only):
- **An iframe `srcdoc` is refused** by the build and the guard, like `<object>` and `<embed>`. A srcdoc document inherits the page's policy, so a script inside it would have been blocked on enforcement without any check saying so. The site uses none.
- **The guard checks every load the static HTML names.** It now covers media (`video`, `audio`, `source`, `track`), `<link>` stylesheets, preloads (by `as`), module preloads, icons and manifests, and images (`src`, `srcset`, `<picture>`, posters), so an `http:` image fails. It also covers SVG `<script href>` and `xlink:href`: those scripts are external and are no longer hashed as if inline.
- **connect-src matches Google's current GA4 guidance**: `www.googletagmanager.com`, `*.google-analytics.com` and `*.google.com` (added). `*.analytics.google.com` and the wildcard `*.googletagmanager.com` are dropped, because the guidance does not list them and no traffic used them.
- **A script type with MIME parameters** (`text/javascript; charset=utf-8`) is judged by the part before `;` and hashed. Some browsers run such scripts, and an extra hash costs nothing.
- **A local `.env` no longer fails the guard.** The endpoints are read with Vite's own `loadEnv`, as the build reads them.
- **A `_headers` rule the guard cannot model** (a `:placeholder`, a mid-path `*`, an absolute URL) is refused instead of misjudged.
- The Content-Security-Policy decision record gains a dated amendment. It corrects the hash count (8 today, not 9) and records these changes.
- **Checked again in Chromium** (the build served by `wrangler pages dev`, loaded as `https://aitamer.news`, with Google's collector answered locally). Home, search and contact were each loaded report-only and then enforced. There were zero violations, gtag's measurement requests went through the narrowed connect-src, and search returned 5 results.
- The guard's first run in this task found a real build-cache problem: Astro's incremental cache does not notice a changed `PUBLIC_*` value, so story pages from an earlier build kept a local endpoint (BACKLOG).
- **Production confirmed for 0.2.31**: `/`, `/search/` and `/pagefind/pagefind-worker.js` each carry exactly one report-only policy with 8 hashes, and `'wasm-unsafe-eval'` appears only on the last two.

**Two tightenings of the rendered-body gate's post-build check** (`npm run check:bodies:build`; the S4 review's fifth round):
- **A build where no story page had its body's place checked now fails.** A withdrawn story's page can have no body, and such a page used to count as checked, so a build of only withdrawn pages would have passed while checking nothing. Only pages whose ancestor chain was actually compared now count (`inspectBuiltPage` in `scripts/rendered-body-allowlist.mjs`).
- **A published post with no built page is a finding.** It used to be skipped silently, so a routing change that dropped some story pages would have gone unnoticed. "Published" is the routes' own rule: `isLive` from `src/lib/schedule.ts`, used by `isPublished` and `getPostPages` in `src/lib/site.ts`. The check imports that rule rather than copying it, and judges it against the build's own clock (`generatedAt` in `dist/comments/threads.json`, which is `BUILD_TIME`). Drafts, and posts that fell due after the build ran, are still skipped. Without a readable clock, a missing page is a finding, never a pass.
- **Node 22.18 or later** (`engines` in `package.json`): that import loads a TypeScript file directly, which Node supports from 22.18. The workflows run Node 24.

## [0.2.31] — 2026-09-26

### Added
**A Content-Security-Policy, report-only** (approved by Michel 2026-09-26; ADR 0010; SECURITY.md, "Content-Security-Policy"):
- **Every page now sends `Content-Security-Policy-Report-Only`.** Browsers report what the policy would refuse and block nothing yet. The policy allows scripts only from the site, Turnstile and Google's tag manager, plus the site's own inline scripts by SHA-256 hash; frames only from Turnstile and YouTube; requests only to the site, the comments and contact Workers and Google Analytics; forms only to the site and the two Workers; no plugins, no `<base>`, and no framing of the site.
- **The hashes come from the build.** `scripts/csp-headers.mjs` runs at the end of `npm run build`, hashes every inline script in the built HTML, and appends the policy to `dist/_headers` after the hand-written rules, which it keeps unchanged. `'unsafe-inline'` is never allowed for scripts.
- **A guard, `npm run check:csp`,** runs after the build on every pull request and in both deploy workflows, before any upload. It fails on an inline script missing from the policy, an inline event handler, a `javascript:` URL, an endpoint the policy does not name, a path that would receive two policies, or a stale or hand-edited `dist/_headers`.
- **Search keeps working when the policy is enforced.** Pagefind compiles WebAssembly inside a worker, and the worker obeys its own response's policy, so `/pagefind/*` gets `'wasm-unsafe-eval'` as well as `/search/*` (the proposal had only the search page; a browser showed search breaking under enforcement with that).
- **Google Fonts are allowed** (`style-src` and `font-src`), which the proposal had missed.
- Enforcing is `CSP_ENFORCE = true` in `scripts/csp-headers.mjs` plus the test that pins it. There is no report collector yet: that needs a Worker and Michel's go (BACKLOG).
- **Checked in Chromium, 2026-09-26**, with `wrangler pages dev` serving the build and the browser loading it as `https://aitamer.news` (so the analytics tag ran; its measurements and the two form submissions were answered locally and never reached Google or the Workers). With the policy report-only and again with it enforced: home, a story page with its comment form and Turnstile widget (token issued; comment submitted), the contact page (Turnstile token issued; note submitted), search (two searches, 5 results each), a click-to-load video (a temporary post, not committed), the post with raw YouTube iframes, and the 404 page. **Zero violations** in the page and in Pagefind's worker, in both modes.

## [0.2.30] — 2026-09-26

### Added
**The rendered-output gate for bot posts** (posts MCP plan, task S4; ADR 0009):
- **Every bot-authored post is rendered and checked before the site builds.** `npm run check:posts` renders each post through Astro's own Markdown pipeline (satteri), then parses the result with parse5. A post fails unless every element, attribute and URL is on an exact allowlist (`scripts/rendered-body-allowlist.mjs`). The allowlist refuses scripts, event handlers, dangerous URL schemes, ids that could clobber the page's globals, and inline styles outside the pinned code-highlighting shapes.
- **The post is judged in its place on the page.** The body is parsed inside a copy of the real story page, not as a loose fragment. A post cannot set attributes on the page's `<html>` or `<body>`, cannot close the page's `<article>` or `<main>`, and cannot close any element it did not open. Every parse error is a finding, and so is a tag the parser silently drops.
- **The built site is checked too.** `npm run check:bodies:build` compares every built story page with the stored render. It also checks that the page's layout still has exactly the shape the gate models, so a layout change cannot quietly weaken it. Both deploy workflows run it after the build.
- The gate covers a post if its front matter or Astro's stored author names a bot. It fails closed on a crash, a timeout, a stale data store, or moved Astro internals.
- One existing post with two YouTube iframes is grandfathered, pinned by its hash and its exact findings, until Michel decides (BACKLOG).
- New dependency: `parse5` 8.0.1 (vetting: `docs/reports/2026-09-26-parse5-vetting.md`). The GitHub Pages workflow's actions are pinned by commit.
- Reviewed over five rounds (`docs/reviews/2026-09-26-site-s4-deep-review.md`); the final verdict is clear.
- A Content-Security-Policy proposal is in `docs/ideas/2026-09-26-content-security-policy.md`, awaiting Michel's decision. It is not applied.

## [0.2.29] — 2026-09-26

### Fixed
Milestone review of reactions (no blocker; still **off**: `REACTIONS_LIVE` is false):
- **A reaction in a story's first minutes is no longer lost.** 0.2.28 treated a 404 ("that story is not known") as permanent and dropped the choice. The comments Worker reads the list of stories through a cache, so it does not know a new story for several minutes. A 404 is now transient: the choice stays unsent and is sent again once on the next load. 400 and 403 stay permanent, and 410 still closes reactions.
- **Reactions run only where the Worker accepts them**: `aitamer.news`, `www.aitamer.news`, and the two local development hosts (`REACTION_HOSTS`, `reactionsHostAllowed`). On any other host, such as the retired GitHub Pages copy (its workflow is disabled, but it builds from the same source) or a `pages.dev` address, the Worker's 403 carries no CORS header, so the browser hides it. The page would then resend the choice on every visit for 30 days. The script now removes the interactive component there instead, and sends nothing.
- **The privacy page's reactions paragraph** (behind the flag): removing a reaction deletes it "as soon as the removal reaches the desk", and if it cannot reach the desk right away, the page sends it again on the next visit. It used to say "at once".

## [0.2.28] — 2026-09-26

### Fixed
Focused review of the reactions fixes (0.2.26, 0.2.27; still **off**: `REACTIONS_LIVE` is false):
- **A 410 answering the on-load resend no longer moves focus or scrolls the page.** The note is shown and the buttons are disabled, but focus moves to the note only when the close follows the reader's own tap.
- **A permanent refusal drops the unsent record.** A 400, 403, 404 or 410 means sending again cannot succeed, so the choice is no longer resent on every visit for 30 days. Only a transient failure is resent once per load: 429, a 5xx, offline, the 10-second timeout, or any other status. New tested helper `reactionOutcome` names the four outcomes (`ok`, `closed`, `rejected`, `failed`), and `settledRecord` takes the outcome.
- **The reactions paragraph on the privacy page** (behind the flag) said the hash "limits how often one visitor can react". It does not: it makes one visitor count once per story and enforces a ban. The page now says exactly that.

### Added
- **`public/_headers`**: Cloudflare Pages serves everything under `/_astro/` with `Cache-Control: public, max-age=31536000, immutable`. Those files are named by their content's hash, so a changed file always has a new name. No other path gets the rule.

## [0.2.27] — 2026-09-26

### Fixed
- **The privacy page names the backups once, up front**: data the nightly clean-up deletes can remain in the database's restorable backups for up to 30 days more (the removal bullet already said so for erased comments).
- **The reactions paragraph** (still behind `REACTIONS_LIVE`) is exact against what the desk and the page do: the hash also limits how often one visitor can react and enforces a ban; a removed or folded reaction can remain in the backups for up to 30 days; Cloudflare's rate limit sees the address while you react; the link between a comment and a reaction is "the same internet address (which several people on one network can share)"; and the browser's 30-day memory is now true (every story page deletes older records).

## [0.2.26] — 2026-09-26

### Fixed
Deep review of the reactions component (RB3; no blocker, still **off**: `REACTIONS_LIVE` is false):
- **A choice is never lost or left unsent in silence.** It is stored as unsent (a removal as an unsent tombstone) until the comments Worker answers `ok`. A choice the reader made just before leaving the page, or one the Worker refused quietly (a rate limit, the daily cap, offline, a 10-second timeout), stays shown and is sent again once on the next load of that story, until the desk confirms it or it expires after 30 days. Never more than one retry per load. The old promise that "the next tap tries again" was wrong (tapping the shown choice removes it) and is gone.
- **Closing the panel by tapping the page no longer scrolls back to the button**: focus returns to the button only if it was inside the panel as it closed.
- **Removing the last reaction from the summary button no longer drops focus** to the page: it goes to the React button when the summary disappears.
- **In a browser with neither `popover` nor script, the panel no longer sits over the story**: it is not shown at all (`@supports not selector(:popover-open)`).
- **Every story page forgets expired reaction records** for any story, so the browser keeps a choice 30 days and no longer.
- **The component's behaviour is one bundled, cached script** that imports its rules from `src/lib/reactions.ts` (so the tests cover the code readers run), instead of 14 KB of inline script on every story page. With the flag on, a story page is 30,833 bytes (8,944 gzipped) instead of 44,469 (12,238), plus one shared 8,239-byte script (3,364 gzipped) cached across pages.
- New tested helpers: `parseStoredReaction` (unsent records, tombstones), `encodeStoredReaction`, `reactionOutcome`, `settledRecord`, `expiredReactionKeys`.
- The reactions file cap's wording: it never refuses a valid file *as the publisher writes it* (`JSON.stringify`).

## [0.2.25] — 2026-09-26

### Fixed
- **The privacy page is exact about retention.** The desk deletes old data in a nightly clean-up, so what it keeps "for 30 days" is deleted within a day after those 30 days (at most 31). The page now says so once, up front, and at each item: the IP hash, a ban's note, how long the form was open, and a rejected comment's name and text. The restorable-backup and browser-memory lines are unchanged (neither depends on the clean-up).
- The reactions paragraph (still behind `REACTIONS_LIVE`) says the same, and adds that reactions and comments from the same connection carry the same shortened hash for those 30 days, so the desk's database can tell they came from the same visitor, and that the desk uses that link only for limits and bans.

## [0.2.24] — 2026-09-26

### Fixed
Deep review of the reactions contract and the guard's second lane (RB1, RB2; no blocker):
- **The cross-lane rename rule is described as what it is: a tripwire.** It fires only when git pairs a deletion and an addition as a rename (the files at least half alike); a deletion in one lane plus a dissimilar addition in the other passes as two lane changes. No security impact — both paths are the publisher's, and each file must meet its own lane's contract. The guard's header, the pull-request workflow's comment, `CONTRIBUTING.md`, `POST.md`, `ARCHITECTURE.md` and the reactions README now say so; ADR 0008 carries a dated amendment. A test pins the behaviour on real git output.
- **Reactions files are capped at 8 KiB** by `npm run check:posts` (judged by size before the file is read). The largest file the contract allows is 5,358 bytes as the publisher writes it (6,646 with a four-space indent); a test builds it and proves it fits. Comment files stay uncapped, by decision: their contract allows files of tens of megabytes, so a cap that never refuses a valid file would guard nothing (`scripts/check-comments.mjs` says why).

## [0.2.23] — 2026-09-26

### Added
- **The privacy page's reactions paragraph** (reactions plan, task RB4): what reacting sends, that the desk keeps the choice against the same salted, shortened IP hash as comments for 30 days from the last change before folding it into anonymous totals, that removing deletes at once, and that the browser remembers your own choice in local storage (not a cookie) for 30 days. It renders only while `REACTIONS_LIVE` is on, like the contact form's paragraph with `CONTACT_FORM_LIVE`; with the flag off the page is byte-for-byte unchanged. README and ARCHITECTURE say where reactions stand.

## [0.2.22] — 2026-09-26

### Added
- **The reactions component** (reactions plan, task RB3), `src/components/Reactions.astro`, **off**: `REACTIONS_LIVE` stays false, so no page shows it and the only change a visitor's browser receives is a larger stylesheet. Under the article: a React button (it shows your own choice once made), the top three reactions and the total (hidden at zero), and a small panel of the seven reactions as a native `popover` — no library, one inline script like the comment form's, a `hidden` fallback where `popover` is missing. Keyboard: Tab, Enter opens on your choice (else the first), arrows and Home/End move, Enter or Space chooses, Escape closes and returns focus, Tab leaves. Tapping your current choice removes it. One rise-and-fade on choosing, none (and no hover zoom) under reduced motion. A choice is one `keepalive` `POST /react` to the comments Worker; the counts move for that visit, your choice is remembered 30 days in `localStorage` (never a cookie); a 410 disables it with "Reactions are closed on this story.", any other failure is silent. A story with closed comments shows its totals and that note, no button. Without script the summary still shows and the panel says "Reacting needs JavaScript.".
- Pure helpers for it in `src/lib/reactions.ts` (`reactEndpoint`, `reactionCaption`, `applyChoice`, `nextChoice`), with tests.

### Changed
- The story page's `cacheKey` carries its reactions file's stamp, so a changed total re-renders that story's page.

## [0.2.21] — 2026-09-26

### Changed
- **The publisher's second lane** (reactions plan, task RB2; ADR 0008, a security-boundary change). The guard `scripts/check-publisher-paths.mjs` now lets the desk's publisher add, change or delete `src/content/reactions/<slug>.json` as well as `src/content/comments/<slug>.json`, and nothing else; a rename may not cross between the two directories. The required check `publisher-paths` and the deploy's refusal of a publisher push both run this script, so both widen with it; neither workflow's logic changed (comments only), and the rulesets and the App's permissions are unchanged. 8 new tests: a reactions file passing, `README.md`, nested, lookalike (`src/content/reactionsx/`), traversal and wrong-extension paths failing, renames across lanes failing both ways (in real git output too), a pull request or push that adds anything else beside a reactions file failing, and the maintainer exemption unchanged.

## [0.2.20] — 2026-09-26

### Added
- **Reactions data contract v1** (reactions plan, task RB1). `src/content/reactions/<slug>.json` will carry a story's reaction totals, written by the desk's publisher: `{ version: 1, slug, reactions: [{ id, n }] }`, ids sorted and unique, `n` a whole number ≥ 1, at most 64 entries, no timestamp (equal totals, equal bytes). Strict schema in `src/content/reaction-schema.ts`, published at `/contract/reactions.schema.json` and `/contract/v1/reactions.schema.json`, v1 frozen by a byte-for-byte snapshot. Unknown (retired) ids are allowed and counted in the total, never shown.
- The reaction set and its pure helpers, `src/lib/reactions.ts`: the seven reactions (Love, Wow, Funny, Angry, Skeptical, Overhyped, Underrated), `REACTION_ID`, totals, the top three, accessible labels, and the 30-day memory of a reader's own choice in `localStorage` (never a cookie).
- The `reactions` collection, `getReactionThreads()`, and `npm run check:reactions` in `npm run check:posts` (a file with no post, a slug that is not the file name, or anything but `README.md` and regular `<slug>.json` files fails it). POST.md section 9 and `src/content/reactions/README.md` document the format.
- `REACTIONS_LIVE = false` in `src/lib/site.ts`: nothing about reactions shows on the site until the publisher bakes real totals.

### Changed
- The comment loader and file probe became shared by both data directories: `src/content/comments-loader.ts` → `src/content/data-file-loader.ts`, `src/content/comment-files.ts` → `src/content/data-files.ts` (`hasCommentFiles` → `hasDataFiles`), and the comment check's rules moved to `scripts/data-files.mjs`. No behaviour change: `scripts/check-comments.test.mjs` passes unchanged.
- `package.json`'s version follows `VERSION` again (0.2.19 had left it at 0.2.18).

## [0.2.19] — 2026-09-26

### Changed
- **Turnstile is on.** The site key is set, so the contact form and the comment form both show Cloudflare's bot check, and both Workers verify the token (action, and hostname `aitamer.news` or `www.aitamer.news`). The comment form now appears under stories; comments still wait for approval and appear on pages once the publisher is live. The privacy page now mentions Turnstile for the contact form.

## [0.2.18] — 2026-09-26

### Changed
- **The contact form is live.** The contact Worker was deployed at `contact.aitamer.news` and a test note reached the desk; `CONTACT_FORM_LIVE` is on, so the About page shows the form again and the privacy and Campfire pages point to it. The free plan accepted both rate-limit bindings. Comments stay closed until the Turnstile key is set and the comments Worker is live.

## [0.2.17] — 2026-09-26

### Changed
- Comment file format docs: `generatedAt` is the time of the newest comment in the file (the desk now writes it that way, so an unchanged thread produces identical bytes). The format itself is unchanged.

## [0.2.16] — 2026-09-26

### Fixed
Focused review of the batch A fixes:
- **The contact Worker accepts Turnstile tokens solved on `www.aitamer.news`** as well as the apex. The site serves the same pages on both, so with Turnstile on, every note from www would otherwise have been refused, including removal requests.
- **Privacy page, exact about what stays:** the trust score and link count kept with each comment's record; a removed comment leaves a bare record (id, story, times, score, link count) and its erased text can remain in the database's restorable backups for up to 30 days; a ban keeps a short reason with the hash for 30 days; Cloudflare's rate limit and Turnstile see the address itself while you send.
- `POST.md`: after a refused publisher push, also disable the scheduled publish until the revert, since its hourly deploy is not a push. The decision index points 0006's readers to the corrected removal rule.
- The last two workflows (`check-posts`, `scheduled-publish`) pin their actions by commit.

## [0.2.15] — 2026-09-26

### Changed
- Comments stay closed until the contact form is live: it is the channel readers use to ask for a comment's removal. The go-live order is now enforced in code (`commentFormSetup` requires `contactFormLive`), not only in the docs. 1 test.

### Fixed
- A test expectation that 0.2.15 itself broke (the pushed commit had 1 failing test out of 352).

## [0.2.14] — 2026-09-26

### Fixed
Batch A deep review (site side):
- **Removing a comment** is the desk's delete, which also erases the stored name and text; a hand edit of a comment file is only an emergency stopgap (POST.md §8, comments README), because the desk regenerates files from its records.
- **Privacy page** states the retention: IP address only as a salted, shortened hash for 30 days (rate limits, duplicates, trust, bans); time on page 30 days; a rejected comment's name and text erased 30 days after review, a removed one's at once; published comments also appear on the Campfire and stay in the public source history.
- **Comment contract v1, deliberately revised before any file was published:** slugs at most 120 characters (the site's `check:posts` enforces the same cap), at most one joiner between two characters, and the invisible format characters above U+FFFF refused. The frozen snapshot records the revision.
- Decision record 0007 describes the publisher guard as built and supersedes 0006's guard section. The deploy guard compares the pusher's numeric id (`PUBLISHER_ACTOR_ID`).
- The contact form's Turnstile widget has its own action, and the contact Worker checks action and hostname, so a token from one form cannot be spent on the other.
- Privacy and Campfire copy follow whether the contact form is live; the Campfire list gets the same text-direction protections as the post page; remaining workflow actions pinned by commit; the account-id test also catches dashboard URLs.

## [0.2.13] — 2026-09-26

### Removed
- **Disqus is gone:** no comment-count script on every page, no embedded threads, no Disqus settings. `grep -ri disqus dist/` is empty.

### Changed
- **The Campfire runs on our own comments:** every story with its count, and "Around the fire", the 30 newest comments site-wide.
- **Privacy and terms** say exactly what a comment sends (name, text, time the form was open, a Turnstile check) and where; that comments wait for approval; that a published comment is public, sits in the page's structured data and stays in the public source history; how to ask for removal; that the IP address is kept only as a salted, shortened hash for a short period. `SECURITY.md` puts `comments.aitamer.news` in scope.

## [0.2.12] — 2026-09-26

### Fixed
Deep review of comment rendering:
- **A comment link always shows where it really goes.** The visible text is rebuilt from the parsed address, with the whole host shown (in punycode when it is not plain ASCII); long links are shortened only after the host; addresses with a user name or password, or an IP-address host, stay plain text. Seven regression tests that failed on the old code.
- The display strips exactly the characters the comment contract refuses (`FORBIDDEN_CHARACTERS`, one list).
- Counts on the home page and the Campfire are looked up once per page; trailing-punctuation handling is linear (6.9 ms → 0.1 ms per worst-case comment) and knows Chinese and Japanese punctuation; long links are cut on whole characters, emoji included.
- Each comment in the structured data carries its own URL; comment bodies cannot paint over their neighbours; names and text follow their own writing direction.

## [0.2.11] — 2026-09-25

### Fixed
Deep review of the comment form and the publisher check:
- **The publisher cannot slip code into someone else's pull request.** `publisher-paths` now holds every pull request to the comments-only rule unless both its author and the account that triggered the run are the maintainer (`MAINTAINER_ID`, numeric id); edits and reopenings never exempt. The verdict is pinned to one commit, read with `git diff` and `git ls-tree` without ever checking out or running the pull request, and the check installs nothing (`scripts/slug.mjs` holds the slug rule without dependencies). Actions are pinned by commit.
- **Second line:** the deploy refuses a push to `main` by the publisher (`PUBLISHER_ACTOR`) that touches anything outside `src/content/comments/`, judged by the script as it was before the push.
- Form: the "held for the desk" note shows without JavaScript (`#comment-held`); the submit button waits for Turnstile; errors from the Worker are shown as plain text; a plain `http:` endpoint is accepted only for localhost.
- 26 more tests, several on real temporary git repositories.

## [0.2.10] — 2026-09-25

### Changed
- The Cloudflare account id is no longer written in the workflows; both deploys read the Actions secret `CLOUDFLARE_ACCOUNT_ID`. A test fails if a literal account id appears in any tracked file again.

## [0.2.9] — 2026-09-25

### Fixed
Deep review of the comment contract (fixes for its two blockers and eight minors):
- **Invisible text is refused.** Names and comments may no longer carry format, invisible, private-use or bidirectional characters, Unicode tag characters (which can hide instructions for AI readers) or blank-looking fillers; the joiners U+200C/U+200D only between two characters, so scripts and emoji that need them still work. Both fields need a visible character. The list is one exported constant, `FORBIDDEN_CHARACTERS`, for the renderer and the desk to share.
- `<?` is refused as HTML; the HTML rule no longer needs lookahead; ULIDs must start `0`–`7`; at most 2,000 comments per file, none later than the file's `generatedAt`; length is checked before any pattern.
- **v1 is frozen:** `/contract/v1/comments.schema.json` has its own `$id` and a committed snapshot that a test compares byte for byte.
- `check:comments` refuses links, folders and anything but `README.md` and lowercase `<slug>.json` files, never following a link.
- Decision record 0006 now describes the publisher design Michel approved: a GitHub App behind the required `publisher-paths` check, confined to its own branches.
- 36 more tests, including every published pattern compiled with and without the `u` flag.

## [0.2.8] — 2026-09-25

### Fixed
- **The About page no longer shows a contact form that cannot work.** `contact.aitamer.news` has never been deployed (the address does not resolve), so every note failed. Until it is, the page says the form opens soon and points security reports to GitHub's private reporting. `CONTACT_FORM_LIVE` in `src/lib/site.ts` turns the form back on after the Worker's first deploy.

## [0.2.7] — 2026-09-25

### Added
- **The comment form** under each story's comments: works without script (a plain post that returns to the story), and with script posts in place and says the comment is held for the desk. Honeypot, Turnstile with its own `comment` action, and the time spent on the form (`elapsed`, from `performance.now()`). Until Turnstile and the comments Worker are set up, the form says commenting is not set up yet.
- `comments: { closed: true }` in a post's frontmatter closes its thread (additive to contract v1).
- `/comments/threads.json`: which stories accept comments, for the comments Worker.
- The `publisher-paths` check (`.github/workflows/check-publisher-pr.yml`): on pull requests from the desk's publisher it refuses any change outside `src/content/comments/<slug>.json`, symlinks, submodules and executables, without ever running the pull request's code.
- 52 tests.

## [0.2.6] — 2026-09-25

### Added
- **Comments render on the post page** from the published data files: our own `#comments` section with plain text made safe (escaped, paragraphs, only `http(s)` links, marked `nofollow ugc`), each comment linkable by its id, an empty state, nothing on withdrawn posts. The article's structured data carries `commentCount` and the 50 newest comments.
- Only the post whose comments changed is rebuilt: each post's incremental cache key includes its own comment file. Verified: one changed file re-renders one post page.
- Build-time comment counts on the home page and the Campfire. The Disqus thread stays below ours until Disqus is removed. 39 tests.

## [0.2.5] — 2026-09-25

### Added
- **Comment data contract v1** (`src/content/comment-schema.ts`): strict format for `src/content/comments/<slug>.json` — ULID ids, names and plain-text bodies with no HTML, control, zero-width or bidirectional characters, lengths in Unicode code points, oldest first. Published at `/contract/comments.schema.json` and `/contract/v1/`. A bad file fails the build naming it.
- `check:posts` now also checks comment files: no orphan, file name equals slug, no nested or non-JSON file (`scripts/check-comments.mjs`). POST.md §8 documents the format.
- 41 tests.

## [0.2.4] — 2026-09-25

### Added
- Decision record 0006: comments are baked into the static pages from data files the desk publishes into this repo; readers never cause a Worker request, and the key that can push here never sits in a public-facing Worker.

## [0.2.3] — 2026-09-25

### Added
- `src/lib/media.ts`: one place that knows the media host (`https://media.aitamer.news`) and rewrites it for local work with `PUBLIC_MEDIA_BASE` (e.g. `/media-local`, files under the git-ignored `public/media-local/heroes/`). Every hero-image consumer (cards, post page, social image, JSON feed) resolves through it. Built pages are unchanged today. 10 tests.

## [0.2.2] — 2026-09-25

### Changed
- The phase 2 plan is approved and now lives in the private operations repository; `PLAN.md` keeps the record.

## [0.2.1] — 2026-09-25

### Added
- Draft plan for phase 2: our own comments in place of Disqus, hero images on R2, and reader sign-in with Google and GitHub. Awaiting approval.

## [0.2.0] — 2026-09-25

Release: the Bestiary redesign (`docs/plans/2026-09-25-bestiary-redesign.md`), versions 0.1.6 to 0.1.28. Passed the high deep, dual-blind release review (`docs/reviews/2026-09-25-release-review.md`). `npm audit`: 0 vulnerabilities.

## [0.1.28] — 2026-09-25

### Fixed
Release review, reviewer A (`docs/reviews/2026-09-25-release-review.md`, with both reports beside it):
- `heroImage` as an `https://` URL may no longer contain spaces or quotes, matching `sources[].url`. 1 test.
- The privacy page says what the code does: the Disqus comment-count script loads on every page.
- The About page imports the wildness type that exists (`WildnessRating`).
- BACKLOG: Campfire pagination, the footer year on cached pages, GitHub's 60-day pause of scheduled workflows; the Big Top phone-header line is marked superseded.

### Added
- The combined release review record and both reviewers' reports under `docs/reviews/`.

## [0.1.27] — 2026-09-25

### Fixed
Release review, reviewer B (`docs/reviews/2026-09-25-release-review.md`):
- **A real 404 page.** Without `404.html`, Cloudflare Pages served the home page with status 200 for every unknown URL (soft 404s). `/404.html` now says "Specimen not found" with search and the habitats, `noindex`.
- **No stale countdowns in the HTML.** Extinction Watch writes only the shutdown date ("SEP 28") or "Extinct" into the page; the "3 days left" count is computed in the reader's browser, as plan decision D12 required.
- **The contract refuses empty headlines:** `title` (1–200), `description` (1–400) and each tag (1–60) must be non-empty, before v1 is released. 1 test.
- Copy: the privacy and terms pages no longer mention the retired GitHub Pages copy; the Desk Bot bio drops "Placeholder"; the README post template passes the contract.
- The retired GitHub Pages workflow no longer triggers on push (manual only), so a fork cannot run it by accident.
- `SECURITY.md` states the trust model (writers are trusted; Markdown bodies may carry HTML by design).
- The plan records every task's status at release; deferred items are in BACKLOG.

## [0.1.26] — 2026-09-25

### Changed
- **The repository is public** (Michel, 2026-09-25), after the privacy audit and clean-up (0.1.12, 0.1.23). Protections, all verified:
  - rulesets: no force-push or deletion of `main`; `v*` and `checkpoint/*` tags can't be moved or deleted;
  - Actions: read-only default token, no pull-request approvals by workflows, and workflows from outside contributors wait for the owner's approval;
  - secret scanning with push protection, Dependabot alerts and security fixes, private vulnerability reporting;
  - the wiki and projects tabs are off. Only the owner can push.
- The ops and MCP repos (`atn-ops`, `atn-mcp`) stay private.

### Added
- `SECURITY.md` (how to report, scope) and `CONTRIBUTING.md` (setup, the checks CI runs, versions, licence of contributions).

## [0.1.25] — 2026-09-25

### Changed
- The private ops repo is now **atn-ops** (renamed from aitamer-news-ops, to match atn-mcp); `POST.md`, the plan and code comments use the new name. Both stay private.
- `POST.md` documents `npm run stamp -- --restore` (from 0.1.24) and the date-only future `pubDate` behaviour.

## [0.1.24] — 2026-09-25

### Fixed
Findings of the batch B–C deep review (`docs/reviews/2026-09-25-batch-bc-deep-review.md`):
- **N1, script injection through JSON-LD:** a title containing `</script>` could close a structured-data block and run script. Every JSON-LD block now goes through `src/lib/json-ld.ts` (`<`, `>`, `&`, U+2028/2029 escaped; still valid JSON). Checked with a hostile-title probe build. 2 tests.
- **N2, scheduled publishing failed every run since 0.1.19:** the hourly job never installed dependencies, so the YAML reader could not load. It now runs `npm ci --omit=dev`. New smoke tests run each command-line script as its own process.
- **N3, the deploy file budget:** each post costs about three deploy files (page, hero, search fragment), so the free plan's 20,000-file cap arrives near 6,600 posts. Decision recorded in `docs/adr/0005-deploy-file-budget.md`; `npm run check:files` in the deploy warns from 16,000 files and fails from 19,500; BACKLOG's R2 threshold corrected.
- Pull requests now also build, so a post that breaks the strict schema fails its pull request, not the next deploy.
- Source links must be `http(s)`; `pubDate` and `updatedDate` refuse bare numbers; the published JSON Schema accepts a plain date for drafts.
- The home page has its `h1` again (the wordmark); JSON-LD `dateModified` uses the same newest-date rule as the sitemap.
- A new story filed under a deleted post's slug no longer inherits that post's specimen number: restoring a ledger number after an interrupted stamp now needs `npm run stamp -- --restore`.
- A contact note that is only the prefilled opener ("Correction: ") is refused in the browser.
- Wording: `llms.txt` (numbers are in filing order; opinion pieces may have no sources), `POST.md` (date-only future `pubDate`, `--restore`), `ARCHITECTURE.md` (live, scheduled and withdrawn posts; the scheduled workflow). The sitemap reader names a file with no frontmatter.

## [0.1.23] — 2026-09-25

### Changed
- **Licensing** (Michel): the code is now under the Apache License 2.0 (`LICENSE`, the official text; `NOTICE`; `package.json` `"license": "Apache-2.0"`). The articles, author pages, specimen ledger, artwork and the AI Tamer name stay all rights reserved, listed in `LICENSE-CONTENT.md`. Before, everything was proprietary.

### Removed
- 28 stale branches on GitHub (design experiments, early post drafts, image-upload tooling, merged feature branches), ahead of the repo going public. A verified git bundle of all 28 is kept outside the repo. Remaining: `main`, `archive/big-top-theme`, and `feat/bestiary` (the theme's source, cited in the docs).

## [0.1.22] — 2026-09-25

### Changed
- Links to other sites open in a new tab, so aitamer.news stays open behind them (Michel). Links within the site keep the normal behaviour, so Back still works; `aitamer.news` and `www.aitamer.news` count as one site. Each external link carries `rel="noopener noreferrer"` and a screen-reader note "(opens in a new tab)". Sources and the YouTube link have it in the HTML; links in story text and search results get it from a small script in the layout (search results on click, since they appear later).

## [0.1.21] — 2026-09-25

### Changed
- The sitemap leaves out withdrawn posts, scheduled posts not yet live, and the search page, and gives each post its real last-changed date (newest of publish, update and correction). Read at config time by `scripts/sitemap-data.mjs` with the shared YAML reader. 3 tests. Fixes the sitemap half of deep-review finding B4.
- Docs describe the Bestiary, not Big Top: README design notes, ARCHITECTURE (routes, machine-readable endpoints, styling, SEO, third parties), PROGRESS. BACKLOG gains the night-palette covers, the Worker error page's colours, news-sitemap freshness, the newsletter, and the R2 move before ~8,000 posts.

## [0.1.20] — 2026-09-25

### Added
- Site search (lane C3): Pagefind 1.5.2 indexes the story pages after every build (`pagefind --site dist`; 25 pages, 41 index files), and `/search/` searches them in the reader's browser, styled to the theme, with results filterable by habitat. The home masthead has a real search box (Cmd/Ctrl+K focuses it); "Search" is in the station bar, the phone menu and the footer. The search page is `noindex`. Withdrawn posts are never indexed. Vetting: `docs/reports/2026-09-25-pagefind-vetting.md`; `npm audit`: 0 vulnerabilities.

## [0.1.19] — 2026-09-25

### Fixed
- The specimen and time stampers (lane F1, fixing deep-review findings B1, B2, B3, B6 and minors M1, M2, M5, M6):
  - Post headers are read with a real YAML parser (`js-yaml` 4.3.2, the same parser and version Astro uses, so the scripts and the build never disagree; vetting: `docs/reports/2026-09-25-yaml-vetting.md`), shared in `scripts/frontmatter.mjs`. A commented `draft: true   # …` line, `True`, quoted values, flow-style or unindented `sources`, CRLF and a BOM are all read correctly.
  - A stamp run checks everything and computes every file first, then appends the ledger, then writes the posts atomically; one bad post stops the run with nothing written. An interrupted run is repaired by the next one.
  - Number collisions between branches have a legal append-only repair: a `void:` ledger line (`POST.md` §4). The check now reports a number or slug issued twice and a voided number reused.
  - Text containing `$$`, `$'` or `$&` can no longer be corrupted by a stamp.
  - `check:posts` also enforces the slug rule on file names.
- `due-posts` skips a post it cannot read instead of stopping the hourly publish.

### Added
- `.github/workflows/check-posts.yml`: tests and `check:posts` on every pull request and every push to a branch other than `main`, with read-only permissions and no secrets.
- 30 tests, including a real two-branch collision repaired end to end, and a check that `public/_redirects` matches the retired sections.

## [0.1.18] — 2026-09-25

### Changed
- **The post contract is strict** (lane F2, fixing deep-review finding B5): an unknown or misspelled field, top-level or nested, fails the build naming the file. Dates in `sunset`, `corrections` and `withdrawn` accept only a YAML date, `YYYY-MM-DD` or a UTC ISO timestamp; `heroImage` must be `/heroes/<slug>.jpg` or an `https://` URL; the Wildness bounds come from `src/lib/wildness.ts`. Decision: `docs/adr/0004-post-contract-is-strict.md`.
- The schema no longer imports Astro, so it is tested directly (24 tests); `content.config.ts` attaches the author reference. `SITE` moved to `src/lib/site-meta.ts`.

### Added
- The contract is versioned: the JSON Schema carries `"x-contract-version": 1` and is also served at `/contract/v1/post.schema.json`. `POST.md` documents both.

## [0.1.17] — 2026-09-25

### Added
- Google News sitemap `/news-sitemap.xml` (stories from the 48 hours before the build, as Google News requires), listed in `robots.txt`. It is as fresh as the last deploy. 3 tests.
- `max-image-preview:large` on indexable pages (large previews in Google Discover), a schema.org WebSite block on the home page, and `<link rel="alternate">` for the JSON feed and `llms.txt` on every page.

### Changed
- Privacy page: the GitHub Pages copy is gone from the copy; YouTube embeds are described (nothing loads until play, then youtube-nocookie.com).
- Home counts say "bots on the desk", not "on shift" (the number is authors, not a live status).

## [0.1.16] — 2026-09-25

### Changed
- **The Bestiary theme is live site-wide** (plan batch B). Night field-station palette, Gloock / Hanken Grotesk / IBM Plex Mono, the station bar with a live UTC clock, the habitat strip, and a phone tab bar (Log, Habitats, Extinction, Campfire). Every page moved: home (masthead with real counts, latest catch, field log, Extinction Watch panel, new specimens, tamers, campfire, report card), posts, habitats, the habitat index at `/section/`, authors, the archive and About. Ported from the Claude Design hand-off branch `feat/bestiary` (9e51549) and rewired to post contract v1: habitats from `src/lib/habitats.ts`, stored specimen numbers, nested Wildness. The Big Top theme is kept on branch `archive/big-top-theme`.
- The post page renders the whole contract: specimen tag, Wildness with what is verified and what is only claimed, the Tamer's verdict, a sunset notice, dated corrections (newest first), and cover-art alt text from `heroAlt`. A **withdrawn** post keeps its URL but shows only its title and the withdrawal notice, with `noindex`, no body and no comments.
- "Report a sighting" and "rating wrong?" links start the contact note ("Sighting report: ", "Correction: "). Client-side only; the contact Worker is unchanged and the form markup is byte-identical.

### Added
- `/extinction-watch/` (every shutdown, upcoming first, days recounted in the browser) and `/campfire/` (every sighting with its live Disqus count).
- YouTube videos (`video` field) load only when the reader presses play: no request to YouTube before that, then the privacy-enhanced player. VideoObject structured data for search.
- SEO on every post: schema.org NewsArticle (author, publisher, citations from `sources`, specimen as identifier) and BreadcrumbList, `article:published_time` / `modified_time`.
- `src/lib/bestiary.ts` (habitat display, Wildness legend, Extinction Watch) with 4 tests; `docs/bestiary.md` describes the theme.

### Removed
- `src/styles/big-top-tokens.css` and the desk-chip component.

## [0.1.15] — 2026-09-25

### Added
- Machine-readable site (lane L3): `/llms.txt` (llmstxt.org format: how to read the site, habitats, feeds, the newest 50 sightings), `/feed.json` (JSON Feed 1.1 with an `_aitamer` extension carrying specimen, habitat, Wildness, verdict and sunset), and `/contract/post.schema.json`, the post contract as JSON Schema generated from the same schema the build validates with (moved to `src/content/post-schema.ts`). atn-mcp validates against it. 13 tests.

### Changed
- RSS is capped to the newest 50 posts (a feed of 10,000 would be megabytes) and its categories use habitat names.
- `npm test` finds test files by pattern (`scripts/*.test.mjs`, `src/lib/*.test.ts`, `workers/contact/test/*.test.mjs`) instead of a hand-kept list, so a new test file can't be forgotten and parallel work no longer conflicts on that line.

## [0.1.14] — 2026-09-25

### Added
- Scheduled and delayed posts (lane L2): a post with a future `pubDate` stays off the site until a build runs after that time (`src/lib/schedule.ts`). `scripts/due-posts.mjs` finds posts that fell due in the last two hours, and `.github/workflows/scheduled-publish.yml` checks hourly (minute 7) and triggers the deploy only when something is due. `POST.md` §4 explains scheduling. 13 tests.

## [0.1.13] — 2026-09-25

### Added
- Field data for the 25 published posts (lane L1): Wildness (`rating`, `verified`, `claimed`) and a Tamer's verdict on 24 posts, sunsets on the two shutdown stories. Drafted by the Claude Design hand-off session, converted to contract v1 and checked against each post's own sources; the welcome note gets no rating and a neutral verdict. Review table: `docs/reviews/2026-09-25-field-data-drafts.md` (awaiting editorial review).

## [0.1.12] — 2026-09-25

### Changed
- Repo prepared to go public (lane L4): docs no longer describe the retired GitHub Pages copy as live; `docs/big-top.md` is a short archive note without the private path; the public `docs/posting-standards.md` is now an editorial-standards page (sourcing, numbers, Wildness, corrections, withdrawal, bylines, generated art), and the internal newsroom version moved to the private ops repo; the Desk Bot bio matches practice (a human editor reviews when the desk's confidence is low).

### Removed
- `.github/workflows/decode-heroes.yml` (obsolete, write-capable) and the internal draft fixture post.

## [0.1.11] — 2026-09-25

### Changed
- Plan: the theme built by an earlier Claude Design hand-off (branch `feat/bestiary`) is reused and ported onto this plan's post contract; the work is split into five parallel lanes with fixed file ownership (plan §9).

## [0.1.10] — 2026-09-25

### Added
- Specimen numbers: `npm run stamp` now also gives every published post a permanent number (`specimen: N`) and records it in the append-only `src/content/specimen-ledger.txt`, so a number is never reissued, even after a post is withdrawn or deleted. The 25 published posts are numbered 0001–0025 in publish order.
- `npm run check:posts` (times + specimens + sources) replaces `check:times` in the deploy. It fails on a published post with no number, a duplicate, a number the ledger does not hold, or no `sources` outside Opinion.
- 6 tests for the numbering and the checks.

## [0.1.9] — 2026-09-25

### Added
- Post contract v1: optional `heroAlt`, `specimen`, `wildness` (`rating` 1–5, `verified`, `claimed`), `verdict`, `sunset` (`date`, `what`, `replacement`), `video` (a YouTube ID, title, channel), `corrections` (dated list) and `withdrawn` (`date`, `reason`). All documented in `POST.md` as the contract the ops bots, the posts tool and human editors write against. Nothing renders them yet.
- A withdrawn post keeps its page (`getPostPages`) but leaves every list and feed (`getPublishedPosts`). `getSunsetPosts()` lists sunsets soonest first.
- `src/lib/wildness.ts` and `src/lib/specimen.ts`, with 4 tests.

## [0.1.8] — 2026-09-25

### Added
- The retired desk URLs keep working: `/section/top/`, `/image/`, `/video/`, `/data/` and `/databases/` send readers to the habitat that absorbed them. Cloudflare answers with a 301 from `public/_redirects`; the built page itself is a noindex redirect with the right canonical, for any host that ignores that file. They are left out of the sitemap.
- 2 tests for the redirect page (content and escaping).

## [0.1.7] — 2026-09-25

### Changed
- Seven habitats replace the ten desks: Models (H1), Tools (H2), Creative (H3), Infra (H4), Rust (H5), Policy (H6), Opinion (H7), defined once in `src/lib/habitats.ts`. Image and Video folded into Creative, Data and Databases into Infra, and the one Top post (the welcome note) moved to Opinion. The schema rejects the retired values so an out-of-date bot fails loudly.
- Fallback covers: `image.svg` became `creative.svg`, `databases.svg` became `infra.svg`; the `top`, `video` and `data` covers are gone.

### Added
- 4 tests for the habitat list, the legacy mapping, and the sitemap filter the redirect pages will use.

## [0.1.6] — 2026-09-25

### Added
- Plan `docs/plans/2026-09-25-bestiary-redesign.md`: the Bestiary theme site-wide, post contract v1 (habitat, specimen number, Wildness, verdict, sunset, video, corrections, withdrawn), scheduled publishing, search, SEO, and LLM-readable output. Ends in release 0.2.0.
- Dependency vetting for Pagefind: `docs/reports/2026-09-25-pagefind-vetting.md`.

### Changed
- The GitHub Pages copy is retired: the `Deploy GitHub Pages` workflow is disabled (not deleted).
- The Big Top theme is preserved on branch `archive/big-top-theme` (commit 29e1453).

## [0.1.5] — 2026-09-25

### Added
- About page redesign: how a story gets here (the seven-step bot pipeline: seek, sort, research, legal, write, art, publish), what the Human and AI badges mean, and the contact form. The copy no longer claims a human reviews every story. "Contact" joins the footer.
- Contact Worker `aitamer-contact` on `https://contact.aitamer.news/` (`workers/contact/`). In order, it checks:
  - the page's origin (allowlist);
  - body size (32 KB at most, before reading);
  - rate limits (5 notes a minute per IP, 30 site-wide; it fails closed without them);
  - the fields, cleaned (control characters stripped, strict addresses);
  - Turnstile, when enabled.

  It then sends through the `send_email` binding, which can only send from `desk@aitamer.news`. There is no API token and nothing is stored. Decision: `docs/adr/0003-contact-form-runs-on-a-worker.md`, which supersedes 0001 and 0002.
- Workflow `deploy-contact-worker.yml`. It deploys the Worker only when `workers/contact/**` changes.
- `npm run check:dist`, which fails CI if a secret name or a known secret value appears in the static build. Both site deploys run it after building.
- `npm run dev:contact`, which runs the Worker locally. `PUBLIC_CONTACT_ENDPOINT` points a local build at it.
- Tests:
  - 18 for the Worker: rate limits (IPv6 counted per /64), fail-closed, size limits, cleaning (names cannot carry address syntax), Turnstile, origins, 404s, and that the entry module exports only the handler.
  - 6 for the secret check.
- `package-lock.json` is committed.

### Changed
- Post cards have more room between and inside them: the grid gap grows with the screen (28 to 44px), and the padding is larger.
- The privacy and terms pages describe what the form sends, including the per-IP rate count, which is not kept.

### Notes
- Two earlier designs never reached `main`:
  - A Pages Function with a `send_email` binding. Pages rejects it at deploy time.
  - A Pages Function calling the Email REST API with a token. It had no rate limiting.

## [0.1.4] — 2026-09-25

### Fixed
- Desk pages showed the row of desk pills twice (once in the header, once under the title). The header row alone remains and marks the current desk.
- A month archive page with no neighbouring month no longer renders an empty "Other months" navigation.
- `POST.md` no longer says the schema enforces `heroImage`; the posting standards do.

## [0.1.3] — 2026-09-25

### Changed
- CI runs on Node 24 (`.nvmrc` too). Node 22.12+ still works locally.
- Latest stable GitHub Actions: `checkout` v7, `setup-node` v7, `cache` v6, `upload-pages-artifact` v5, `deploy-pages` v5, and `cloudflare/wrangler-action` v4.1.3, pinned to its commit because it holds the Cloudflare token. The Cloudflare deploy now uses Wrangler 4.139.0 (it was Wrangler 3). Vetting: `docs/reports/2026-09-25-ci-actions-upgrade.md`.

## [0.1.2] — 2026-09-25

### Added
- Archive by month: `/archive/` (every month, grouped by year), `/archive/<year>/` (each month with its latest headlines) and `/archive/<year>/<month>/` (every story that month, with links to the neighbouring months). Months follow the UTC publish time. Past months are reused by the incremental build unless one of their posts changes.
- "Archive" in the header and footer; an article's byline date links to its month.
- `POST.md` — how a post works end to end: file and slug, frontmatter, hero image, publishing and the publish time, what CI does, where a post appears, and a pre-merge checklist.
- `src/lib/archive.ts` with tests; `npm test` now also runs TypeScript tests (Node's `--experimental-strip-types`, checked on Node 22.23.3 and 24.20.0).

### Fixed
- The `## [0.1.0]` heading in this changelog, dropped by the 0.1.1 edit.
- `package.json` description kept its em dash instead of a `\u2014` escape.

## [0.1.1] — 2026-09-25

### Added
- Publish times. Every published post now stores a full UTC time in `pubDate` (e.g. `2026-09-23T17:51:26Z`). `npm run stamp` writes it: the time the post first went live according to git, or now for a post published but not yet committed. The frontmatter date always wins; a time on another day falls back to 00:00 UTC and is listed for an editor.
- `npm run check:times` — fails when a published post has a date but no time. Both deploy workflows run it, with `npm test`, before building.
- Article bylines show the publish time in UTC ("Sep 23, 2026, 17:51 UTC"); RSS items carry the time.

### Changed
- The 25 published posts were stamped from git history. Posts published together keep the same time; their order is now fixed by post id instead of being arbitrary.

## [0.1.0] — 2026-09-25

Baseline. Versioning starts here; everything before it is in `git log` (commits up to `63e4065`).

### Added
- Standard repository files: `VERSION`, `CHANGELOG.md`, `PROGRESS.md`, `ARCHITECTURE.md`, `PLAN.md`, `HANDOFF.md`, `BACKLOG.md`, `.env.example`, `LICENSE` (all rights reserved).
