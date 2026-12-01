import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { test } from 'node:test';
import { generateRelated } from './generate-related.mjs';

test('generateRelated preserves overrides and writes scored posts', () => {
  const doc = generateRelated(new Date('2026-11-30T12:00:00Z'));
  assert.equal(doc.version, 1);
  assert.ok(Object.keys(doc.posts).length > 0);
  assert.ok(typeof doc.liveSetDigest === 'string');
  assert.deepEqual(doc.overrides.blockEverywhere, []);
});