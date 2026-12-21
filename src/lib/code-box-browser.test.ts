import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { transform } from 'esbuild';
import puppeteer from 'puppeteer-core';
import { decorateCodeBoxes } from './code-box-html.ts';

declare global {
  interface Window {
    __copied?: string;
    __originalPres: Element[];
  }
}

// CI can supply its Chrome path; browser checks state an explicit skip when it has no browser.
const browserPath = process.env.BROWSER_EXECUTABLE_PATH ?? ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find(existsSync);

test('copy keeps YAML/file whitespace, preserves shell dialogs, and reports clipboard denial', { skip: !browserPath && 'Chrome is unavailable; set BROWSER_EXECUTABLE_PATH' }, async () => {
  const browser = await puppeteer.launch({ executablePath: browserPath, headless: true, args: ['--no-sandbox'] });
  try {
    const page = await browser.newPage();
    const shell = 'kubectl get pods -o wide';
    const shellHtml = decorateCodeBoxes(`<pre><code>${shell}</code></pre>`, [{ lang: 'bash', meta: '', code: shell, railId: 'pods' }], [{
      id: 'pods', items: [{ kind: 'explain', label: 'Explain this command', lines: [{ token: '-o wide', text: 'Use wide output.' }] }],
    }]);
    const yaml = 'apiVersion: v1\nmetadata:\n  name: web\n  annotations:\n    note: "two  spaces"\n';
    const file = '  leading spaces\n\ttab\n\nlast line  \n';
    await page.setContent(`<div class="article__body">${shellHtml}<pre data-language="yaml"><code>${yaml}</code></pre><pre><code class="language-text">${file}</code></pre></div><pre id="outside">outside article</pre>`);
    await page.evaluate(() => {
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (text: string) => { window.__copied = text; } } });
      window.__originalPres = [...document.querySelectorAll('.article__body pre')];
    });
    const script = (await transform(readFileSync('src/scripts/code-box.ts', 'utf8'), { loader: 'ts', format: 'iife' })).code;
    await page.addScriptTag({ content: script });
    assert.equal(await page.$$eval('[data-codebox-copy]', (nodes) => nodes.length), 3);
    assert.equal(await page.$eval('#outside', (node) => node.closest('.codebox')), null);
    assert.equal(await page.evaluate(() => window.__originalPres.every((pre) => document.contains(pre))), true);
    for (const [index, expected] of [shell, yaml, file].entries()) {
      await page.evaluate((index) => document.querySelectorAll<HTMLButtonElement>('[data-codebox-copy]')[index].click(), index);
      assert.equal(await page.evaluate(() => window.__copied), expected);
    }
    assert.equal(await page.$eval('.codebox:last-child .codebox__status', (node) => node.textContent), 'Copied');
    await page.click('[data-codebox-open]');
    assert.equal(await page.$eval('dialog', (node) => node instanceof HTMLDialogElement && node.open), true);
    assert.equal(await page.$eval('[data-codebox-close]', (node) => node === document.activeElement), true);
    assert.match(await page.$eval('dialog', (node) => node.textContent ?? ''), /Use wide output\./);
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => document.querySelector('[data-codebox-open]') === document.activeElement);
    assert.equal(await page.$eval('dialog', (node) => node instanceof HTMLDialogElement && node.open), false);
    await page.evaluate(() => { navigator.clipboard.writeText = async () => { throw new Error('denied'); }; });
    await page.evaluate(() => document.querySelector<HTMLButtonElement>('[data-codebox-copy]')!.click());
    assert.equal(await page.$eval('.codebox__status', (node) => node.textContent), 'Select the code and copy it');
  } finally {
    await browser.close();
  }
});
