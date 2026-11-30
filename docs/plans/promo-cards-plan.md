# Promo cards: house promotions now, sponsors and ads later

Status: plan only, for Michel's review. No site code is changed by this document.
Date: 2026-11-30. Author: Cursor (planning lane). Owner and decision maker: Michel.

This plan adds promotional cards to post pages on aitamer.news. At first the cards carry our own promotions (the print-on-demand T-shirt shop that uses post hero art, series and lesson kits, the YouTube channel @AITamerNews, the newsletter and RSS). Later the same card slots can carry direct sponsors or Google ads. Everything below is designed around Michel's guiding principle and hard rules, which come first and override any other section.

## Guiding principle: readers feel safe

Readers must feel safe and at ease with every card. Concretely:

- No dark patterns. Nothing that looks like site UI (navigation, tabs, share buttons, comment controls), a download, a play button, a close "X", a system dialog or a form.
- No clickbait and no urgency copy (no countdowns, "only today", "hurry", "last chance", scarcity claims).
- Third-party trackers stay off by default. House cards never load a third-party script, pixel or cookie.
- Links go only to reputable destinations, and every card shows its destination domain in plain text.
- Every card carries a plain label: **From aitamer.news** (house) or **Sponsored** (anyone else). Nothing in between, no "Recommended" or "Partner content" euphemisms.
- Readers can learn why they are seeing a card ("Why this card?" disclosure, see section 6).
- A written ad policy lists banned categories (scams, crypto schemes, gambling, adult, malware-adjacent and more, see section 7.2), and a review gate checks every advertiser and every landing page before a card can ship.

## Non-negotiable hard rules

These are Michel's rules. Every design choice in this plan is checked against them. A provider, creative or feature that cannot meet them is not used.

1. **Never animated.** No motion, autoplay, video, GIFs (static or animated), animated WebP or APNG, animated SVG, CSS animations or transitions, carousels, auto-rotation in view, blinking, parallax or marquee effects.
2. **No sound, ever.** No sound effects, audio, autoplaying sound or hover sounds. No `<audio>`, `<video>`, `<object>`, `<embed>` or other media elements in any card or creative.
3. **Never too much or annoying.** Strict per-post caps. No popups, interstitials, overlays, vignettes, expanding units or sticky elements that block content. No layout shift: every slot has reserved dimensions. The sticky mobile bottom card is **off by default** (section 1.5 gives the reasoning).
4. **User friendly.** Clearly labeled, easy to skip, accessible and fast.
5. **Relevant.** Every ad or teaser relates to the post's topic, or at least fits the site's vibe (AI tools, dev, the paper-cut house art style). The system targets by section, tag or series and falls back to on-vibe house promos. An ad network is used only if its settings can enforce these rules; otherwise it is not used.

## Michel's requirements (30 Nov 2026)

Every requirement sent for this plan, as a checklist. Each item names where the plan covers it.

- [x] "Promotional cards inside aitamer.news posts. At first they carry our own promotions (for example the print-on-demand T-shirt shop using post hero art, our series and lesson kits, the YouTube channel @AITamerNews, newsletter or RSS). Later they carry third-party ads." (sections 3, 4, 8)
- [x] "Several sizes, solid mobile support, and a system to manage them." (sections 1, 3)
- [x] "Readers must feel SAFE and at ease with every card. No dark patterns, no fake buttons or anything that looks like site UI or a download, and no clickbait or urgency copy. Third-party trackers stay off by default. Links go only to reputable destinations, with the destination domain shown. The labels say plainly whether a card is 'From aitamer.news' or 'Sponsored'. Readers can learn why they're seeing a card. There's an ad policy listing banned categories (scams, crypto schemes, gambling, adult, malware-adjacent) and a review gate that checks every advertiser and landing page." (guiding principle, sections 6, 7)
- [x] "Never animated: no motion, autoplay, video, GIFs, carousels, auto-rotation in view, or blinking." (hard rule 1, sections 1, 3.5, 4, 7)
- [x] "No sound ever. No SFX, audio, autoplay sound or hover sounds in any card or creative. The validation script should reject any creative with audio or media elements." (hard rule 2, section 7.1)
- [x] "Never too much or annoying: strict per-post caps, no popups, interstitials, overlays, or sticky elements that block content, no layout shift. Reconsider the sticky mobile card; default to none." (hard rule 3, sections 1.5, 2)
- [x] "User friendly: clearly labeled, easy to skip, accessible, and fast." (hard rule 4, section 6)
- [x] "Relevance: every ad or teaser must relate to the post's topic, or at least fit the site's vibe (AI tools, dev, the paper-cut house art style). Relevance targeting by section, tag or series, plus a fallback to on-vibe house promos, and an ad-network policy that can enforce these rules or else isn't used." (hard rule 5, sections 3.3, 4.4)
- [x] "An enforcement section covering a validation script that rejects animated or off-rule creatives and a review gate." (section 7)
- [x] "Every card slot must be filler-agnostic. The same slot (size, placement, label) can be filled with our own content (house promos, any HTML/image/text card we design) OR Google ads (AdSense, or Google Ad Manager/GPT), chosen per slot, campaign or post from the management system. A slot abstraction with pluggable providers (house, google-adsense, google-ad-manager, direct-sponsor), with fallback to house when an ad doesn't fill, and reserved dimensions so there's no layout shift." (section 4)
- [x] "Be honest about the tension with the hard rules: Google ads can be animated, and we don't control their creatives. Which Google settings can enforce our rules, what can't be guaranteed, and a recommendation." (section 4.4)
- [x] "The consent requirements Google imposes (a certified CMP for EEA/UK, ads.txt) and what the safe default is when consent is missing." (section 5)
- [x] Plan coverage: sizes and variants with IAB mapping, mobile breakpoints, srcset/WebP, dark mode (section 1); placement rules and layout-level injection (section 2); management system, storage tradeoffs, editing, scheduling, rotation (section 3); ads later, Core Web Vitals, labels, `rel="sponsored nofollow"`, privacy, consent, ads.txt (sections 4, 5); accessibility, measurement, performance and machine-readable impact (section 6); enforcement (section 7); phased rollout, effort, risks, open questions and decisions (sections 8, 9, 10).
- [x] Process: planning only, one doc, one ready-for-review PR on a `cursor/` branch, no merging. Commit and push early and after each major section.

## What the repo looks like today (context this plan relies on)

