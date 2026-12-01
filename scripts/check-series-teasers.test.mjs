import assert from 'node:assert/strict';
import test from 'node:test';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { isSeriesLesson, main, seriesTeaserProblems, teasersIn } from './check-series-teasers.mjs';
import { tempDir } from './test-support.mjs';

const lesson = (body, extra = 'series: k8s-from-zero\nseries_order: 7\n') => `---\ntitle: T\n${extra}corrections:\n  - text: "We said part 3 was coming tomorrow."\n---\n\n${body}\n`;
const names = (body) => teasersIn(lesson(body)).map(({ name }) => name);

test('each teaser shape is flagged', () => {
  for (const body of [
    'Next: Kubernetes from Zero, part 8, Services, coming tomorrow.',
    '**Next: part 2 of 6, "Inside the index". It publishes tomorrow, 29 September.**',
    'That is all for today. See you next time.',
    'In the next lesson we will add a Service.',
    'In the next part, you build a lab.',
    'Stay tuned for the storage arc.',
    'Part 7 is coming tomorrow.',
    'Next: [Kubernetes from Zero, part 2: a tour](https://aitamer.news/posts/k8s-from-zero-02-architecture-tour/).',
    'Up next: StatefulSets.',
    'Coming up: the first checkpoint lab.',
  ]) assert.equal(names(body).length, 1, body);
});

test('references to other lessons inside an explanation are fine', () => {
  for (const body of [
    'To pull out a single field, use JSONPath (part 5 covers it in depth):',
    'In [part 1](https://aitamer.news/posts/k8s-from-zero-01-what-kubernetes-is/) you started a kind cluster.',
    'Part 7 covers Deployments in depth.',
    '`apply` remembers what you applied last, so next time it knows which fields belong to your file:',
    'Save the one you keep, then ask for a page the next time you need a chart.',
    'Clean up so the Pods do not show up in the next step:',
    '| 1 | Resolution | 720p; 1080p and 4K coming soon |',
  ]) assert.deepEqual(names(body), [], body);
});

test('frontmatter and fenced code are not reader prose, and lines are counted in the whole file', () => {
  const text = lesson('Intro.\n\n```yaml\n# Next: coming tomorrow\n```\n\nStay tuned.');
  const hits = teasersIn(text);
  assert.equal(hits.length, 1);
  assert.equal(text.split('\n')[hits[0].line - 1], 'Stay tuned.');
});

test('only series lessons are checked, and the command warns unless --strict', () => {
  const dir = tempDir('check-series-teasers-');
  writeFileSync(join(dir, 'lesson.md'), lesson('Next: part 8, coming tomorrow.'));
  writeFileSync(join(dir, 'news.md'), lesson('Stay tuned for the vote.', ''));
  writeFileSync(join(dir, 'clean.md'), lesson('Part 5 covers JSONPath.'));
  assert.equal(isSeriesLesson(lesson('x', '')), false);
  const problems = seriesTeaserProblems(dir);
  assert.equal(problems.length, 1);
  assert.match(problems[0], /lesson\.md:\d+: .*coming tomorrow/);
  const warn = console.warn;
  const log = console.log;
  console.warn = () => {};
  console.log = () => {};
  try {
    assert.equal(main(dir), 0);
    assert.equal(main(dir, true), 1);
  } finally {
    console.warn = warn;
    console.log = log;
  }
});
