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
- A written ad policy lists banned categories (scams, crypto schemes, gambling, adult, malware-adjacent and more, see section 8), and a review gate checks every advertiser and every landing page before a card can ship.

## Non-negotiable hard rules

These are Michel's rules. Every design choice in this plan is checked against them. A provider, creative or feature that cannot meet them is not used.

1. **Never animated.** No motion, autoplay, video, GIFs (static or animated), animated WebP or APNG, animated SVG, CSS animations or transitions, carousels, auto-rotation in view, blinking, parallax or marquee effects.
2. **No sound, ever.** No sound effects, audio, autoplaying sound or hover sounds. No `<audio>`, `<video>`, `<object>`, `<embed>` or other media elements in any card or creative.
3. **Never too much or annoying.** Strict per-post caps. No popups, interstitials, overlays, vignettes, expanding units or sticky elements that block content. No layout shift: every slot has reserved dimensions. The sticky mobile bottom card is **off by default** (section 1.5 gives the reasoning).
4. **User friendly.** Clearly labeled, easy to skip, accessible and fast.
5. **Relevant.** Every ad or teaser relates to the post's topic, or at least fits the site's vibe (AI tools, dev, the paper-cut house art style). The system targets by section, tag or series and falls back to on-vibe house promos. An ad network is used only if its settings can enforce these rules; otherwise it is not used.

## Michel's requirements (30 Nov 2026)

Every requirement sent for this plan, as a checklist. Each item names where the plan covers it.

- [x] "Promotional cards inside aitamer.news posts. At first they carry our own promotions (for example the print-on-demand T-shirt shop using post hero art, our series and lesson kits, the YouTube channel @AITamerNews, newsletter or RSS). Later they carry third-party ads." (sections 3, 5, 9)
- [x] "Several sizes, solid mobile support, and a system to manage them." (sections 1, 3)
- [x] "Readers must feel SAFE and at ease with every card. No dark patterns, no fake buttons or anything that looks like site UI or a download, and no clickbait or urgency copy. Third-party trackers stay off by default. Links go only to reputable destinations, with the destination domain shown. The labels say plainly whether a card is 'From aitamer.news' or 'Sponsored'. Readers can learn why they're seeing a card. There's an ad policy listing banned categories (scams, crypto schemes, gambling, adult, malware-adjacent) and a review gate that checks every advertiser and landing page." (guiding principle, sections 6, 8)
- [x] "Never animated: no motion, autoplay, video, GIFs, carousels, auto-rotation in view, or blinking." (hard rule 1, sections 1, 4, 8)
- [x] "No sound ever. No SFX, audio, autoplay sound or hover sounds in any card or creative. The validation script should reject any creative with audio or media elements." (hard rule 2, section 8)
- [x] "Never too much or annoying: strict per-post caps, no popups, interstitials, overlays, or sticky elements that block content, no layout shift. Reconsider the sticky mobile card; default to none." (hard rule 3, sections 1.5, 2)
- [x] "User friendly: clearly labeled, easy to skip, accessible, and fast." (hard rule 4, section 6)
- [x] "Relevance: every ad or teaser must relate to the post's topic, or at least fit the site's vibe (AI tools, dev, the paper-cut house art style). Relevance targeting by section, tag or series, plus a fallback to on-vibe house promos, and an ad-network policy that can enforce these rules or else isn't used." (hard rule 5, sections 3.3, 4.4)
- [x] "An enforcement section covering a validation script that rejects animated or off-rule creatives and a review gate." (section 8)
- [x] "Every card slot must be filler-agnostic. The same slot (size, placement, label) can be filled with our own content (house promos, any HTML/image/text card we design) OR Google ads (AdSense, or Google Ad Manager/GPT), chosen per slot, campaign or post from the management system. A slot abstraction with pluggable providers (house, google-adsense, google-ad-manager, direct-sponsor), with fallback to house when an ad doesn't fill, and reserved dimensions so there's no layout shift." (section 4)
- [x] "Be honest about the tension with the hard rules: Google ads can be animated, and we don't control their creatives. Which Google settings can enforce our rules, what can't be guaranteed, and a recommendation." (section 4.4)
- [x] "The consent requirements Google imposes (a certified CMP for EEA/UK, ads.txt) and what the safe default is when consent is missing." (section 5)
- [x] Plan coverage: sizes and variants with IAB mapping, mobile breakpoints, srcset/WebP, dark mode (section 1); placement rules and layout-level injection (section 2); management system, storage tradeoffs, editing, scheduling, rotation (section 3); ads later, Core Web Vitals, labels, `rel="sponsored nofollow"`, privacy, consent, ads.txt (sections 4, 5); measurement (section 6.4); accessibility, performance and machine-readable impact (section 6, 7); phased rollout, effort, risks, open questions and decisions (sections 9, 10).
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
| **Inline** (`inline`) | Between body paragraphs | 300×250 ad area, centered; reserved 100%×274px | 336×280 ad area; reserved 100%×304px | Same as 721px, or off when the sidebar slot is used (cap rule, 2.3) | 300×250 Medium Rectangle, 336×280 Large Rectangle (both 6:5) | 6:5 card: art on top (about 60%), one-line title, one-line text, domain |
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
- **Creative** is one filler for one size: `image-card` (art plus text), `text-card` (compact) or `network` (a provider placeholder with no content of ours). Creatives never contain raw HTML in phase 0 and 1; card markup is ours, written once in components. A later `html-card` kind, if Michel wants one, is restricted to an allowlisted subset (section 8).
- **Targeting** matches by `sections` (habitats), `tags`, `series` or explicit `posts`. Empty lists mean "no constraint on that axis". `vibe: true` means the campaign may also run as an on-vibe fallback on posts it does not match.
- **Fallback** is an ordered list of house creatives that fit every post (RSS, YouTube channel, series index, newsletter). It guarantees that a slot is never empty because nothing matched, and that the fallback is always on-vibe (hard rule 5).
- **Exclusions** and **caps** are global and override everything.
- **Advertiser** records the reviewed identity and the domains a creative may link to (section 8).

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
- **Validation.** `npm run check:promos` (section 8) runs in `npm test`/`check` and fails the build on any rule breach.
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
