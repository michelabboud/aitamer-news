#!/usr/bin/env node
/**
 * Build-time generator for `src/data/related.json`. Scores live posts, merges hand overrides in
 * the same file, and writes atomically. Invoked before `astro build` and via `npm run related:generate`.
 */
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFrontmatter } from './frontmatter.mjs';
import { writeFileAtomic } from './pins.mjs';
import {
  RELATED_MODEL,
  buildRelatedLists,
  parseRelatedFile,
} from '../src/lib/related.ts';
import seriesCatalog from '../src/data/series.json' with { type: 'json' };

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const POSTS_DIR = join(ROOT, 'src/content/posts');
const RELATED_PATH = join(ROOT, 'src/data/related.json');
const POST_FILE = /\.mdx?$/;

function loadPosts(now) {
  const posts = [];
  for (const name of readdirSync(POSTS_DIR).sort()) {
    if (!POST_FILE.test(name)) continue;
    const slug = name.replace(POST_FILE, '');
    const fm = readFrontmatter(readFileSync(join(POSTS_DIR, name), 'utf8'));
    if (fm === null) throw new Error(`related: ${slug} has no frontmatter`);
    const { data } = fm;
    const pubDate = data.pubDate instanceof Date ? data.pubDate : new Date(data.pubDate);
    const live =
      data.draft !== true &&
      !Number.isNaN(pubDate.valueOf()) &&
      pubDate.valueOf() <= now.valueOf() &&
      !data.withdrawn;
    if (!live) continue;
    posts.push({
      id: slug,
      section: String(data.section ?? 'general'),
      subsection: typeof data.subsection === 'string' && data.subsection ? data.subsection : undefined,
      tags: Array.isArray(data.tags) ? data.tags.filter((tag) => typeof tag === 'string') : [],
      series: typeof data.series === 'string' && data.series ? data.series : undefined,
      seriesOrder: Number.isInteger(data.series_order) ? data.series_order : undefined,
      pubDate,
      draft: data.draft === true,
      withdrawn: Boolean(data.withdrawn),
    });
  }
  return posts;
}

function loadExistingOverrides() {
  try {
    const text = readFileSync(RELATED_PATH, 'utf8');
    return parseRelatedFile(JSON.parse(text)).overrides;
  } catch (error) {
    if (error.code === 'ENOENT') {
      return { blockEverywhere: [], posts: {} };
    }
    throw error;
  }
}

function liveSetDigest(posts) {
  const slugs = posts.map((post) => post.id).sort();
  return `sha256:${createHash('sha256').update(slugs.join('\n')).digest('hex')}`;
}

export function generateRelated(now = new Date()) {
  const posts = loadPosts(now);
  const overrides = loadExistingOverrides();
  const lists = buildRelatedLists({ posts, catalog: seriesCatalog, now, overrides });
  return {
    version: 1,
    model: RELATED_MODEL,
    overrides,
    generatedAt: now.toISOString(),
    liveSetDigest: liveSetDigest(posts),
    posts: lists,
  };
}

export function writeRelatedFile(doc) {
  const text = `${JSON.stringify(doc, null, 2)}\n`;
  writeFileAtomic(RELATED_PATH, text);
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const doc = generateRelated();
  writeRelatedFile(doc);
  const count = Object.keys(doc.posts).length;
  console.log(`related:generate: wrote ${count} lists to src/data/related.json`);
}