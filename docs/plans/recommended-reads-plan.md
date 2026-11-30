# Recommended reads: plan

Status: plan for review, 30 Nov 2026. Planning only: nothing here is implemented yet.
Requested by Michel. Companion plan: `docs/plans/promo-cards-plan.md` (being written in parallel; not on `main` when this was written).

Every post gets a short, safe "Recommended reads" block of other aitamer.news posts. It is chosen by code, refreshed automatically as posts publish, and needs no edit to any post body. The 1,567 live posts gain the block at the first deploy that ships phase 1. The target is fully dynamic recommendations. Phase 1 is static and computed at build time, built so that phase 2 swaps in behind the same component and the same data shape without rework.

## Michel's requirements (30 Nov 2026)

- [ ] **Dynamic is the target.** Recommendations update automatically as new posts publish. No hand edits to post bodies. Every existing post gains links without text changes.
- [ ] **Start static.** Phase 1 is a build-time version: a generated `related.json` plus manual overrides, rendered at build and refreshed on every rebuild.
- [ ] **No rework for phase 2.** Phase 2 (edge Worker with KV, or a client index, with live freshness and click-tuned weights) swaps in behind the same component and data shape. The upgrade path and the triggers for moving to phase 2 are written down (section 7).
- [ ] **Never link an unpublished or future-dated post.** Drafts, scheduled posts and withdrawn posts are never recommended.
- [ ] **Series posts:** previous and next lesson navigation comes first (site-rendered pair, built separately; "next" appears only when that lesson is published). Recommended reads sit below it as an additional block.
- [ ] **On series posts, favor posts outside the series**, and never repeat the prev/next links.
- [ ] **Shared card rules from the promo plan:** same sizes as the promo-card slot system, never animated, no sound, not annoying, user friendly, readers feel safe.
- [ ] **Keep recs out of the article body and RSS.** Use aside markup; consider JSON-LD `relatedLink`.
- [ ] **Measure privately:** first-party click-through, no new third-party trackers, and a written method for tuning weights from it.
- [ ] **Overrides:** pin, block and add, in a validated data file.
- [ ] **Optional embeddings:** local, cheap, cached, no paid APIs required.
- [ ] **Phased rollout** with effort, risks and open decisions for Michel (sections 9 and 10).

## 0. What the repository looks like today

Measured on `main` at `b9a54771`, 30 Nov 2026.

| Fact | Value | Why it matters here |
|---|---|---|
| Post files | 1,571 (1,567 live, 4 scheduled, 1 draft, 0 withdrawn) | The brief said 600+; the real number is about 2.6 times that. |
| Recent rate | 12.2 posts a day over the last 30 days | The plan assumes 10 to 15 a day, so about 5,000 posts by the end of 2027. |
| Habitats (`section`) | 7: models 304, tools 318, devops 281, dev 269, general 214, rust 139, voices 44 | A Habitat holds 3% to 20% of all posts, too broad to rank on its own. |
| `subsection` | 51 values on 782 posts (half the posts have none). Largest: security 121, agents 101, ai 68 | Useful signal where present; it cannot be required. |
| Tags | 2,857 distinct, 5.1 per post; 1,898 appear on one post only; 295 on five or more | Rarity weighting is essential. Near-synonyms exist (`agents` / `ai-agents`, `open-source` / `opensource`). |
| Series | 6 series, 61 posts | Series posts are a small minority, with their own nav. |
| Heroes | Every post has `heroImage`; new heroes ship a same-name WebP (ADR 0038, 0039) | Thumbnails can reuse the hero pipeline. |
| Specimen numbers | All 1,571 posts carry one; only the trusted workflow writes them | Recs must never touch `specimen` or the ledger. |

How the site is built and published, as far as this plan depends on it:

