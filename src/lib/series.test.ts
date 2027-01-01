import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { SERIES } from '../data/series.ts';
import { postFrontmatterJsonSchema, postSchema } from '../content/post-schema.ts';
import { readFrontmatter } from '../../scripts/frontmatter.mjs';
import {
  seriesActivity,
  seriesArcAt,
  seriesHero,
  seriesIndexViews,
  seriesIsCourse,
  seriesLabel,
  seriesLatestPart,
  seriesListedParts,
  seriesPartActivity,
  seriesPartKicker,
  seriesPlacements,
  seriesProblems,
  seriesSitemapDates,
  seriesStartPart,
  seriesViews,
  seriesViewCacheMark,
  seriesCacheMark,
  seriesNextCacheMark,
  seriesNextParts,
  type SeriesArc,
  type SeriesPost,
} from './series.ts';

const now = new Date('2026-11-02T12:00:00Z');

const post = (id: string, extra: Partial<SeriesPost> = {}): SeriesPost => ({
  id,
  title: id,
  description: `${id} description`,
  pubDate: new Date('2026-10-01T00:00:00Z'),
  draft: false,
  withdrawn: false,
  ...extra,
});

const validPost = {
  title: 'Grok 4.7 keeps $2/$6 rates',
  description: 'One sentence that states the news.',
  pubDate: '2026-09-25',
  section: 'models',
  author: 'desk-bot',
} as const;

test('series without series_order is rejected, and so is series_order without series', () => {
  const missing = postSchema.safeParse({ ...validPost, series: 'grok-bot' });
  assert.equal(missing.success, false);
  assert.ok(missing.success === false && missing.error.issues.some((issue) => issue.path.join('.') === 'series_order' && /required/.test(issue.message)));
  const orphan = postSchema.safeParse({ ...validPost, series_order: 2 });
  assert.equal(orphan.success, false);
  assert.ok(orphan.success === false && orphan.error.issues.some((issue) => issue.path.join('.') === 'series'));
});

test('series_order must be a positive integer and series must be a lowercase slug', () => {
  for (const series_order of [0, -1, 1.5, '2']) {
    assert.equal(postSchema.safeParse({ ...validPost, series: 'grok-bot', series_order }).success, false, String(series_order));
  }
  for (const series of ['Grok Bot', 'grok_bot', 'grok--bot', '-grok']) {
    assert.equal(postSchema.safeParse({ ...validPost, series, series_order: 1 }).success, false, series);
  }
  const ok = postSchema.safeParse({ ...validPost, series: 'grok-bot', series_order: 3 });
  assert.equal(ok.success, true);
  assert.equal(ok.success && ok.data.series_order, 3);
});

test('a post with neither series field still passes, and the published schema leaves both optional', () => {
  assert.equal(postSchema.safeParse(validPost).success, true);
  const schema = postFrontmatterJsonSchema() as { properties: Record<string, unknown>; required: string[] };
  assert.ok(schema.properties.series);
  assert.ok(schema.properties.series_order);
  assert.equal(schema.required.includes('series'), false);
  assert.equal(schema.required.includes('series_order'), false);
});

test('duplicate order in one series fails, and the same order in another series does not', () => {
  const posts = [
    post('a', { series: 'grok-bot', seriesOrder: 1 }),
    post('b', { series: 'grok-bot', seriesOrder: 1 }),
    post('c', { series: 'vectors-plainly', seriesOrder: 1 }),
  ];
  const problems = seriesProblems(posts, SERIES);
  assert.equal(problems.length, 1);
  assert.match(problems[0], /grok-bot/);
  assert.match(problems[0], /order 1/);
  assert.match(problems[0], /a, b/);
});

test('an unknown slug, a gap, and a non-integer are reported on their own', () => {
  const problems = seriesProblems(
    [
      post('a', { series: 'not-a-series', seriesOrder: 1 }),
      post('b', { series: 'grok-bot', seriesOrder: 1 }),
      post('c', { series: 'grok-bot', seriesOrder: 4 }),
      post('d', { series: 'grok-bot', seriesOrder: 1.5 }),
      post('e', { series: 'grok-bot' }),
    ],
    SERIES,
  );
  assert.ok(problems.some((line) => line.startsWith('a:') && /not in the series catalog/.test(line)));
  assert.ok(problems.some((line) => line.startsWith('d:') && /positive integer/.test(line)));
  assert.ok(problems.some((line) => line.startsWith('e:') && /series_order is required/.test(line)));
  assert.equal(problems.some((line) => /order 4/.test(line) && /used by/.test(line)), false);
});

