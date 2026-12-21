import test from 'node:test';
import assert from 'node:assert/strict';
import { monthlyMaps } from './monthly-sitemaps.mjs';
import { sitemapEntry } from './sitemap-data.mjs';

const root = 'https://example.org/news/';
const item = path => ({ url: root + path });
const post = (section, date) => sitemapEntry('story', {
  pubDate: date, section, updatedDate: '2026-12-20',
  heroImage: 'https://media.aitamer.news/heroes/story.jpg',
}, new Date('2026-12-21'));
const rows = [item('posts/story/'), item('authors/mai/'), item('series/a/'), item('topics/a&b/')];
const data = new Map([['story', post('databases', '2026-11-30T23:30:00-02:00')]]);

test('flat global and habitat indexes share monthly leaves, using UTC and canonical aliases', () => {
  const { files, robots } = monthlyMaps(rows, data, root);
  const devops = files.get('sitemap-devops.xml');
  const global = files.get('sitemap-index.xml');
  for (const index of [devops, global]) {
    assert.match(index, /https:\/\/example.org\/news\/sitemap-devops-2026-12.xml/);
    assert.doesNotMatch(index, /sitemap-devops\.xml|sitemap-index\.xml/);
  }
  assert.match(files.get('sitemap-pages.xml'), /topics\/a&amp;b\//);
  assert.match(files.get('sitemap-authors.xml'), /authors\/mai/);
  assert.match(files.get('sitemap-series.xml'), /series\/a/);
  assert.match(files.get('sitemap-images.xml'), /<image:loc>https:..media.aitamer.news\/heroes\/story.jpg/);
  assert.ok(robots.includes('sitemap-devops.xml'));
  assert.ok(!robots.includes('sitemap-tools.xml'));
  assert.ok(!files.has('news-sitemap.xml'));
});

test('updates preserve the original month and split oversized leaves without nesting', () => {
  const stories = new Map(['a','b','c'].map(s => [s, post('dev', '2026-10-10')]));
  const entries = [...stories.keys()].map(s => ({...item('posts/' + s + '/'), lastmod: '2026-12-20T00:00:00.000Z'}));
  const {files} = monthlyMaps(entries, stories, root, 2);
  assert.match(files.get('sitemap-dev.xml'), /sitemap-dev-2026-10-2.xml/);
  assert.match(files.get('sitemap-dev-2026-10.xml'), /2026-12-20/);
  assert.equal(files.get('sitemap-dev-2026-10-2.xml').match(/<url>/g).length, 1);
  assert.deepEqual(files, monthlyMaps(entries.reverse(), stories, root, 2).files);
});

test('unexpected post metadata and duplicate canonical URLs stop generation', () => {
  assert.throws(() => monthlyMaps(rows, new Map(), root), /post/);
  assert.throws(() => monthlyMaps([...rows, rows[0]], data, root), /duplicate/);
});

test('image references accept matching bot WebP and exclude mismatched covers', () => {
  const heroImage = 'https://bots.aitamer.news/heroes/story-abcdef12.webp';
  const meta = { ...post('creative', '2026-09-02'), heroImage };
  const { files } = monthlyMaps([item('posts/story/'), item('posts/other/')],
    new Map([['story', meta], ['other', meta]]), root);
  assert.ok(files.get('sitemap-images.xml').includes(heroImage));
  assert.ok(!files.get('sitemap-images.xml').includes('/posts/other/'));
  assert.ok(files.has('sitemap-tools-2026-09.xml'));
});

test('leaf splitting accounts for encoded byte length and never emits a blank first file', () => {
  const pages = [item('a'.repeat(80)), item('b'.repeat(80))];
  const { files } = monthlyMaps(pages, new Map(), root, 50_000, 300);
  assert.ok(files.has('sitemap-pages-2.xml'));
  assert.ok(Buffer.byteLength(files.get('sitemap-pages.xml')) <= 300);
  assert.throws(() => monthlyMaps(pages, new Map(), root, 50_000, 20), /oversize/);
});
