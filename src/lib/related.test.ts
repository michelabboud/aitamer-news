import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { buildRelatedLists, parseRelatedFile, relatedCacheMark } from './related.ts';

const catalog = [{ slug: 'k8s-from-zero', title: 'Kubernetes from Zero', description: 'K8s course' }];
const now = new Date('2026-11-30T12:00:00Z');

const posts = [
  {
    id: 'docker-basics',
    section: 'devops',
    subsection: 'containers',
    tags: ['docker', 'containers'],
    pubDate: new Date('2026-11-01'),
    draft: false,
    withdrawn: false,
  },
  {
    id: 'docker-volumes',
    section: 'devops',
    subsection: 'containers',
    tags: ['docker', 'storage'],
    pubDate: new Date('2026-11-02'),
    draft: false,
    withdrawn: false,
  },
  {
    id: 'rust-cli',
    section: 'rust',
    tags: ['rust'],
    pubDate: new Date('2026-11-03'),
    draft: false,
    withdrawn: false,
  },
  {
    id: 'k8s-lesson-1',
    section: 'devops',
    subsection: 'kubernetes',
    tags: ['kubernetes'],
    series: 'k8s-from-zero',
    seriesOrder: 1,
    pubDate: new Date('2026-11-04'),
    draft: false,
    withdrawn: false,
  },
  {
    id: 'k8s-lesson-2',
    section: 'devops',
    subsection: 'kubernetes',
    tags: ['kubernetes', 'pods'],
    series: 'k8s-from-zero',
    seriesOrder: 2,
    pubDate: new Date('2026-11-05'),
    draft: false,
    withdrawn: false,
  },
] as const;

describe('buildRelatedLists', () => {
  test('ranks by shared habitat, subsection and tags', () => {
    const lists = buildRelatedLists({ posts: [...posts], catalog, now });
    const picks = lists['docker-basics'] ?? [];
    assert.ok(picks.some((pick) => pick.slug === 'docker-volumes'));
    assert.ok(!picks.some((pick) => pick.slug === 'docker-basics'));
  });

  test('excludes same-series scored picks and prev/next on series posts', () => {
    const lists = buildRelatedLists({ posts: [...posts], catalog, now });
    const picks = lists['k8s-lesson-2'] ?? [];
    assert.ok(!picks.some((pick) => pick.slug === 'k8s-lesson-1'));
    assert.ok(!picks.some((pick) => pick.slug === 'k8s-lesson-2'));
    assert.ok(picks.every((pick) => pick.slug !== 'k8s-lesson-1'));
  });

  test('applies pin, add and remove overrides', () => {
    const lists = buildRelatedLists({
      posts: [...posts],
      catalog,
      now,
      overrides: {
        posts: {
          'docker-basics': {
            pin: ['rust-cli'],
            add: ['k8s-lesson-1'],
            remove: ['docker-volumes'],
          },
        },
      },
    });
    const picks = lists['docker-basics'] ?? [];
    assert.equal(picks[0]?.slug, 'rust-cli');
    assert.ok(picks.some((pick) => pick.slug === 'k8s-lesson-1'));
    assert.ok(!picks.some((pick) => pick.slug === 'docker-volumes'));
  });
});

test('parseRelatedFile accepts overrides embedded in the file', () => {
  const file = parseRelatedFile({
    version: 1,
    model: 'rr-prototype-a',
    generatedAt: now.toISOString(),
    overrides: { posts: { a: { add: ['b'] } } },
    posts: { a: [{ slug: 'b', reason: 'added', source: 'add', score: null }] },
  });
  assert.equal(file.overrides.posts?.a?.add?.[0], 'b');
});

test('relatedCacheMark changes when a target stamp changes', () => {
  const picks = [{ slug: 'docker-volumes', reason: 'tags' as const, source: 'scored' as const, score: 0.5 }];
  const stamps = new Map([['docker-volumes', 'stamp-a']]);
  const a = relatedCacheMark('docker-basics', picks, stamps);
  stamps.set('docker-volumes', 'stamp-b');
  const b = relatedCacheMark('docker-basics', picks, stamps);
  assert.notEqual(a, b);
});