test('live parts follow series_order, skip what is not live, and renumber the badge', () => {
  const posts = [
    post('third', { series: 'grok-bot', seriesOrder: 3, pubDate: new Date('2026-10-03T00:00:00Z'), title: 'Third' }),
    post('draft', { series: 'grok-bot', seriesOrder: 2, draft: true, title: 'Draft' }),
    post('future', { series: 'grok-bot', seriesOrder: 4, pubDate: new Date('2026-12-01T00:00:00Z'), title: 'Future' }),
    post('gone', { series: 'grok-bot', seriesOrder: 5, withdrawn: true, title: 'Gone' }),
    post('first', { series: 'grok-bot', seriesOrder: 1, pubDate: new Date('2026-10-09T00:00:00Z'), title: 'First' }),
  ];
  const placements = seriesPlacements(posts, SERIES, now);
  assert.deepEqual([...placements.keys()], ['first', 'third']);
  const first = placements.get('first')!;
  const third = placements.get('third')!;
  assert.equal(first.label, 'Grok Bot tutorial · Part 1 of 2');
  assert.equal(third.label, seriesLabel('Grok Bot tutorial', 2, 2));
  assert.equal(first.next?.id, 'third');
  assert.equal(third.prev?.id, 'first');
  assert.equal(first.prev, undefined);
  assert.equal(third.next, undefined);
  assert.equal(first.order, 1);
  assert.equal(third.order, 3);
  assert.deepEqual(seriesViews(placements).map((view) => view.slug), ['grok-bot']);
});

const K8S_ARCS: readonly SeriesArc[] = [
  { name: 'Foundations', start: 1, end: 12 },
  { name: 'Workloads & Troubleshooting', start: 13, end: 26 },
  { name: 'Under the Hood', start: 27, end: 38 },
  { name: 'AKS', start: 39, end: 44 },
  { name: 'EKS', start: 45, end: 50 },
  { name: 'GKE & Edge', start: 51, end: 54 },
  { name: 'Helm', start: 55, end: 60 },
  { name: 'Networking', start: 61, end: 68 },
  { name: 'Security', start: 69, end: 76 },
  { name: 'Ecosystem', start: 77, end: 86 },
  { name: 'Production Ops', start: 87, end: 97 },
  { name: 'AI & GPU', start: 98, end: 103 },
  { name: 'Certification', start: 104 },
];

// Thirty lessons from the Containers from Zero plan: 1-6 build the pieces the Compose file uses,
// 7 is the app, 8-10 are change, failure, and cleanup, 11-20 finish one machine properly,
// 21-30 go beyond one laptop. Kit ids match the lesson-kit JSON names.
const CONTAINERS_ARCS: readonly SeriesArc[] = [
  { name: 'The pieces', start: 1, end: 6 },
  { name: 'The app', start: 7, end: 7 },
  { name: 'Change, failure, and cleanup', start: 8, end: 10 },
  { name: 'One machine, done properly', start: 11, end: 20 },
  { name: 'Beyond one laptop', start: 21, end: 30 },
];

const CONTAINERS_LESSONS: readonly { post: string; kit: string; arc: string }[] = [
  { post: 'containers-from-zero-01-what-a-container-is', kit: 'containers-01', arc: 'The pieces' },
  { post: 'containers-from-zero-02-images-and-a-dockerfile', kit: 'containers-02', arc: 'The pieces' },
  { post: 'containers-from-zero-03-run-one-container', kit: 'containers-03', arc: 'The pieces' },
  { post: 'containers-from-zero-04-files-that-outlive-the-container', kit: 'containers-04', arc: 'The pieces' },
  { post: 'containers-from-zero-05-two-containers-one-network', kit: 'containers-05', arc: 'The pieces' },
  { post: 'containers-from-zero-06-compose-for-that-pair', kit: 'containers-06', arc: 'The pieces' },
  { post: 'containers-from-zero-07-a-small-multi-container-app', kit: 'containers-07', arc: 'The app' },
  { post: 'containers-from-zero-08-configuration-and-the-database-file', kit: 'containers-08', arc: 'Change, failure, and cleanup' },
  { post: 'containers-from-zero-09-when-something-fails', kit: 'containers-09', arc: 'Change, failure, and cleanup' },
  { post: 'containers-from-zero-10-clean-up-and-the-edge-of-one-machine', kit: 'containers-10', arc: 'Change, failure, and cleanup' },
  { post: 'containers-from-zero-11-a-smaller-image-with-a-multi-stage-build', kit: 'containers-11', arc: 'One machine, done properly' },
  { post: 'containers-from-zero-12-tags-digests-and-a-registry-of-your-own', kit: 'containers-12', arc: 'One machine, done properly' },
  { post: 'containers-from-zero-13-run-as-non-root-with-less-power', kit: 'containers-13', arc: 'One machine, done properly' },
  { post: 'containers-from-zero-14-what-is-inside-your-image', kit: 'containers-14', arc: 'One machine, done properly' },
  { post: 'containers-from-zero-15-memory-cpu-and-process-limits', kit: 'containers-15', arc: 'One machine, done properly' },
  { post: 'containers-from-zero-16-logs-that-do-not-fill-the-disk', kit: 'containers-16', arc: 'One machine, done properly' },
  { post: 'containers-from-zero-17-a-public-front-and-a-private-back', kit: 'containers-17', arc: 'One machine, done properly' },
  { post: 'containers-from-zero-18-profiles-overrides-and-one-off-jobs', kit: 'containers-18', arc: 'One machine, done properly' },
  { post: 'containers-from-zero-19-upgrade-and-roll-back-on-one-machine', kit: 'containers-19', arc: 'One machine, done properly' },
  { post: 'containers-from-zero-20-checkpoint-lab-break-fix-and-map-to-kubernetes', kit: 'containers-20', arc: 'One machine, done properly' },
  { post: 'containers-from-zero-21-the-daemon-as-your-own-user', kit: 'containers-21', arc: 'Beyond one laptop' },
  { post: 'containers-from-zero-22-remap-container-root', kit: 'containers-22', arc: 'Beyond one laptop' },
  { post: 'containers-from-zero-23-one-image-two-architectures', kit: 'containers-23', arc: 'Beyond one laptop' },
  { post: 'containers-from-zero-24-a-builder-in-a-container', kit: 'containers-24', arc: 'Beyond one laptop' },
  { post: 'containers-from-zero-25-provenance-travels-with-the-push', kit: 'containers-25', arc: 'Beyond one laptop' },
  { post: 'containers-from-zero-26-sign-the-digest', kit: 'containers-26', arc: 'Beyond one laptop' },
  { post: 'containers-from-zero-27-the-same-image-with-podman', kit: 'containers-27', arc: 'Beyond one laptop' },
  { post: 'containers-from-zero-28-windows-images-need-windows', kit: 'containers-28', arc: 'Beyond one laptop' },
  { post: 'containers-from-zero-29-a-bundle-and-runc', kit: 'containers-29', arc: 'Beyond one laptop' },
  { post: 'containers-from-zero-30-checkpoint-beyond-one-laptop', kit: 'containers-30', arc: 'Beyond one laptop' },
];