- **Static Astro, one build, Cloudflare Pages.** `output: 'static'` in `astro.config.mjs`. A Pages Function already exists (`functions/videos/[[path]].js`, the captions proxy), so Pages Functions are an available tool.
- **"Live" is decided once per build.** `BUILD_TIME` in `src/lib/site.ts` and `isLive()` in `src/lib/schedule.ts`. `getPostPages()` returns live posts including withdrawn ones; `getPublishedPosts()` returns live, not withdrawn posts, the list every feed and listing uses.
- **When the site rebuilds.** `deploy-pages.yml` runs on every push to `main` (after a 60-second settle that merges bursts), daily at 22:10 UTC, and when `scheduled-publish.yml` (every ten minutes, often late) finds a post that became due in the last 65 minutes.
- **Incremental build.** `experimental.incrementalBuild` is on. `src/pages/posts/[slug].astro` gives every page a `cacheKey` (entry digest, author, comment thread, topic links, pin mark, series mark, lesson-kit files). A page re-renders only when its key changes. Anything recs add to a page must be in that key, and recs must avoid changing keys when nothing meaningful changed. This is the single most important constraint for phase 1.
- **Deploy gates after the build.** `check:bodies:build` (the shipped `div.article__body` must pass the allowlist, and a page must have exactly one), `check:csp` (CSP derived from the build), `check:files` (deploy file budget: warn at 16,000, fail at 19,500, ADR 0005), `check:links` (every internal link resolves), smoke tests on preview and production with rollback.
- **Search.** Pagefind indexes `data-pagefind-body` (the `<article>`). Anything inside it that is not the story must carry `data-pagefind-ignore`, or every story's search entry fills with other stories' titles.
- **Freshness notice.** `/rev/<slug>.json` hashes the story itself, never the HTML, so changes to recs never raise a false "updated" notice (`src/lib/freshness.ts`). The sitemap `lastmod` and JSON-LD `dateModified` come from the story's own dates. Recs must keep it that way.
- **Feeds.** `/rss.xml`, the per-Habitat feeds, `/feed.json`, `/latest.json` and `/llms.txt` are built from post data, not from page HTML, so a block rendered by the page template never reaches them.
- **Data host.** Comments and (soon) reaction totals are read in the browser from the desk's data host (ADR 0047), already allowed by `connect-src`. No deploy file budget applies there.
- **Existing measurement.** Google Analytics 4 (loaded after `load`, production hosts only, ADR 0041) and Cloudflare Web Analytics already run. This plan adds no new third-party tracker and does not depend on either for recs measurement.
- **Data files and lanes.** `src/data/pins.json` and `src/data/series.json` are validated data files with narrow App lanes (ADR 0050, 0054) judged by `scripts/check-publisher-paths.mjs`. A recs overrides file follows the same pattern.
- **Series nav today.** The post page already renders a `nav.series-nav` with `rel="prev"` and `rel="next"` from `placementsFor(getPublishedPosts())`, so "next" exists only for a live part. Another agent is building the dedicated prev/next lesson component; this plan treats it as a separate component that renders first, and reads its prev/next ids only to exclude them.

## 1. The contract that does not change between phases

Phase 1 and phase 2 differ only in **who computes the list and when**. Everything a reader or a crawler sees, and every type the page code touches, is fixed now.

```mermaid
flowchart LR
  subgraph producers [Producers: swap freely]
    B[Phase 1: build-time scorer<br/>src/lib/related.ts]
    W[Phase 2: scheduled scorer<br/>or edge Worker]
  end
  O[(src/data/related-overrides.json<br/>pin / block / add)]
  O --> B
  O --> W
  B --> D[related.json v1<br/>same shape in both phases]
  W --> D
  D --> C[RecommendedReads.astro<br/>one component, fixed markup]
  C --> P[Post page aside<br/>below series nav and sign-off]
```

### 1.1 Data shape: `related.json` v1

One document, the same in both phases. Phase 1 writes it to `dist/related.json` as a by-product of the build (one deploy file) and uses the same object in memory to render pages. Phase 2 producers emit exactly this shape (whole, or one slug at a time).

