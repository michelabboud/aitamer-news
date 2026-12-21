import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import puppeteer from 'puppeteer-core';

const chrome = process.env.BROWSER_EXECUTABLE_PATH ??
  ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find(existsSync);

test('opening text fills the cover column and continues intact below it', { skip: !chrome }, async () => {
  const browser = await puppeteer.launch({ executablePath: chrome, args: ['--no-sandbox'] });
  try {
    const page = await browser.newPage();
    await page.setContent('<article class="article site-shell"><figure class="article__figure">' +
      '<div class="specimen-photo"><img width="1600" height="900" alt=""></div>' +
      '<figcaption class="article__caption">Cover art</figcaption></figure>' +
      '<div class="article__body"><p>Short opening.</p><p>' + 'More text to read. '.repeat(80) +
      '</p><h2>Next section</h2></div></article>');
    for (const file of ['bestiary-tokens', 'global']) {
      await page.addStyleTag({ content: readFileSync('src/styles/' + file + '.css', 'utf8') });
    }
    for (const width of [1440, 961, 960, 390, 1440]) {
      await page.setViewport({ width, height: 900 });
      const result = await page.evaluate(() => {
        const box = document.querySelector('figure').getBoundingClientRect();
        const range = document.createRange();
        range.selectNodeContents(document.querySelector('p + p'));
        const lines = Array.from(range.getClientRects());
        return {
          count: lines.filter(line => line.left >= box.right).length,
          below: lines.at(-1).top > box.bottom && Math.abs(lines.at(-1).left - box.left) < 1,
          overflow: document.documentElement.scrollWidth > innerWidth,
        };
      });
      // The first paragraph occupies one line. The second may use the remaining eight.
      if (width > 960) assert.ok(result.count >= 6 && result.count <= 8, JSON.stringify(result));
      else assert.equal(result.count, 0);
      assert.equal(result.below, true);
      assert.equal(result.overflow, false);
    }
    const heading = await page.evaluate(() => {
      const opening = document.querySelector('.article__body');
      opening.firstElementChild.remove();
      opening.insertAdjacentHTML('afterbegin', '<h2>Introduction</h2>');
      const edge = document.querySelector('figure').getBoundingClientRect().right;
      return Array.from(opening.children).slice(0, 2).map(el => {
        const range = document.createRange();
        range.selectNodeContents(el);
        return Array.from(range.getClientRects()).filter(line => line.left >= edge).length;
      });
    });
    assert.equal(heading[0], 1);
    assert.ok(heading[1] > 0 && heading[1] <= 9);
  } finally {
    await browser.close();
  }
});
