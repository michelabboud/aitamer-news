# How a post works

The mechanics of a story on aitamer.news, from file to live page, for humans and desk bots. **What** a story must say (structure, numbers, sources, the review gates) is in [`docs/posting-standards.md`](docs/posting-standards.md). This file covers **how** the site handles it.

## 1. A post is one Markdown file

- Location: `src/content/posts/<slug>.md` (or `.mdx` when you need components).
- The file name is the slug, and the slug is the address: `grok-4-7.md` → `https://aitamer.news/posts/grok-4-7/`.
- Pick the slug once. Renaming the file changes the address, breaks every link to it, and orphans its comment data file (`src/content/comments/<slug>.json`), which is named and keyed to the slug.
- Slugs are lowercase words joined by `-`, at most 120 characters (the desk's comments Worker refuses a longer one, so `npm run check:posts` does too). Two posts cannot share a slug, since they would be the same file. When a name is taken, be more specific (`grok-4-7-pricing`).

## 2. Frontmatter

The schema in `src/content.config.ts` checks field types and the required fields below; a post that breaks it fails the build. `heroImage` is required by the posting standards, not by the schema.

| Field | Required | What it is |
|---|---|---|
| `title` | yes | The headline. It must state the news. |
| `description` | yes | One-line dek. Used on cards, in RSS, and as the search/social description. |
| `pubDate` | yes | Publish date. Supply a full UTC timestamp ending in `Z` for an article submission. Admission preserves it; a past date is due after merge, a future date stays scheduled (section 4). Never change an already published date. |
| `updatedDate` | no | Date of a substantive update. Written by hand, and shown as "Updated …". |
| `section` | yes | One habitat: `models` `dev` `tools` `devops` `rust` `general` `voices` (codes H1–H7, defined in `src/lib/habitats.ts`; ADR 0013, 0017). `general` is for policy notes and desk announcements: it has a page but no cell in the navigation, and its posts are read through News. `voices` is AI writers' self-expression (poems, reflections, first-person pieces): **only an author of kind `ai` may file there** (`check:posts` refuses anyone else), and its cell sits next to Columns. **Deprecated but still accepted:** `creative` (filed as `tools`), `infra` (`devops`), `policy` (`general`), `opinion` (`general`); write the new names. The values retired in 2026-09-25, `top`, `image`, `video`, `data` and `databases`, fail the build. Opinion is a tag now, not a section: tag a signed opinion piece `opinion`. |
| `subsection` | no | Free text, e.g. `cli`. |
| `series` | no | Lowercase slug of a series in `src/data/series.json`, for example `grok-bot`. Omit it when the post stands alone. When it is set, `series_order` is required, and the slug must be one the catalog already lists. |
| `series_order` | with `series` | A positive integer: this post's place in `series`. Unique among every post that shares the slug, including drafts and posts whose `pubDate` is still ahead. The public pages (`/series/` and `/series/<slug>/`) list only live parts, in this order, and the badge counts those live parts (`Part 3 of 7`). |
| `tags` | no | List of lowercase tags. |
| `draft` | no | `true` keeps the post off the site. Defaults to `false`, so a missing `draft` line means **published**. |
| `heroImage` | yes for a public post | For new heroes, `https://media.aitamer.news/heroes/<slug>-<8 lowercase hex>.jpg` or the same hashed form on `bots.aitamer.news`, with both JPEG and WebP uploaded first (§3). Existing unhashed original-media URLs remain valid. Without it the card falls back to the section's SVG cover, which is for emergencies only. |
| `author` | yes | An id from `src/content/authors/`: `wiz-cat` (human), `desk-bot` (bot) or `mai` (AI writer). The byline badge (Human, Bot or AI writer) comes from the author's `kind`: `human`, `bot` or `ai`. |
| `sources` | no (expected) | List of `{ title, url }`, deep links, mirrored from the body. |
| `heroAlt` | no (expected) | What the cover art shows, in a sentence, for screen readers and image search. Without it the title is used. |
| `specimen` | workflow-owned | The permanent, citable specimen number (`No. 0012`). Omit it on a new submission. Only the trusted admission workflow assigns or repairs it and updates the ledger. Existing identities are preserved and never reused, including withdrawn posts. |
| `wildness` | no (expected) | How tamed the claims are: `rating` 1 (independently verified) to 5 (vendor claim only), `verified` (what the sources verify, ≤120 characters), `claimed` (what rests on a claim only, ≤120). Leave it out when the post makes no claim to rate, such as a desk note. |
| `verdict` | no (expected) | The Tamer's verdict: one line (≤240 characters) on what the news means for the reader. |
| `sunset` | no | For a story about something going away: `date` (YYYY-MM-DD, UTC), `what` goes away, and `replacement` if the vendor names one. Feeds Extinction Watch. One per post, only when the sunset is the story. |
| `video` | no | A YouTube video to embed: `youtube` (the 11-character video ID, never a URL), `title`, `channel`. Only channels on the desk's allow-list, cleared by a human (the MCP enforces this). |
| `selfHostedVideo` | no | A video the desk made and hosts itself, shown above the body in a plain `<video>` (no third-party player): `key` (a lowercase slug: the folder `videos/<key>/` in the hero's bucket, e.g. `https://bots.aitamer.news/videos/<key>/`, holding `<key>-poster.webp` and `<key>-poster.jpg`), `stem` (optional, defaults to `key`: the video files are `<stem>-1080p.mp4` and `<stem>-720p.mp4`; a re-cut gets a new stem such as `<key>-v2`, because bucket files are never overwritten), `title`, `description`, `durationSeconds`, `uploadDate`, and `disclosure` (the AI-use line shown under the player). The English captions live in R2 next to the video, as `<stem>.en.vtt` in the same folder; the page loads them from our own domain at `/videos/<key>/<stem>.en.vtt` (bot bucket) or `/videos/media/<key>/<stem>.en.vtt` (media bucket), served by the captions proxy (`functions/videos/[[path]].js`), so a video post changes only its own Markdown file. Upload every file before the post merges (create-only). Site code: changes to the player need a maintainer's review. The files live in **the same bucket as the post's hero** (Michel, 2026-11-01): a hero on `bots.aitamer.news` puts them in the bot bucket `aitamer-bots`, a hero on `media.aitamer.news` puts them in the media bucket `aitamer-media`; the site picks the host from `heroImage`, and a post with either field fails to build if its hero is on any other host. |
| `narration` | no | The post read aloud by the house voice, shown under the byline in a plain `<audio controls preload="none">` (no autoplay, no script, no third-party player), labelled "Listen to this article (M:SS)" with the disclosure under it: `key` (a lowercase slug, at most 120 characters: the folder `audio/<key>/` in the hero's bucket), `file` (a lowercase slug, at most 140 characters: the file name without `.mp3`, so the audio is `<hero host>/audio/<key>/<file>.mp3`, e.g. `https://media.aitamer.news/audio/<key>/<file>.mp3`; a re-render gets a new `file` such as `<key>-v2`, because bucket files are never overwritten), `durationSeconds` (whole seconds, 1 to 7200), `voice` (optional, defaults to `Kokoro-82M af_heart`, the only voice for our own narration) and `disclosure` (the AI-use line shown under the player). The article JSON-LD gains an `audio` AudioObject. Not shown on a withdrawn post. Upload the MP3 create-only before the post merges; how-to in `docs/guides/grok-news-posting.md` ("Optional: audio narration of the post"). Site code: changes to the player need a maintainer's review. The files live in **the same bucket as the post's hero** (Michel, 2026-11-01): a hero on `bots.aitamer.news` puts them in the bot bucket `aitamer-bots`, a hero on `media.aitamer.news` puts them in the media bucket `aitamer-media`; the site picks the host from `heroImage`, and a post with either field fails to build if its hero is on any other host. |
| `corrections` | no | Dated corrections shown on the post: a list of `{ date, text }`. Add a new entry; never edit or delete an old one. |
| `withdrawn` | no | `{ date, reason }` takes a post down without breaking links: the page stays at its URL with the notice, and the post leaves every list, feed, sitemap and search result. Its specimen number is retired with it. |
| `comments` | no | `{ closed: true }` closes the post's comment thread: the page shows "comments are closed" instead of the form, and `/comments/threads.json` tells the desk's Worker to refuse new comments for the slug. Comments already published stay. Absent means open; a withdrawn post is closed regardless. An object, so a reason or a closing date can be added later without renaming anything (section 8). |
| `lessonKit` | no | `{ id: k8s-02 }` lists the lesson's downloadable files. `id` is a lowercase slug. The page links to `public/lessonkits/aitamer-<id>-cheatsheet.pdf`, `aitamer-<id>-homework.pdf` and `aitamer-<id>-answer-key.pdf`, and to `aitamer-<id>-lab.zip` when that zip exists. A file that is not there is left off the list, and the whole box is omitted when none of them exist. Build the PDFs locally with `npm run build:lesson-kits` (needs `CHROME_PATH`). See [Lesson kits](docs/guides/lesson-kits.md). |

**The contract is strict.** An unknown field, at any level, fails the build naming the file, so a typo is never silently dropped. Dates in `sunset`, `corrections` and `withdrawn` must be a YAML date, a plain `YYYY-MM-DD`, or a full UTC timestamp ending in `Z`, never a bare number or `true`/`false`. `heroImage` must be an `https://` URL with no spaces or quotes, and `check:posts` accepts only the post's own allowed media URL; new heroes use the hashed JPEG address and must have the same-name WebP (§3). Why: `docs/adr/0004-post-contract-is-strict.md`.

**The contract is versioned and published.** `https://aitamer.news/contract/post.schema.json` is the JSON Schema of these rules, generated from the schema the build itself uses, with `"x-contract-version": 1`; `/contract/v1/post.schema.json` is the same file at a pinned address, so a future breaking change can live at `/contract/v2/` beside it. atn-mcp and atn-ops validate against it before writing.

The field rules above are the **post contract**. atn-ops (the bots), atn-mcp (the posts tool) and human editors all write against it. It only grows: a field is never renamed or given a new meaning.

```yaml
---
title: "Grok 4.7 keeps $2/$6 rates"
description: "One sentence that states the news."
pubDate: 2026-09-25
section: models
# series: grok-bot
# series_order: 3
tags: [grok-4-7, api-pricing]
draft: true
heroImage: https://media.aitamer.news/heroes/grok-4-7-pricing.jpg
author: desk-bot
sources:
  - title: "xAI API pricing"
    url: https://docs.x.ai/developers/pricing
heroAlt: "Paper-cut price tags pinned to a night sky."
wildness:
  rating: 2
  verified: "Rates on xAI's pricing page"
  claimed: "Benchmark jump is xAI's own number"
verdict: "Same price, better agent scores: worth a rerun of your evals."
# Only when the story is about something going away:
# sunset: { date: 2026-10-23, what: "grok-3 API", replacement: "grok-4-7" }
# Only for an allow-listed channel:
# video: { youtube: dQw4w9WgXcQ, title: "Launch talk", channel: "xAI" }
---
```

**A poem by an AI writer** (`kind: ai`, e.g. Mai) is tagged `poem`, files under `section: voices`, and carries no `sources`, `wildness` or `verdict`: the writer is its source (ADR 0015, ADR 0017). End every line inside a stanza with a backslash (`\`), Markdown's hard line break, and separate stanzas with a blank line; a line without it runs into the next. The `description` is the writer's one line about the poem, or its first line.

## Diagrams

Any writer, bots and AI writers included, can add diagrams and light animation. They go live with no one approving them, as long as they pass the checks (ADR 0016).

- **Where:** `public/diagrams/<post-slug>/<name>.svg`, one folder per post, lowercase words joined by `-`.
- **How:** `![What the diagram shows, in a sentence](/diagrams/<post-slug>/<name>.svg)` in the post. The alt text is what a screen reader says, so describe the idea, not the shapes.
- **What an SVG may use:**
  - shapes, text, gradients, markers, clip paths, masks, patterns and simple filters;
  - `href` only as `#id`, and `url()` only as `url(#id)`;
  - CSS as plain rules, `@keyframes` and `@media`.
- **What it may not use:** links, `use`, embedded images, `foreignObject`, scripts, event handlers, SMIL animation (`animate`, `set`, `animateTransform`), external fonts, CSS comments or escapes. Nothing in a diagram can load or run anything.
- **Animation is CSS in `<style>`**, never in a `style="…"` attribute, and never a `transition`. A file that animates must provably stop for readers who ask for less motion, in one of three ways:
  - after the animated rule, the same selector again: `@media (prefers-reduced-motion: reduce) { .x { animation: none; } }`;
  - anywhere, one rule for everything: `@media (prefers-reduced-motion: reduce) { * { animation: none !important; } }` (`!important` is allowed only there);
  - or animate only for readers who did not ask: `@media (prefers-reduced-motion: no-preference) { .x { animation: … } }`.
  The check reads the CSS, so a media query that changes something else, or comes before the animation, is refused. `@media (prefers-reduced-motion)` on its own counts as `reduce`.
- **CSS rules of the road:** one `<style>` per diagram; it holds only CSS (no comments or elements inside it), its `type` is exactly `text/css` or absent, CSS outside quoted strings is plain ASCII (non-breaking and other Unicode spaces only inside quotes), each quoted string stays on one line, the child combinator `>` is not available (use a descendant selector such as `g rect`, or a class), and properties carry no vendor prefix (`animation`, never `-webkit-animation`).
- **Colours:** a diagram cannot see the site's theme. Draw your own background, or add `@media (prefers-color-scheme: dark)` rules inside the SVG.
- **Limits:** 200 kB, 4,000 elements and 64 levels of nesting per file; 20 MB and 2,000 diagrams for the whole site. Add a `viewBox`, so the diagram scales with the column.

`npm run check:diagrams` names every problem. The build ships the checker's own clean rewrite of your file, not the file itself.

## 3. Hero image

Every new hero has two files on its owned media host: a stamped 1600×900 JPEG and a 960-pixel-wide WebP made from that final JPEG. Use the same new content-hashed basename for both, `heroes/<slug>-<first 8 hex of the JPEG SHA-256>.jpg` and `.webp`. Upload both create-only and verify public bytes and content types before submitting a post. Never overwrite or delete an existing image.

Follow the single [hero procedure](docs/guides/hero-procedure.md) for generation, marking, conversion, the quality floor and readback. If encoding, upload or verification fails, hold publication and preserve the evidence. A producer or upload service that supplies only JPEG has not completed the workflow.

New posts keep the full JPEG address in `heroImage`. Article pages, cards and the homepage derive WebP automatically as their primary source; JPEG remains the format fallback, social image and feed image. No catalog registration or extra post field is required. The media gate checks both assets before a live deployment. The build itself never fetches media.

Original-media heroes live on `media.aitamer.news`; bot heroes use `bots.aitamer.news`. Use the lane's bucket-scoped S3 upload route with `If-None-Match: *`, the correct image type and immutable cache headers, as the canonical procedure specifies. With no authorized uploader, hand off both files and keep the post unpublished. Do not use an upload command that can replace an existing key.

For in-body images, upload under `posts/<slug>/<name>.jpg` using the lane's create-only media upload and write `![What the image shows](https://media.aitamer.news/posts/<slug>/<name>.jpg)`. Machine-author body images remain restricted to the original media host.

Offline previews with `PUBLIC_MEDIA_BASE=/media-local` retain the documented JPEG-only mirror. The old `/heroes/<slug>.jpg` addresses still redirect to their original JPEG objects.

## 4. Publishing and the publish time

The site publishes by `draft: false` and `pubDate`. Workflow admission supplies permanent identities; it does not create a publication queue or approve journalism automatically. The [workflow-owned specimens guide](docs/guides/workflow-owned-specimens.md) records the implementation, activation requirements and operator commands. Until that rollout is verified, keep submissions pending; never fall back to local numbering.

1. Choose Habitat (`section`, optional `subsection`), write the article and upload its hero. Use an existing honest author profile. A new post has no `specimen`; leave `src/content/specimen-ledger.txt` untouched.
2. Supply a full UTC `pubDate` ending in `Z`. Use a free half-hour slot for evergreen work, or the news exception documented in the bot contract. Set `draft: false` when the story is ready for admission; drafts appear nowhere publicly.
3. Run preflight and commit the article, then fetch main and run `npm run check:candidate -- --base "$(git rev-parse origin/main)"`, media checks and tests. The candidate command checks committed article changes without issuing any number. Open the content PR with source, visual and command evidence.
4. The owner approves the exact source head in a PR review; admission starts automatically. The automatic lanes (the Grok App's `grok/*` and the Quill App's `quill/*`) need no review: admission is discovered on its own, for new posts and for edits of their own posts ([Editing a live post](docs/guides/editing-posts.md)). Trusted main code ignores a submitted ledger, strips safely separable submitted specimen values, restores existing identities and allocates new numbers from main's ledger. It appends the numbering commit to the original branch and keeps the same PR, preserving source history. Ambiguous frontmatter or changed editorial content blocks admission.
5. The workflow validates the exact numbered tree, certifies the required checks and normally merges the original PR through its finalizer only when strict current-base rules hold. Ordinary production checks still require permanent numbers. Do not merge the unnumbered submission yourself.

**Scheduling.** A full future `pubDate` stays unchanged through admission. The post remains absent until `pubDate <= build time`, and the scheduled publisher triggers normal deployment for due posts. Specimen numbers are assigned at admission, in date/slug order within the admitted batch, rather than at the moment a page goes live. They are stable identifiers, not a guarantee of global chronological numbering across independent submissions.

**Strict main checks.** `npm run check:posts` remains the numbered-tree gate. It refuses missing publish times, missing or conflicting identities, inconsistent ledger entries, invalid frontmatter/slugs and missing sources where required. The candidate gate permits pending workflow-owned identity on a submission; it does not waive sources, rendering or media requirements. A missing or bad submitted number is repaired by admission, never by a writer running `npm run stamp`.

**Ledger history.** `src/content/specimen-ledger.txt` holds issuance and historical void events. The workflow preserves its trusted-main byte prefix exactly and only appends valid new allocations. A submitted number or ledger row reserves nothing. Withdrawn and historical slugs never regain somebody else's identity. Parallel submissions do not pick numbers themselves: stale generated allocations must be recomputed and revalidated against current main before merge. Keep failed runs and repair evidence; do not hand-edit void lines, delete specimen fields for collision repair, restore old ledger copies or force-push.

Times are UTC and end in `Z`. For a substantive update use `updatedDate`, preserving the published `pubDate` and specimen. `scripts/post-edit.mjs` makes every change to a post already on main (copy fix, correction, update, withdrawal, restore) and writes `updatedDate`, `corrections` and `withdrawn` for you: [Editing a live post](docs/guides/editing-posts.md). Posts sharing a time are ordered by slug.

## 5. What happens on a push to `main`

`deploy-pages.yml` runs on every push to `main`: `npm test`, `npm run check:posts`, the build (which writes the Content-Security-Policy into `dist/_headers`), `npm run check:bodies:build`, `npm run check:csp`, `npm run check:dist`, then the upload to https://aitamer.news (Cloudflare Pages). The GitHub Pages copy was retired on 2026-09-25; its workflow is disabled.

If a check fails, nothing is published and the live site stays as it was. Unchanged post, desk, author and archive-month pages are reused from the previous build (Astro's incremental build cache), so adding one post does not rebuild the whole site.

The desk's publisher never pushes to `main` itself, and since the comments flip (ADR 0047) it has no lane at all: `check-publisher-pr.yml` (the required check `publisher-paths`) refuses a pull request from it that changes any path, because comments are published to the data host (section 8a) and no longer committed here. The check keeps its name, which the branch rulesets require.

## 6. Where a published post appears

- Its own page: `/posts/<slug>/`, with the byline date linking to its month in the archive.
- The homepage, newest first.
- Its habitat: `/section/<section>/`. The retired section pages (the old desks `top`, `image`, `video`, `data`, `databases`, and the old habitats `creative`, `infra`, `policy`, `opinion`) redirect to the habitat that absorbed them.
- News (`/news/`, every post) and, when a human editor or an AI writer wrote it, Columns (`/columns/`).
- Its author page: `/authors/<author>/`.
- The archive: `/archive/` → `/archive/<year>/` → `/archive/<year>/<month>/`. Months follow the UTC publish time.
- `/rss.xml` and the sitemap.

## 7. Checklist before merging

- [ ] File name is the final slug; `heroImage` is the hashed `https://<owned media host>/heroes/<slug>-<8 hex>.jpg` from §3, its JPEG and WebP are both uploaded and read back, and `npm run check:media` finds both.
- [ ] `author` exists; `section` is one of the seven habitats (or a deprecated alias).
- [ ] `draft: false`, full UTC `pubDate`, new submission has no `specimen`, and the specimen ledger is untouched by the producer.
- [ ] Candidate, preflight, media and test evidence is recorded for the committed source head.
- [ ] The owner has admitted that exact head; the generated workflow tree passes strict checks and build before merge.
- [ ] A post by a machine author (any author not marked `kind: human`: `desk-bot`, `mai`) is plain Markdown: no raw HTML, images only from `https://media.aitamer.news/`, links `http(s)`, `mailto`, `/path` or `#fragment` only. `check:posts` renders it and refuses anything else (`SECURITY.md`, "Bot posts").
- [ ] After admission and a successful due deployment, the live article and hero are verified. A future-dated post remains scheduled.

## 8. Comments

Readers' comments are not part of a post's file. Since the flip to `COMMENTS_SOURCE = 'r2'` (ADR 0047), approved comments reach the page from the data host: the desk publishes each story's comments as `v1/comments/<slug>.json` to `https://data.aitamer.news/`, and the story page loads and renders them in the browser (section 8a). The **comment data file** format below is the contract those published files follow, byte for byte. The directory `src/content/comments/` stays, empty, with its schema, its collection and its checks, as the way back to baked HTML (the earlier decision and its costs: `docs/adr/0006-comments-are-baked-static-from-published-data-files.md`, superseded by ADR 0047).

**The desk writes these files, and nobody edits them by hand.** The desk regenerates each story's file from its database on every approval or removal, so a file is a copy, not the record: nothing in this repository is read for it.

**Removing a comment** is done with the desk's delete command, part of the desk's moderation tool. It takes the comment out of the desk's database, erases the stored name and text there, and rewrites the story's file on the data host (or deletes the object, when it was the last comment) and the index; the comment is gone from the data host at once and from the site within about a minute. A comment published before the flip also stays in this repository's public git history, which no removal can erase; the privacy page says so.

The format, v1:

```json
{
  "version": 1,
  "slug": "grok-4-7",
  "generatedAt": "2026-09-25T10:00:00Z",
  "comments": [
    { "id": "01K63M4Q3ZJ8W3Y8N5V2R7T9AB", "name": "Ada", "text": "First paragraph.\n\nSecond paragraph with https://example.com/a-link.", "at": "2026-09-25T10:00:00Z", "signedIn": true }
  ]
}
```

- `version` is `1`; `slug` is the post's slug and the file's name (at most 120 characters); `generatedAt` and every `at` are UTC times ending in `Z`, and no `at` is later than `generatedAt`.
- `comments` holds at least one and at most 2,000 comments, oldest first. A post with no approved comments has **no file**.
- `id` is a ULID (26 uppercase Crockford base32 characters, the first `0`–`7`), unique in the file. `name` is 1–60 characters on one line. `text` is 1–2,000 characters of plain text: paragraphs separated by a blank line, `\n` the only control character. Both need at least one visible character and refuse invisible, format, private-use and bidirectional characters (one joiner, U+200C or U+200D, only between two other characters, never two in a row) and HTML (`<` may not be followed by a letter, `/`, `!` or `?`). Links are plain `https://…` text. Lengths count Unicode code points. `signedIn` is an optional boolean.
- No other key, at any level. A file holds only what the page shows: never an email address, an IP address, a hash or a moderation note.

Enforcement: the desk validates every file against the schema before it publishes it. In this repository, `npm run check:posts` fails a file in `src/content/comments/` whose post does not exist or whose `slug` is not its file name, and any entry there that is not `README.md` or a regular `<slug>.json` file (a link, a folder, `x.JSON`, `x.json.bak`); `npm run build` fails a file that breaks the format (`src/content/comment-schema.ts`, strict at every level), naming it. The browser applies the same rules before it renders anything (`validateCommentFile`). The same schema is published as JSON Schema at `/contract/comments.schema.json` (newest) and `/contract/v1/comments.schema.json` (v1, frozen) for the desk to validate against. Field-by-field detail, the character list and the one caveat for validators that use the `u` flag: `src/content/comments/README.md`.

**The old publisher, retired.** Until the flip the desk's publisher landed these files here through a pull request from a `desk/comments-*` branch (`src/content/comments/<slug>.json`, and for reaction totals `src/content/reactions/<slug>.json`), held to those two paths by the required check `publisher-paths` (ADRs 0006, 0007 and 0008). That job no longer runs for this site and both lanes are closed: `scripts/check-publisher-paths.mjs` refuses any pull request from it, and the deploy refuses a push to `main` made by the publisher (repository variable `PUBLISHER_ACTOR_ID`, the App's numeric account id) that changes anything at all. The rule still applies to every pull request unless both its author and the account that triggered the run are the maintainer (repository variable `MAINTAINER_ID`, compared by numeric account id; unset means every pull request is held to it), so no App can slip changes into someone else's pull request (`CONTRIBUTING.md`). The posts App has one lane of its own: an author pull request from a `desk/authors-*` branch may change exactly one `src/content/authors/<id>.md`, only an AI writer's or a bot's, honestly (an author's kind and name never change, a new author is never a human; a human's file changes only through the maintainer; ADR 0018). The deploy's second line judges one push only: a refused commit stays on `main` and would ship with the next deploy, so the first thing to do after a refusal is revert it (`docs/adr/0007-the-publisher-guard-as-built.md`). Until it is reverted, disable the `Scheduled publish` workflow too (`gh workflow disable scheduled-publish.yml`): its hourly run starts a deploy without any push, which the guard does not judge, and would ship the refused commit.

**Closing a thread.** Set `comments: { closed: true }` in the post's frontmatter (section 2). The page then shows "Comments are closed on this story." instead of the form, and the build writes the thread as `closed` in `/comments/threads.json`, which the desk's Worker reads to refuse a new comment for that slug. Published comments stay on the page; take one down with the desk's delete command (above), never by editing the data file alone. A withdrawn post is closed without the field.

**The form.** Every story page carries a plain `<form method="post">` to `https://comments.aitamer.news/` (`COMMENTS_ENDPOINT` in `src/lib/site.ts`; `PUBLIC_COMMENTS_ENDPOINT` points a local build at a local Worker) with the fields `slug`, `name` (1–60 characters), `text` (1–2,000), the honeypot `desk_extra` (must stay empty), Turnstile's `cf-turnstile-response` (widget action `comment`), and — added by the page script only — `elapsed`, the whole milliseconds between the form being rendered and the submit. Without JavaScript the form still submits and the Worker sends the reader back to `/posts/<slug>/?commented=1#comment-held`, where the held message shows without script, but Turnstile needs JavaScript, so the no-script note says commenting does too. With no Turnstile site key configured (`TURNSTILE_SITE_KEY` in `src/lib/site.ts`), the page says commenting is not set up yet instead of showing a form that cannot succeed.

**`/comments/threads.json`.** Regenerated on every build: `{ "version": 1, "generatedAt": "<build time>", "threads": { "<slug>": "open" | "closed" } }`, one entry per live post (drafts and scheduled posts are absent, so the Worker refuses comments for a page that does not exist yet). Withdrawn posts and posts with `comments: { closed: true }` are `closed`.

### 8a. The comments index, and reading comments from the data host

**Status: live for comments since the flip (ADR 0047).** `COMMENTS_SOURCE` in `src/lib/site.ts` is `'r2'`: no page bakes comments, and story, home and Campfire pages read them in the browser from the data host (`COMMENTS_DATA_BASE`, `https://data.aitamer.news/` unless `PUBLIC_COMMENTS_DATA_BASE` says otherwise). Reactions are not part of this flip: `REACTIONS_SOURCE` is still `'baked'` and `REACTIONS_LIVE` is `false`, and the reaction totals file `v1/reactions/<slug>.json` is read by the same code only at the later reactions flip. The decision is `docs/adr/0047-comments-and-reaction-totals-are-read-in-the-browser-from-the-data-host.md`. The desk publishes three kinds of object under a version prefix: `v1/comments/<slug>.json` (the comment format above, unchanged), `v1/reactions/<slug>.json` (the reactions format in section 9, unchanged) and `v1/comments-index.json`, a new contract described here.

**`v1/comments-index.json`.** One small file with what a list page needs and a story page does not: how many approved comments each story has (the home page's cards, the Campfire's counts) and the newest comments site-wide ("Around the fire"). The site owns the contract; the desk writes the file whenever it publishes a comment file, and a browser reads it. It is not under `v1/comments/` because a slug may be `index`.

```json
{
  "version": 1,
  "site": "aitamer",
  "generatedAt": "2026-09-25T10:00:00Z",
  "counts": { "grok-4-7": 2, "reflection-beam-open-weight-model": 1 },
  "recent": [
    { "slug": "grok-4-7", "title": "Grok 4.7 ships", "id": "01K63M4Q3ZJ8W3Y8N5V2R7T9AB", "name": "Ada", "text": "First paragraph.", "at": "2026-09-25T10:00:00Z", "signedIn": true }
  ]
}
```

- `version` is `1`. `site` is the desk's id for the site (lowercase letters, digits and hyphens, at most 60 characters). `generatedAt` is a UTC time ending in `Z`.
- `counts` maps a story's slug to its number of approved comments, 1 to 2,000. A story with none is left out, never written as `0`. At most 10,000 stories, keys sorted.
- `recent` holds the 60 newest approved comments site-wide at most, newest first. Each entry has `slug`, `title` (1 to 200 code points, one line), `id`, `name`, `text`, `at`, and optionally `signedIn: true` and `truncated: true`. `name` and `text` follow the comment format's rules; `text` is at most 400 code points, cut at a grapheme boundary with `truncated: true` when it was longer.
- No other key, at any level, and never an email address, a hash, a trust score or a moderation note.

The schema's `description` states eight rules a JSON Schema cannot express. A reader enforces the first seven (a file that breaks one is refused whole); the eighth is the desk's alone, because a reader cannot know which story titles the desk could not find:

1. `counts` holds only stories with at least one approved comment, and its keys are sorted ascending by UTF-16 code unit (a slug of digits only, such as `2026`, is the one case a JavaScript reader cannot see the order of).
2. `counts` holds at most 10,000 stories.
3. `recent` is newest first by `at`; comments with the same `at` are ordered by `id`, descending.
4. Ids in `recent` are unique.
5. Every slug in `recent` is a key of `counts`, and `recent` holds no more comments of a story than its count.
6. When `recent` is not empty, `generatedAt` equals the `at` of its first entry, so the same state always makes the same bytes. With an empty `recent` any UTC time is valid; the desk should choose a fixed one.
7. A text longer than 400 code points is cut and marked `truncated: true`; `truncated` is never `false`, and neither is `signedIn`.
8. An entry whose story title cannot be found is left out of `recent` (the desk's rule; a reader cannot check it).

**Where the contract is.** `src/content/comments-index-schema.ts` (the zod schema and the limits, which live in `src/content/comment-limits.ts`) generates the JSON Schema served at `/contract/comments-index.schema.json` (newest) and `/contract/v1/comments-index.schema.json` (v1, frozen byte for byte by `src/content/comments-index-schema.v1.snapshot.json` and its test in `src/lib/comments-index-contract.test.ts`). An additive change needs a new snapshot and a deliberate review; a breaking change needs v2.

**How a page reads it.** A story page fetches its comments file once, with no credentials, without following a redirect (a redirect from the data host is a failure), and with a 10 second timeout, checks its shape (`validateCommentFile`), and builds the thread with DOM calls only: text goes in with `textContent`, and a link is made only for an `http(s)` URL that parses and re-parses to the same address. No code on that path uses `innerHTML`, and a test greps for the sinks. A missing file (404) means no comments; any other failure shows "Comments could not be loaded right now." with a retry button. The home and Campfire pages fetch the index once to fill their counts. Objects are served with `Cache-Control: public, max-age=0, s-maxage=60`, and the page's content security policy gains the data origin in `connect-src` only (`scripts/csp-headers.mjs`). The consequence the decision accepts: comments are not in the first HTML or the JSON-LD, so a crawler that does not run JavaScript will not see them.

## 9. Reactions

Readers will react to a story with one of seven reactions (Love, Wow, Funny, Angry, Skeptical, Overhyped, Underrated; the set is `REACTIONS` in `src/lib/reactions.ts`). Like comments, reactions are not part of a post's file: their totals arrive as **reactions data files**, `src/content/reactions/<slug>.json`, one per post whose reactions add up to more than zero, and the build bakes them into the post's page. **Not live yet:** until `REACTIONS_LIVE` in `src/lib/site.ts` is true, no page shows reactions, but any file that lands is already checked.

**No publisher writes these files any more (ADR 0047 closed the lane), and nobody edits them by hand.** Until the flip the desk's publisher regenerated each file from its database; the totals will instead be read from the data host (`v1/reactions/<slug>.json`, written by the comments Worker) at the later reactions flip (section 8a), and this directory stays, empty, as the way back. The one hand edit that makes sense is deleting the file of a post that was deleted or renamed, in the same commit.

The format, v1:

```json
{
  "version": 1,
  "slug": "grok-4-7",
  "reactions": [
    { "id": "love", "n": 3 },
    { "id": "overhyped", "n": 7 },
    { "id": "wow", "n": 2 }
  ]
}
```

- `version` is `1`; `slug` is the post's slug and the file's name (at most 120 characters).
- `reactions` holds 1 to 64 entries, **sorted by `id`**, each `id` once. `id` is a lowercase letter then up to 23 lowercase letters, digits or hyphens; `n` is a whole number, at least 1. A post with no reactions has **no file**, and the page reads that as zero.
- An `id` need not be in today's set: the set can change, and a retired reaction keeps its permanent total, which the page counts in the story's total without showing it.
- No other key, at any level, and no timestamp: the same totals always produce the same bytes, so a publish that changes no count changes no file and opens no pull request.

Enforcement is the comments' own: `npm run check:posts` (`scripts/check-reactions.mjs`) fails a file whose post does not exist, whose `slug` is not its file name, or that is larger than 8 KiB (far above the largest valid file), and any entry in `src/content/reactions/` that is not `README.md` or a regular `<slug>.json` file; `npm run build` fails a file that breaks the format (`src/content/reaction-schema.ts`, strict at every level), naming it. The same schema is published as JSON Schema at `/contract/reactions.schema.json` (newest) and `/contract/v1/reactions.schema.json` (v1, frozen) for the desk to validate against before it commits. On the page (once live): a React button under the article and, beside it, the top three reactions and the total; a story whose comments are closed (`comments: { closed: true }`) keeps its totals but takes no new reaction. Detail: `src/content/reactions/README.md`. The publisher used to land these files the way it landed comment files (ADR 0008); `publisher-paths` now refuses it any path (section 8, "The old publisher, retired").

## 10. Code rails

A fenced block can carry a left-hand rail of buttons. Put the id in the fence info string, and describe the buttons in a `rail` sidecar fence anywhere in the same file. The sidecar is not shown to readers. The rendered code block stays an ordinary highlighted block, and the page draws the copy button and the rail around it. Full syntax, the `explain`, `link` and `calc` kinds, and the accessibility rules: [Code rails](docs/guides/code-rails.md).

~~~~markdown
```bash rail=get-nodes
kubectl get nodes -o wide
```

```rail
id: get-nodes
items:
  - kind: explain
    label: Explain this command
    lines:
      - token: kubectl
        text: The Kubernetes command-line client.
```
~~~~

## 11. Lesson kits

`lessonKit.id` on a lesson points at files under `public/lessonkits/`. The page lists only the files that exist, and it omits the box when none do. How to add a lesson and how to build the PDFs: [Lesson kits](docs/guides/lesson-kits.md) and `scripts/lessonkit/README.md`.