```json
{
  "version": 1,
  "model": "rr-2026-12-a",
  "generatedAt": "2026-12-01T09:10:00Z",
  "liveSetDigest": "sha256:…",
  "posts": {
    "a-bind-mount-can-hide-files-already-in-an-image": [
      { "slug": "docker-volumes-explained", "reason": "tags", "source": "scored", "score": 0.82 },
      { "slug": "rootless-podman-guide", "reason": "pinned", "source": "pin", "score": null }
    ]
  }
}
```

- `model` names the weights and code version, so a click log can say which model produced a click.
- `liveSetDigest` hashes the sorted live slugs the producer saw. Phase 2 uses it to refuse a list made against a different set of live posts than the page's deploy.
- `reason` is a closed enum: `series-adjacent`, `same-story`, `tags`, `topic`, `habitat`, `text`, `pinned`, `added`, `evergreen`. Shown nowhere in phase 1; kept for debugging and for tuning.
- `source` is `scored`, `pin` or `add`. Blocks leave no trace in the output.
- No titles, hero URLs or dates in the file. The page resolves card fields from the content collection, so a retitled post never shows a stale title, and the file stays modest (roughly 800 KB raw, an estimate of 100 to 150 KB compressed, at 1,600 posts with 4 items each). Readers never download the whole file: in phase 1 it is a debugging and audit artifact, and phase 2 serves it per slug (section 7).

### 1.2 Component contract: `RecommendedReads.astro`

```ts
interface RecommendedCard {
  slug: string;
  href: string;          // withBase(`/posts/${slug}/`)
  title: string;
  habitat: { slug: string; name: string; code: string };
  pubDate: Date;
  heroJpeg: string;      // the hashed JPEG in heroImage
  heroWebp?: string;     // same-name WebP when the catalog has it
  heroAlt: string;
  seriesLabel?: string;  // "Kubernetes from Zero · Lesson 4" when the target is a lesson
}
interface Props {
  from: string;                  // source slug
  cards: RecommendedCard[];      // 0..4, already ordered
  model: string;                 // data-rr-model attribute
  variant: 'end' | 'compact';    // end-of-post block, or the mid-article card (phase 1c)
}
```

The component never computes anything. In phase 1 the page passes cards resolved at build. In phase 2 the same component still renders the build-time list as the HTML fallback, and a small script may replace the list items in place from a fresher payload of the same shape (section 7). Markup, class names, sizes and the measurement attributes are identical in both phases.

## 2. Dynamic approaches and tradeoffs

Three ways to produce the list. They are compared on the properties Michel asked about.

| | A. Build-time scoring | B. Edge Worker with KV or D1 | C. Client fetch of a small index |
|---|---|---|---|
| Where it runs | Inside `astro build`, in `getStaticPaths` of the post page | A Worker or Pages Function on each request (or a scheduled Worker that writes KV) | The reader's browser, reading precomputed lists from the data host or the site |
| Freshness | New posts appear in older posts' recs at the deploy that publishes them. Deploys run on every merge, at every due post (scheduled-publish, every ten minutes, often late) and daily at 22:10 UTC | As fresh as the KV writer: minutes, independent of deploys | As fresh as the uploaded index: minutes, independent of deploys |
| Never links unpublished posts | Strong: uses the build's own `getPublishedPosts()` and `BUILD_TIME`, and `check:links` verifies every link in `dist` | Needs care: the Worker must know which posts the live deploy actually serves; frontmatter `pubDate` alone is not enough, because a due post is not live until its deploy finishes | Same care as B, plus the browser must check every slug against the page's own live set before showing it |
| Works without JavaScript, visible to crawlers | Yes, plain HTML | Only if the Worker rewrites HTML (HTMLRewriter), which puts a Worker in front of every page | No: the list appears after a fetch. Needs a static fallback |
| Build cost | Scoring is cheap (measured below). Cost is in re-rendered pages, controlled by the cache key | None at build | None at build |
| Runtime cost | None | A Worker invocation per page view (free tier: 100,000 a day), KV reads; a new deploy target and token | One small fetch per post view, cached at the edge |
| New infrastructure | None | Worker, KV or D1 namespace, deploy workflow, secrets, CSP and smoke tests | A data-host prefix (exists for comments) and a small script with a CSP hash |
| Fit with this repo | High: same pattern as topic links, series nav and pins | Low today: every page is static; a Worker in front of HTML changes caching, rollback and smoke-test assumptions | Medium-high as a progressive enhancement on top of A |
| Click-tuned weights | Weights are code; tuning ships with a deploy | Live | Live (index regenerated off-build) |