test('an arc plan labels the lesson and the place inside the arc, and an open arc has no total', () => {
  const label = (lesson: number) => seriesLabel('Kubernetes from Zero', 1, 1, K8S_ARCS, lesson);
  assert.equal(label(1), 'Kubernetes from Zero · Foundations 1 of 12 · Lesson 1');
  assert.equal(label(12), 'Kubernetes from Zero · Foundations 12 of 12 · Lesson 12');
  assert.equal(label(13), 'Kubernetes from Zero · Workloads & Troubleshooting 1 of 14 · Lesson 13');
  assert.equal(label(46), 'Kubernetes from Zero · EKS 2 of 6 · Lesson 46');
  assert.equal(label(104), 'Kubernetes from Zero · Certification · Lesson 104');
  assert.equal(label(120), 'Kubernetes from Zero · Certification · Lesson 120');
  assert.equal(seriesLabel('Grok Bot tutorial', 3, 7), 'Grok Bot tutorial · Part 3 of 7');
});

test('a series with arcs keeps the fixed label when later parts are not live', () => {
  const catalog = [{ slug: 'k8s-from-zero', title: 'Kubernetes from Zero', description: 'A path.', arcs: K8S_ARCS }];
  const only = seriesPlacements([post('eks', { series: 'k8s-from-zero', seriesOrder: 46, title: 'EKS networking' })], catalog, now);
  const place = only.get('eks')!;
  assert.equal(place.label, 'Kubernetes from Zero · EKS 2 of 6 · Lesson 46');
  assert.equal(place.index, 1);
  assert.equal(place.total, 1);
  assert.equal(place.order, 46);
  assert.equal(seriesPartKicker(place.view.title, place.index, place.order, place.view.arcs), place.label);
  const withDraft = seriesPlacements([
    post('one', { series: 'k8s-from-zero', seriesOrder: 1, title: 'What Kubernetes is' }),
    post('two', { series: 'k8s-from-zero', seriesOrder: 2, draft: true, title: 'Architecture' }),
    post('eks', { series: 'k8s-from-zero', seriesOrder: 46, title: 'EKS networking' }),
  ], catalog, now);
  assert.equal(withDraft.get('one')!.label, 'Kubernetes from Zero · Foundations 1 of 12 · Lesson 1');
  assert.equal(withDraft.get('one')!.index, 1);
  assert.equal(withDraft.get('one')!.total, 2);
  assert.equal(withDraft.get('eks')!.label, 'Kubernetes from Zero · EKS 2 of 6 · Lesson 46');
  assert.equal(seriesPartKicker('Grok Bot tutorial', 2, 4), 'Part 2');
});

test('a lesson outside a fixed arc plan is reported, and a series without arcs is not', () => {
  const planned = { slug: 'planned', title: 'Planned', description: 'Closed.', arcs: [{ name: 'Foundations', start: 1, end: 2 }] };
  const problems = seriesProblems([
    post('inside', { series: 'planned', seriesOrder: 2 }),
    post('beyond', { series: 'planned', seriesOrder: 3 }),
    post('open', { series: 'grok-bot', seriesOrder: 99 }),
  ], [planned, ...SERIES]);
  assert.deepEqual(problems, ['beyond: series_order 3 is outside the arc plan for "planned"']);
});

