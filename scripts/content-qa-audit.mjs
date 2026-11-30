#!/usr/bin/env node
/**
 * Read-only QA sweep of every post under `src/content/posts/`.
 *
 *   node --experimental-strip-types --no-warnings=ExperimentalWarning scripts/content-qa-audit.mjs
 *   node --experimental-strip-types --no-warnings=ExperimentalWarning scripts/content-qa-audit.mjs --out docs/audits/content-qa-2026-12-01.md
 *
 * Does not modify posts, config, workflows or ledgers. External URLs get a single HEAD request each
 * (low concurrency). Set CONTENT_QA_SKIP_HTTP=1 to skip live HTTP checks.
 */
import { mkdirSync, writeFileSync, existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { authorEntryId } from '../src/content/author-id.ts';
import { FRONTMATTER_SECTIONS, HABITATS, LEGACY_SECTIONS } from '../src/lib/habitats.ts';
import { postSchema } from '../src/content/post-schema.ts';
import { SERIES } from '../src/data/series.ts';
import { buildTopics, topicKey, TOPIC_MIN_STORIES } from '../src/lib/topics.ts';
import { lessonKitFilename } from '../src/lib/lesson-kit.ts';
import { DESCRIPTION_SOFT_MAX } from './bot-preflight.mjs';
import { readFrontmatter } from './frontmatter.mjs';
import { postSlugs } from './data-files.mjs';
import { SLUG, SLUG_MAX_LENGTH } from './slug.mjs';

const ROOT = join(fileURLToPath(new URL('.', import.meta.url)), '..');
const POSTS_DIR = join(ROOT, 'src/content/posts');
const AUTHORS_DIR = join(ROOT, 'src/content/authors');
const DIAGRAMS_DIR = join(ROOT, 'public/diagrams');
const LESSONKITS_DIR = join(ROOT, 'public/lessonkits');
const SITE = 'https://aitamer.news';

/** Typical search-result snippet cap (characters). */
export const DESCRIPTION_SEO_MAX = 160;
/** Zod post contract ceiling for `description`. */
export const DESCRIPTION_SCHEMA_MAX = 400;

const SERIES_SLUGS = new Set(SERIES.map((s) => s.slug));
const SECTION_SEGMENTS = new Set([...HABITATS, ...Object.keys(LEGACY_SECTIONS)]);

/** @typedef {{ file: string, line: number, issue: string, fix: string, kind: string }} Finding */

const MARKDOWN_LINK = /\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
const AUTO_LINK = /<((?:https?:\/\/|\/)[^>]+)>/g;
const HREF_ATTR = /\bhref=["']([^"']+)["']/gi;

const HERO_ALT_LETTERING = [
  { name: 'lettering-disclaimer', re: /\bno (?:lettering|text|printed words|signature|words)\b/i },
  { name: 'describes-visible-text', re: /\b(?:reads|says|spells|shows the (?:words|text)|labeled as|labelled as|caption reads|inscribed|lettering)\b/i },
  { name: 'url-or-mark-in-alt', re: /(?:https?:\/\/|©|aitamer\.news)/i },
  { name: 'quoted-words-in-alt', re: /["'‘’][^"'‘’]{2,80}["'‘’]/ },
];

const SERIES_PROMO = [
  { name: 'coming-tomorrow', re: /coming tomorrow/i },
  { name: 'next-lesson-teaser-line', re: /^Next:\s*.+$/m },
];

/** @param {string} body @param {number} index @returns {number} */
function lineAt(body, index) {
  return body.slice(0, index).split('\n').length;
}

/** @param {string} href */
function sitePathFromHref(href) {
  const trimmed = href.trim();
  if (!trimmed || trimmed.startsWith('#') || /^(?:mailto|tel|sms|javascript|data|blob):/i.test(trimmed)) return null;
  try {
    const url = trimmed.startsWith('/') ? new URL(trimmed, SITE) : new URL(trimmed);
    if (url.origin !== new URL(SITE).origin) return { external: url.href };
    return { path: decodeURIComponent(url.pathname) };
  } catch {
    return { bad: trimmed };
  }
}

/** @returns {Set<string>} keys `postSlug/diagram.svg` */
function diagramIndex() {
  const out = new Set();
  if (!existsSync(DIAGRAMS_DIR)) return out;
  for (const postDir of readdirSync(DIAGRAMS_DIR, { withFileTypes: true })) {
    if (!postDir.isDirectory()) continue;
    const folder = join(DIAGRAMS_DIR, postDir.name);
    for (const f of readdirSync(folder)) {
      if (f.endsWith('.svg')) out.add(`${postDir.name}/${f}`);
    }
  }
  return out;
}

/** @returns {Set<string>} */
function authorIdSet() {
  const ids = new Set();
  for (const entry of readdirSync(AUTHORS_DIR, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile() || !/\.mdx?$/.test(entry.name)) continue;
    const file = relative(AUTHORS_DIR, join(entry.parentPath, entry.name)).split(sep).join('/');
    ids.add(authorEntryId({ entry: file }));
  }
  return ids;
}

/** @param {string} s */
function normalizeTitle(s) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

/** @param {string} body @param {(href: string, index: number) => void} visit */
function walkLinks(body, visit) {
  for (const re of [MARKDOWN_LINK, AUTO_LINK, HREF_ATTR]) {
    re.lastIndex = 0;
    let m;
    while ((m = re.exec(body)) !== null) visit(m[1], m.index);
  }
}

/**
 * @param {object} opts
 * @returns {Promise<{ findings: Finding[], posts: number, byKind: Map<string, number> }>}
 */
export async function runContentQaAudit(opts = {}) {
  const skipHttp = opts.skipHttp ?? process.env.CONTENT_QA_SKIP_HTTP === '1';
  const posts = [];
  const slugs = postSlugs(POSTS_DIR);
  const diagrams = diagramIndex();
  const authors = authorIdSet();
  /** @type {Finding[]} */
  const findings = [];
  /** @type {Set<string>} */
  const externals = new Set();
  /** @type {{ file: string, line: number, slug: string }[]} */
  const pendingTopicLinks = [];

  const add = (file, line, kind, issue, fix) => findings.push({ file, line, kind, issue, fix });

  for (const name of readdirSync(POSTS_DIR).sort()) {
    if (!/\.mdx?$/.test(name)) continue;
    const file = `src/content/posts/${name}`;
    const slug = name.replace(/\.mdx?$/, '');
    const text = readFileSync(join(POSTS_DIR, name), 'utf8');
    let fm;
    try {
      fm = readFrontmatter(text);
    } catch (/** @type {any} */ err) {
      add(file, 1, 'frontmatter', `Frontmatter parse error: ${err.message ?? err}`, 'Fix YAML fence and parsing issues so readFrontmatter succeeds.');
      continue;
    }
    if (fm === null) {
      add(file, 1, 'frontmatter', 'Missing or unreadable frontmatter fence', 'Add a valid --- YAML --- block.');
      continue;
    }
    const data = fm.data;
    const body = text.slice(fm.end).replace(/^\n?---[ \t]*\n?/, '');
    const fmLineOffset = text.slice(0, fm.end).split('\n').length;

    if (!SLUG.test(slug) || slug.length > SLUG_MAX_LENGTH) {
      add(file, 1, 'slug', `File slug "${slug}" fails slug rules (max ${SLUG_MAX_LENGTH})`, 'Rename the file to a valid lowercase slug.');
    }

    const parsed = postSchema.safeParse(data);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const path = issue.path.join('.') || '(root)';
        add(file, 1, 'schema', `Schema: ${path}: ${issue.message}`, 'Align frontmatter with POST.md / post.schema.json.');
      }
    }

    if (data.section != null && !FRONTMATTER_SECTIONS.includes(data.section)) {
      add(file, fmLineOffset, 'section', `section ${JSON.stringify(data.section)} is not a valid habitat or alias`, `Use one of: ${FRONTMATTER_SECTIONS.join(', ')}`);
    }

    if (data.series != null && !SERIES_SLUGS.has(String(data.series))) {
      add(file, fmLineOffset, 'series', `series ${JSON.stringify(data.series)} is not in src/data/series.json`, 'Add the series to the catalog or fix the slug.');
    }

    if (data.author != null && !authors.has(String(data.author))) {
      add(file, fmLineOffset, 'author', `author ${JSON.stringify(data.author)} has no profile under src/content/authors/`, 'Create the author file or fix the id.');
    }

    const hero = typeof data.heroImage === 'string' ? data.heroImage.trim() : '';
    const alt = typeof data.heroAlt === 'string' ? data.heroAlt.trim() : '';
    if (!hero) {
      add(file, fmLineOffset, 'hero', 'heroImage missing or empty', 'Set heroImage to the media-host JPEG URL.');
    }
    if (hero && !alt) {
      add(file, fmLineOffset, 'hero', 'heroAlt missing or empty while heroImage is set', 'Add one sentence describing what the picture shows (not lettering).');
    }
    if (alt) {
      for (const { name: pat, re } of HERO_ALT_LETTERING) {
        if (re.test(alt)) {
          add(file, fmLineOffset, 'hero-alt-lettering', `heroAlt matches lettering pattern (${pat})`, 'Describe visible objects and composition only; do not mention text, URLs or disclaimers about lettering.');
          break;
        }
      }
    }

    const description = String(data.description ?? '');
    if (description.length > DESCRIPTION_SCHEMA_MAX) {
      add(file, fmLineOffset, 'description', `description is ${description.length} chars (schema max ${DESCRIPTION_SCHEMA_MAX})`, `Shorten to ${DESCRIPTION_SCHEMA_MAX} characters or fewer.`);
    } else if (description.length > DESCRIPTION_SOFT_MAX) {
      add(file, fmLineOffset, 'description', `description is ${description.length} chars (house soft max ${DESCRIPTION_SOFT_MAX})`, 'Shorten to one or two plain sentences under the soft max.');
    }
    if (description.length > DESCRIPTION_SEO_MAX) {
      add(file, fmLineOffset, 'seo-description', `description is ${description.length} chars (SEO snippet guidance ${DESCRIPTION_SEO_MAX})`, 'Tighten the opening for meta/search snippets.');
    }

    const pub = data.pubDate instanceof Date ? data.pubDate : data.pubDate ? new Date(data.pubDate) : null;
    const updated = data.updatedDate instanceof Date ? data.updatedDate : data.updatedDate ? new Date(data.updatedDate) : null;
    if (pub && Number.isNaN(pub.valueOf())) {
      add(file, fmLineOffset, 'date', 'pubDate is not a valid date', 'Use YYYY-MM-DD or an ISO-8601 UTC timestamp.');
    }
    if (updated && pub && !Number.isNaN(updated.valueOf()) && !Number.isNaN(pub.valueOf()) && updated < pub) {
      add(file, fmLineOffset, 'date', 'updatedDate is before pubDate', 'Fix updatedDate or remove it.');
    }

    if (data.lessonKit?.id) {
      const kitId = data.lessonKit.id;
      const cheat = lessonKitFilename(kitId, 'cheatsheet', 'pdf');
      if (!existsSync(join(LESSONKITS_DIR, cheat))) {
        add(file, fmLineOffset, 'lessonkit', `lessonKit.id ${JSON.stringify(kitId)} but ${cheat} is missing under public/lessonkits/`, 'Run lesson-kit build or fix lessonKit.id.');
      }
    }

    if (data.series) {
      for (const { name: pat, re } of SERIES_PROMO) {
        re.lastIndex = 0;
        const match = re.exec(body);
        if (match) {
          const line = fmLineOffset + lineAt(body, match.index);
          add(file, line, 'series-promo', `Series lesson still has promo/teaser (${pat})`, 'Replace with a timeless next-part link or remove stale "coming tomorrow" copy.');
        }
      }
    }

    posts.push({
      id: slug,
      title: String(data.title ?? ''),
      description,
      draft: data.draft === true,
      withdrawn: Boolean(data.withdrawn),
      tags: Array.isArray(data.tags) ? data.tags : [],
      body,
      file,
      fmLineOffset,
    });

    const collectHref = (href, index) => {
      const resolved = sitePathFromHref(href);
      const line = fmLineOffset + lineAt(body, index);
      if (!resolved) return;
      if (resolved.bad) {
        add(file, line, 'link-syntax', `Unparseable link ${JSON.stringify(resolved.bad)}`, 'Fix URL syntax.');
        return;
      }
      if (resolved.external) {
        externals.add(resolved.external);
        return;
      }
      const path = resolved.path.replace(/\/$/, '') || '/';
      const postMatch = /^\/posts\/([^/]+)$/.exec(path);
      if (postMatch) {
        if (!slugs.has(postMatch[1])) add(file, line, 'internal-link', `Link to missing post /posts/${postMatch[1]}/`, 'Fix slug or publish the target post.');
        return;
      }
      const seriesMatch = /^\/series\/([^/]+)$/.exec(path);
      if (seriesMatch) {
        if (!SERIES_SLUGS.has(seriesMatch[1])) add(file, line, 'internal-link', `Link to missing series /series/${seriesMatch[1]}/`, 'Add series to catalog or fix URL.');
        return;
      }
      const sectionMatch = /^\/section\/([^/]+)$/.exec(path);
      if (sectionMatch) {
        if (!SECTION_SEGMENTS.has(sectionMatch[1])) add(file, line, 'internal-link', `Link to unknown section /section/${sectionMatch[1]}/`, 'Use a habitat or legacy section slug.');
        return;
      }
      const topicMatch = /^\/topics\/([^/]+)$/.exec(path);
      if (topicMatch) {
        pendingTopicLinks.push({ file, line, slug: topicMatch[1] });
        return;
      }
      const diagramMatch = /^\/diagrams\/([^/]+)\/([^/]+\.svg)$/.exec(path);
      if (diagramMatch) {
        const key = `${diagramMatch[1]}/${diagramMatch[2]}`;
        if (!diagrams.has(key)) add(file, line, 'internal-link', `Link to missing diagram /diagrams/${key}`, 'Add SVG under public/diagrams/ or fix path.');
        return;
      }
      const kitMatch = /^\/lessonkits\/([^/]+)$/.exec(path);
      if (kitMatch) {
        if (!existsSync(join(LESSONKITS_DIR, kitMatch[1]))) {
          add(file, line, 'internal-link', `Link to missing lesson kit file /lessonkits/${kitMatch[1]}`, 'Build lesson kits or fix filename.');
        }
        return;
      }
      const authorMatch = /^\/authors\/([^/]+)$/.exec(path);
      if (authorMatch && !authors.has(authorMatch[1])) {
        add(file, line, 'internal-link', `Link to missing author /authors/${authorMatch[1]}/`, 'Add author profile or fix link.');
      }
    };

    walkLinks(body, collectHref);
    if (Array.isArray(data.sources)) {
      for (const source of data.sources) {
        if (source?.url) collectHref(String(source.url), 0);
      }
    }
  }

  const livePosts = posts.filter((p) => !p.draft && !p.withdrawn);
  const topicSlugSet = new Set(buildTopics(livePosts, TOPIC_MIN_STORIES).map((t) => t.slug));
  const tagKeys = new Set();
  for (const p of livePosts) {
    for (const tag of p.tags) tagKeys.add(topicKey(tag));
  }
  for (const { file, line, slug: topicSlug } of pendingTopicLinks) {
    if (!topicSlugSet.has(topicSlug)) {
      const fix = tagKeys.has(topicSlug)
        ? `Only ${TOPIC_MIN_STORIES}+ stories get a topic page; link to /topics/ may 404 until the tag qualifies.`
        : 'Fix topic slug or use a tag that exists on at least one story.';
      add(file, line, 'internal-link', `Link to /topics/${topicSlug}/ is not a live topic page slug`, fix);
    }
  }

  const byNorm = new Map();
  for (const p of posts) {
    const norm = normalizeTitle(p.title);
    if (!norm) continue;
    const list = byNorm.get(norm) ?? [];
    list.push(p);
    byNorm.set(norm, list);
  }
  for (const group of byNorm.values()) {
    if (group.length > 1) {
      for (const p of group) {
        add(p.file, 1, 'duplicate-title', `Duplicate normalized title shared with ${group.filter((x) => x.id !== p.id).map((x) => x.id).join(', ')}`, 'Distinguish titles or merge duplicate posts.');
      }
    }
  }
  for (let i = 0; i < posts.length; i += 1) {
    for (let j = i + 1; j < posts.length; j += 1) {
      const a = posts[i];
      const b = posts[j];
      if (a.title === b.title && a.id !== b.id) {
        add(a.file, 1, 'duplicate-title', `Exact duplicate title with ${b.id}`, 'Change one title.');
        add(b.file, 1, 'duplicate-title', `Exact duplicate title with ${a.id}`, 'Change one title.');
      }
      const na = normalizeTitle(a.title);
      const nb = normalizeTitle(b.title);
      if (na && nb && na !== nb && (na.includes(nb) || nb.includes(na)) && Math.abs(na.length - nb.length) < 15) {
        add(a.file, 1, 'near-duplicate-title', `Near-duplicate title with ${b.id}`, 'Review whether titles should diverge more.');
      }
    }
  }

  for (const url of externals) {
    try {
      // eslint-disable-next-line no-new
      new URL(url);
    } catch {
      add('(external)', 0, 'link-syntax', `Malformed external URL ${JSON.stringify(url)}`, 'Fix source URL syntax.');
    }
  }

  if (!skipHttp && externals.size > 0) {
    /** @type {Map<string, string>} hostname → sample URL */
    const byHost = new Map();
    for (const url of externals) {
      try {
        const host = new URL(url).hostname;
        if (!byHost.has(host)) byHost.set(host, url);
      } catch {
        /* syntax finding above */
      }
    }
    const probes = [...byHost.entries()].sort((a, b) => a[0].localeCompare(b[0]));
    const concurrency = 3;
    let cursor = 0;
    const checkHost = async ([host, url]) => {
      try {
        let res = await fetch(url, { method: 'HEAD', redirect: 'follow', signal: AbortSignal.timeout(12_000) });
        if (res.status === 405 || res.status === 501) {
          res = await fetch(url, { method: 'GET', redirect: 'follow', signal: AbortSignal.timeout(12_000), headers: { Range: 'bytes=0-0' } });
        }
        /* A 4xx on one URL is not proof the host is dead; only network/TLS failures count. */
      } catch (/** @type {any} */ err) {
        const msg = err?.cause?.code ?? err?.message ?? String(err);
        if (/ENOTFOUND|ECONNREFUSED|EAI_AGAIN|certificate|timeout|UND_ERR/i.test(msg)) {
          add('(external)', 0, 'external-dead', `Host ${host} unreachable (${msg}); probe was ${url}`, 'DNS, TLS or connection failure; replace links or confirm the host still exists.');
        }
      }
    };
    const workers = Array.from({ length: concurrency }, async () => {
      while (cursor < probes.length) {
        const i = cursor;
        cursor += 1;
        if (i >= probes.length) break;
        await checkHost(probes[i]);
      }
    });
    await Promise.all(workers);
  }

  const byKind = new Map();
  for (const f of findings) byKind.set(f.kind, (byKind.get(f.kind) ?? 0) + 1);
  const hostsProbed = skipHttp
    ? 0
    : [...new Set([...externals].map((u) => { try { return new URL(u).hostname; } catch { return ''; } }).filter(Boolean))].length;
  return { findings, posts: posts.length, byKind, externalUrlsChecked: externals.size, hostsProbed };
}