- **Static Astro 7 build on Cloudflare Pages.** `output: 'static'`, `experimental.incrementalBuild: true`. Every post page comes from `src/pages/posts/[slug].astro`, which wraps `BaseLayout.astro`. Each page's `cacheKey` lists what its HTML depends on (author, comments, topic links, `pinCacheMark`, `seriesCacheMark`, lesson-kit files). Anything promos add to a page must join that key, or a stale card survives a rebuild.
- **The article column** is `.article { max-width: 780px }` inside `.site-shell`. CSS breakpoints in `src/styles/global.css`: 720px (phone: one column, the fixed bottom `.tabbar` appears), 900px, 980px and 1100px.
- **Phones already have a fixed bottom bar.** `.tabbar` is `position: fixed; bottom: 0; height: 58px + safe area` at 720px and below.
- **Dark only.** `color-scheme: dark` and `<meta name="color-scheme" content="dark">`. There is no light theme to support, but creatives must look right on the night background.
- **Body rendering.** Markdown goes through `plainBodyMarkdown()`. Posts with code rails are post-processed from rendered HTML by `decorateCodeBoxes` (`src/lib/code-box-html.ts`) and emitted with `set:html`; others render `<Content />`. Machine-authored bodies pass the rendered-body allowlist gate (`scripts/check-rendered-body.mjs`). Promos are layout output, never body source, so they stay outside that gate.
- **Feeds are already promo-proof.** RSS (`src/lib/rss-feed.ts`) and JSON Feed (`src/lib/feeds.ts`, `content_text: post.description`) carry the description, not the rendered body. `llms.txt` lists titles and descriptions. JSON-LD `NewsArticle` is built from frontmatter. A layout-level card therefore never reaches a feed or JSON-LD unless someone adds it; tests should lock that in.
- **Search.** Pagefind indexes `[data-pagefind-body]` (the `<article>`). Cards must carry `data-pagefind-ignore`.
- **Strict, build-derived CSP.** `scripts/csp-headers.mjs` hashes every inline script and enforces the policy. Allowed script origins today are the site, Google Tag Manager (analytics), Cloudflare Insights and Turnstile; `frame-src` is Turnstile and YouTube; `img-src` allows `https:`. Any ad script means a reviewed CSP change.
- **Analytics already exist.** `BaseLayout.astro` loads Google Analytics (`G-…`) after page load and the privacy page says it sets a cookie. There is no consent banner today. The privacy page also tells readers the site does not use "an advertising tracker". Ads would make that sentence false, so the privacy page changes with any ad phase.
- **Media hosts.** Heroes live on `media.aitamer.news` and `bots.aitamer.news`, uploaded create-only with hashed names, JPEG plus same-name WebP, with local 480px and 720px delivery variants (`src/lib/responsive-hero.ts`). Promo art follows the same procedure.
- **Data host and Workers.** Comments and reactions are read in the browser from `data.aitamer.news` (R2). The contact form posts to a Worker in `workers/contact/`. Pages Functions run only on `/videos/*` (`public/_routes.json`).
- **Builds happen often.** The scheduled publisher (`scheduled-publish.yml`, every ten minutes) triggers `deploy-pages.yml` when a post is due, and `deploy-pages.yml` also rebuilds daily at 22:10 UTC (00:10 or 01:10 in Israel) so time-boxed data such as pin end dates takes effect on quiet days. Promo start and end dates can use the same mechanism.
- **Lanes.** `scripts/check-publisher-paths.mjs` is the required `publisher-paths` check. Grok articles (`grok/*`) and owner-account Cursor publishing (`cursor/*`) go through trusted specimen admission, which accepts articles and listed publishing assets only, not code or new data files. Separate narrow lanes exist for pins (`eic/pins-*`, `src/data/pins.json`), series (`series/*`, `src/data/series.json`), diagrams (`diagrams/<slug>`) and owner-approved images (`images/*`). Promo data would need its own lane or stay maintainer-only (section 3.4).
- **Series and lessons.** `src/data/series.json` holds series rows; posts carry `series` and `series_order`; lessons may carry `lessonKit`. These are the signals for the quieter tutorial treatment.

## 1. Card sizes and variants

### 1.1 Principle: a slot reserves a fixed box per breakpoint

A **slot** is a named place on the page (section 4 defines it fully). Each slot reserves an exact box at each breakpoint before anything loads, with CSS `width`, `height` or `aspect-ratio` set in the stylesheet, not by the filler. Any filler (a house card, a sponsor image, a Google ad) must fit that box. A filler never grows or shrinks the box, so the cards contribute zero Cumulative Layout Shift whatever fills them. The label row (24px) sits inside the reserved height.

The box sizes are chosen so they match standard IAB sizes. That way a house card and a future ad share the same slot without redesign.

### 1.2 Variants

| Variant | Where | Box at ≤720px (phone) | Box at 721–1099px | Box at ≥1100px | IAB sizes that fit | House design |
|---|---|---|---|---|---|---|
| **Inline** (`inline`) | Between body paragraphs | 300×250 ad area, centered; reserved 100%×274px | 336×280 ad area; reserved 100%×304px | Same as 721px, or off when the sidebar slot is used (cap rule, 2.2) | 300×250 Medium Rectangle, 336×280 Large Rectangle (both 6:5) | 6:5 card: art on top (about 60%), one-line title, one-line text, domain |
| **End of article** (`end`) | After the sign-off and series nav, before tags and share links | 100% wide stacked card: 16:9 art, then title, text, domain; reserved via `aspect-ratio` plus 112px | 780×250 wide card: 16:9 art (444×250) left, text right; reserved 100%×274px | Same as 721px | 300×250 or 336×280 centered in the box; 728×90 Leaderboard fits the width but is not used (too short for honest art) | Wide paper-cut art card |
| **Sidebar** (`sidebar`), desktop only | Right rail beside the article, top aligned with the body start, scrolls with the page (not sticky) | not rendered | not rendered | 300×600 reserved, or 300×250 for a lighter page | 300×600 Half Page, 300×250 | Tall 1:2 poster: hero art, T-shirt mockup or series cover |
| **Compact text** (`compact`) | End of article on tutorials and lessons; can also replace `inline` on short posts | 100%×72px | 100%×64px | 100%×64px | 320×50 and 468×60 in spirit only: text only, house and direct sponsors only, never a network ad | One line: label, sentence, domain link. No image |
| **Sticky mobile bottom** (`anchor`) | Rejected by default | not rendered | not rendered | not rendered | 320×50 Mobile Banner would be the size | None |

Not used: 970×250 Billboard and 728×90 Leaderboard (wider or shorter than the 780px column wants), 160×600 Skyscraper (the rail is 300px wide), interstitials, vignettes, anchors, expandables, in-image and in-video formats. Google AdSense "Auto ads" stay off (they add anchors, side rails and vignettes that break hard rule 3).

The sidebar needs a layout change: today the article is one 780px column. At ≥1100px the post page becomes a two-column grid (article 780px, gap, rail 300px). Below 1100px the rail is not in the DOM, so no hidden slot ever requests an ad.

### 1.3 Mobile breakpoints

The plan uses the breakpoints already in `global.css`, so cards change shape exactly when the rest of the page does:

- **≤720px:** one column, the fixed tab bar takes the bottom 58px plus safe area. Inline is 300×250 centered with side margins; end is a stacked card at full width; no sidebar; no anchor.
- **721–1099px:** wider column; inline 336×280; end is the side-by-side wide card.
- **≥1100px:** the optional sidebar appears.

Touch targets are at least 44×44px. Text inside cards uses the site's type scale (no text baked into images except art), so it reflows and zooms.

### 1.4 Images: srcset, WebP, JPEG fallback

House art follows `docs/guides/hero-procedure.md`: JPEG plus same-name WebP, hashed names, create-only upload to `media.aitamer.news/promos/`, public readback before the PR. Each image creative ships at 1× and 2× of its box (for example 336×280 and 672×560 for inline, 300×600 and 600×1200 for the sidebar). Cards use `<picture>` with a WebP `srcset`, a JPEG fallback, explicit `width` and `height`, `loading="lazy"`, `decoding="async"` and no `fetchpriority`. Budgets are in section 7.

