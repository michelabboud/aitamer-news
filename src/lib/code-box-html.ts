/**
 * Wrap highlighted `<pre>` blocks with the code-box chrome. The original `<pre>` bytes stay
 * as the highlighter wrote them. Rail text is escaped. This runs in the story page, after the
 * markdown pipeline, so the rendered-body allowlist still judges the plain highlighted HTML.
 */
import { parseFragment } from 'parse5';
import type { DefaultTreeAdapterMap } from 'parse5';
import type { CodeFence, CodeRail, ExplainRailItem, RailItem } from './code-rail.ts';

type Element = DefaultTreeAdapterMap['element'];

export class CodeBoxError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CodeBoxError';
  }
}

function esc(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const ICONS = {
  explain: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path fill="none" stroke="currentColor" stroke-width="1.6" d="M6 5.5h12v13H6zM8.5 9h7M8.5 12h7M8.5 15h4"/></svg>',
  link: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path fill="none" stroke="currentColor" stroke-width="1.6" d="M8 16l8-8M10 7h7v7"/></svg>',
  calc: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path fill="none" stroke="currentColor" stroke-width="1.6" d="M7 4.5h10v15H7zM9 8h6M9.5 12h.1M12 12h.1M14.5 12h.1M9.5 15h.1M12 15h.1M14.5 15h.1"/></svg>',
} as const;

function preSpans(html: string): { start: number; end: number }[] {
  const fragment = parseFragment(html, { sourceCodeLocationInfo: true });
  const spans: { start: number; end: number }[] = [];
  const walk = (node: { childNodes?: unknown[] }) => {
    for (const child of node.childNodes ?? []) {
      const element = child as Element;
      if (element.tagName === 'pre') {
        const loc = element.sourceCodeLocation;
        if (!loc) throw new CodeBoxError('a rendered <pre> has no source location');
        spans.push({ start: loc.startOffset, end: loc.endOffset });
      }
      if ('childNodes' in element && element.childNodes) walk(element);
    }
  };
  walk(fragment);
  return spans;
}

function commandText(code: string): string {
  return esc(code.replace(/\n$/, ''));
}

interface ExplanationGroup {
  items: ExplainRailItem[];
  target?: { line: number; code: string };
}

/** Join shell continuation lines; keep physical line numbers for accessible names. */
function commandLines(code: string): { line: number; code: string }[] {
  const commands: { line: number; code: string }[] = [];
  let continued = false;
  code.split('\n').forEach((line, index) => {
    if (continued) commands[commands.length - 1].code += `\n${line}`;
    else if (line.trim()) commands.push({ line: index + 1, code: line });
    continued = /\\\s*$/.test(line);
  });
  return commands;
}

/** Only associate a target when every token matches one unambiguous command. */
function explanationGroups(items: readonly RailItem[], code: string): Map<ExplainRailItem, ExplanationGroup> {
  const commands = commandLines(code);
  const byLine = new Map<number, ExplanationGroup>();
  const groups = new Map<ExplainRailItem, ExplanationGroup>();
  for (const item of items) {
    if (item.kind !== 'explain') continue;
    const matches = commands.filter((command) => item.lines.every((line) => command.code.includes(line.token)));
    const target = matches.length === 1 ? matches[0] : commands.length === 1 ? commands[0] : undefined;
    const existing = target ? byLine.get(target.line) : undefined;
    if (existing) {
      existing.items.push(item);
      groups.set(item, existing);
    } else {
      const group = { items: [item], target };
      if (target) byLine.set(target.line, group);
      groups.set(item, group);
    }
  }
  return groups;
}

function explanationLines(items: readonly ExplainRailItem[]): string {
  return items.map((item) => {
    const heading = items.length > 1 ? `<h3>${esc(item.label)}</h3>` : '';
    const lines = item.lines.map((line) => `<li><code>${esc(line.token)}</code> <span>${esc(line.text)}</span></li>`).join('');
    return `${heading}<ol class="codebox__lines">${lines}</ol>`;
  }).join('');
}

function explainBody(items: readonly ExplainRailItem[], code: string, titleId: string, label: string): string {
  return `<h2 id="${titleId}" class="codebox__dialog-title">${esc(label)}</h2><pre class="codebox__command"><code>${commandText(code)}</code></pre>${explanationLines(items)}`;
}

function itemControl(item: RailItem, code: string, box: number, itemIndex: number, group?: ExplanationGroup): { rail: string; extra: string } {
  const dialogId = `codebox-${box}-dialog-${itemIndex}`;
  const titleId = `codebox-${box}-title-${itemIndex}`;
  if (item.kind === 'link') {
    const external = item.href.startsWith('https://');
    const blank = external ? ' target="_blank" rel="noopener noreferrer"' : '';
    const extra = external ? '<span class="sr-only"> (opens in a new tab)</span>' : '';
    return {
      rail: `<a class="codebox__rail-btn" href="${esc(item.href)}"${blank}>${ICONS.link}<span class="sr-only">${esc(item.label)}${extra}</span></a>`,
      extra: '',
    };
  }
  const icon = item.kind === 'explain' ? ICONS.explain : ICONS.calc;
  const items = group?.items ?? (item.kind === 'explain' ? [item] : []);
  const label = item.kind === 'explain'
    ? `${item.label}, code block ${box + 1}, ${group?.target ? `line ${group.target.line}: ${group.target.code.split('\n')[0].trim()}` : `explanation ${itemIndex + 1}`}`
    : item.label;
  const body = item.kind === 'explain'
    ? explainBody(items, code, titleId, label)
    : `<h2 id="${titleId}" class="codebox__dialog-title">${esc(item.label)}</h2><p>The calculator <code>${esc(item.calc)}</code> is not available on this page yet.</p>`;
  const fallback = item.kind === 'explain'
    ? `<details class="codebox__fallback"><summary>${esc(label)}</summary><pre class="codebox__command"><code>${commandText(code)}</code></pre>${explanationLines(items)}</details>`
    : `<details class="codebox__fallback"><summary>${esc(item.label)}</summary><p>The calculator <code>${esc(item.calc)}</code> is not available on this page yet.</p></details>`;
  return {
    rail: `<button type="button" class="codebox__rail-btn" data-codebox-open aria-haspopup="dialog" aria-controls="${dialogId}" aria-label="${esc(label)}">${icon}</button>`,
    extra: `<dialog class="codebox__dialog" id="${dialogId}" aria-labelledby="${titleId}" aria-modal="true" tabindex="-1"><div class="codebox__dialog-bar"><button type="button" class="codebox__close" data-codebox-close>Close</button></div>${body}</dialog>${fallback}`,
  };
}

function renderBox(pre: string, fence: CodeFence, rail: CodeRail, index: number): string {
  const groups = explanationGroups(rail.items, fence.code);
  const parts = rail.items.flatMap((item, itemIndex) => {
    const group = item.kind === 'explain' ? groups.get(item) : undefined;
    if (group && group.items[0] !== item) return [];
    return [itemControl(item, fence.code, index, itemIndex, group)];
  });
  const lang = fence.lang ? `<span class="codebox__lang">${esc(fence.lang)}</span>` : '';
  return `<figure class="codebox"><div class="codebox__rail" role="group" aria-label="Code tools">${parts.map((part) => part.rail).join('')}</div><div class="codebox__main"><div class="codebox__bar">${lang}<button type="button" class="codebox__copy" data-codebox-copy>Copy</button><span class="codebox__status" role="status"></span></div>${pre}</div>${parts.map((part) => part.extra).join('')}</figure>`;
}

/**
 * Insert copy tools around every displayed fence, with optional explanation rails. `fences` contains every displayed
 * Markdown code block from `parseCodeRails`, including indented and nested code, in rendered
 * `<pre>` elements. Throws when the two lists disagree.
 */
export function decorateCodeBoxes(html: string, fences: readonly CodeFence[], rails: readonly CodeRail[]): string {
  if (!fences.length) return html;
  const byId = new Map(rails.map((rail) => [rail.id, rail]));
  const spans = preSpans(html);
  if (spans.length !== fences.length) {
    throw new CodeBoxError(`rendered <pre> count is ${spans.length} and code fence count is ${fences.length}`);
  }
  let out = html;
  for (let i = spans.length - 1; i >= 0; i--) {
    const fence = fences[i];
    const rail = fence.railId ? byId.get(fence.railId) : { id: '', items: [] };
    if (!rail) throw new CodeBoxError(`code fence rail=${fence.railId} has no sidecar`);
    const pre = out.slice(spans[i].start, spans[i].end);
    out = out.slice(0, spans[i].start) + renderBox(pre, fence, rail, i) + out.slice(spans[i].end);
  }
  return out;
}
