import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  FEED_LIMIT, RSS_LIMIT, rssCover, rssChannel,
  habitatFeedPath,
  inSubsection,
  subsectionFeedPath,
  subsectionFeedSlug,
  subsectionFeeds,
  JSON_FEED_VERSION,
  RSS_MODIFIED_NAMESPACE,
  buildJsonFeed,
  llmsTxtLatestLine,
  llmsTxtLatestSection,
  rssModifiedData,
  takeNewest,
  toJsonFeedItem,
  type FeedPost,
} from './feeds.ts';

function post(overrides: Partial<FeedPost> = {}): FeedPost {
  return {
    url: 'https://aitamer.news/posts/grok-4-7/',
    title: 'Grok 4.7 keeps $2/$6 rates',
    description: 'One sentence that states the news.',
    pubDate: new Date('2026-09-25T09:15:12Z'),
    habitat: 'models',
    habitatLabel: 'Models',
    tags: ['grok-4-7', 'api-pricing'],
    ...overrides,
  };
}

test('FEED_LIMIT is the default for short feeds', () => {
  assert.equal(FEED_LIMIT, 100);
});

test('takeNewest slices to the limit and keeps order', () => {
  const posts = Array.from({ length: 5 }, (_, i) => post({ url: `https://aitamer.news/posts/p${i}/` }));
  const sliced = takeNewest(posts, 3);
  assert.deepEqual(
    sliced.map((p) => p.url),
    posts.slice(0, 3).map((p) => p.url),
  );
});

test('takeNewest defaults to FEED_LIMIT and never grows the array', () => {
  const posts = Array.from({ length: 3 }, () => post());
  assert.equal(takeNewest(posts).length, 3);
});

test('toJsonFeedItem covers the minimal required fields', () => {
  const item = toJsonFeedItem(post());
  assert.equal(item.id, 'https://aitamer.news/posts/grok-4-7/');
  assert.equal(item.url, 'https://aitamer.news/posts/grok-4-7/');
  assert.equal(item.title, 'Grok 4.7 keeps $2/$6 rates');
  assert.equal(item.summary, 'One sentence that states the news.');
  assert.equal(item.content_text, 'One sentence that states the news.');
  assert.equal(item.date_published, '2026-09-25T09:15:12.000Z');
  assert.equal(item.date_modified, undefined);
  assert.equal(item.authors, undefined);
  assert.equal(item.image, undefined);
  assert.deepEqual(item.tags, ['grok-4-7', 'api-pricing']);
  assert.deepEqual(item._aitamer, { habitat: 'models' });
});

test('toJsonFeedItem omits tags entirely when there are none', () => {
  const item = toJsonFeedItem(post({ tags: [] }));
  assert.equal(item.tags, undefined);
});

test('toJsonFeedItem carries updatedDate, author, image and the full _aitamer extension', () => {
  const item = toJsonFeedItem(
    post({
      updatedDate: new Date('2026-09-26T00:00:00Z'),
      authorName: 'Desk Bot',
      imageUrl: 'https://aitamer.news/heroes/grok-4-7-pricing.jpg',
      specimen: 12,
      wildness: { rating: 2, verified: "Rates on xAI's pricing page", claimed: "Benchmark jump is xAI's own number" },
      verdict: 'Same price, better agent scores: worth a rerun of your evals.',
      sunset: { date: new Date('2026-10-23T00:00:00Z'), what: 'grok-3 API', replacement: 'grok-4-7' },
    }),
  );
  assert.equal(item.date_modified, '2026-09-26T00:00:00.000Z');
  assert.deepEqual(item.authors, [{ name: 'Desk Bot' }]);
  assert.equal(item.image, 'https://aitamer.news/heroes/grok-4-7-pricing.jpg');
  assert.deepEqual(item._aitamer, {
    habitat: 'models',
    specimen: 12,
    wildness: { rating: 2, verified: "Rates on xAI's pricing page", claimed: "Benchmark jump is xAI's own number" },
    verdict: 'Same price, better agent scores: worth a rerun of your evals.',
    sunset: { date: '2026-10-23T00:00:00.000Z', what: 'grok-3 API', replacement: 'grok-4-7' },
  });
});

test('toJsonFeedItem drops a sunset replacement that was never set', () => {
  const item = toJsonFeedItem(post({ sunset: { date: new Date('2026-10-23T00:00:00Z'), what: 'grok-3 API' } }));
  assert.deepEqual(item._aitamer.sunset, { date: '2026-10-23T00:00:00.000Z', what: 'grok-3 API' });
  assert.ok(!('replacement' in item._aitamer.sunset!));
});

test('buildJsonFeed sets the JSON Feed 1.1 envelope and caps items', () => {
  const posts = Array.from({ length: 3 }, (_, i) => post({ url: `https://aitamer.news/posts/p${i}/` }));
  const feed = buildJsonFeed(posts, {
    title: 'AI Tamer',
    homePageUrl: 'https://aitamer.news',
    feedUrl: 'https://aitamer.news/feed.json',
    description: 'Short, sourced briefs.',
  }, 2);
  assert.equal(feed.version, JSON_FEED_VERSION);
  assert.equal(feed.title, 'AI Tamer');
  assert.equal(feed.home_page_url, 'https://aitamer.news');
  assert.equal(feed.feed_url, 'https://aitamer.news/feed.json');
  assert.equal(feed.language, 'en-us');
  assert.equal(feed.items.length, 2);
});

test('buildJsonFeed honours a custom language', () => {
  const feed = buildJsonFeed([post()], {
    title: 'AI Tamer',
    homePageUrl: 'https://aitamer.news',
    feedUrl: 'https://aitamer.news/feed.json',
    description: 'Short, sourced briefs.',
    language: 'fr',
  });
  assert.equal(feed.language, 'fr');
});