T-shirt cards reuse post hero art. A hero is 1600×900 (16:9), which suits the end card directly; the 6:5 inline and 1:2 sidebar crops are prepared as separate files, never cropped by CSS from the hero (so the crop is reviewed art, not an accident).

### 1.5 The sticky mobile bottom card: off, with reasons

Hard rule 3 asks to reconsider it and default to none. The case against is strong on this site:

- Phones already have a fixed 58px tab bar at the bottom. A second fixed strip would cover about a fifth of a small screen with chrome.
- An anchor stays in view all the time, which is the definition of "sticky elements that block content".
- It invites accidental taps next to the tab bar's navigation, which is a dark pattern by effect even if not by intent.
- It needs a dismiss control (an "X") that, on an ad, readers learn to distrust.

Decision proposed: **no anchor variant in any phase.** If Michel ever wants one, it needs a new written exception to hard rule 3.

### 1.6 Dark mode and the house look

The site is dark only. Cards sit on `--night` with a 1px `--line` border, the same as other asides (verdict, sources), with the label in the machine font used by the byline. House art uses the paper-cut collage style (`docs/guides/hero-image-style.txt`). Image creatives must be designed for a dark page: no pure white full-bleed boxes, no bright flashing edges. A third-party ad that renders light (most Google ads do) sits inside the card frame with the label above it, so the page still reads as one design.

## 2. Placement rules

### 2.1 Where a card may go

- **Never in the first screen.** The hero figure (1600×900) and the header already fill the first screen on phones. On top of that, no inline card appears before the fourth top-level paragraph of the body and not before about 250 words of body text, whichever is later.
- **Inline only at clean paragraph breaks.** Allowed only between two top-level elements where the one before is a `<p>` and the one after is a `<p>` or an `<h2>`/`<h3>`. Never directly after a heading.
- **Never inside or next to** code blocks (`<pre>`, code rails, `.code-box`), tables, lists, blockquotes, figures, diagrams, embedded video, the lesson-kit block, the verdict, sources or corrections. "Next to" means the element immediately before or after the slot.
- **Room after it.** At least two paragraphs (or 150 words) of body text must follow an inline card, so it never sits at the bottom of the body as a pseudo end card.
- **Never on** withdrawn posts, the 404 page, search, contract and feed routes, author and listing pages (this plan covers post pages only; listings could come later under the same rules).

### 2.2 How many

| Page type | Inline | End | Sidebar (≥1100px) | Max per page |
|---|---|---|---|---|
| News and analysis, body ≥ 700 words | 1 | 1 | replaces inline at ≥1100px | **2** |
| Short post, body < 700 words | 0 | 1 | 0 | **1** |
| Tutorial or series lesson (`series` set, `lessonKit` set, or `tutorial` tag) | 0 | 1 compact text card | 0 | **1** |
| Withdrawn, opted out, sensitive story | 0 | 0 | 0 | **0** |

At most **one Sponsored card per page**; a second card on the same page is always house. The same campaign never fills two slots on one page.

### 2.3 Quieter treatment for tutorials and series lessons

A reader working through a lesson needs focus. Tutorials get one compact text card at the end, and its first choice is relevant to the lesson itself: the lesson kit download, the next lesson, or the series page. Third-party fillers are off for these posts unless a campaign is explicitly targeted to that series and approved.

### 2.4 Opt-out per post or section

Opt-outs live in the promo data file, not in posts, so no post body or frontmatter changes when promos change:

```json
"exclusions": {
  "posts": ["slug-of-a-sensitive-story"],
  "sections": [],
  "series": [],
  "tags": ["layoffs", "obituary"]
}
```

An optional additive frontmatter field (`promos: { off: true }`) is a possible later convenience for writers. It is not needed for phase 0, and it would change the post contract, so it stays a decision for Michel (section 10).

### 2.5 Inserting cards without editing post bodies

Cards are injected by the post layout at build time. Markdown never contains a card or a placeholder, so changing promos never touches a post.

```mermaid
flowchart LR
  MD[Post Markdown] --> R[Astro render: rendered HTML]
  R --> CB{Code rails?}
  CB -->|yes| D[decorateCodeBoxes]
  CB -->|no| P
  D --> P[placePromoSlots: parse5 walk of top-level body nodes]
  DATA[src/data/promos.json] --> SEL[selectFillers: targeting, dates, weights, caps]
  SEL --> P
  P --> HTML[Body split into segments with aside slots between]
  HTML --> PAGE[posts/slug page]
  SEL --> KEY[promoCacheMark joins cacheKey]
```

Implementation sketch for phase 0:

1. A pure function `placePromoSlots(html, rules)` in `src/lib/promo-placement.ts` parses the rendered body with parse5 (already a dependency, used by the CSP script and the body gate), counts top-level blocks and words, and returns body segments plus the chosen insertion index, or none. It never edits nodes, it only chooses a split point between top-level siblings.
2. `[slug].astro` renders the segments as `<div class="article__body">…</div><aside class="promo-slot">…</aside><div class="article__body article__body--cont">…</div>`. Posts that render `<Content />` move to the rendered-HTML path when a slot applies. MDX posts (which may import components) get end and sidebar cards only, no inline.
3. `selectFillers(post, promos, buildTime)` picks the filler for each slot (section 3.5). The result's identity (`slot:campaign:creative` per slot) becomes `promoCacheMark`, added to the page's `cacheKey`, the same way `pinCacheMark` is today.
4. Unit tests cover the placement rules on fixtures (code rails, tables, short posts, MDX, headings), so a rule cannot regress silently.

## 3. The management system

### 3.1 Data model

```mermaid
erDiagram
  CAMPAIGN ||--o{ CREATIVE : has
  CAMPAIGN }o--|| ADVERTISER : "belongs to"
  CAMPAIGN ||--|| TARGETING : uses
  CREATIVE }o--o{ SLOT_SIZE : "fits"
  SLOT ||--o{ SLOT_SIZE : reserves
  SLOT ||--|| PROVIDER_CHOICE : "filled by"
  ADVERTISER ||--o{ REVIEW : "checked by"
  CREATIVE ||--o{ REVIEW : "checked by"
```

One file, `src/data/promos.json`, validated by a zod schema in `src/content/promo-schema.ts` (the same pattern as `post-schema.ts` and `pins.json`). Every object is `.strict()`, so an unknown key fails the build.

