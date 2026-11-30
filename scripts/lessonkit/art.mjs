// Resolve cover art for lesson-kit PDFs without requiring JPEGs under src/lessonkits/art/ in git.
//
// Priority:
//   1. src/lessonkits/<art.file> when present (legacy in-repo copies)
//   2. src/lessonkits/.art-cache/<basename> (gitignored local cache)
//   3. heroImage URL from the lesson post at lesson.source (downloaded into .art-cache)

import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { readFrontmatter } from '../frontmatter.mjs';

export const ART_CACHE_DIR = '.art-cache';

/** @param {string} root repo root */
export function artCacheDir(root) {
  return path.join(root, 'src/lessonkits', ART_CACHE_DIR);
}

/** @param {string} root @param {string} artFile value of art.file in kit JSON */
export function committedArtPath(root, artFile) {
  return path.join(root, 'src/lessonkits', artFile);
}

/** @param {string} root @param {string} artFile */
export function cacheArtPath(root, artFile) {
  return path.join(artCacheDir(root), path.basename(artFile));
}

/**
 * @param {string} root
 * @param {string} sourceRel path from kit JSON lesson.source
 * @returns {Promise<string>} absolute hero image URL
 */
export async function heroImageUrl(root, sourceRel) {
  const postPath = path.join(root, sourceRel);
  if (!existsSync(postPath)) throw new Error(`post not found: ${sourceRel}`);
  const text = await readFile(postPath, 'utf8');
  const fm = readFrontmatter(text);
  if (fm === null) throw new Error(`no frontmatter in ${sourceRel}`);
  const hero = fm.data.heroImage;
  if (typeof hero !== 'string' || !hero.trim()) throw new Error(`no heroImage in ${sourceRel}`);
  return hero.trim().replace(/^["']|["']$/g, '');
}

/**
 * @param {string} cachePath
 * @param {string} url
 */
export async function fetchToCache(cachePath, url) {
  await mkdir(path.dirname(cachePath), { recursive: true });
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 100) throw new Error('response too small to be an image');
  await writeFile(cachePath, buf);
  return cachePath;
}

/**
 * @param {string} slug
 * @param {string} artFile
 * @param {string} root
 * @param {string} detail
 */
export function artResolveError(slug, artFile, root, detail) {
  const base = path.basename(artFile);
  const cache = path.join('src/lessonkits', ART_CACHE_DIR, base);
  return new Error(
    `${slug}: cover art missing (${detail}).\n`
    + `  Kit JSON art.file is "${artFile}". Supply cover art one of these ways:\n`
    + `  • Place ${base} in ${cache} (gitignored; reused on later builds).\n`
    + `  • Point lesson.source at the post and let the builder download its heroImage (needs network on first build).\n`
    + `  • Legacy: commit JPEG at src/lessonkits/${artFile} (discouraged; kits admission rejects new raster files).`,
  );
}

/**
 * @param {{ root: string, slug: string, data: Record<string, unknown>, fetchHero?: boolean }} opts
 * @returns {Promise<{ path: string, source: 'committed' | 'cache' | 'hero' }>}
 */
export async function resolveCoverArt({ root, slug, data, fetchHero = true }) {
  const art = /** @type {{ file?: string }} */ (data.art);
  const artFile = art?.file;
  if (typeof artFile !== 'string' || !artFile) {
    throw new Error(`${slug}: kit JSON is missing art.file`);
  }

  const committed = committedArtPath(root, artFile);
  if (existsSync(committed)) return { path: committed, source: 'committed' };

  const cached = cacheArtPath(root, artFile);
  if (existsSync(cached)) return { path: cached, source: 'cache' };

  if (!fetchHero) {
    throw artResolveError(slug, artFile, root, 'not found locally and --no-fetch-art set');
  }

  const lesson = /** @type {{ source?: string }} */ (data.lesson);
  const source = lesson?.source;
  if (typeof source !== 'string' || !source) {
    throw artResolveError(slug, artFile, root, 'lesson.source missing');
  }

  let url;
  try {
    url = await heroImageUrl(root, source);
  } catch (err) {
    throw artResolveError(slug, artFile, root, err.message);
  }

  try {
    await fetchToCache(cached, url);
    return { path: cached, source: 'hero' };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    throw artResolveError(slug, artFile, root, `download failed for ${url} (${msg})`);
  }
}