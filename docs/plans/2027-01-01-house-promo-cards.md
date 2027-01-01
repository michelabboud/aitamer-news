# House promo cards, after the sponsor cards

Status: draft for Michel's decision. Nothing here is built, and no `PLAN.md` row marks this approved. Written 2027-01-01 against `main` at a45c4c3. It updates [the promo cards plan](promo-cards-plan.md) of 2026-11-30, which was merged as a plan only.

## Why

The promo plan put the site's own promotions first and paid ones later. Shipping went the other way: labelled advertiser cards went live on 2026-12-22 (0.2.152 to 0.2.161), through a different engine. The site's own things, such as series, lesson kits, feeds and the video channel, still have no card. The older plan describes files that were never made, so building from it as written would give the site two card systems.

## What exists today

- `src/lib/ad-engine.js` and `advertising.js` choose a card in the browser from `public/ads/ads.json`. `SponsorSlot.astro` places it on home, News, habitat lists and articles. Every card says "Advertisement" and names the advertiser. Voices has none.
- None of the promo plan's own parts exist: no `promos.json`, no "From aitamer.news" label, no "Why this card?" note, no relevance by tag or series, no `check:promos`.

## Scope

1. House cards for things readers of a story may want: its series, its lesson kit, the matching habitat feed, the site's other channels.
2. The label "From aitamer.news", never "Advertisement", and a short "Why this card?" line.
3. Choice by series, then tag, then habitat, with a general fallback.
4. One shared limit per page that counts house and advertiser cards together.

**Out of scope:** advertiser cards and their rules, prices or targets, Google ads, a sidebar, and any sticky card.

## Design

- House cards are chosen in the build and are part of the page, so they need no script and cause no layout shift. The data is one reviewed file with a strict schema.
- House and advertiser cards stay separate systems with one rule between them: an article's end slot belongs to one or the other, set per habitat in the site's code.
- The promo plan's hard rules stand: no motion, no sound, no urgency wording, no look-alike buttons, the destination shown in plain text.
- The chosen card joins the page's cache key, so that a changed promotion never leaves a stale card.
- Cards stay out of feeds, search, structured data and `llms.txt`, with a test for each.

## Steps

1. Mark the sections of the promo plan that the December work replaced.
2. Schema, data file and `check:promos`.
3. End-of-article card on lessons only, where the next useful thing is clearest.
4. Other articles, then lists.

## Done when

- No page shows more cards than the shared limit, tested over the whole built site.
- Every lesson's card points to its own series or kit.
- Turning house cards off gives exactly today's pages.

## Decisions for Michel

1. **The end-of-article slot:** house card on lessons and advertiser card elsewhere (recommended), or the reverse?
2. **Shared limit:** the promo plan said two cards per page at most. Keep two for articles?
3. **First promotions:** series and lesson kits only (recommended), or the video channel too?
4. **Counting:** use the same small counter as Recommended reads, or none?