test('the committed course plans match their arc maps, and other series do not opt in', () => {
  const k8s = SERIES.find((meta) => meta.slug === 'k8s-from-zero');
  const containers = SERIES.find((meta) => meta.slug === 'containers-from-zero');
  assert.ok(k8s);
  assert.ok(containers);
  assert.equal(containers?.title, 'Containers from Zero');
  assert.deepEqual(k8s?.arcs, K8S_ARCS);
  assert.deepEqual(containers?.arcs, CONTAINERS_ARCS);
  assert.equal(k8s?.kit?.place, 'cluster');
  assert.equal(containers?.kit?.place, 'host');
  const courses = new Set(['k8s-from-zero', 'containers-from-zero']);
  for (const meta of SERIES) {
    if (!courses.has(meta.slug)) assert.equal(meta.arcs, undefined, meta.slug);
  }
  const label = (lesson: number) => seriesLabel(k8s!.title, 1, 1, k8s!.arcs, lesson);
  assert.equal(label(1), 'Kubernetes from Zero · Foundations 1 of 12 · Lesson 1');
  assert.equal(label(12), 'Kubernetes from Zero · Foundations 12 of 12 · Lesson 12');
  assert.equal(label(13), 'Kubernetes from Zero · Workloads & Troubleshooting 1 of 14 · Lesson 13');
  assert.equal(label(46), 'Kubernetes from Zero · EKS 2 of 6 · Lesson 46');
  assert.equal(label(104), 'Kubernetes from Zero · Certification · Lesson 104');
  const containersLabel = (lesson: number) => seriesLabel(containers!.title, 1, 1, containers!.arcs, lesson);
  assert.equal(containersLabel(1), 'Containers from Zero · The pieces 1 of 6 · Lesson 1');
  assert.equal(containersLabel(6), 'Containers from Zero · The pieces 6 of 6 · Lesson 6');
  assert.equal(containersLabel(7), 'Containers from Zero · The app 1 of 1 · Lesson 7');
  assert.equal(containersLabel(8), 'Containers from Zero · Change, failure, and cleanup 1 of 3 · Lesson 8');
  assert.equal(containersLabel(10), 'Containers from Zero · Change, failure, and cleanup 3 of 3 · Lesson 10');
  assert.equal(containersLabel(11), 'Containers from Zero · One machine, done properly 1 of 10 · Lesson 11');
  assert.equal(containersLabel(20), 'Containers from Zero · One machine, done properly 10 of 10 · Lesson 20');
  assert.equal(containersLabel(21), 'Containers from Zero · Beyond one laptop 1 of 10 · Lesson 21');
  assert.equal(containersLabel(30), 'Containers from Zero · Beyond one laptop 10 of 10 · Lesson 30');
  assert.equal(CONTAINERS_LESSONS.length, 30);
  CONTAINERS_LESSONS.forEach((lesson, index) => {
    const number = index + 1;
    assert.equal(seriesArcAt(containers!.arcs!, number)?.name, lesson.arc, lesson.post);
    assert.equal(lesson.kit, `containers-${String(number).padStart(2, '0')}`);
  });
});

test('arc edits change the series cache mark, and a series without arcs keeps the mark free of an arcs field', () => {
  const plain = seriesPlacements([post('first', { series: 'grok-bot', seriesOrder: 1 })], SERIES, now).get('first')!;
  assert.equal(Object.hasOwn(JSON.parse(seriesViewCacheMark(plain.view)), 'arcs'), false);
  const catalog = [{ slug: 'planned', title: 'Kubernetes from Zero', description: 'A path.', arcs: [{ name: 'Foundations', start: 1, end: 12 }] }];
  const before = seriesPlacements([post('one', { series: 'planned', seriesOrder: 1 })], catalog, now);
  const mark = seriesCacheMark(['one'], before);
  assert.match(mark, /Foundations/);
  const renamed = seriesPlacements([post('one', { series: 'planned', seriesOrder: 1 })], [{ ...catalog[0], arcs: [{ name: 'Basics', start: 1, end: 12 }] }], now);
  assert.notEqual(seriesCacheMark(['one'], renamed), mark);
});

test('a series with no live part is left off the index, and sitemap dates use listed parts only', () => {
  const placements = seriesPlacements(
    [post('soon', { series: 'ai-voice-models', seriesOrder: 1, pubDate: new Date('2026-12-01T00:00:00Z') })],
    SERIES,
    now,
  );
  assert.equal(placements.size, 0);
  const published = new Date('2026-10-02T00:00:00Z');
  const later = new Date('2026-10-20T00:00:00Z');
  const dates = seriesSitemapDates([
    { listed: true, lastmod: published, series: 'grok-bot' },
    { listed: true, lastmod: later, series: 'grok-bot' },
    { listed: false, lastmod: new Date('2026-11-01T00:00:00Z'), series: 'grok-bot' },
    { listed: true, lastmod: published, series: null },
  ]);
  assert.equal(dates.bySlug.get('grok-bot')?.toISOString(), later.toISOString());
  assert.equal(dates.newest?.toISOString(), later.toISOString());
});