/**
 * @param {{ findings: Finding[], posts: number, byKind: Map<string, number>, externalUrlsChecked: number, hostsProbed: number }} result
 */
export function formatQaReport(result, reportDate = '2026-12-01') {
  const when = reportDate;
  const kinds = [...result.byKind.entries()].sort((a, b) => b[1] - a[1]);
  const lines = [
    `# Content QA audit (${when})`,
    '',
    'Read-only sweep of all posts in `src/content/posts/`, produced by `scripts/content-qa-audit.mjs`. No post files were modified.',
    '',
    '## Summary',
    '',
    `- Posts scanned: **${result.posts}**`,
    `- Total findings: **${result.findings.length}**`,
    `- Unique external URLs in corpus: **${result.externalUrlsChecked}**`,
    `- External hosts probed (one HEAD per host): **${result.hostsProbed}**`,
    '',
    '### Counts by issue kind',
    '',
    '| Kind | Count |',
    '| --- | ---: |',
    ...kinds.map(([k, n]) => `| ${k} | ${n} |`),
    '',
    '## Findings',
    '',
    '| File | Line | Issue | Suggested fix |',
    '| --- | ---: | --- | --- |',
    ...result.findings
      .sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line || a.kind.localeCompare(b.kind))
      .map((f) => `| ${f.file} | ${f.line} | ${f.issue.replace(/\|/g, '\\|')} | ${f.fix.replace(/\|/g, '\\|')} |`),
    '',
  ];
  return `${lines.join('\n')}\n`;
}

async function main() {
  const outArg = process.argv.indexOf('--out');
  const outPath = outArg >= 0 ? process.argv[outArg + 1] : null;
  const result = await runContentQaAudit();
  for (const [kind, count] of [...result.byKind.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12)) {
    console.log(`${kind}: ${count}`);
  }
  console.log(`posts: ${result.posts}, findings: ${result.findings.length}, externals: ${result.externalUrlsChecked}, hosts probed: ${result.hostsProbed}`);
  if (outPath) {
    const abs = join(ROOT, outPath);
    mkdirSync(dirname(abs), { recursive: true });
    writeFileSync(abs, formatQaReport(result));
    console.log(`Wrote ${outPath}`);
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}