import { describe, it, before, beforeEach, afterEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import { screen } from '@testing-library/dom';

const formHTML = `
  <form id="contact-us-form">
    <input type="hidden" name="debug" value="1" />
    <input id="first_name" value="Ada" />
    <input id="last_name" value="Lovelace" />
    <input id="job_title" value="Analyst" />
    <input id="email" value="ada@agency.gov" />
    <select id="agency" name="agency"><option value="gsa" selected></option></select>
    <input id="program" value="Example" />
    <div id="state_local_attestation-group" class="display-none">
      <select id="state_local_attestation" name="state_local_attestation"><option value></option></select>
    </div>
    <input id="launch_date" value="01/25/2027" />
    <input id="estimated_users" />
    <input id="estimated_auths" />
    <select name="proofing"><option value></option></select>
    <input id="estimated_idv_users" />
    <textarea id="description"></textarea>
    <textarea id="information"></textarea>
    <div id="form-submit-error-message" class="display-none">Submit error</div>
    <div id="form-email-error-message" class="display-none">Email error</div>
  </form>
  <div id="form-success-message" class="display-none">Success</div>
`;

describe('partner contact form', () => {
  const originalFetch = global.fetch;
  const originalTimeZone = process.env.TZ;
  let submitListener;

  const isShown = (text) => !screen.getByText(text).classList.contains('display-none');
  const submit = () => submitListener(new window.Event('submit', { cancelable: true }));

  before(async () => {
    document.body.innerHTML = formHTML;
    const listen = mock.method(document.getElementById('contact-us-form'), 'addEventListener');
    await import('../../assets/js/partners/contact.js');
    [, submitListener] = listen.mock.calls[0].arguments;
  });

  beforeEach(() => {
    document.body.innerHTML = formHTML;
    global.fetch = mock.fn(() => Promise.resolve({ status: 201 }));
  });

  afterEach(() => {
    global.fetch = originalFetch;
    if (originalTimeZone === undefined) {
      delete process.env.TZ;
    } else {
      process.env.TZ = originalTimeZone;
    }
  });

  it('shows the success message once the request is created', async () => {
    await submit();

    assert.equal(isShown('Success'), true);
    assert.equal(isShown('Submit error'), false);
  });

  it('sends the chosen launch date whatever the time zone', async () => {
    process.env.TZ = 'Pacific/Guam';
    await submit();

    const { request } = JSON.parse(global.fetch.mock.calls[0].arguments[1].body);
    assert.equal(request.custom_fields.find(({ id }) => id === 4417512374548).value, '2027-01-25');
  });

  it('shows an error when the request gets no answer', async () => {
    global.fetch = mock.fn(() => Promise.reject(new TypeError('Failed to fetch')));
    await submit();

    assert.equal(isShown('Submit error'), true);
    assert.equal(isShown('Success'), false);
  });

  it('clears the email error once the address is corrected', async () => {
    const email = document.getElementById('email');
    email.value = 'ada@gmail.com';
    await submit();
    assert.equal(isShown('Email error'), true);

    email.value = 'ada@agency.gov';
    await submit();
    assert.equal(isShown('Email error'), false);
  });
});