```json
{
  "version": 1,
  "slots": {
    "inline":  { "enabled": true,  "provider": "house" },
    "end":     { "enabled": true,  "provider": "house" },
    "sidebar": { "enabled": false, "provider": "house" },
    "compact": { "enabled": true,  "provider": "house" }
  },
  "advertisers": [
    {
      "id": "aitamer",
      "name": "aitamer.news",
      "kind": "house",
      "domains": ["aitamer.news", "youtube.com", "shop.example"]
    }
  ],
  "campaigns": [
    {
      "id": "tees-hero-art",
      "advertiser": "aitamer",
      "label": "house",
      "title": "Hero art T-shirts",
      "start": "2026-12-01",
      "end": null,
      "weight": 3,
      "priority": 10,
      "slots": ["end", "inline", "sidebar"],
      "targeting": {
        "sections": ["dev", "tools"],
        "tags": [],
        "series": [],
        "posts": [],
        "vibe": true
      },
      "provider": "house",
      "creatives": ["tees-k8s-end", "tees-k8s-inline"]
    }
  ],
  "creatives": [
    {
      "id": "tees-k8s-end",
      "kind": "image-card",
      "size": "end",
      "headline": "The Kubernetes lesson art, on a shirt",
      "text": "Paper-cut cover art from the series, printed on demand.",
      "href": "https://shop.example/k8s-art?utm_source=aitamer&utm_medium=promo&utm_campaign=tees-hero-art&utm_content=end",
      "displayDomain": "shop.example",
      "image": {
        "jpeg": "https://media.aitamer.news/promos/tees-k8s-end-1a2b3c4d.jpg",
        "webp": "https://media.aitamer.news/promos/tees-k8s-end-1a2b3c4d.webp",
        "width": 888, "height": 500,
        "alt": "A paper-cut ship's wheel printed on a dark T-shirt."
      },
      "review": { "by": "michel", "on": "2026-11-30", "landingChecked": true }
    }
  ],
  "fallback": ["rss-follow", "youtube-channel", "series-index"],
  "exclusions": { "posts": [], "sections": [], "series": [], "tags": [] },
  "caps": { "perPage": 2, "sponsoredPerPage": 1 }
}
```

Field notes:

- **Campaign** groups creatives with dates, weight, priority, allowed slots, targeting and a provider choice. `label` is `house` or `sponsored` and decides the visible label; it is never free text.
- **Creative** is one filler for one size: `image-card` (art plus text), `text-card` (compact) or `network` (a provider placeholder with no content of ours). Creatives never contain raw HTML in phase 0 and 1; card markup is ours, written once in components. A later `html-card` kind, if Michel wants one, is restricted to an allowlisted subset (section 7.1).
- **Targeting** matches by `sections` (habitats), `tags`, `series` or explicit `posts`. Empty lists mean "no constraint on that axis". `vibe: true` means the campaign may also run as an on-vibe fallback on posts it does not match.
- **Fallback** is an ordered list of house creatives that fit every post (RSS, YouTube channel, series index, newsletter). It guarantees that a slot is never empty because nothing matched, and that the fallback is always on-vibe (hard rule 5).
- **Exclusions** and **caps** are global and override everything.
- **Advertiser** records the reviewed identity and the domains a creative may link to (section 7.3).

### 3.2 Where it lives: repo file versus Cloudflare storage

| Option | How rotation works | Pros | Cons |
|---|---|---|---|
| **A. JSON file in the repo** (`src/data/promos.json`), chosen at build | Build picks one filler per slot per post | No runtime, zero JS, no new service, reviewed by PR with full history, works with the strict CSP and incremental build, cards are in the HTML (no shift, no flash) | Changes ship at the next build; the same reader sees the same card on a page until the next build; per-page cache key churn when campaigns change |
| **B. Repo file plus a small client picker** | Build writes 2 to 4 eligible fillers into the slot as `<template>`s; a hashed inline script picks one by weight before the slot nears the viewport | Some rotation without a server; still no third party | Adds a small script; must never swap a card that is in view; all candidates' HTML ships in the page |
| **C. KV or R2 manifest, read by a Worker or Pages Function** | Edge picks the filler per request (HTMLRewriter or a JSON endpoint) | Changes without a rebuild, true per-request rotation and exact start/end | New moving part, `/posts/*` would leave pure static serving, cost and failure modes, two sources of truth, CSP and caching rework |
| **D. D1 database with an admin UI** | Worker queries D1 | Rich management, reporting joins | The most code to build and secure; overkill for house promos |

Recommendation: **A for phase 0 and 1, adding B only if rotation is actually needed.** Option C becomes worth it only when direct sponsors need exact start and end times or per-impression pacing. If it comes, the manifest is generated from the same repo file by the deploy (repo stays the source of truth) and published to the existing data host (`data.aitamer.news`), the same pattern comments already use.

### 3.3 Relevance and selection

```mermaid
flowchart TD
  S[Slot on a post] --> X{Excluded post, section, tag, series or withdrawn?}
  X -->|yes| NONE[No card]
  X -->|no| CAP{Cap reached?}
  CAP -->|yes| NONE
  CAP -->|no| E[Eligible campaigns: date window, slot, size]
  E --> T1[Exact post or series match]
  T1 -->|none| T2[Tag match]
  T2 -->|none| T3[Section match]
  T3 -->|none| T4[On-vibe campaigns, vibe true]
  T4 -->|none| FB[House fallback list]
  T1 & T2 & T3 & T4 --> W[Highest priority tier, then weighted pick]
  W --> PR{Provider}
  FB --> PR
  PR --> OUT[Filler rendered in reserved box]
```

The most specific match wins: post, then series, then tag, then section, then on-vibe, then house fallback. Within a tier, priority decides, then weight. The weighted pick at build time is deterministic: a hash of `post id + slot + build date` seeds it, so one build is reproducible and tests are stable, and different posts show different cards.

### 3.4 How Michel or bots edit it

- **CLI.** `npm run promo -- add-campaign|add-creative|end|pause|exclude` writes the file atomically and prints what will show where, like `npm run pin` does today.
- **Validation.** `npm run check:promos` (section 7) runs in `npm test`/`check` and fails the build on any rule breach.
- **Preview.** `npm run promo:preview -- --post <slug>` prints the chosen filler per slot and why (the tier that matched). Every PR also gets a Cloudflare Pages preview deployment (already noindex), where Michel can look at real pages. A `--date` flag previews a future build day.
- **Who may change it.**
  - Phase 0 and 1: Michel's own PRs only (maintainer). `cursor/*` PRs that touch `src/data/promos.json` are code-lane PRs Michel reviews and merges; they do not enter trusted publishing admission because promo data is not a publishing asset under ADR 0055.
  - Optional later: a narrow `promos/<suffix>` lane for a desk bot, modeled on the pins lane (exactly one path, `src/data/promos.json`, modified only, numeric App identity, new ADR). Bots could propose house campaigns but never `label: sponsored` or a `provider` other than `house`; `check-publisher-paths` and `check:promos --lane` enforce that.
  - Sponsored campaigns and any new advertiser always need Michel's exact-head approval, the same idea as the owner image approval workflow (`docs/guides/owner-image-approval.md`).
- Promo changes never ride along with article PRs (`grok/*`, `quill/*`, article `cursor/*`), which keeps admission and promos independent.

### 3.5 Scheduling and rotation

- **Dates are build-time.** A campaign is live in a build when `start ≤ build time < end`. Builds happen on every due post and on the daily 22:10 UTC rebuild, so a start or end takes effect within a day at worst, usually within minutes on publishing days. Bare dates are read in Israel time, like pin end dates.
- **Exact end times (sponsors only).** When a contract needs an exact end, the card carries `data-ends="<ISO time>"` and the slot also carries a house fallback in a `<template>`. A tiny hashed inline script checks the time once at page load and swaps to the fallback before the slot comes near the viewport (it only acts on slots more than one viewport away). No swap ever happens in view.
- **Rotation is never in view** (hard rule 1). A card, once shown, does not change while the reader is on the page. Rotation means "different readers or different builds see different cards", never "the card changes".
- **Frequency** is managed by spread, not by tracking: weights and the per-post seed spread campaigns across posts. No cookie or storage-based frequency capping for house promos.

