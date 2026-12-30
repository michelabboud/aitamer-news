import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validate } from '../src/lib/ad-engine.js';
import { chooseMiddleHeading, feedCardTargets } from '../src/lib/advertising.js';

const manifest = (maxCards) => ({
  schemaVersion: 1,
  revision: 1,
  site: 'aitamer.news',
  enabled: true,
  placements: {
    home: 'story-card', news: 'story-card', section: 'story-card', article: 'article-card',
    firstPosition: 3, everyPosts: 6, maxCards,
  },
  campaigns: [],
});

test('card cap accepts 1 through 12 and rejects values outside the range', () => {
  for (const count of [1, 12]) assert.doesNotThrow(() => validate(manifest(count)));
  for (const count of [0, 13]) assert.throws(() => validate(manifest(count)), /Invalid card spacing or cap/);
});

const feedItem = (id, className) => ({ id, classList: { contains: (name) => name === className } });

test('feed card targets use the configured positions and stop at the cap', () => {
  const stories = Array.from({ length: 75 }, (_, index) => feedItem(index + 1));
  const { placements } = manifest(12);
  assert.deepEqual(feedCardTargets(stories, placements).map(({ id }) => id),
    [3, 9, 15, 21, 27, 33, 39, 45, 51, 57, 63, 69]);
  assert.deepEqual(feedCardTargets(stories, { firstPosition: 4, everyPosts: 8, maxCards: 2 }).map(({ id }) => id), [4, 12]);
  assert.deepEqual(feedCardTargets(stories.slice(0, 2), placements), []);
});

test('feed card targets stay fixed across home batches and out-of-order sponsor inserts', () => {
  const stories = Array.from({ length: 20 }, (_, index) => feedItem(index + 1));
  const list = stories.slice(0, 11);
  const { placements } = manifest(12);
  const [first, second, third] = [stories[2], stories[8], stories[14]];
  assert.deepEqual(feedCardTargets(list, placements), [first, second]);

  list.splice(list.indexOf(second), 0, feedItem('second ad', 'sponsor'));
  list.push(...stories.slice(11));
  assert.deepEqual(feedCardTargets(list, placements), [first, second, third]);
  list.splice(list.indexOf(first), 0, feedItem('first ad', 'sponsor'));
  assert.deepEqual(feedCardTargets(list, placements), [first, second, third]);
});

test('articleMiddle is optional and accepts only the article formats and off', () => {
  const config = manifest(1);
  assert.doesNotThrow(() => validate(config));
  for (const placement of ['off', 'article-end', 'article-card']) {
    config.placements.articleMiddle = placement;
    assert.doesNotThrow(() => validate(config));
  }
  for (const placement of ['banner', 'story-card', '', null, false, undefined]) {
    config.placements.articleMiddle = placement;
    assert.throws(() => validate(config), { message: 'Unknown placement' });
  }
});

test('the post gates only the middle slot on a reading time of at least three minutes', () => {
  const page = readFileSync(new URL('../src/pages/posts/[slug].astro', import.meta.url), 'utf8');
  const slot = page.match(/\{[^\n]*<SponsorSlot page="article"[^\n]*\}/g);
  assert.deepEqual(slot, ['{!withdrawn && <SponsorSlot page="article" habitat={data.section} middle={readingMinutes(post.body) >= 3} />}']);
});

test('sponsor eligibility excludes voices and does not sample articles', () => {
  const source = readFileSync(new URL('../src/components/SponsorSlot.astro', import.meta.url), 'utf8');
  assert.match(source, /const eligible = import\.meta\.env\.PUBLIC_ADS_ENABLED === 'true' && habitat !== 'voices';/);
  assert.match(source, /\{eligible && \(/);
  assert.match(source, /\bmiddle\?: boolean;/);
  assert.match(source, /data-sponsor-middle=\{middle \? '' : undefined\}/);
  assert.doesNotMatch(source, /articleId|sample|readingMinutes/);
});

test('omits the middle slot when there are no headings', () => {
  assert.equal(chooseMiddleHeading([], 100), -1);
});

test('chooses the h2 nearest the middle, even when an h3 is closer', () => {
  assert.equal(chooseMiddleHeading([
    { tag: 'h2', top: 32 }, { tag: 'h3', top: 50 }, { tag: 'h2', top: 58 },
  ], 100), 2);
});

test('chooses the nearest h3 when there is no usable h2', () => {
  const headings = [{ tag: 'h3', top: 36 }, { tag: 'h3', top: 55 }];
  assert.equal(chooseMiddleHeading(headings, 100), 1);
  assert.equal(chooseMiddleHeading([{ tag: 'h2', top: 20 }, ...headings], 100), 2);
});

test('considers only headings in the middle half of the body', () => {
  assert.equal(chooseMiddleHeading([{ tag: 'h2', top: 24 }, { tag: 'h3', top: 76 }], 100), -1);
  assert.equal(chooseMiddleHeading([{ tag: 'h2', top: 25 }], 100), 0);
  assert.equal(chooseMiddleHeading([{ tag: 'h3', top: 75 }], 100), 0);
});
