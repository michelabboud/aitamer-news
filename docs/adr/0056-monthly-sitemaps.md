# 0056. Publish monthly sitemaps by habitat

Proposed 2026-12-21 for the news template.

## Decision

Use Astro’s filtered, serialized routes as the inventory. Every eligible
article belongs to one normalized habitat and its original UTC publication
month. Corrections update the URL date without moving the story. Withdrawn,
scheduled and draft stories follow the same rules as the existing sitemap.
Create files for nonempty months only. Split large files before 50,000 URLs
or 50 MiB are exceeded, adding `-2`, `-3` and so on.

Both `sitemap-index.xml` and `sitemap-dev.xml` link directly to a file such
as `sitemap-dev-2026-12.xml`. No index links to another index. Each habitat
gets an independent index listed in the built `robots.txt`. The global index
also links to the regular author, series and remaining page sitemaps.
Numbered Astro files such as `sitemap-0.xml` remain available for old clients
and provide a comparison inventory. We omit index-level modification dates
because an older article can be withdrawn without changing the latest date.

The separately advertised image sitemap ties article URLs to their original
cover images on media.aitamer.news and bots.aitamer.news. The News sitemap
retains its independent 48-hour window. Neither feed duplicates entries in
the main index.

## Verification and recovery

Run `npm run build`. After route generation, the build runs
`node scripts/check-monthly-sitemaps.mjs` against dist. Use the same
ASTRO_SITE and ASTRO_BASE when checking a prefixed build manually.
The check validates XML, links to rendered pages, eligibility, dates, groups,
covers and discovery through robots.txt. Use a normal revert PR and rebuild
to restore the previous numbered index. No content migration is needed.