## 4. Filler-agnostic slots and pluggable providers

### 4.1 The slot abstraction

A slot is the contract; a provider is how the slot gets filled. The slot owns everything readers can see around the filler, so it looks and behaves the same whoever fills it.

| The slot owns | The provider owns |
|---|---|
| Name and position (`inline`, `end`, `sidebar`, `compact`) | The content inside the reserved box |
| Reserved box per breakpoint (section 1.2) | Whether it filled (`filled`, `empty`, `error`) |
| The label row: "From aitamer.news" or "Sponsored" | Its own loading code, if any |
| The `<aside>` wrapper, `aria-label`, `data-pagefind-ignore`, `data-nosnippet` | Nothing outside the box |
| The "Why this card?" disclosure | |
| The house fallback, always present in the HTML | |

```ts
type SlotName = 'inline' | 'end' | 'sidebar' | 'compact';
type ProviderId = 'house' | 'direct-sponsor' | 'google-ad-manager' | 'google-adsense';

interface SlotFill {
  slot: SlotName;
  provider: ProviderId;
  label: 'house' | 'sponsored';      // derived, never free text
  campaign: string;
  creative: string;
  why: string;                        // "This post is in Dev and tagged kubernetes"
  fallback: HouseCreative;            // always rendered or templated
}

interface Provider {
  id: ProviderId;
  // build time: returns static HTML that fits the box, or a placeholder for a runtime provider
  render(fill: SlotFill, box: SlotBox): string;
  // runtime providers only: what must be allowed before this provider may load at all
  requires?: { consent: boolean; cspOrigins: string[]; adsTxt?: string };
}
```

Choice of provider is made in the data file at three levels, most specific first: **campaign** (`provider` on the campaign), **post** (a campaign targeted at one post), and **slot** (the slot default in `slots`). A provider that needs consent or a CSP change cannot be selected until that phase's switches are on; `check:promos` refuses the file otherwise.

### 4.2 The four providers

- **`house`.** Our cards: image cards, text cards, and any card we design in components. Static HTML at build time, zero JS, zero third-party requests. Always available and always the fallback.
- **`direct-sponsor`.** A sponsor we sell directly. Technically identical to `house` (static, first-party, our markup, our hosting of their art on `media.aitamer.news`), with the label "Sponsored", `rel="sponsored nofollow noopener"` and the full review gate. This is the provider that can meet every hard rule by construction, because we hold and validate the creative.
- **`google-ad-manager`.** Google Publisher Tag (GPT) loads at runtime into the reserved box. Used with fixed sizes only (no fluid), `sizeMapping` per breakpoint, lazy loading, and `slotRenderEnded` to detect `isEmpty`.
- **`google-adsense`.** An AdSense fixed-size display unit (`<ins class="adsbygoogle">` with explicit width and height, `data-full-width-responsive="false"`), Auto ads off. AdSense marks unfilled units with `data-ad-status="unfilled"`, which the slot uses to show the house fallback.

### 4.3 Fallback to house, without layout shift and without swapping in view

```mermaid
sequenceDiagram
  participant B as Browser
  participant S as Slot (reserved box)
  participant G as Google provider
  B->>S: Page HTML: box reserved, house card rendered, label set
  Note over S: House card is the default content
  B->>S: Slot is more than one viewport away?
  alt consent present and slot still far from view
    S->>G: Request ad for fixed size
    G-->>S: filled or empty
    alt filled and slot still out of view
      S->>S: Replace house card with ad inside the same box, label becomes Sponsored
    else empty, error, timeout, or slot already in view
      S->>S: Keep house card
    end
  else no consent, or near view, or provider disabled
    S->>S: Keep house card, Google never loads
  end
```

Rules: the box size never changes; the house card is in the HTML from the start, so a failed or blocked ad (ad blockers included) shows a real card, not a hole; a swap happens only while the slot is out of view (an `IntersectionObserver` with a one-viewport margin), so no reader ever sees a card change (hard rule 1); a request that has not returned when the slot is about to enter view is abandoned for that page view.

### 4.4 The honest tension: Google ads and the hard rules

We do not author Google's programmatic creatives. Google's own display ad policies allow animation (with limits on length) and allow user-initiated audio and video in some formats. That means:

| Hard rule | House and direct sponsor | Google Ad Manager, direct line items with our own static image creatives | Google Ad Manager or AdSense with programmatic demand (open auction, AdX, AdSense backfill) |
|---|---|---|---|
| 1. Never animated | Guaranteed (validated) | Guaranteed for those line items (we upload and validate the image) | **Cannot be guaranteed** |
| 2. No sound | Guaranteed | Guaranteed for those line items | **Cannot be guaranteed** by settings alone; mitigated by browser permissions (below) |
| 3. Not annoying, no shift | Guaranteed | Guaranteed with fixed sizes, no anchors or interstitials | Mostly controllable (fixed sizes, formats off), creatives can still be loud in style |
| 4. Labeled, fast | Guaranteed | Label ours; GPT adds roughly a hundred KB or more of script and third-party requests | Label ours; heavy and slow |
| 5. Relevant | Guaranteed by targeting | Guaranteed by our targeting | Partly: category blocks and contextual signals, no guarantee |
| Readers feel safe, no trackers by default | Guaranteed | Third-party script and cookies unless limited ads | Third-party cookies, consent banner required in EEA/UK/CH |

Google settings that help (verify each in the live account at setup; the names move):

