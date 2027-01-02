import { describe, it, mock, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert';
import { JSDOM } from 'jsdom';
import { showStatus } from '../../assets/js/status_bar.js';

describe('status bar', () => {
  let bar;

  beforeEach(() => {
    const { window } = new JSDOM(`
      <a class="status-bar" data-working="Working" data-problems="Problems" data-outage="Outage"
        data-maintenance="Maintenance" data-details="See details">
        <span class="status-bar__text">Check status</span>
        <span class="status-bar__details" hidden></span>
      </a>`);
    bar = window.document.querySelector('.status-bar');
  });

  afterEach(() => mock.restoreAll());

  const respondWith = (indicator, ok = true) =>
    mock.method(global, 'fetch', () =>
      Promise.resolve({ ok, json: () => Promise.resolve({ status: { indicator } }) }),
    );
  const text = () => bar.querySelector('.status-bar__text').textContent;
  const details = () => bar.querySelector('.status-bar__details');

  [
    ['none', 'working', 'Working'],
    ['minor', 'problems', 'Problems'],
    ['major', 'outage', 'Outage'],
    ['critical', 'outage', 'Outage'],
    ['maintenance', 'maintenance', 'Maintenance'],
  ].forEach(([indicator, state, expected]) => {
    it(`shows "${expected}" when the indicator is ${indicator}`, async () => {
      respondWith(indicator);
      await showStatus(bar);

      assert.strictEqual(text(), expected);
      assert.ok(bar.classList.contains(`status-bar--${state}`));
      assert.strictEqual(details().hidden, state === 'working');
    });
  });

  const assertUnchanged = () => {
    assert.strictEqual(text(), 'Check status');
    assert.strictEqual(bar.className, 'status-bar');
  };

  it('makes no claim when the status is one it does not know', async () => {
    respondWith('something_new');
    await showStatus(bar);
    assertUnchanged();
  });

  it('makes no claim when the status page returns an error', async () => {
    respondWith('none', false);
    await showStatus(bar);
    assertUnchanged();
  });

  it('makes no claim when the status page cannot be reached', async () => {
    mock.method(global, 'fetch', () => Promise.reject(new TypeError('Failed to fetch')));
    await showStatus(bar);
    assertUnchanged();
  });
});
