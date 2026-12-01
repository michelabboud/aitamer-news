import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, mkdir, readFile, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import {
  artCacheDir,
  cacheArtPath,
  committedArtPath,
  heroImageUrl,
  resolveCoverArt,
} from './lessonkit/art.mjs';

test('heroImageUrl reads the lesson post heroImage', async () => {
  const url = await heroImageUrl(process.cwd(), 'src/content/posts/k8s-from-zero-05-kubectl-essentials.md');
  assert.match(url, /^https:\/\//);
  assert.match(url, /\.jpg$/);
});

test('resolveCoverArt uses committed art when present', async () => {
  const root = process.cwd();
  const data = JSON.parse(await readFile(join(root, 'src/lessonkits/k8s-02.json'), 'utf8'));
  const { path: artPath, source } = await resolveCoverArt({ root, slug: 'k8s-02', data, fetchHero: false });
  assert.equal(source, 'committed');
  assert.equal(artPath, committedArtPath(root, data.art.file));
});

test('resolveCoverArt uses cache when committed art is absent', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'lessonkit-art-'));
  t.after(async () => { if (existsSync(root)) await rm(root, { recursive: true, force: true }); });
  const slug = 'test-01';
  const artFile = 'art/art-test-01.jpg';
  const sourceRel = 'src/content/posts/k8s-from-zero-05-kubectl-essentials.md';
  await mkdir(join(root, 'src/content/posts'), { recursive: true });
  await writeFile(join(root, sourceRel), await readFile(join(process.cwd(), sourceRel), 'utf8'));
  const data = { art: { file: artFile }, lesson: { source: sourceRel } };

  await assert.rejects(
    () => resolveCoverArt({ root, slug, data, fetchHero: false }),
    /cover art missing/,
  );

  const cached = cacheArtPath(root, artFile);
  await mkdir(artCacheDir(root), { recursive: true });
  await writeFile(cached, Buffer.alloc(200, 0xff));
  const hit = await resolveCoverArt({ root, slug, data, fetchHero: false });
  assert.equal(hit.source, 'cache');
  assert.ok(existsSync(hit.path));
});