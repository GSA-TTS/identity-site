import { describe, it, mock, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert';
import { JSDOM } from 'jsdom';
import {
  guessEmail,
  setUpPricing,
  splitName,
  yearlyCost,
} from '../../assets/js/partners/pricing.js';

const AGENCIES = [
  {
    id: 'ssa',
    name: 'SSA',
    people: 1000,
    basis: 'card applications',
    omb: '0960-0066',
    email_domain: 'ssa.gov',
  },
  { id: 'ohio', name: 'State of Ohio (OH)', people: 2000, basis: 'adults living there' },
  { id: 'tiny', name: 'Tiny Agency' },
];

describe('pricing', () => {
  it('works out the yearly cost', () => {
    assert.strictEqual(yearlyCost({ people: 100000, service: 'verify', months: 12 }), 100000);
    assert.strictEqual(yearlyCost({ people: 100000, service: 'sign-in', months: 12 }), 30000);
  });

  it('guesses an email only when it has a full name and a domain', () => {
    assert.strictEqual(guessEmail('José O’Neil', 'ssa.gov'), 'jose.oneil@ssa.gov');
    assert.strictEqual(guessEmail('Ann B. Lee', 'ssa.gov'), 'ann.lee@ssa.gov');
    assert.strictEqual(guessEmail('Ann', 'ssa.gov'), '');
    assert.strictEqual(guessEmail('Ann Lee'), '');
  });

  it('splits a name for Salesforce', () => {
    assert.deepStrictEqual(splitName(' Ann B. Lee '), { firstName: 'Ann B.', lastName: 'Lee' });
  });

  describe('form', () => {
    let window;
    let form;
    const get = (name) => form.querySelector(`[data-pricing="${name}"]`);
    const change = (name, value, type = 'input') => {
      form.elements[name].value = value;
      const target =
        form.elements[name].length && !form.elements[name].tagName ? form : form.elements[name];
      target.dispatchEvent(new window.Event(type, { bubbles: true }));
    };
    const submit = async () => {
      form.dispatchEvent(new window.Event('submit', { cancelable: true }));
      await new Promise((resolve) => {
        setTimeout(resolve, 10);
      });
    };
    const answer = (status) => mock.method(global, 'fetch', () => Promise.resolve({ status }));

    beforeEach(() => {
      ({ window } = new JSDOM(`<form data-lead-org="org">
        <script type="application/json" data-pricing="agencies">${JSON.stringify(AGENCIES)}</script>
        <select name="agency"><option value=""></option>${AGENCIES.map(
          ({ id }) => `<option>${id}</option>`,
        ).join('')}</select>
        <input name="people"><p data-pricing="source"></p>
        <input type="radio" name="service" value="verify" checked><input type="radio" name="service" value="sign-in">
        <div data-pricing="months"><select name="months"><option>1</option><option>12</option></select></div>
        <div data-pricing="result"><b data-pricing="cost"></b><p data-pricing="math"></p></div>
        <div data-pricing="contact"><input name="name"><input name="email"><input name="website">
        <p data-pricing="captcha-error" hidden></p><button type="submit"></button><p data-pricing="send-error" hidden></p></div>
        <p data-pricing="sent" tabindex="-1" hidden></p></form>`));
      form = window.document.querySelector('form');
      setUpPricing(form);
    });

    afterEach(() => mock.restoreAll());

    it('fills in the people, the source and the price for an agency', () => {
      change('agency', 'ssa', 'change');
      assert.strictEqual(form.elements.people.value, '1,000');
      assert.match(get('source').textContent, /1,000 card applications a year.*OMB 0960-0066/);
      assert.strictEqual(get('cost').textContent, '$1,000');

      change('service', 'sign-in');
      change('months', '12');
      assert.strictEqual(get('cost').textContent, '$300');
      assert.strictEqual(get('math').textContent, '1,000 people × $0.025 × 12 months');
    });

    it('asks for a number when there is no public one', () => {
      change('agency', 'tiny', 'change');
      assert.strictEqual(form.elements.people.value, '');
      assert.match(get('source').textContent, /Enter your own/);
      assert.strictEqual(get('result').hidden, true);
    });

    it('keeps an email the person typed', () => {
      change('name', 'Ann Lee');
      change('agency', 'ssa', 'change');
      assert.strictEqual(form.elements.email.value, 'ann.lee@ssa.gov');
      change('email', 'a.lee@oig.ssa.gov');
      change('name', 'Anna Lee');
      assert.strictEqual(form.elements.email.value, 'a.lee@oig.ssa.gov');
    });

    it('sends the estimate to Zendesk, and to Salesforce only when it is set up', async () => {
      const fetch = answer(201);
      change('agency', 'ssa', 'change');
      change('name', 'Ann Lee');
      await submit();
      assert.strictEqual(fetch.mock.callCount(), 1);
      const { request } = JSON.parse(fetch.mock.calls[0].arguments[1].body);
      assert.deepStrictEqual(request.requester, { name: 'Ann Lee', email: 'ann.lee@ssa.gov' });
      assert.match(request.comment.body, /1,000 people × \$1 = \$1,000 a year/);
      assert.strictEqual(get('sent').hidden, false);

      form.dataset.leadUrl = 'https://salesforce.test';
      await submit();
      const [url, { body }] = fetch.mock.calls[2].arguments;
      assert.strictEqual(url, 'https://salesforce.test');
      assert.strictEqual(body.get('last_name'), 'Lee');
      assert.strictEqual(body.get('company'), 'SSA');
    });

    it('says so when it could not send', async () => {
      answer(422);
      change('agency', 'ssa', 'change');
      change('name', 'Ann Lee');
      await submit();
      assert.strictEqual(get('send-error').hidden, false);
      assert.strictEqual(get('sent').hidden, true);
    });

    it('drops requests from bots that fill the hidden field', async () => {
      const fetch = answer(201);
      change('agency', 'ssa', 'change');
      change('website', 'spam');
      await submit();
      assert.strictEqual(fetch.mock.callCount(), 0);
    });
  });
});
