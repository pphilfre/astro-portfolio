import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import AxeBuilder from '@axe-core/playwright';
const browser = await chromium.launch({
  channel: process.platform === 'win32' ? 'msedge' : undefined,
});
try {
  const context = await browser.newContext();
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route(/posthog|googletagmanager|sentry.io/, (r) => r.abort());
  await page.goto(
    (process.env.PREVIEW_URL || 'http://127.0.0.1:4321') + '/research',
    { waitUntil: 'domcontentloaded' },
  );
  await page.locator('main a[href*="monte-carlo"]').click();
  await page
    .locator('#stat2')
    .getByText('100', { exact: true })
    .waitFor({ timeout: 15000 });
  assert.equal(await page.locator('.katex-display').count(), 8);
  for (const width of [320, 390, 768, 960, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const selector of ['.source p', '.reading h2', '.source pre']) {
      const box = await page.locator(selector).first().boundingBox();
      assert.ok(Math.abs(box.x + box.width / 2 - width / 2) < 10, selector);
    }
    assert.deepEqual(
      await page.evaluate(() =>
        [
          ...document.querySelectorAll(
            '.investigation, .toolbar, .controls, .katex-display, .experiment, .results, .readout, .site-header, .source pre',
          ),
        ]
          .filter((n) => n.scrollWidth > n.clientWidth + 1)
          .map((n) => n.className),
      ),
      [],
      String(width),
    );
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.click('#reset');
  assert.equal(await page.textContent('#stat2'), '0');
  await page.click('#play');
  await page.waitForTimeout(260);
  await page.click('#play');
  const paused = await page.textContent('#stat2');
  await page.waitForTimeout(150);
  assert.equal(await page.textContent('#stat2'), paused);
  await page.check('#speed input[value="10"]');
  for (const n of [100, 1000, 10000, 100000]) {
    await page.check('#target input[value="' + n + '"]');
    if ((await page.getAttribute('#play', 'aria-label')) !== 'Replay')
      await page.click('#play');
    await page.waitForFunction(
      () =>
        document.querySelector('#play').getAttribute('aria-label') === 'Replay',
      null,
      { timeout: 5000 },
    );
    assert.equal(await page.textContent('#stat2'), n.toLocaleString('en-GB'));
    const estimate =
      (4 * Number((await page.textContent('#stat3')).replaceAll(',', ''))) / n;
    assert.equal(await page.textContent('#stat0'), estimate.toFixed(6));
    assert.equal(
      await page.textContent('#stat1'),
      ((100 * Math.abs(estimate - Math.PI)) / Math.PI).toFixed(4) + '%',
    );
  }
  const pixels = (id) => page.locator(id).evaluate((c) => c.toDataURL());
  const logPlot = await pixels('#results');
  for (const id of ['#xscale', '#yscale'])
    await page.check(id + ' input[value="linear"]');
  await page.waitForTimeout(450);
  assert.ok(logPlot !== (await pixels('#results')));
  await page.click('article summary');
  await page.click('article summary');
  await page.click('#copy');
  await page
    .locator('#copied')
    .getByText('Copied', { exact: true })
    .waitFor({ timeout: 2500 });
  await context.grantPermissions(['clipboard-read']);
  assert.equal(
    (await page.evaluate(() => navigator.clipboard.readText())).replaceAll(
      '\r\n',
      '\n',
    ),
    await page.textContent('.source pre code'),
  );
  for (const dark of [false, true]) {
    await page.evaluate(
      (d) => document.documentElement.classList.toggle('dark', d),
      dark,
    );
    await page.waitForTimeout(400);
    const code = await page.locator('.source pre').evaluate((pre) => ({
      colours: new Set(
        [...pre.querySelectorAll('.line span')].map(
          (token) => getComputedStyle(token).color,
        ),
      ).size,
      scroll: pre.scrollHeight - pre.clientHeight,
    }));
    assert.ok(code.colours > 3);
    assert.equal(code.scroll, 0);
    const scan = await new AxeBuilder({ page })
      .include('.investigation')
      .analyze();
    assert.deepEqual(
      scan.violations.map((v) => [v.id, v.nodes[0].failureSummary]),
      [],
    );
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
