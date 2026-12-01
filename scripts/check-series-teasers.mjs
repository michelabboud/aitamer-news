#!/usr/bin/env node
/**
 * Warn when a series lesson body carries teaser or promo text (part of `npm run check:posts`).
 *
 *   node scripts/check-series-teasers.mjs           print a warning per teaser line, exit 0
 *   node scripts/check-series-teasers.mjs --strict  the same list, exit 1 (for when this becomes a gate)
 *
 * Michel's rule (2026-11-30): a lesson in a series (`series` set in frontmatter) keeps "what comes
 * next" out of its body. Lines such as "Part 7 is coming tomorrow" go stale the day after and need
 * an edit. The article page renders the next lesson from series data and `pubDate` instead.
 * References to other lessons inside an explanation ("part 5 covers JSONPath") are fine and are
 * not matched. Fenced code blocks are skipped.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const POSTS_DIR = 'src/content/posts';

export const TEASER_PATTERNS = Object.freeze([
  { name: '"coming tomorrow" or "publishes tomorrow"', re: /\b(?:coming|publishes|published|out|lands|arrives|goes live)\s+tomorrow\b/i },
  { name: '"next time" as a sign-off', re: /\b(?:see you|until|till)\s+next time\b|\bnext time\b(?=\s*[,.!:;)]|\s+(?:we|I)\b)/i },
  { name: '"in the next lesson/part"', re: /\bin\s+(?:the\s+)?next\s+(?:lesson|part|episode|instal{1,2}ment|chapter)\b/i },
  { name: '"stay tuned"', re: /\bstay\s+tuned\b/i },
  { name: 'a "Part N is coming" promise', re: /\b(?:part|lesson|episode)\s+\d+\s+(?:is\s+coming|comes\s+(?:out\s+)?(?:tomorrow|next|soon)|is\s+out\s+(?:tomorrow|soon)|will\s+(?:publish|be\s+out|arrive|land))\b/i },
  { name: 'a next-part paragraph ("Next: ...", "Up next", "Coming up")', re: /^\s*(?:[*_]{1,2})?\s*(?:next\s*:|next\s+up\b|up\s+next\b|coming\s+(?:up|next)\b|next\s+(?:lesson|part|episode)\s*[:,]|read\s+next\s*:)/i },
]);

/** The body after the frontmatter, and the 1-based file line it starts on. */
export function splitBody(text) {
  const match = /^---\r?\n[\s\S]*?\r?\n---\r?\n/.exec(text);
  if (!match) return { body: text, firstLine: 1 };
  return { body: text.slice(match[0].length), firstLine: match[0].split('\n').length };
}

export function isSeriesLesson(text) {
  const frontmatter = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text)?.[1] ?? '';
  return /^series:\s*["']?[a-z0-9-]+["']?\s*$/m.test(frontmatter);
}

/** Teaser hits in one post: `{ line, name, text }`, with `line` counted in the whole file. */
export function teasersIn(text) {
  const { body, firstLine } = splitBody(text);
  const hits = [];
  let fence = null;
  body.split('\n').forEach((raw, index) => {
    const line = raw.replace(/\r$/, '');
    const marker = /^\s*(`{3,}|~{3,})/.exec(line)?.[1];
    if (marker) {
      if (fence === null) fence = marker[0];
      else if (marker[0] === fence) fence = null;
      return;
    }
    if (fence !== null) return;
    for (const { name, re } of TEASER_PATTERNS) {
      if (re.test(line)) {
        hits.push({ line: firstLine + index, name, text: line.trim() });
        break;
      }
    }
  });
  return hits;
}

/** Warnings for every series lesson under `postsDir`; empty means none found. */
export function seriesTeaserProblems(postsDir = POSTS_DIR) {
  const problems = [];
  for (const name of readdirSync(postsDir).sort()) {
    if (!/\.mdx?$/.test(name)) continue;
    const text = readFileSync(join(postsDir, name), 'utf8');
    if (!isSeriesLesson(text)) continue;
    for (const hit of teasersIn(text)) {
      const shown = hit.text.length > 120 ? `${hit.text.slice(0, 117)}...` : hit.text;
      problems.push(`${join(postsDir, name)}:${hit.line}: ${hit.name}: ${shown}`);
    }
  }
  return problems;
}

export function main(postsDir = POSTS_DIR, strict = false) {
  const problems = seriesTeaserProblems(postsDir);
  if (problems.length === 0) {
    console.log('check-series-teasers: no series lesson body carries teaser text.');
    return 0;
  }
  console.warn(`check-series-teasers: ${problems.length} teaser line(s) in series lesson bodies (a warning, not a failure). The page renders the next lesson itself; remove these lines:`);
  for (const problem of problems) console.warn(`  ${problem}`);
  return strict ? 1 : 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1] && existsSync(POSTS_DIR)) {
  process.exitCode = main(POSTS_DIR, process.argv.includes('--strict'));
}