function loadPosts(): SeriesPost[] {
  const dir = 'src/content/posts';
  return readdirSync(dir).flatMap((name) => {
    if (!/\.mdx?$/.test(name)) return [];
    const fm = readFrontmatter(readFileSync(join(dir, name), 'utf8'));
    if (fm === null) throw new Error(`${name} has no frontmatter`);
    const data = fm.data as Record<string, unknown>;
    const pubDate = data.pubDate instanceof Date ? data.pubDate : new Date(String(data.pubDate));
    const updated = data.updatedDate instanceof Date ? data.updatedDate : data.updatedDate ? new Date(String(data.updatedDate)) : undefined;
    const corrections = Array.isArray(data.corrections)
      ? data.corrections.flatMap((item) => {
          if (!item || typeof item !== 'object' || !('date' in item)) return [];
          const date = item.date instanceof Date ? item.date : new Date(String(item.date));
          return Number.isNaN(date.valueOf()) ? [] : [{ date }];
        })
      : undefined;
    return [{
      id: name.replace(/\.mdx?$/, ''),
      title: String(data.title ?? ''),
      description: String(data.description ?? ''),
      pubDate,
      draft: data.draft === true,
      withdrawn: Boolean(data.withdrawn),
      series: data.series,
      seriesOrder: data.series_order,
      ...(updated ? { updatedDate: updated } : {}),
      ...(corrections?.length ? { corrections } : {}),
    }];
  });
}

const EXPECTED: Record<string, readonly string[]> = {
  'grok-bot': [
    'what-is-grok-bot',
    'grok-bot-computer-the-box',
    'grok-bot-routines-scheduler',
    'grok-bot-connectors-channels',
    'grok-bot-groups-teammates',
    'grok-bot-plans-pricing-usage',
    'grok-bot-cowork-with-cursor',
    'grok-bot-personal-use-cases',
    'grok-bot-for-business',
    'grok-bot-project-gallery',
    'grok-bot-gmail-and-sending',
    'grok-bot-privacy-security',
    'grok-bot-getting-started',
    'grok-bot-skills-and-memory',
    'grok-bot-computer-recovery',
    'grok-bot-files-and-voice',
    'grok-bot-tag-on-x',
    'grok-bot-pages',
    'grok-bot-vault-and-1password',
    'grok-bot-images-and-video',
    'grok-bot-x-chat',
    'grok-bot-on-your-phone',
  ],
  'ai-image-models': [
    'ai-image-models-flux',
    'ai-image-models-nano-banana-vs-gpt-image',
    'ai-image-models-grok-imagine',
    'ai-image-models-midjourney-vs-ideogram',
  ],
  'ai-movie-models': [
    'ai-movie-models-kling',
    'ai-movie-models-gemini-omni-vs-utopai-x',
    'ai-movie-models-grok-imagine',
    'ai-movie-models-runway-vs-luma',
  ],
  'ai-voice-models': [
    'ai-voice-models-elevenlabs',
    'ai-voice-models-openai-vs-gemini-tts',
    'ai-voice-models-grok-voice',
  ],
  'vectors-plainly': [
    'vectors-plainly-1-what-a-vector-database-is',
    'vectors-plainly-2-inside-the-index',
    'vectors-plainly-3-multi-tenancy',
    'vectors-plainly-4-retrieval-quality',
    'vectors-plainly-5-rag-and-graphrag',
    'vectors-plainly-6-production',
  ],
};

test('published posts use known series, unique orders, and the episode order the posts already name', () => {
  const posts = loadPosts();
  assert.deepEqual(seriesProblems(posts, SERIES), []);
  const placements = seriesPlacements(posts, SERIES, now);
  const views = seriesViews(placements);
  // Membership stays in catalog order. A series may be in the catalog before any part is live
  // (the row lands first, ADR 0054), so the views are the catalog minus those.
  const catalogOrder = SERIES.map((meta) => meta.slug);
  const viewed = views.map((view) => view.slug);
  assert.deepEqual(viewed, catalogOrder.filter((slug) => viewed.includes(slug)));
  const indexed = seriesIndexViews(placements).map((view) => view.slug);
  const byLatest = [...views].sort((a, b) => seriesActivity(b).valueOf() - seriesActivity(a).valueOf() || viewed.indexOf(a.slug) - viewed.indexOf(b.slug));
  assert.deepEqual(indexed, byLatest.map((view) => view.slug));
  for (const slug of Object.keys(EXPECTED)) assert.ok(viewed.includes(slug), `${slug} still has its live parts`);
  for (const view of views) {
    // Episodes already published keep their numbers; new ones may follow them. A series this
    // list does not name yet is held to the generic rules below.
    if (EXPECTED[view.slug]) assert.deepEqual(view.parts.slice(0, EXPECTED[view.slug].length).map((part) => part.id), EXPECTED[view.slug]);
    view.parts.forEach((part, i) => {
      const place = placements.get(part.id)!;
      assert.equal(part.order, i + 1);
      assert.equal(place.label, seriesLabel(view.title, i + 1, view.parts.length, view.arcs, part.order));
      assert.equal(place.prev?.id, view.parts[i - 1]?.id);
      assert.equal(place.next?.id, view.parts[i + 1]?.id);
    });
  }
  const member = new Set(Object.values(EXPECTED).flat());
  for (const post of posts) {
    if (member.has(post.id)) assert.equal(post.seriesOrder, EXPECTED[String(post.series)].indexOf(post.id) + 1, post.id);
    else if (post.series !== undefined && EXPECTED[String(post.series)]) {
      assert.ok(Number(post.seriesOrder) > EXPECTED[String(post.series)].length, `${post.id} takes a published episode's number`);
    } else if (post.series !== undefined) assert.ok(catalogOrder.includes(String(post.series)), post.id);
  }
});

