import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validate } from '../src/lib/ad-engine.js';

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

test('article slot excludes withdrawn posts without a reading-time gate', () => {
  const page = readFileSync(new URL('../src/pages/posts/[slug].astro', import.meta.url), 'utf8');
  const slot = page.match(/\{[^\n]*<SponsorSlot page="article"[^\n]*\}/g);
  assert.deepEqual(slot, ['{!withdrawn && <SponsorSlot page="article" habitat={data.section} />}']);
  assert.doesNotMatch(slot[0], /readingMinutes|articleId|sample/);
});

test('sponsor eligibility excludes voices and does not sample articles', () => {
  const source = readFileSync(new URL('../src/components/SponsorSlot.astro', import.meta.url), 'utf8');
  assert.match(source, /const eligible = import\.meta\.env\.PUBLIC_ADS_ENABLED === 'true' && habitat !== 'voices';/);
  assert.match(source, /\{eligible && \(/);
  assert.doesNotMatch(source, /articleId|sample|readingMinutes/);
});
