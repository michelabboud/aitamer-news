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