test('the index leads with the newest lesson or update, and a tie keeps catalog order', () => {
  const catalog = [
    { slug: 'older', title: 'Older', description: 'First row.' },
    { slug: 'newer', title: 'Newer', description: 'Second row.' },
    { slug: 'tied', title: 'Tied', description: 'Third row.' },
  ];
  const posts = [
    post('old-part', { series: 'older', seriesOrder: 1, pubDate: new Date('2026-10-02T00:00:00Z') }),
    post('old-updated', {
      series: 'older',
      seriesOrder: 2,
      pubDate: new Date('2026-09-01T00:00:00Z'),
      updatedDate: new Date('2026-10-20T00:00:00Z'),
    }),
    post('new-part', { series: 'newer', seriesOrder: 1, pubDate: new Date('2026-11-01T00:00:00Z') }),
    post('tied-a', { series: 'tied', seriesOrder: 1, pubDate: new Date('2026-10-20T00:00:00Z') }),
    post('early-note', {
      series: 'tied',
      seriesOrder: 2,
      pubDate: new Date('2026-10-20T00:00:00Z'),
      updatedDate: new Date('2026-10-01T00:00:00Z'),
      corrections: [{ date: new Date('2026-09-01T00:00:00Z') }],
    }),
  ];
  const placements = seriesPlacements(posts, catalog, now);
  assert.deepEqual(seriesViews(placements).map((view) => view.slug), ['older', 'newer', 'tied']);
  assert.deepEqual(seriesIndexViews(placements).map((view) => view.slug), ['newer', 'older', 'tied']);
  assert.equal(seriesPartActivity(posts[1]).toISOString(), '2026-10-20T00:00:00.000Z');
  assert.equal(seriesActivity(placements.get('old-part')!.view).toISOString(), '2026-10-20T00:00:00.000Z');
  assert.equal(seriesPartActivity(posts[4]).toISOString(), '2026-10-20T00:00:00.000Z');
  const older = placements.get('old-part')!.view;
  assert.equal(seriesIsCourse(older), false);
  assert.deepEqual(seriesListedParts(older).map((part) => part.id), ['old-updated', 'old-part']);
  assert.equal(seriesStartPart(older).id, 'old-part');
  assert.equal(seriesLatestPart(older).id, 'old-updated');
  const mark = seriesViewCacheMark(older);
  older.parts.find((part) => part.id === 'old-updated').activity = new Date('2026-12-01T00:00:00Z');
  assert.notEqual(seriesViewCacheMark(older), mark);
});

test('a course keeps numbered lessons and names the newest live lesson', () => {
  const catalog = [{ slug: 'k8s-from-zero', title: 'Kubernetes from Zero', description: 'A path.', unit: 'lesson', arcs: K8S_ARCS }];
  const posts = [
    post('one', { series: 'k8s-from-zero', seriesOrder: 1, pubDate: new Date('2026-11-12T00:00:00Z'), title: 'Lesson 1' }),
    post('six', { series: 'k8s-from-zero', seriesOrder: 6, pubDate: new Date('2026-11-17T00:00:00Z'), title: 'Lesson 6' }),
    post('revised', {
      series: 'k8s-from-zero',
      seriesOrder: 3,
      pubDate: new Date('2026-11-14T00:00:00Z'),
      updatedDate: new Date('2026-11-18T00:00:00Z'),
      title: 'Lesson 3',
    }),
  ];
  const view = seriesPlacements(posts, catalog, new Date('2026-11-18T12:00:00Z')).get('one')!.view;
  assert.equal(seriesIsCourse(view), true);
  assert.deepEqual(seriesListedParts(view).map((part) => part.order), [1, 3, 6]);
  assert.equal(seriesLatestPart(view).id, 'revised');
  assert.equal(seriesStartPart(view).id, 'one');
  const tied = seriesPlacements([
    post('low', { series: 'k8s-from-zero', seriesOrder: 1, pubDate: new Date('2026-11-12T00:00:00Z') }),
    post('high', { series: 'k8s-from-zero', seriesOrder: 2, pubDate: new Date('2026-11-12T00:00:00Z') }),
  ], catalog, new Date('2026-11-18T12:00:00Z')).get('low')!.view;
  assert.equal(seriesLatestPart(tied).id, 'high');
});

