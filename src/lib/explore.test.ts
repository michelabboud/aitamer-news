import { test } from 'node:test';
import assert from 'node:assert/strict';
import { matchesStory, validStory, type ExploreStory } from './explore.ts';

const story: ExploreStory = {
  title: 'Story', href: '/posts/test/', name: 'Writer', kind: 'ai', date: 'Dec 1, 2026',
  rating: null, sources: 2,
};
const all = { author: 'all', rating: 'all', evidence: 'all' };

test('Explore combines writer, rating and evidence without treating links as verification', () => {
  assert.ok(matchesStory(story, all));
  assert.ok(matchesStory(story, { author: 'ai', rating: 'unrated', evidence: 'sources' }));
  assert.ok(!matchesStory(story, { ...all, evidence: 'notes' }));
  assert.ok(matchesStory(story, { ...all, evidence: 'no-notes' }));
  assert.ok(!matchesStory(story, { ...all, author: 'bot' }));
  const rated = { ...story, rating: 5, sources: 0, kind: 'human' } as const;
  assert.ok(matchesStory(rated, { author: 'human', rating: '5', evidence: 'notes' }));
  assert.ok(matchesStory(rated, { ...all, evidence: 'no-sources' }));
  assert.ok(!matchesStory(rated, { ...all, rating: '1' }));
});

test('Explore accepts local articles and rejects malformed entries before rendering links', () => {
  assert.ok(validStory(story));
  assert.ok(validStory({ ...story, href: '/preview/posts/one/' }));
  for (const href of ['//elsewhere/posts/test/', '/\\elsewhere/posts/test/', 'javascript:alert(1)', '/news/']) {
    assert.ok(!validStory({ ...story, href }));
  }
  for (const invalid of [null, {}, { ...story, rating: 6 }, { ...story, sources: -1 }, { ...story, kind: 'unknown' }]) {
    assert.ok(!validStory(invalid));
  }
});