- **AdSense:** turn Auto ads off entirely (no anchors, vignettes, side rails); use fixed-size manual units only; Brand safety blocking controls for **advertiser URLs**, **general categories** and **sensitive categories**; the **Ad review center** to review and block individual creatives after they run; privacy and messaging settings for EEA/UK consent and for non-personalized or limited ads. AdSense does not offer a reliable switch to exclude animated or rich-media creatives on a display unit today, so it cannot enforce hard rule 1.
- **Google Ad Manager:** everything above in **Protections** (advertiser, category and sensitive category blocks), plus full control of direct-sold **line items** where we upload the creative (image creatives only, which we pass through our validator first), creative **size** control per slot, per-slot targeting with key-values (`section`, `tags`, `series`), and for programmatic demand the Ad Exchange controls the account exposes (for example blocking by creative attributes or ad technologies, where available). Even with these, an open-auction HTML5 creative can animate within Google's policy, so hard rule 1 is still not guaranteed for programmatic demand.
- **Browser-level defence (ours, not Google's).** A `Permissions-Policy` that disallows `autoplay` for cross-origin frames blocks autoplaying media in ad iframes, and the CSP limits which origins may run. The YouTube embed's current delegation has to be kept intact, so this needs a careful test. It reduces the risk of sound; it does not prevent animation.

Recommendation:

1. **Direct-sold first.** Sell sponsorships ourselves through the `direct-sponsor` provider: static, first-party, validated, labeled, no consent banner needed. It meets every rule.
2. **AdSense: not used.** Its controls cannot enforce "never animated", which by hard rule 5 means it is not used. If Michel ever wants it, it needs a written exception to hard rule 1.
3. **Google Ad Manager only when direct volume justifies a trafficking tool,** and then only with **direct line items carrying our validated static image creatives**, programmatic backfill **off**. In that mode the house fallback fills every unsold slot. Turning programmatic backfill on is a separate decision that knowingly breaks hard rule 1; if ever taken, it comes with Ad review center monitoring and a kill switch (`provider: house` in one line of `promos.json`, live at the next build).

### 4.5 Ads later without rework

What phase 0 builds that later phases reuse unchanged: the slot boxes, the label row, the `<aside>` wrapper, the disclosure, the placement rules, the data file and its schema (providers already in the enum), the validator, and the measurement beacon. What a later phase adds: the provider's runtime code, CSP origins, consent gating, `ads.txt`, privacy page text and the sponsor review records. No post and no placement code changes.

Every non-house link carries `rel="sponsored nofollow noopener"` and `target="_blank"` (the existing external-link script already adds `noopener noreferrer`). House links to our own properties (YouTube, shop, RSS) are not "sponsored" but carry UTM tags (section 6.4).

## 5. Privacy, consent, cookies and ads.txt

### 5.1 Where Michel and readers are

Michel is in Israel and readers are global. The relevant regimes for this plan are the EU GDPR and ePrivacy rules for EEA readers, the UK GDPR and PECR, Swiss law, US state privacy laws (for example California), and Israel's Privacy Protection Law, which was substantially amended in 2025. This plan is not legal advice; Michel should confirm the final setup with counsel before any third-party ad phase.

### 5.2 House and direct-sponsor phases: no banner needed for the cards

House and direct-sponsor cards set no cookies, use no local storage, load nothing from third parties, and the counters in section 6.4 store no identifiers. The cards themselves therefore add no consent requirement. The privacy page gains a short "Promotions and sponsors" paragraph describing exactly that.

Separate existing issue for Michel: Google Analytics already loads on every page and sets a cookie, with no consent banner. In the EEA and UK that usually needs consent. That is outside this plan's scope but becomes unavoidable the moment Google ads arrive, because both would sit behind the same consent decision.

### 5.3 What Google requires before serving ads

- **EEA, UK and Switzerland:** Google's EU user consent policy requires publishers using AdSense or Ad Manager to use a **Google-certified consent management platform (CMP) integrated with the IAB Transparency and Consent Framework (TCF v2.2)** for traffic from those regions. Google's own "Privacy & messaging" CMP is one certified option.
- **Without consent** in those regions, Google serves non-personalized ads only when the reader consents to storage, or "limited ads" without cookies, or no ad at all, depending on the TCF signals.
- **US states:** Google's restricted data processing settings, or a GPP-based message, for state privacy laws.
- **ads.txt:** a `public/ads.txt` file listing the authorized seller line (`google.com, pub-…, DIRECT, f08c47fec0942fa0`), and later direct sellers. Without it, much programmatic demand will not buy, and spoofing is easier. It is a plain text file at the site root and must be served exactly at `https://aitamer.news/ads.txt`.

### 5.4 Safe default when consent is missing

```mermaid
flowchart TD
  A[Slot chooses a Google provider] --> B{Consent signal present and allows ads?}
  B -->|no or unknown| H[House card. Google script never loads]
  B -->|yes, personalized not allowed| H2[House card by default; non-personalized only if Michel opts in]
  B -->|yes| G[Load provider for this slot, fixed size, swap only out of view]
```

Default: **no consent means a house card, and the Google script is never loaded.** That keeps the page fast and tracker-free for anyone who did not say yes, and it avoids relying on Google's limited-ads behavior. A consent banner itself is a kind of overlay, which pushes against hard rule 3, so the CMP must be configured as a non-blocking bottom notice with equal-weight "Accept" and "Reject" buttons (no pre-ticked boxes, no "reject" hidden in a second layer), and it appears only when a page actually has a slot that could use Google. That tradeoff is one of Michel's decisions (section 10).

## 6. Labels, accessibility, user friendliness and measurement

### 6.1 Card anatomy

```html
<aside class="promo-slot promo-slot--end" aria-label="From aitamer.news"
       data-pagefind-ignore data-nosnippet data-slot="end">
  <p class="promo-slot__label">From aitamer.news</p>
  <a class="promo-card" href="https://shop.example/…?utm_source=aitamer&…">
    <picture>…</picture>
    <span class="promo-card__title">The Kubernetes lesson art, on a shirt</span>
    <span class="promo-card__text">Paper-cut cover art from the series, printed on demand.</span>
    <span class="promo-card__domain">shop.example</span>
  </a>
  <details class="promo-slot__why">
    <summary>Why this card?</summary>
    <p>This post is in Dev and part of Kubernetes from Zero. House promotions are chosen
       by topic, not by who you are. <a href="/about/#promotions">How promotions work</a>.</p>
  </details>
</aside>
```

- **Label** is the first thing in the card, in text, not an image: "From aitamer.news" or "Sponsored". The `aria-label` repeats it, so screen-reader landmark lists say "From aitamer.news, complementary".
- **Destination domain** is printed on every card and must equal the link's registrable domain (validated).
- **One link per card.** The whole card is a single link, so it is one tab stop. No secondary buttons. The CTA is never styled like the site's `.button` classes, share buttons, tabs or comment controls, and never says "Download", "Play", "Install", "Close" or uses an "X" or arrow glyph that imitates navigation.
- **"Why this card?"** is a native `<details>` element: no script, no animation, keyboard accessible. It says which targeting matched (built from the selection tier in 3.3) and links to a short public policy section on the About page.
- **Easy to skip.** A card is one tab stop plus the disclosure, and sits in its own landmark, so screen-reader and keyboard users pass it in one step. No focus traps, nothing grabs focus.
- **Accessibility checks.** Text contrast at least 4.5:1 on the night background; image `alt` describes the art, not the pitch; no information only in the image; targets at least 44×44px; the card works with images off and at 200% zoom; `prefers-reduced-motion` is irrelevant because nothing moves, and no transition is allowed even on hover.

### 6.2 Machine-readable impact

- Cards are `<aside>` elements outside `.article__body` segments, never inside a paragraph.
- `data-pagefind-ignore` keeps them out of site search; `data-nosnippet` keeps them out of Google snippets.
- Not in RSS, JSON Feed, `llms.txt`, JSON-LD or the narration audio, because those are built from frontmatter and source, not from the page. A test in `src/lib/feeds.test.ts` and `json-ld.test.ts` locks this in, and a dist check asserts no promo creative text appears in `dist/rss.xml`, `dist/feed.json` or any JSON-LD block.
- `wordCount` in JSON-LD uses the Markdown body, so cards do not change it.
- Reader-mode and LLM extractors: the `<aside>` element and a class name that common extractors treat as non-content (for example `promo` plus `sponsor` for sponsored cards) keep cards out of extracted article text. A test runs Mozilla Readability over a built page and asserts the card text is absent.

### 6.3 Performance budgets

| Budget | House and direct-sponsor | Google provider (if ever enabled) |
|---|---|---|
| Card JavaScript | 0 bytes in phase 0; under 1.5 KB for the optional picker and beacon | Provider script loaded only after consent and only when a slot is near; not counted in our budget but measured and reported |
| Image weight per card | WebP ≤ 45 KB at 1×, ≤ 110 KB at 2× | n/a |
| Total promo bytes per page | ≤ 160 KB | Measured; alarm above 400 KB |
| CLS from cards | 0.00 | 0.00 (fixed boxes) |
| LCP impact | none: cards are below the first screen and lazy | none expected; verified |
| INP impact | none: no handlers in phase 0 | measured |
| Requests to third parties | 0 | only after consent |

`scripts/check-promos.mjs --dist` checks sizes of referenced images and that each card has explicit dimensions; Lighthouse runs on three fixture posts in the browser test harness (`src/lib/browser-cdp-harness.ts`) to measure CLS with and without cards.

### 6.4 Measurement without third-party trackers

- **UTM tags** on every house link to our other properties: `utm_source=aitamer&utm_medium=promo&utm_campaign=<campaign>&utm_content=<slot>`. The lesson-kit PDFs already use the same convention (`scripts/lessonkit/utm.mjs`). This is free and works for the shop and newsletter tools.
- **Cloudflare Web Analytics** (already allowed by the CSP) gives page views per post, which is the denominator for rates. It does not count card events.
- **A tiny first-party counter Worker** (`workers/promo-counter/`, modeled on `workers/contact/`), writing to Workers Analytics Engine:
  - **Impression:** the card was at least 50% in view for one second (`IntersectionObserver`), sent once per card per page view with `navigator.sendBeacon`.
  - **Click:** a `sendBeacon` on click. The link's `href` stays the real destination, so hovering shows the true domain (a redirect URL would hide it, which is unsafe by the guiding principle).
  - **Payload:** `{ slot, campaign, creative, post, provider }` only. No cookie, no storage, no IP or user agent stored, no fingerprinting. Counts are aggregates.
  - The CSP gains the counter's origin in `connect-src`. The privacy page describes it.
- **Not used for house promos:** Google Analytics events, pixels, or any third-party tag. Sponsors get aggregate reports from the counter, not access to readers.

## 7. Enforcement: validation script and review gate

### 7.1 `scripts/check-promos.mjs`

Runs in `npm test`, in the `check` workflow and in the deploy, against `src/data/promos.json`, every referenced creative file and, with `--dist`, the built site. It fails closed: anything it cannot read or decide is a finding.

**Data rules**

- Schema valid (zod, strict). Ids unique. Every campaign references a known advertiser and creatives; every creative fits a slot size listed for its campaign.
- Dates valid, `start < end`, no campaign without a fallback path. `label` agrees with the advertiser kind (`house` only for the `aitamer` advertiser).
- Provider allowed for the current phase switches (a Google provider requires consent, CSP and `ads.txt` switches on; AdSense requires an explicit `allowAnimatedRisk` exception flag that Michel alone sets).
- Caps within the hard limits (`perPage ≤ 2`, `sponsoredPerPage ≤ 1`); no `anchor`, `interstitial`, `vignette`, `expandable` or `popup` slot can be declared.
- Sponsored campaigns have a complete `review` record (7.3) for the exact creative file hashes and landing URLs.

**Never animated (hard rule 1)**

- Image formats: JPEG, PNG and WebP only. GIF is rejected outright (even single-frame), as are APNG (PNG with an `acTL` chunk), animated WebP (`VP8X` animation flag or `ANIM`/`ANMF` chunks), AVIF image sequences, and any multi-frame file.
- SVG creatives: rejected if they contain `<animate>`, `<animateMotion>`, `<animateTransform>`, `<set>`, `<script>`, `<foreignObject>`, event attributes, external references, or `<style>` with `animation`, `transition` or `@keyframes`. The existing diagram SVG checker's parser is reused.
- Card CSS: a stylelint-style rule in the check rejects `animation`, `transition`, `@keyframes`, `marquee` and `text-decoration: blink` in any `promo` selector in `global.css`.

**No sound and no media (hard rule 2)**

- Any creative or `html-card` containing `<audio>`, `<video>`, `<source>` of audio or video type, `<object>`, `<embed>`, `<iframe>`, `<canvas>`, `<track>`, `<bgsound>`, or any `autoplay`, `muted`, `loop` or media-related attribute is rejected.
- Any file with an audio or video MIME type or extension (`.mp3`, `.wav`, `.ogg`, `.m4a`, `.mp4`, `.webm`, `.mov`) referenced by a creative is rejected.
- No JavaScript in creatives at all (no `<script>`, no `on*` attributes, no `javascript:` URLs), which also rules out hover sounds.

**Not annoying, user friendly, safe (rules 3 and 4, guiding principle)**

- Copy lint on `headline` and `text`: length limits (headline ≤ 60 characters, text ≤ 120); the site's reader-text rules (`scripts/check-reader-text.mjs`: no em-dashes, no hype words, no "not X, but Y" framing); a banned-phrase list for urgency and clickbait ("act now", "hurry", "last chance", "only today", "limited time", "you won't believe", countdowns, "!!" and all-caps words beyond acronyms); a banned list for fake UI words ("Download", "Install", "Play", "Close", "Continue", "Next", "Update now", "Your device").
- `href` is `https:` only, not a URL shortener, not an IP address, its registrable domain is in the advertiser's reviewed `domains`, and `displayDomain` equals that registrable domain.
- Image `alt` present and non-empty; `alt` does not repeat the headline word for word.
- Image dimensions exactly the slot's 1× and 2× sizes; byte budgets from 6.3.

**Relevance (rule 5)**

- Every campaign has at least one targeting axis or `vibe: true` and a house advertiser; sponsored campaigns must have at least one non-empty targeting axis (no run-of-site sponsors), and their `category` must be on the allowed list (7.2).
- Every targeted section, tag or series exists (sections from `habitats.ts`, series from `series.json`, tags from the posts).

**Built-site rules (`--dist`)**

- Per page: count of `.promo-slot` ≤ cap, at most one "Sponsored".
- No slot inside or adjacent to `pre`, `table`, `ul`, `ol`, `blockquote`, `figure`, `.code-box`, `.lesson-kit`, `.verdict`, `.sources`; no inline slot before the fourth body paragraph.
- Every slot has the label as its first child, `aria-label`, `data-pagefind-ignore`, `data-nosnippet` and reserved dimensions.
- No promo text in feeds or JSON-LD; no slot on withdrawn posts; no third-party script in a house-only build.

### 7.2 Ad policy (public summary on the About page; full text in the repo)

Allowed: AI tools and models, developer tools and services, cloud and infrastructure, learning resources, books, conferences, open-source projects, hardware relevant to the site's topics, and our own properties.

Banned categories: scams and get-rich-quick offers; crypto tokens, NFTs, trading signals, "AI trading bots" and other speculative financial schemes; gambling and betting; adult and dating; weapons; tobacco, vaping and recreational drugs; payday and predatory lending; political and issue advertising; health claims, supplements and miracle cures; malware-adjacent products (cracks, keygens, "PC cleaners", VPNs or browser extensions with injected ads, download managers, fake security alerts); surveillance and stalkerware; data brokers; essay mills and academic cheating; anything that impersonates a brand, a person or the site.

Banned creative techniques: anything that breaks the hard rules, fake UI, fake system alerts, fake close buttons, misleading claims, unverifiable numbers, before-and-after imagery, countdown timers.

Landing pages must: be HTTPS, load without a forced download, popup, redirect chain or paywall-wall interstitial, match what the card says, show who the advertiser is, and have a privacy policy.

### 7.3 Review gate

```mermaid
flowchart LR
  P[PR changes promos.json or creative files] --> V[check-promos: data, files, copy, links]
  V -->|fail| X[Blocked]
  V -->|pass, house only| M[Michel reviews preview deployment and merges]
  V -->|pass, sponsored or new advertiser| R[Review record required]
  R --> A[Advertiser check: identity, domain age and reputation, category, policy fit]
  A --> L[Landing page check: HTTPS, no downloads or popups, matches claims, Safe Browsing clean]
  L --> O[Owner approval of the exact head SHA, workflow on main]
  O --> M2[Merge; live at next build]
```

- **House:** validator plus Michel's PR review on the Pages preview.
- **Sponsored:** a `review` record per advertiser and per creative: who checked, when, the advertiser's legal name and contact, the category, a Google Safe Browsing lookup result for each landing URL, and the hashes of the creative files approved. The record is re-done when the creative, the landing URL or the advertiser's domain changes. An owner approval workflow (same shape as **Actions → Approve image PR**) binds Michel's approval to the exact PR head SHA; a new commit needs a new approval.
- **Ongoing:** the daily rebuild re-runs the landing-page checks for live sponsored campaigns (HTTPS reachable, no redirect to a different registrable domain). A failure switches that campaign to house fallback in that build and opens an issue.
- **Google providers (if ever enabled):** the Ad review center is checked on a fixed rhythm, every reported or off-rule creative is blocked there, and the advertiser URL is added to the block list. Readers can report a card through the existing contact form (`/about/?topic=promo#contact`).

## 8. Phased rollout

```mermaid
flowchart LR
  P0[Phase 0: house cards, build-time] --> P1[Phase 1: managed rotation and measurement]
  P1 --> P2[Phase 2: direct sponsors]
  P2 --> P3[Phase 3, optional: Google Ad Manager direct line items]
  P3 -.->|separate decision, breaks hard rule 1| P4[Programmatic backfill]
```

| Phase | Scope | Components touched | Effort (technical size) | Main risks |
|---|---|---|---|---|
| **0. House cards, build-time** | `end` and `compact` slots, then `inline`; house provider only; data file, schema, validator, placement function, cards, About policy section, privacy paragraph | `src/data/promos.json`, `src/content/promo-schema.ts`, `src/lib/promo-placement.ts`, `src/lib/promo-select.ts`, `src/components/PromoSlot.astro`, `src/pages/posts/[slug].astro` (body segmentation, cacheKey), `global.css`, `scripts/check-promos.mjs`, tests | Medium: one new layout seam in the post page, one pure placement function, one validator, no runtime service | Body segmentation changes how every post renders (code rails, MDX); cache key mistakes leave stale cards; visual fit with the dark design |
| **1. Managed rotation and measurement** | `sidebar` slot and two-column layout at ≥1100px; CLI (`npm run promo`), preview command; optional client picker; counter Worker and beacon; reports | `workers/promo-counter/`, CSP `connect-src`, deploy workflow for the Worker, layout grid | Medium: a new Worker like the contact Worker, a small hashed inline script, a layout change at one breakpoint | CSP regressions; the sidebar grid affecting other article elements; counting accuracy |
| **2. Direct sponsors** | `direct-sponsor` provider, Sponsored label, review records, owner approval workflow, landing checks in the daily build, ad policy page, rate card (outside the repo) | `check-promos` sponsor rules, a new approval workflow, `scripts/check-promos.mjs --landing` | Medium: mostly process and validation; rendering is the same as house | Review workload; a landing page changing after approval (mitigated by daily checks); legal terms with sponsors |
| **3. Google Ad Manager, direct line items only** | GPT provider behind consent, certified CMP, `ads.txt`, CSP origins, Permissions-Policy hardening, privacy page rewrite | `BaseLayout.astro` (CMP), `csp-headers.mjs`, `public/ads.txt`, `public/_headers`, provider runtime | Large: consent and CSP are cross-cutting; the CMP is a new third-party dependency on every page | Consent banner versus hard rule 3; CSP loosening; page weight; Google policy compliance; GA consent gap must be fixed at the same time |
| **4. Programmatic backfill** | Only by explicit decision that accepts breaking hard rule 1 | Ad Manager settings, monitoring | Small in code, large in ongoing review | Animated or off-vibe creatives, slower pages, reader trust |

Recommended order inside phase 0: ship `end` first on a handful of posts, then `compact` for lessons, then `inline` once the placement tests are green on every existing post (`check-promos --dist` over the full build).

## 9. Risks

- **Rendering risk.** Splitting the body touches every post. Mitigation: placement as a pure, tested function; the rendered-body gate and `check:bodies:build` still run on the body segments; a feature flag in `promos.json` (`slots.inline.enabled`) turns inline off in one line.
- **Incremental build staleness.** The page `cacheKey` must include `promoCacheMark`; the deploy's Astro cache key should add `src/data/promos.json` or rely on the per-page mark, with a test like `workflow-cache.test.mjs`.
- **Trust risk.** One bad sponsor costs more than a year of revenue. Mitigation: the policy, the review gate, the one-sponsor-per-page cap, and the house fallback kill switch.
- **Google mismatch.** Google programmatic demand cannot meet hard rules 1 and 2 with certainty; the plan keeps it off.
- **Consent banner.** Any Google phase brings a banner, which readers experience as an overlay. Keeping Google off keeps the site banner-free, if the separate GA question is also resolved.
- **Copy drift.** House copy must follow the same reader-text rules as articles; the validator reuses that checker.

## 10. Open questions and decisions for Michel

Top decisions, in the order they block work:

1. **Approve the slot set and caps:** `end`, `compact`, `inline` (phase 0) and `sidebar` (phase 1), at most 2 cards per page, 1 for short posts and lessons, 0 for opted-out or sensitive posts, and **no sticky mobile card ever**.
2. **AdSense: confirm "not used"** because it cannot enforce "never animated". Or write an explicit exception.
3. **Google Ad Manager:** direct line items with our static creatives only, programmatic backfill off. Or defer Google entirely and stay with direct sponsors.
4. **Consent:** when Google ads come, accept a non-blocking consent notice (certified CMP), with "no consent means house card". And decide now whether the existing Google Analytics cookie should move behind consent or be replaced by Cloudflare Web Analytics, which sets no cookie.
5. **Who may edit promos:** maintainer-only, or a narrow `promos/*` bot lane for house campaigns (new ADR).
6. **Opt-out mechanism:** data-file exclusions only (recommended), or also an additive `promos: { off: true }` frontmatter field.
7. **Rotation:** build-time only (recommended for phase 0 and 1), or add the small client picker.
8. **Measurement:** approve the first-party counter Worker and its privacy wording.
9. **Ad policy:** confirm the banned-category list and the allowed-category list, and whether the public policy lives on the About page or its own page.

Open questions:

- Which shop platform hosts the T-shirts, and on which domain? (It becomes a house advertiser domain; its own tracking must be checked against the guiding principle.)
- Is there a newsletter today, and on which service? If not, the newsletter card waits and RSS takes its place.
- Should sponsors ever appear on lessons or series, or are those house-only forever?
- Which tags count as "sensitive story" defaults (for example layoffs, security incidents with victims, deaths)?
- Does Michel want listing pages (home, sections, topics) to get cards later under the same rules, or post pages only?
- For direct sponsors: flat weekly sponsorship of a section or series, or per-impression pricing? Flat sponsorship fits build-time selection without pacing.