### 2.1 Measured build cost

A throwaway simulation on the real posts (tag rarity, Habitat, subsection, date proximity; not the final model):

- Scoring all 1,566 live posts with an inverted tag index took **57 ms** in Node 22. Even with text similarity and diversity re-ranking added, scoring stays well under a few seconds at 5,000 posts. Pairwise embedding cosine at 5,000 posts (12.5 million pairs of 384 numbers) is a few seconds in plain JavaScript, so the scorer is never the bottleneck.
- **Churn is what costs time.** Adding one new post changed the top 4 of **3** older posts. Adding a day's worth (12 posts) changed **53** lists (3.4% of posts). With the incremental build, those are the only post pages that re-render because of recs, on top of the pages a deploy already re-renders.
- **Recency must not cause churn by itself.** With decay measured from build time, a hyperbolic formula changed 24 lists and an additive bonus changed 28 lists after one day with no new posts at all. A purely multiplicative exponential decay from build time changed **0**, because multiplying every score by the same factor keeps the order. Decay measured between the source post's and the candidate's dates is also time-invariant. Phase 1 uses only these two forms (section 3.6).
- 28 posts (about 2%) had fewer than 4 candidates sharing any signal; they need a fallback (section 3.8).

Full-build time and per-page render cost were not measured for this plan. Phase 0 measures them (section 9).

### 2.2 Decision

**Phase 1 uses A.** It is the only option that is correct by construction about published posts, needs no new infrastructure, keeps every page complete without JavaScript, and is already refreshed by the scheduled rebuilds. **Phase 2 adds C on top of A** (the static list stays as the fallback and the crawler view), with B kept as an alternative if Michel later wants server-side personalization or live weights without a client script. Section 7 spells out the upgrade path and the triggers.

```mermaid
sequenceDiagram
  participant S as scheduled-publish (every 10 min)
  participant D as deploy-pages
  participant B as astro build
  participant R as related.ts scorer
  participant P as Post pages
  S->>D: a post became due
  D->>B: npm run build (BUILD_TIME fixed)
  B->>R: getPublishedPosts() + overrides
  R-->>B: lists for every live post (and related.json)
  B->>P: re-render only pages whose cacheKey changed<br/>(new post + about 3 older posts per new post)
  D->>D: check:links, check:bodies:build, check:csp, smoke, deploy

## 3. Scoring model

Pure code in `src/lib/related.ts` (no `astro:content` import, so `node:test` covers it, like `topics.ts` and `series.ts`). Input: the live posts' frontmatter and body text, the overrides file, the series placements and `BUILD_TIME`. Output: `related.json` v1. Deterministic: scores rounded to four decimals, ties broken by slug in code-point order, so two builds of the same tree give byte-identical output.

```mermaid
flowchart TD
  A[All posts in the build] --> E{Eligible target?}
  E -->|draft, scheduled, withdrawn,<br/>self, series prev/next,<br/>already linked in body, blocked| X[Dropped]
  E -->|yes| F[Feature scores<br/>Habitat, subsection, rare tags,<br/>title entities, text, optional embeddings]
  F --> G[Recency and evergreen multiplier]
  G --> H[Series rule:<br/>in-series candidates removed on series posts]
  H --> I[Diversity re-rank<br/>MMR, caps, near-duplicate removal]
  I --> J[Apply pins and adds]
  J --> K{Fewer than 4 above the floor?}
  K -->|yes| L[Stable fallback:<br/>Habitat evergreen picks]
  K -->|no| M[Top 4]
  L --> M
  M --> N[related.json v1]
