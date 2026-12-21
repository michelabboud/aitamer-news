/** Read-only check of an Astro build. Run from the site root with the same
 * ASTRO_SITE and ASTRO_BASE as the build. No network requests are made.
 * Usage: node scripts/check-monthly-sitemaps.mjs [dist]
 */
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { XMLParser, XMLValidator } from 'fast-xml-parser';
import { resolves, SITE_DEFAULT } from './check-dist-links.mjs';
import { loadSitemapData, postSlugOf } from './sitemap-data.mjs';
import { isOwnHeroUrl } from '../src/lib/media.ts';

const parser = new XMLParser({
  ignoreAttributes: false,
  parseTagValue: false,
  isArray: (name) => name === 'url' || name === 'sitemap',
});

function xml(dist, name, index = false) {
  const bytes = readFileSync(join(dist, name));
  assert(bytes.length <= 52_428_800, name + ' exceeds 50 MiB');
  const text = bytes.toString('utf8');
  const valid = XMLValidator.validate(text);
  assert(valid === true, name + ': ' + valid.err?.msg);
  const root = parser.parse(text)[index ? 'sitemapindex' : 'urlset'];
  assert.equal(root?.['@_xmlns'], 'http://www.sitemaps.org/schemas/sitemap/0.9', name + ' has the wrong root or namespace');
  if (name.startsWith('sitemap-images')) {
    assert.equal(root['@_xmlns:image'], 'http://www.google.com/schemas/sitemap-image/1.1', 'Missing image namespace');
  }
  const rows = root[index ? 'sitemap' : 'url'] ?? [];
  assert(rows.length || name === 'news-sitemap.xml', 'Empty sitemap ' + name);
  assert(rows.length <= 50_000, name + ' has too many entries');
  const seen = new Set();
  for (const row of rows) {
    assert(typeof row.loc === 'string' && row.loc.length, name + ' has an invalid loc');
    assert(!seen.has(row.loc), name + ' repeats ' + row.loc);
    seen.add(row.loc);
  }
  return rows;
}

export function checkMonthlySitemaps(dist, site = process.env.ASTRO_SITE || SITE_DEFAULT, base = process.env.ASTRO_BASE || '/') {
  const prefix = new URL(base.replace(/\/*$/, '/'), site).href;
  const posts = loadSitemapData();
  const names = readdirSync(dist);
  const legacy = new Map();
  const images = new Map();
  const regular = new Set();
  const sections = new Map();
  const advertised = new Set(['sitemap-index.xml', 'news-sitemap.xml']);
  const readIndex = (name) => xml(dist, name, true).map(({ loc }) => {
    assert(loc.startsWith(prefix) && /^sitemap-[a-z0-9-]+\.xml$/.test(loc.slice(prefix.length)), name + ' links outside the site: ' + loc);
    return loc.slice(prefix.length);
  });

  // The legacy output is the independent inventory of eligible canonical routes.
  for (const name of names.filter((n) => /^sitemap-\d+\.xml$/.test(n))) {
    for (const { loc, lastmod } of xml(dist, name)) {
      assert(!legacy.has(loc), 'Duplicate legacy page ' + loc);
      assert(loc.startsWith(prefix), 'Unexpected site or base in ' + loc);
      const path = '/' + loc.slice(prefix.length);
      assert(resolves(dist, path, new Set()), 'Missing page ' + loc);
      legacy.set(loc, lastmod);
    }
  }
  assert(legacy.size, 'No legacy sitemap entries');

  const leaves = readIndex('sitemap-index.xml');
  for (const name of leaves) {
    const rows = xml(dist, name);
    for (const { loc, lastmod } of rows) {
      assert(legacy.has(loc) && !regular.has(loc), 'Unexpected or duplicate page ' + loc);
      regular.add(loc);
      assert.equal(lastmod, legacy.get(loc), 'Changed lastmod for ' + loc);
      const slug = postSlugOf(loc);
      let group;
      if (slug) {
        const post = posts.get(slug);
        assert(post?.listed, 'Unlisted article ' + loc);
        group = post.section + '-' + post.month;
        const section = 'sitemap-' + post.section + '.xml';
        if (!sections.has(section)) sections.set(section, new Set());
        sections.get(section).add(name);
        if (post.heroImage) images.set(loc, post.heroImage);
      } else {
        group = /^(authors|series)(?:\/|$)/.exec(loc.slice(prefix.length))?.[1] ?? 'pages';
        advertised.add(name);
      }
      const stem = 'sitemap-' + group;
      assert(name.startsWith(stem) && /^(?:-(?:[2-9]|[1-9]\d+))?\.xml$/.test(name.slice(stem.length)), 'Wrong grouping for ' + loc);
    }
  }
  for (const url of legacy.keys()) assert(regular.has(url), 'Missing regular page ' + url);
  // Compare against the built story index as well, so a broken common
  // filter cannot silently drop an article from both sitemap formats.
  for (const { href } of JSON.parse(readFileSync(join(dist, 'explore-index.json'), 'utf8'))) {
    assert(regular.has(new URL(href, prefix).href), 'Missing Explore article ' + href);
  }
  for (const [section, expected] of sections) {
    advertised.add(section);
    assert.deepEqual(new Set(readIndex(section)), expected, section + ' does not cover its exact monthly files');
  }

  const totalImages = images.size;
  for (const name of names.filter((n) => /^sitemap-images(?:-\d+)?\.xml$/.test(n))) {
    advertised.add(name);
    for (const row of xml(dist, name)) {
      const hero = row['image:image']?.['image:loc'];
      assert(images.has(row.loc) && isOwnHeroUrl(postSlugOf(row.loc), hero), 'Unexpected image entry for ' + row.loc);
      assert.equal(hero, images.get(row.loc), 'Incorrect cover for ' + row.loc);
      images.delete(row.loc);
    }
  }
  assert(!images.size, 'Missing sitemap cover for ' + images.keys().next().value);
  const news = xml(dist, 'news-sitemap.xml');
  assert(news.length <= 1000, 'News sitemap exceeds 1,000 entries');
  // canonicalUrlFor in the news endpoint always uses the public origin and
  // strips the deploy base, including for local and GitHub Pages builds.
  for (const { loc } of news) {
    const slug = postSlugOf(loc);
    assert(slug && loc === SITE_DEFAULT + '/posts/' + slug + '/', 'Invalid canonical News URL: ' + loc);
    assert(regular.has(prefix + 'posts/' + slug + '/'), 'News item missing from regular sitemap: ' + loc);
  }
  const robots = readFileSync(join(dist, 'robots.txt'), 'utf8');
  const directives = [...robots.matchAll(/^Sitemap:\s*(\S+)/gim)].map((match) => match[1]);
  assert.deepEqual(directives.sort(), [...advertised].map((name) => prefix + name).sort(), 'Incorrect robots.txt sitemap directives');
  return { pages: regular.size, leaves: leaves.length, sections: sections.size, images: totalImages, news: news.length };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    console.log('check:monthly-sitemaps', checkMonthlySitemaps(resolve(process.argv[2] || 'dist')));
  } catch (error) {
    console.error('check:monthly-sitemaps:', error.message);
    process.exitCode = 1;
  }
}
