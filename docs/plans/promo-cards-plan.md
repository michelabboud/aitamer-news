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