```

### 3.1 Hard eligibility rules (never weighed, always applied)

1. The target is in this build's `getPublishedPosts()`: live (`pubDate` at or before `BUILD_TIME`), not a draft, not withdrawn. This is the same list feeds and listings use, so a scheduled post can never be linked early, and a withdrawn post leaves every list at its next deploy.
2. A withdrawn source page shows no block.
3. Not the source itself.
4. **Series posts:** never the source's previous or next part (the ids come from the same `placementsFor()` result the prev/next nav renders from), and no other part of the same series in the scored list. The series nav and `/series/<slug>/` already cover in-series reading. A manual `add` may still place a same-series part deliberately (for example, a capstone lesson), but never the prev/next pair.
5. Not a post the source body already links to (`/posts/<slug>/` hrefs in the rendered body). Repeating an inline link wastes a slot.
6. Not blocked for this source or globally in the overrides file.

### 3.2 Features

Each feature yields a number in [0, 1]. The score is the weighted sum, then multiplied by recency (3.6).

| Feature | How | Starting weight |
|---|---|---|
| Same Habitat | 1 when `section` matches | 0.10 |
| Same subsection | 1 when both have a `subsection` and they match (half the posts have none, so absence is neutral, never a penalty) | 0.15 |
| Shared rare tags | Tags normalized with the existing `topicKey()` plus the alias map in the overrides file (`ai-agents` to `agents`). Each shared tag counts `idf = ln(N / df)`; tags on one post (1,898 of 2,857) carry nothing; tags on more than 10% of posts are capped at a low weight. Sum normalized by `sqrt(|tags_source| * |tags_candidate|)` so long tag lists gain no advantage | 0.35 |
| Title entities | Tokens in the title that match a known topic key (tags with two or more posts) or look like a product or version name (`GPT-6`, `Qwen4-Max`, `CVE-2026-…`), weighed by rarity like tags. Catches related stories that were tagged differently | 0.15 |
| Text similarity | TF-IDF cosine over title, description and the first 300 words of the body, English stop words removed. No model, no dependency, deterministic | 0.25 |
| Embedding similarity (optional, phase 1b) | Cosine of cached local embeddings (3.5). When present it takes most of the text weight (0.20 embedding, 0.05 TF-IDF) | 0 until enabled |

The weights live in one exported constant with the model name (`rr-2026-12-a`). Changing them is a code change with a test, and renames the model so measurement can tell models apart.

### 3.3 Same story, follow-ups and near-duplicates

The desk often publishes an update to an earlier story ("METR update"). A follow-up is valuable once, harmful three times.

- **Same story:** title-entity overlap of at least 0.6 (Jaccard) and dates within 21 days marks a candidate `same-story`. At most one per list, and it takes the first slot when present, because it is the most likely next read.
- **Near-duplicates among the picks:** two candidates whose own similarity exceeds 0.8 cannot both be picked; the higher score stays.

### 3.4 Diversity

Greedy maximal marginal relevance: each next pick maximizes `0.75 * score - 0.25 * (highest similarity to an already chosen pick)`. Then hard caps:

- At most one post from any one series (on non-series posts), labelled with its lesson number.
- At most two posts from the same subsection.
- The last slot prefers a different Habitat from the source when a candidate clears the floor (a discovery slot). If none does, it stays in Habitat.

### 3.5 Optional embeddings: local, cheap, cached

- **Model:** a small open sentence-embedding model (MiniLM class, 384 dimensions, permissive license), run on CPU with an ONNX runtime from Node. No paid API, no key, no network at deploy time.
- **When it runs:** never inside the deploy build. A separate script (`npm run related:embed`) embeds only posts whose entry digest changed and writes an int8-quantized cache keyed by slug and digest (about 400 bytes a post: 0.6 MB at 1,567 posts, 2 MB at 5,000).
- **Where the cache lives** is an open decision (section 10): committed under `src/data/` (reproducible, reviewable, grows a few hundred KB a month) or uploaded to the data host and fetched at build (no repo growth, but the build depends on a network file).
- **Missing vectors never fail a build.** A post without a vector is scored on the other features; the deploy never downloads a model.
- Embeddings are worth adding only if measurement shows text similarity missing obvious matches (section 6).

### 3.6 Recency without churn

- **Candidate freshness:** `0.5 ^ (ageDays / 180)` from `BUILD_TIME`, multiplied into the whole score. A pure multiplier keeps the order between builds (measured: 0 lists changed after a day with no new posts), so freshness costs no re-renders by itself.
- **Mixing with evergreen:** evergreen candidates (3.7) are exempt from decay, which does reorder slowly over time. To bound that, the decay's "now" is `BUILD_TIME` rounded down to the start of its ISO week, so mixed lists can shift at most once a week, at a predictable deploy.
- **Never additive recency bonuses and never hyperbolic decay**: both reordered 24 to 28 lists a day in the simulation with no new posts.

### 3.7 Evergreen boost

No frontmatter field marks a post evergreen today, and adding one is a post contract change. Phase 1 treats as evergreen: series lessons, and slugs listed in the overrides file's `evergreen` array. Evergreen posts get decay exemption and a 1.15 multiplier. Whether to add a contract field later is an open decision.

### 3.8 Count, floor and fallback

- **Four** recommendations in the end-of-post block, **one** in the compact mid-article card (phase 1c).
- A candidate needs a score of at least 0.12 (tuned in phase 0 so that weak matches are dropped).
- If fewer than four clear the floor, fill from the source Habitat's evergreen list, in a fixed order. Never "the newest posts in the Habitat": that list changes with every new post and would re-render those pages on every deploy.
- If still fewer than two, show the block with what there is, or hide it when there are none. Never pad with unrelated posts.

## 4. Manual overrides: `src/data/related-overrides.json`

The generated lists are **not committed**. They are computed at every build and emitted as `dist/related.json`. Committing them, as the October idea suggested, would make every content pull request conflict on one file, would need a new path in every App lane, and would go stale between merges because scheduled publishes do not commit. Only the hand-picked part is committed:

```json
{
  "version": 1,
  "aliases": { "ai-agents": "agents", "opensource": "open-source" },
  "evergreen": ["kubernetes-from-zero-lesson-1", "what-an-mcp-server-is"],
  "blockEverywhere": [{ "slug": "an-old-superseded-post", "reason": "Superseded by the 2026-11 guide" }],
  "posts": {
    "a-bind-mount-can-hide-files-already-in-an-image": {
      "pin": ["docker-volumes-explained"],
      "add": ["rootless-podman-guide"],
      "block": ["an-unrelated-docker-pricing-story"]
    }
  }
}
```

- **pin:** always shown, first, in the order given.
- **add:** always shown; placed by score among the scored picks (it bypasses the floor, not the near-duplicate rule against a pin).
- **block:** never shown for that source. **blockEverywhere** removes a post from every list (it keeps its own block).
- `pin` plus `add` at most four per source. The file is small by design: overrides fix exceptions; the scorer does the work.

### 4.1 Validation

`npm run check:related` (pure, no install beyond the repo), run in `check:posts`, in `npm test` fixtures and in the PR checks:

- Strict schema: unknown keys, duplicates, a non-slug, a slug in both `pin` and `block`, a self-reference, or more than four pins plus adds fail, naming the entry.
- Every slug, source or target, must be an existing post file. A typo fails.
- A pin or add whose target is scheduled is allowed: it is dropped at build with a warning until the post is live, then appears by itself (same rule as `pins.json`). A pin naming the source's series prev/next is dropped with a warning.
- Alias targets must be tags used by at least two posts.
- `npm run related -- explain <slug>` prints the list a build would produce, with each feature's contribution and the reason code. `npm run related -- pin|add|block <source> <target>` edits the file atomically, like `npm run pin`.

Who may change the file is an open decision: by default only humans through ordinary pull requests. A narrow App lane (like the pins lane, ADR 0050) can come later if the desk editor should curate.

## 5. Reader experience

### 5.1 Where it goes

One end-of-post block on every live, not withdrawn post. On series posts the order is fixed by Michel's spec:

```mermaid
flowchart TD
  B[Article body] --> V[Verdict, sources, disclaimers]
  V --> S[Sign-off: written by, published]
  S --> Q{Series post?}
  Q -->|yes| N["Lesson navigation (separate, site-rendered)<br/>Previous · Next, next only when published"]
  Q -->|no| R
  N --> R["Recommended reads (this plan)<br/>aside, 4 cards, outside-series picks"]
  R --> T[Tags, share links]
  T --> C[Corrections ask, reactions, comments]