test('a series hero is omitted until it is an https URL, and a missing alt uses the title', () => {
  assert.equal(seriesHero({ title: 'Grok Bot tutorial' }), null);
  assert.equal(seriesHero({ title: 'Grok Bot tutorial', heroImage: '  ', heroAlt: 'A laptop.' }), null);
  assert.equal(seriesHero({ title: 'Grok Bot tutorial', heroImage: '/heroes/grok.jpg', heroAlt: 'A laptop.' }), null);
  const named = seriesHero({
    title: 'Grok Bot tutorial',
    heroImage: 'https://bots.aitamer.news/heroes/grok-bot-series.jpg',
    heroAlt: 'A cream laptop facing a slate computer.',
  });
  assert.deepEqual(named, {
    src: 'https://bots.aitamer.news/heroes/grok-bot-series.jpg',
    alt: 'A cream laptop facing a slate computer.',
  });
  const untitled = seriesHero({
    title: 'Grok Bot tutorial',
    heroImage: 'https://bots.aitamer.news/heroes/grok-bot-series.jpg',
  });
  assert.equal(untitled?.alt, 'Grok Bot tutorial');
  // A hero is optional (a new series may ship before its picture is on the media host); one that
  // is set is a hashed JPEG named for its own series, with its own alt text (series-catalog.ts).
  for (const series of SERIES.filter((meta) => meta.heroImage !== undefined)) {
    assert.match(String(series.heroImage), new RegExp(`^https://bots\\.aitamer\\.news/heroes/series-${series.slug}-[0-9a-f]{8}\\.jpg$`), series.slug);
    assert.ok(series.heroAlt && series.heroAlt.trim(), series.slug);
    assert.deepEqual(seriesHero(series), { src: series.heroImage, alt: series.heroAlt }, series.slug);
  }
});

