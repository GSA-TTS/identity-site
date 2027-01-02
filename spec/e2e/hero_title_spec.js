import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { getURL, concurrency } from './support/browser';

describe('hero title', { concurrency }, () => {
  ['/zh/', '/zh/new-user-interface/', '/zh/policy/how-does-it-work/'].forEach((path) => {
    test(`${path} title fits a 320px wide screen`, async () => {
      const page = await global.browser.newPage();
      await page.setViewport({ width: 320, height: 640 });
      await page.goto(getURL(path));
      const overflow = await page.$eval(
        '.hero__title',
        (title) => title.scrollWidth - title.clientWidth,
      );
      await page.close();

      assert.equal(overflow, 0);
    });
  });
});
