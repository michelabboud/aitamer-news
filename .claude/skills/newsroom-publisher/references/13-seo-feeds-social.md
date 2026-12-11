# 13. SEO, machine-readable output, feeds and social sharing

> Reference implementation: aitamer.news. Paths, hosts, identities, ids and ADR numbers in this chapter are that site's. On another site, take each value from its `sites/<site>.md` and treat the rule, not the name, as the standard.

## What the build generates (do not hand-write any of it)

| Output | Source |
|---|---|
| `NewsArticle` JSON-LD (inLanguage, wordCount, publisher Organization, `sameAs` for humans only), BreadcrumbList, `VideoObject` (YouTube or self-hosted), `AudioObject` (narration) | `src/lib/structured-data.ts`, `src/lib/json-ld.ts`, components |
| WebSite + Organization (home), AboutPage | same |
| Open Graph / Twitter cards | `src/layouts/BaseLayout.astro`, `src/lib/site-meta.ts`; image = the JPEG hero |
| RSS `/rss.xml`, per-section `/rss/<section>.xml`, JSON Feed `/feed.json`, `/latest.json`, `/llms.txt` | `src/pages/*.ts`, `src/lib/feeds.ts`, `src/lib/rss-feed.ts` |
| Sitemap (`@astrojs/sitemap`) and Google News sitemap `/news-sitemap.xml` | `astro.config.mjs`, `scripts/sitemap-data.mjs`, `src/lib/news-sitemap.ts` |
| Topic pages `/topics/<slug>/` (tags with ≥ 5 stories; summaries in `src/data/topics.json`) | ADR 0046 |
| Contracts `/contract/post.schema.json`, `comments`, `comments-index`, `reactions` (+ frozen `/contract/v1/`) | `src/pages/contract/` |
| `/.well-known/security.txt`, CSP in `dist/_headers` | build |

One rule for "last changed" across page, JSON-LD, feeds and sitemap: `src/lib/article-dates.ts` (`updatedDate` when present). Withdrawn posts get `noindex` and leave feeds/sitemaps/search.

## SEO desk checklist (per post)

- Title states the news, < 120 chars, no clickbait, primary entity first.
- Description: aim for 160–220 characters (preflight refuses 260 or more; the schema maximum is 400). Plain sentences, no em dash.
- Tags: lowercase, 3–8, reuse existing tags (`rg -h "^  - " src/content/posts | sort | uniq -c | sort -rn | head -50`) so topic pages form.
- `heroAlt` present and true. `section`/`subsection` correct.
- Internal links to 2–3 related live posts; `src/data/related.json` is generated at build (do not edit).
- Sources deep-linked, mirrored in `sources`.

## Social sharing and X

- **Never auto-post.** X content is a draft or an **intent link** the owner chooses to post:
  `https://x.com/intent/post?text=<urlencoded text>&url=<urlencoded post url>`
- Only after the live page answers 200 (crawlers cache 404 previews for days).
- One or two plain sentences, attribute vendor figures, no hype, no hashtags spam, the post URL. Say "Nothing was posted" when reporting.
- Share links (`src/components/ShareLinks.astro`) are on every page already.