test('each series has a monochrome inline icon, its own or the default, and the badge hides it from the name', () => {
  const dir = 'src/assets/series-icons';
  const files = new Set(readdirSync(dir));
  const component = readFileSync('src/components/SeriesIcon.astro', 'utf8');
  // A series a bot added has no icon of its own until a person draws one; it shows the default.
  assert.match(component, /import fallback from '\.\.\/assets\/series-icons\/default\.svg\?raw'/);
  assert.match(component, /Object\.hasOwn\(ICONS, Astro\.props\.slug\) \? ICONS\[Astro\.props\.slug\] : fallback/);
  for (const name of new Set([...SERIES.map((series) => `${series.slug}.svg`), 'default.svg'])) {
    const own = files.has(name) ? name : 'default.svg';
    if (own === name && name !== 'default.svg') assert.match(component, new RegExp(`series-icons/${name.replace('.', '\\.')}\\?raw`), `${name} is on disk but SeriesIcon.astro does not import it`);
    const svg = readFileSync(join(dir, own), 'utf8');
    assert.match(svg, /viewBox="0 0 24 24"/);
    assert.match(svg, /currentColor/);
    assert.doesNotMatch(svg, /<script/i);
    assert.doesNotMatch(svg, /<text[\s>]/i);
    assert.doesNotMatch(svg, /#[0-9a-fA-F]{3,8}/);
  }
  const badge = readFileSync('src/components/SeriesBadge.astro', 'utf8');
  const icon = readFileSync('src/components/SeriesIcon.astro', 'utf8');
  assert.match(icon, /aria-hidden="true"/);
  assert.match(badge, /<SeriesIcon/);
  assert.match(badge, /<span>\{label\}<\/span>/);
  const page = readFileSync('src/pages/series/[slug].astro', 'utf8');
  assert.match(page, /const hero = seriesHero\(view\)/);
  assert.match(page, /\{hero && \(/);
  assert.doesNotMatch(page, /<img[^>]+src="" /);
});

test('the published JSON Schema requires the paired series fields exactly as the build does', () => {
  const schema = JSON.parse(JSON.stringify(postFrontmatterJsonSchema()));
  // Evaluate the published standard dependentRequired keyword, independently of the zod
  // refinement. Missing converter metadata must not silently accept an orphan series field.
  const acceptsDependencies = (value: Record<string, unknown>) =>
    Object.entries(schema.dependentRequired ?? {}).every(([key, required]) =>
      !(key in value) || (required as string[]).every((dependency) => dependency in value));
  for (const [fields, expected] of [
    [{}, true],
    [{ series: 'grok-bot', series_order: 1 }, true],
    [{ series: 'grok-bot' }, false],
    [{ series_order: 1 }, false],
  ] as const) {
    const input = { ...validPost, ...fields };
    assert.equal(postSchema.safeParse(input).success, expected, JSON.stringify(fields));
    assert.equal(acceptsDependencies(input), expected, `published schema: ${JSON.stringify(fields)}`);
  }
});


test('series parts retain each article hero and its alt, and hero edits invalidate the view cache', () => {
  const inputs = [
    post('first', { series: 'grok-bot', seriesOrder: 1, heroImage: 'https://media.aitamer.news/heroes/first.jpg', heroAlt: 'First cover', stamp: 'first@unchanged' }),
    post('second', { series: 'grok-bot', seriesOrder: 2, heroImage: 'https://media.aitamer.news/heroes/second.jpg', heroAlt: 'Second cover' }),
    post('no-cover', { series: 'grok-bot', seriesOrder: 3 }),
  ];
  const view = seriesPlacements(inputs, SERIES, now).get('first')!.view;
  assert.deepEqual(view.parts.map(({ id, heroImage, heroAlt }) => ({ id, heroImage, heroAlt })), [
    { id: 'first', heroImage: inputs[0].heroImage, heroAlt: 'First cover' },
    { id: 'second', heroImage: inputs[1].heroImage, heroAlt: 'Second cover' },
    { id: 'no-cover', heroImage: undefined, heroAlt: undefined },
  ]);
  const before = seriesViewCacheMark(view);
  view.parts[0].heroImage = 'https://media.aitamer.news/heroes/revised.jpg';
  assert.notEqual(seriesViewCacheMark(view), before);
  const revised = seriesViewCacheMark(view);
  view.parts[0].heroAlt = 'Revised cover';
  assert.notEqual(seriesViewCacheMark(view), revised);
});

test('next part: a live next part is linked by id and title', () => {
  const posts = [
    post('k1', { series: 'k8s-from-zero', seriesOrder: 1 }),
    post('k2', { series: 'k8s-from-zero', seriesOrder: 2, title: 'Architecture tour' }),
  ];
  const next = seriesNextParts(seriesPlacements(posts, SERIES, now), posts, now);
  assert.deepEqual(next.get('k1'), { state: 'live', id: 'k2', title: 'Architecture tour', order: 2 });
  assert.deepEqual(next.get('k2'), { state: 'none' });
});

test('next part: a scheduled next part is named without an id, so the page cannot link it', () => {
  const posts = [
    post('k1', { series: 'k8s-from-zero', seriesOrder: 1 }),
    post('k2', { series: 'k8s-from-zero', seriesOrder: 2, title: 'Architecture tour', pubDate: new Date('2026-11-03T09:00:00Z') }),
  ];
  const placements = seriesPlacements(posts, SERIES, now);
  assert.equal(placements.has('k2'), false);
  const next = seriesNextParts(placements, posts, now);
  assert.deepEqual(next.get('k1'), { state: 'scheduled', title: 'Architecture tour', order: 2 });
  assert.equal('id' in next.get('k1')!, false);
  assert.equal(next.has('k2'), false);
  // The rebuild after the publication time turns the same part into a link.
  const later = new Date('2026-11-03T09:00:00Z');
  assert.deepEqual(seriesNextParts(seriesPlacements(posts, SERIES, later), posts, later).get('k1'), { state: 'live', id: 'k2', title: 'Architecture tour', order: 2 });
});

test('next part: drafts and withdrawn parts are skipped, and the nearest order wins', () => {
  const posts = [
    post('k1', { series: 'k8s-from-zero', seriesOrder: 1 }),
    post('k2', { series: 'k8s-from-zero', seriesOrder: 2, draft: true, title: 'Secret draft' }),
    post('k3', { series: 'k8s-from-zero', seriesOrder: 3, withdrawn: true }),
    post('k5', { series: 'k8s-from-zero', seriesOrder: 5 }),
    post('k4', { series: 'k8s-from-zero', seriesOrder: 4, pubDate: new Date('2026-12-01T00:00:00Z') }),
  ];
  const next = seriesNextParts(seriesPlacements(posts, SERIES, now), posts, now);
  assert.deepEqual(next.get('k1'), { state: 'scheduled', title: 'k4', order: 4 });
  assert.deepEqual(next.get('k5'), { state: 'none' });
});

test('next part: other series and unrelated posts do not count', () => {
  const posts = [
    post('g1', { series: 'grok-bot', seriesOrder: 1 }),
    post('k2', { series: 'k8s-from-zero', seriesOrder: 2 }),
    post('plain'),
  ];
  const next = seriesNextParts(seriesPlacements(posts, SERIES, now), posts, now);
  assert.deepEqual(next.get('g1'), { state: 'none' });
  assert.equal(next.has('plain'), false);
});

test('next part cache mark changes with the scheduled title and state', () => {
  const scheduled = seriesNextCacheMark({ state: 'scheduled', title: 'A', order: 2 });
  assert.notEqual(scheduled, seriesNextCacheMark({ state: 'scheduled', title: 'B', order: 2 }));
  assert.notEqual(scheduled, seriesNextCacheMark({ state: 'live', id: 'a', title: 'A', order: 2 }));
  assert.equal(seriesNextCacheMark(undefined), 'null');
});