```

- The block sits directly below the lesson navigation on series posts, and directly below the sign-off elsewhere, above tags and comments. A reader who finished the story sees it before the comment area.
- On series posts it never repeats the previous or next lesson, and its scored picks come from outside the series (3.1). The heading stays "Recommended reads"; it does not say "more in this series", because the lesson nav owns that.
- The lesson navigation component is built separately by another agent. This plan only needs its prev/next ids, which both read from `placementsFor()`, so the two cannot disagree.
- One optional compact card mid-article (phase 1c), only through the promo-card slot system (5.3).

### 5.2 Card design and shared rules with the promo plan

Recommended-read cards use the **same slot sizes and design tokens** as the promo cards in `docs/plans/promo-cards-plan.md`. That plan was not on `main` when this was written; if its sizes differ from the provisional ones below, the promo plan wins and this block adopts its tokens. Provisional sizes:

| Variant | Desktop | Mobile (under 640 px) |
|---|---|---|
| End-of-post block | 2 by 2 grid of cards, 16:9 thumbnail on top, full column width | One column list; each row a 96 by 54 thumbnail on the left and the text on the right |
| Compact mid-article card (1c) | One row card, full text width, 128 by 72 thumbnail, at most 120 px tall | Same row card, 96 by 54 thumbnail |

Hard rules, shared with promo cards and checked in review and in browser tests:

- **Never animated:** no carousel, no rotation, no autoplay, no fade-in, no hover motion. Focus and hover change colour or underline only.
- **No sound, no video**, no GIFs in thumbnails.
- **Not annoying:** no pop-up, no sticky or floating element, no infinite scroll, no "you won't believe" wording, nothing that covers text, nothing that appears after a delay. In phase 1 the HTML is static, so the block causes no layout shift; phase 2 keeps its height reserved (7.3).
- **Readers feel safe:** every card shows the Habitat and the date so the reader knows what they will open; only internal `/posts/` links, opened in the same tab; no tracking pixels or third-party images (thumbnails come from the site's own media hosts); recommended reads and promo cards are never visually mixed or adjacent, and a recommended read is never paid placement.
- **Plain wording:** the heading is "Recommended reads". Reader text never describes how the site is made, so no "picked by our algorithm" line.

### 5.3 Compact mid-article card (phase 1c, depends on the promo slot system)

Inserting anything inside the story conflicts with today's gates: `check:bodies:build` requires exactly one `div.article__body` with an exact element chain, and the body is what Pagefind indexes. The promo plan has to solve the same problem for its slots. This plan does not invent a second mechanism: the compact card becomes one content type the promo slot system can place, with the same rules (paragraph boundary only, never inside code, lists, tables or diagrams, not in the first screen, only in long posts). Whether lessons get a mid-article card at all, and who wins when a promo and a recommended read compete for one slot, are open decisions.

### 5.4 Thumbnails

- Reuse `HeroImage.astro` and the responsive hero pipeline (ADR 0043, 0045): `<picture>` with the hero WebP first and the hashed JPEG as fallback, explicit `width` and `height`, `loading="lazy"`, `decoding="async"`, the smallest prepared width that covers the slot.
- Posts without their own hero would fall back to the Habitat's cover; all 1,567 live posts have one today.
- Thumbnail `alt=""`: the title next to it is the link text, so a screen reader hears each card once.

### 5.5 Accessibility

- `<aside class="related" aria-labelledby="related-title" data-pagefind-ignore>` with an `<h2 id="related-title">Recommended reads</h2>` and a `<ul>` of cards.
- One link per card, on the title; the whole card is clickable through a stretched pseudo-element, so there are no nested or duplicate links.
- Visible focus outline, contrast at least 4.5:1 in both colour schemes, tap targets at least 44 by 44 px, nothing that depends on hover.
- Series lesson targets show "Lesson N · Series title" as text, not only an icon.
- Respect `prefers-reduced-motion` and `prefers-contrast` even though nothing moves.

## 6. Measurement

### 6.1 What to avoid

- **No UTM parameters on internal links.** Internal UTMs start new sessions in Google Analytics, create query-string variants of every post URL, and lower edge cache hit rates. The canonical URL would hide the duplicates from search, but not the other effects.
- **No new third-party tracker.** Google Analytics and Cloudflare Web Analytics already run on the site (ADR 0041); this plan neither extends nor relies on them.

### 6.2 A tiny first-party counter

- A Pages Function at `/rr` (Pages Functions already exist: `functions/videos/`) accepts one small POST: `{ from, to, pos, model, variant, kind }`, where `kind` is `click` or `view`.
- **Clicks:** `navigator.sendBeacon` on click; it never delays navigation.
- **Views:** one beacon per page view when the block first enters the viewport, sampled (for example 1 in 10) to stay inside free-tier limits. Click-through rate is clicks divided by views times the sampling factor.
- **Privacy:** no cookie, no local storage, no user id, no fingerprint; the Function stores no IP address or user agent. Beacons are skipped when Global Privacy Control or Do Not Track is set. Data is aggregated per day and model and kept 90 days. `/privacy/` gains one paragraph saying exactly this.
- **Storage:** Workers Analytics Engine or D1. KV is unsuitable (its free tier allows only 1,000 writes a day). The free-tier limits are checked in phase 0 before choosing.
- The prev/next lesson links can carry the same beacon (`variant: "series-nav"`) so the team can confirm that recommended reads do not pull readers away from the next lesson.
- CSP: `connect-src 'self'` already allows the beacon; the click script is an external module, so the build-derived CSP covers it.

### 6.3 Tuning weights from it

A static page cannot vary per reader, and per-reader experiments would need ids. Experiments vary by **post** instead:

1. **Slug-bucket tests:** a deterministic hash of the source slug puts each post in arm A or arm B for a test, each arm with its own weights and model name. No reader is tracked; the comparison is between two halves of the catalogue.
2. **Position bias:** slot 1 gets more clicks whatever it holds. Click-through rate is compared per slot, and offline evaluation divides each click by its slot's average rate (inverse propensity) before asking "would the new weights have ranked the clicked item higher?".
3. **By reason code:** click-through by `reason` (`same-story`, `tags`, `text`, `pinned` …) shows which features earn their weight.
4. **Cadence and floor:** tune at most monthly, and only with at least 1,000 clicks per arm. Each change renames the model.
5. **Guardrails:** no feature for "clickiness" of a title, and any future popularity signal is capped, so the block cannot drift towards clickbait or towards the same few posts everywhere.