test('llmsTxtLatestLine formats a stamped post with its specimen number and habitat', () => {
  const line = llmsTxtLatestLine(post({ specimen: 12 }));
  assert.equal(
    line,
    '- [Grok 4.7 keeps $2/$6 rates](https://aitamer.news/posts/grok-4-7/): One sentence that states the news. (No. 0012, Models)',
  );
});

test('llmsTxtLatestLine falls back to the habitat alone when there is no specimen number', () => {
  const line = llmsTxtLatestLine(post());
  assert.equal(
    line,
    '- [Grok 4.7 keeps $2/$6 rates](https://aitamer.news/posts/grok-4-7/): One sentence that states the news. (Models)',
  );
});

test('llmsTxtLatestLine escapes literal brackets so the Markdown link stays valid', () => {
  const line = llmsTxtLatestLine(post({ title: 'GPT-5 [preview] ships', specimen: 3 }));
  assert.ok(line.startsWith('- [GPT-5 \\[preview\\] ships]('));
});

test('llmsTxtLatestSection joins one line per post, newest first, capped to limit', () => {
  const posts = [
    post({ url: 'https://aitamer.news/posts/a/', title: 'A', specimen: 1 }),
    post({ url: 'https://aitamer.news/posts/b/', title: 'B', specimen: 2 }),
    post({ url: 'https://aitamer.news/posts/c/', title: 'C', specimen: 3 }),
  ];
  const section = llmsTxtLatestSection(posts, 2);
  assert.equal(section, [llmsTxtLatestLine(posts[0]), llmsTxtLatestLine(posts[1])].join('\n'));
});

test('llmsTxtLatestLine ends with the byline and the kind when the author is known', () => {
  assert.match(llmsTxtLatestLine(post({ specimen: 26, authorName: 'Desk Bot, a bot' })), /\(No\. 0026, Models; by Desk Bot, a bot\)$/);
  assert.match(llmsTxtLatestLine(post({ authorName: 'Mai, an AI writer' })), /\(Models; by Mai, an AI writer\)$/);
});

test('rssModifiedData is a UTC dcterms:modified element, and nothing for an unchanged story', () => {
  assert.equal(
    rssModifiedData(new Date('2026-09-26T00:00:00Z')),
    '<dcterms:modified>2026-09-26T00:00:00.000Z</dcterms:modified>',
  );
  assert.equal(rssModifiedData(undefined), undefined);
  assert.equal(RSS_MODIFIED_NAMESPACE.dcterms, 'http://purl.org/dc/terms/');
});

test('subsectionFeedSlug keeps lowercase slugs and refuses anything that cannot be a feed path', () => {
  assert.equal(subsectionFeedSlug('agents'), 'agents');
  assert.equal(subsectionFeedSlug(' AI-Business '), 'ai-business');
  for (const bad of [undefined, '', '  ', 'a b', 'a/b', '../x', 'a_b', '-a', 'a-', 'a--b', 'x.xml', 'a'.repeat(61)]) {
    assert.equal(subsectionFeedSlug(bad), undefined, String(bad));
  }
});

test('feed paths: one per habitat, one per habitat and subsection', () => {
  assert.equal(habitatFeedPath('models'), '/rss/models.xml');
  assert.equal(subsectionFeedPath('dev', 'agents'), '/rss/dev/agents.xml');
});

test('subsectionFeeds counts each habitat and subsection pair, in habitat order, and skips unusable values', () => {
  const feeds = subsectionFeeds(
    [
      { section: 'dev', subsection: 'agents' },
      { section: 'models', subsection: 'gemini' },
      { section: 'dev', subsection: 'Agents' },
      { section: 'dev', subsection: 'cli' },
      { section: 'tools', subsection: 'agents' },
      { section: 'dev' },
      { section: 'dev', subsection: 'not a slug' },
    ],
    ['models', 'dev', 'tools'],
  );
  assert.deepEqual(feeds, [
    { section: 'models', subsection: 'gemini', count: 1 },
    { section: 'dev', subsection: 'agents', count: 2 },
    { section: 'dev', subsection: 'cli', count: 1 },
    { section: 'tools', subsection: 'agents', count: 1 },
  ]);
});

test('inSubsection narrows to one habitat and subsection and keeps newest-first order', () => {
  const entries = [
    { id: 'c', data: { section: 'dev', subsection: 'agents' } },
    { id: 'b', data: { section: 'tools', subsection: 'agents' } },
    { id: 'a', data: { section: 'dev', subsection: 'AGENTS' } },
    { id: 'z', data: { section: 'dev' } },
  ];
  assert.deepEqual(inSubsection(entries, 'dev', 'agents').map((e) => e.id), ['c', 'a']);
});

test('RSS bounds catch-up history and preserves XML attributes and the UTC timestamp', () => {
  assert.equal(takeNewest(Array.from({length: 300}, (_, i) => i), RSS_LIMIT).at(-1), 249);
  assert.equal(rssCover(undefined), '');
  assert.equal(rssCover('data:text/plain,test'), '');
  assert.equal(rssCover('https://example.org/a.jpg?a=1&b=2'), '<media:content medium="image" url="https://example.org/a.jpg?a=1&amp;b=2" />');
  const channel = rssChannel('https://example.org/base/rss/dev.xml', new Date('2026-11-01T01:02:03Z'));
  assert.ok(channel.includes('href="https://example.org/base/rss/dev.xml"'));
  assert.ok(channel.includes('<lastBuildDate>Sun, 01 Nov 2026 01:02:03 GMT</lastBuildDate>'));
});
