import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync, mkdirSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { SOURCE_DIR, TARGET_DIR, compareTrees, describe, main, syncTrees } from './sync-agent-skills.mjs';
import { quietly, tempDir } from './test-support.mjs';

function put(root, file, text) {
  mkdirSync(join(root, file, '..'), { recursive: true });
  writeFileSync(join(root, file), text);
}

function fixture() {
  const dir = tempDir('skill-sync-');
  const source = join(dir, 'claude');
  const target = join(dir, 'agents');
  put(source, 'pub/SKILL.md', 'skill\n');
  put(source, 'pub/references/01.md', 'one\n');
  return { source, target };
}

test('the repo ships the Codex skill copy identical to the Claude Code copy', () => {
  const diff = compareTrees(SOURCE_DIR, TARGET_DIR);
  assert.deepEqual(describe(diff), [], 'run npm run sync:skills and commit .agents/skills');
});

test('a missing target is reported file by file, then written by the sync', () => {
  const { source, target } = fixture();
  assert.deepEqual(compareTrees(source, target), { missing: ['pub/SKILL.md', 'pub/references/01.md'], differ: [], extra: [] });
  assert.deepEqual(syncTrees(source, target), { written: ['pub/SKILL.md', 'pub/references/01.md'], extra: [] });
  assert.equal(readFileSync(join(target, 'pub/references/01.md'), 'utf8'), 'one\n');
  assert.deepEqual(compareTrees(source, target), { missing: [], differ: [], extra: [] });
});

test('a changed byte is a difference and the sync overwrites only that file', () => {
  const { source, target } = fixture();
  syncTrees(source, target);
  put(target, 'pub/SKILL.md', 'skill \n');
  assert.deepEqual(compareTrees(source, target).differ, ['pub/SKILL.md']);
  assert.deepEqual(syncTrees(source, target).written, ['pub/SKILL.md']);
  assert.equal(readFileSync(join(target, 'pub/SKILL.md'), 'utf8'), 'skill\n');
});

test('a target file with no source is reported and never deleted', () => {
  const { source, target } = fixture();
  syncTrees(source, target);
  put(target, 'pub/references/old.md', 'stale\n');
  const exit = quietly(() => main([], source, target)).result;
  assert.equal(exit, 1);
  assert.ok(existsSync(join(target, 'pub/references/old.md')));
  assert.match(describe(compareTrees(source, target), 'x').join('\n'), /x\/pub\/references\/old\.md: has no source/);
});

test('--check exits 1 on any difference and 0 when the trees match', () => {
  const { source, target } = fixture();
  assert.equal(quietly(() => main(['--check'], source, target)).result, 1);
  assert.equal(existsSync(target), false, '--check writes nothing');
  quietly(() => main([], source, target));
  assert.equal(quietly(() => main(['--check'], source, target)).result, 0);
});

test('a symbolic link in a skill folder is refused', () => {
  const { source, target } = fixture();
  symlinkSync('SKILL.md', join(source, 'pub/link.md'));
  assert.throws(() => compareTrees(source, target), /symbolic links are not allowed/);
});
