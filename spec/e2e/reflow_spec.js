import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { getURL, concurrency } from './support/browser';

describe('reflow', { concurrency }, () => {
  const paths = JSON.parse(process.env.ALL_URLS)
    .map((url) => new URL(url).pathname)
    .filter((path) => /^\/(?:(?:es|fr|zh)\/)?help\//.test(path));

  paths.forEach((path) => {
    test(`${path} fits a 320px wide screen without scrolling sideways`, async () => {
      const page = await global.browser.newPage();
      await page.setViewport({ width: 320, height: 640 });
      await page.goto(getURL(path));
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      await page.close();

      assert.equal(overflow, 0);
    });
  });
});
