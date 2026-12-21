import { readFileSync, writeFileSync } from 'node:fs';
import { HABITATS } from '../src/lib/habitats.ts';
import { isOwnHeroUrl } from '../src/lib/media.ts';
import { postSlugOf } from './sitemap-data.mjs';

const MAX_ENTRIES = 50_000;
const MAX_BYTES = 50 * 1024 * 1024;
const xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
const xmlns = 'xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"';
const imageNS = ' xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"';
const escape = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const compare = (a, b) => a.url < b.url ? -1 : a.url > b.url ? 1 : 0;

function row(tag, { url, lastmod, image }) {
  const date = lastmod ? '<lastmod>' + new Date(lastmod).toISOString() + '</lastmod>' : '';
  const media = image ? '<image:image><image:loc>' + escape(image) + '</image:loc></image:image>' : '';
  return '<' + tag + '><loc>' + escape(url) + '</loc>' + date + media + '</' + tag + '>\n';
}

// Share the same leaves between the global index and each habitat index.
// The separate image feed repeats article URLs only to associate them with their covers.
export function monthlyMaps(items, posts, root, limit = MAX_ENTRIES, maxBytes = MAX_BYTES) {
  const files = new Map();
  const robots = ['sitemap-index.xml', 'news-sitemap.xml'];
  const seen = new Set();
  const groups = new Map();
  const images = [];
  const global = [];
  const indexes = new Map();
  for (const item of [...items].sort(compare)) {
    if (!item.url.startsWith(root)) throw Error('sitemap URL outside site: ' + item.url);
    if (seen.has(item.url)) throw Error('duplicate sitemap URL: ' + item.url);
    seen.add(item.url);
    const slug = postSlugOf(item.url);
    const path = item.url.slice(root.length);
    let group = /^(authors|series)(?:\/|$)/.exec(path)?.[1] ?? 'pages';
    if (slug) {
      const post = posts.get(slug);
      if (!post?.listed || !HABITATS.includes(post.section) || !post.month) {
        throw Error('missing or unlisted sitemap post: ' + slug);
      }
      group = post.section + '-' + post.month;
      if (isOwnHeroUrl(slug, post.heroImage)) images.push({ ...item, image: post.heroImage });
    }
    if (!groups.has(group)) groups.set(group, []);
    groups.get(group).push(item);
  }

  function leaves(group, entries, image = false) {
    const start = xml + '<urlset ' + xmlns + (image ? imageNS : '') + '>\n';
    const end = '</urlset>\n';
    const names = [];
    let rows = [], bytes = 0;
    function flush() {
      const name = 'sitemap-' + group + (names.length ? '-' + (names.length + 1) : '') + '.xml';
      files.set(name, start + rows.join('') + end);
      // A withdrawal can change the file without changing the newest article.
      // Keep lastmod on individual URLs only.
      names.push({ url: root + name });
      rows = [];
      bytes = 0;
    }
    const budget = maxBytes - Buffer.byteLength(start + end);
    for (const entry of entries) {
      const line = row('url', entry);
      const length = Buffer.byteLength(line);
      if (length > budget) throw Error('oversize sitemap URL');
      if (rows.length >= limit || bytes + length > budget) flush();
      rows.push(line);
      bytes += length;
    }
    if (rows.length) flush();
    return names;
  }

  function index(name, entries) {
    const content = xml + '<sitemapindex ' + xmlns + '>\n' +
      entries.sort(compare).map(entry => row('sitemap', entry)).join('') + '</sitemapindex>\n';
    if (!entries.length || entries.length > MAX_ENTRIES || Buffer.byteLength(content) > MAX_BYTES) {
      throw Error('invalid sitemap index size: ' + name);
    }
    files.set(name, content);
  }

  for (const [group, entries] of groups) {
    const refs = leaves(group, entries);
    global.push(...refs);
    const section = group.split('-')[0];
    if (HABITATS.includes(section)) {
      if (!indexes.has(section)) indexes.set(section, []);
      indexes.get(section).push(...refs);
    } else {
      for (const ref of refs) robots.push(ref.url.slice(root.length));
    }
  }
  for (const [section, refs] of indexes) {
    const name = 'sitemap-' + section + '.xml';
    index(name, refs);
    robots.push(name);
  }
  for (const ref of leaves('images', images, true)) robots.push(ref.url.slice(root.length));
  index('sitemap-index.xml', global);
  return { files, robots: robots.sort() };
}

export function publishMonthlyMaps(dir, items, posts, root) {
  const { files, robots } = monthlyMaps(items, posts, root);
  const robotsFile = new URL('robots.txt', dir);
  const policy = readFileSync(robotsFile, 'utf8').replace(/^Sitemap:.*$/gim, '').trimEnd();
  for (const [name, content] of files) writeFileSync(new URL(name, dir), content);
  writeFileSync(robotsFile, policy + '\n\n' + robots.map(name => 'Sitemap: ' + root + name).join('\n') + '\n');
}
