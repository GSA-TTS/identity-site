import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { getURL } from './support/browser.js';

describe('country support', () => {
  /** @type {import('../../assets/js/country_support.js').CountrySupport} */
  const RESPONSE = {
    countries: {
      US: {
        name: 'United States',
        country_code: '1',
        supports_sms: true,
        supports_voice: true,
      },
      CA: {
        name: 'Canada',
        country_code: '1',
        supports_sms: true,
        supports_voice: false,
      },
      UY: {
        name: 'Uruguay',
        country_code: '598',
        supports_sms: true,
        supports_sms_unconfirmed: false,
        supports_voice: true,
        supports_voice_unconfirmed: false,
      },
    },
  };

  /**
   * @param {string} path
   * @param {{
   *   viewport?: import('puppeteer').Viewport,
   *   response?: import('../../assets/js/country_support.js').CountrySupport,
   * }=} options
   */
  async function openPage(path, { viewport, response = RESPONSE } = {}) {
    const page = await global.browser.newPage();
    if (viewport) {
      await page.setViewport(viewport);
    }
    await page.setRequestInterception(true);

    page.on('request', (interceptedRequest) => {
      if (/\/country-support\?locale=(en|es|fr|zh)$/.test(interceptedRequest.url())) {
        interceptedRequest.respond({
          contentType: 'application/json',
          headers: {
            'Access-Control-Allow-Origin': '*',
          },
          body: JSON.stringify(response),
        });
      } else {
        interceptedRequest.continue();
      }
    });

    await page.goto(getURL(path));
    return page;
  }

  test('renders a table of country codes', async () => {
    const page = await openPage('/help/manage-your-account/international-phone-support/');

    const table = await page.waitForSelector('.js-country-support:not([hidden]) table');
    assert.equal((await table.$$('tbody tr')).length, 3);
    assert.equal(
      await table.$eval('tbody tr:nth-child(1) td:nth-child(1)', (el) => el.innerText),
      'Canada (CA)',
    );
    assert.equal(
      await table.$eval('tbody tr:nth-child(2) td:nth-child(1)', (el) => el.innerText),
      'United States (US)',
    );
    assert.equal(
      await table.$eval('tbody tr:nth-child(3) td:nth-child(1)', (el) => el.innerText),
      'Uruguay (UY)',
    );
    assert.equal(
      await table.$eval('tbody tr:nth-child(3) td:nth-child(3)', (el) => el.innerText.trim()),
      'No',
    );
    assert.equal(
      await table.$eval('tbody tr:nth-child(3) td:nth-child(4)', (el) => el.innerText.trim()),
      'No',
    );
    await page.close();
  });

  // One of the longest words in the list
  const LONG_NAME_RESPONSE = {
    countries: {
      LI: {
        name: 'Liechtenstein',
        country_code: '423',
        supports_sms: true,
        supports_voice: true,
      },
    },
  };

  ['', '/es', '/fr', '/zh'].forEach((prefix) => {
    const path = `${prefix}/help/trouble-signing-in/international-phone-number-support/`;

    test(`${path} fits a 320px wide screen with its table`, async () => {
      const page = await openPage(path, {
        viewport: { width: 320, height: 640 },
        response: LONG_NAME_RESPONSE,
      });
      await page.waitForSelector('.js-country-support:not([hidden]) table');
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      await page.close();

      assert.equal(overflow, 0);
    });
  });
});
