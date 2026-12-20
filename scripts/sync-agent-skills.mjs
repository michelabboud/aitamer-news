#!/usr/bin/env node
/**
 * Keep the Codex copy of the repo's agent skills identical to the Claude Code copy.
 *
 *   node scripts/sync-agent-skills.mjs          write `.agents/skills/` from `.claude/skills/` (npm run sync:skills)
 *   node scripts/sync-agent-skills.mjs --check  list every difference, exit 1 if there is one
 *
 * `.claude/skills/<skill>/` is the only copy anyone edits. Claude Code reads it there; Codex and
 * other Agent Skills readers read `.agents/skills/<skill>/`, so that folder is generated from it.
 * A hand-kept second copy drifts (the bot manual was written to catch exactly that in other docs),
 * so `npm test` runs the check through `sync-agent-skills.test.mjs`.
 *
 * The sync only creates and overwrites files inside `.agents/skills/`. A file there with no source
 * is never deleted by this script: it is reported and the run exits 1, and a person removes it in
 * the pull request (`git rm`), so a deletion is always a visible, reviewed change.
 */
import { existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export const SOURCE_DIR = '.claude/skills';
export const TARGET_DIR = '.agents/skills';

/** Every regular file under `root`, as sorted forward-slash paths relative to it. Refuses links. */
export function listFiles(root) {
  if (!existsSync(root)) return [];
  const files = [];
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isSymbolicLink()) throw new Error(`${path}: symbolic links are not allowed in a skill folder`);
      if (entry.isDirectory()) walk(path);
      else if (entry.isFile()) files.push(relative(root, path).split(sep).join('/'));
      else throw new Error(`${path}: not a regular file`);
    }
  };
  walk(root);
  return files.sort();
}

/** The differences between the source and target trees. */
export function compareTrees(sourceRoot, targetRoot) {
  const source = listFiles(sourceRoot);
  const target = new Set(listFiles(targetRoot));
  const missing = [];
  const differ = [];
  for (const file of source) {
    if (!target.has(file)) missing.push(file);
    else if (!readFileSync(join(sourceRoot, file)).equals(readFileSync(join(targetRoot, file)))) differ.push(file);
    target.delete(file);
  }
  return { missing, differ, extra: [...target].sort() };
}

export function describe({ missing, differ, extra }, targetRoot = TARGET_DIR) {
  return [
    ...missing.map((file) => `${targetRoot}/${file}: missing (run npm run sync:skills)`),
    ...differ.map((file) => `${targetRoot}/${file}: differs from the .claude copy (run npm run sync:skills)`),
    ...extra.map((file) => `${targetRoot}/${file}: has no source in .claude/skills (remove it with git rm, or add it to the .claude copy)`),
  ];
}

/** Copy missing and changed files; never delete. Returns what was written and what is left over. */
export function syncTrees(sourceRoot, targetRoot) {
  const diff = compareTrees(sourceRoot, targetRoot);
  const written = [...diff.missing, ...diff.differ];
  for (const file of written) {
    const to = join(targetRoot, file);
    if (existsSync(to) && !lstatSync(to).isFile()) throw new Error(`${to}: not a regular file; refusing to overwrite`);
    mkdirSync(dirname(to), { recursive: true });
    writeFileSync(to, readFileSync(join(sourceRoot, file)));
  }
  return { written, extra: diff.extra };
}

export function main(argv = process.argv.slice(2), sourceRoot = SOURCE_DIR, targetRoot = TARGET_DIR) {
  if (argv.includes('--check')) {
    const problems = describe(compareTrees(sourceRoot, targetRoot), targetRoot);
    for (const line of problems) console.error(line);
    if (!problems.length) console.log(`${targetRoot} matches ${sourceRoot}`);
    return problems.length ? 1 : 0;
  }
  const { written, extra } = syncTrees(sourceRoot, targetRoot);
  for (const file of written) console.log(`wrote ${targetRoot}/${file}`);
  for (const line of describe({ missing: [], differ: [], extra }, targetRoot)) console.error(line);
  if (!written.length && !extra.length) console.log(`${targetRoot} already matches ${sourceRoot}`);
  return extra.length ? 1 : 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  process.exitCode = main();
}
