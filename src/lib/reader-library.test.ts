import { test } from 'node:test';
import assert from 'node:assert/strict';
import { emptyLibrary, HISTORY_LIMIT, validateBackup, visit } from './reader-library.ts';

const story = { slug: 'local-story', title: 'A < B' };
const preferences = { type: { size: 18, spacing: 1.7 }, filter: { author: 'human', rating: 'all', evidence: 'sources' } };
const library = { remember: true, saved: [story], recent: [{ ...story, progress: 42 }] };
const backup = { version: 1, library, preferences };

test('reader backup round trips with and without settings', () => {
  validateBackup(JSON.parse(JSON.stringify(backup)));
  validateBackup({ version: 1, library: emptyLibrary(false), preferences: { type: null, filter: null } });
});

test('reader rejects unknown versions, unsafe paths, extraneous fields and bad settings', () => {
  for (const value of [
    null, [], { ...backup, version: 2 }, { ...backup, extra: true },
    ...['../escape', '//remote', 'a?b', 'a#b', 'javascript:alert(1)', '%2e'].map(slug =>
      ({ ...backup, library: { ...library, saved: [{ ...story, slug }] } })),
    { ...backup, library: { ...library, saved: [story, story] } },
    { ...backup, library: { ...library, remember: false } },
    { ...backup, library: { ...library, recent: [{ ...story, progress: -1 }] } },
    { ...backup, preferences: { ...preferences, type: { size: 100, spacing: 1.6 } } },
    { ...backup, preferences: { ...preferences, filter: { ...preferences.filter, author: 'foo' } } },
  ]) assert.throws(() => validateBackup(value));
});

test('history is bounded and preserves progress on revisit independently of saves', () => {
  const data = emptyLibrary();
  data.saved.push(story);
  visit(data, story);
  data.recent[0].progress = 33;
  visit(data, { ...story, slug: 'other' });
  visit(data, story);
  assert.equal(data.recent.length, 2);
  assert.equal(data.recent[0].progress, 33);
  for (let i = 0; i < HISTORY_LIMIT; i++) visit(data, { ...story, slug: String(i) });
  assert.equal(data.recent.length, HISTORY_LIMIT);
  assert.ok(!data.recent.some(item => item.slug === story.slug));
  assert.deepEqual(data.saved, [story]);
  const paused = emptyLibrary(false);
  visit(paused, story);
  assert.deepEqual(paused.recent, []);
});
