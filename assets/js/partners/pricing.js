const IDENTITY_PRICE = 1;
const SIGN_IN_PRICE = 0.025;
const ZENDESK_URL = 'https://logingov.zendesk.com/api/v2/requests.json';

/**
 * Yearly cost in dollars.
 *
 * @param {{ people: number, service: string, months: number }} use
 */
export function yearlyCost({ people, service, months }) {
  return service === 'verify' ? people * IDENTITY_PRICE : people * SIGN_IN_PRICE * months;
}

/**
 * First guess at a work email, as first.last@agency. Returns an empty string if there isn't enough
 * to go on.
 *
 * @param {string} name
 * @param {string} [domain]
 */
export function guessEmail(name, domain) {
  const words = name
    .normalize('NFD')
    .replace(/[^a-zA-Z\s-]/g, '')
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);
  if (!domain || words.length < 2) {
    return '';
  }
  return `${words[0]}.${words[words.length - 1]}@${domain}`;
}

/** @param {string} name */
export function splitName(name) {
  const words = name.trim().split(/\s+/);
  const lastName = /** @type {string} */ (words.pop());
  return { firstName: words.join(' '), lastName };
}

const dollars = (value) =>
  value.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: value < 100 ? 2 : 0,
    minimumFractionDigits: 0,
  });
const number = (value) => value.toLocaleString('en-US');

/** @param {HTMLFormElement} form */
export function setUpPricing(form) {
  const find = (name) => form.querySelector(`[data-pricing="${name}"]`);
  const { agency, people, service, months, name, email, website } = form.elements;
  const agencies = JSON.parse(find('agencies').textContent);
  const selected = () => agencies.find(({ id }) => id === agency.value);
  const use = () => ({
    people: Number(people.value.replace(/\D/g, '')),
    service: service.value,
    months: Number(months.value),
  });
  let emailEdited = false;

  function update() {
    const current = use();
    find('months').hidden = current.service === 'verify';
    find('result').hidden = !current.people;
    find('cost').textContent = dollars(yearlyCost(current));
    find('math').textContent =
      current.service === 'verify'
        ? `${number(current.people)} people × $1`
        : `${number(current.people)} people × $0.025 × ${current.months} ${
            current.months === 1 ? 'month' : 'months'
          }`;
  }

  function fillEmail() {
    if (!emailEdited) {
      email.value = guessEmail(name.value, selected()?.email_domain);
    }
  }

  function showSource() {
    const { people: count, basis, omb } = selected() || {};
    const source = find('source');
    source.textContent = '';
    if (!count) {
      source.textContent = agency.value
        ? 'We don’t have a public number for this agency. Enter your own.'
        : '';
      return;
    }
    const link = form.ownerDocument.createElement('a');
    link.className = 'usa-link';
    if (omb) {
      link.href = `https://www.reginfo.gov/public/do/PRAOMBHistory?ombControlNumber=${encodeURIComponent(
        omb,
      )}`;
      link.textContent = `OMB ${omb}`;
      source.append(`Starts from ${number(count)} ${basis} a year, counted as one person each (`);
    } else {
      link.href = 'https://www.census.gov/programs-surveys/popest.html';
      link.textContent = 'Census Bureau, 2025';
      source.append(`Starts from all ${number(count)} ${basis} (`);
    }
    source.append(link, '). Change it to match your program.');
  }

  agency.addEventListener('change', () => {
    const count = selected()?.people;
    people.value = count ? number(count) : '';
    showSource();
    fillEmail();
    update();
  });
  form.addEventListener('input', (event) => {
    if (event.target === email) {
      emailEdited = email.value !== '';
    } else if (event.target === name) {
      fillEmail();
    }
    update();
  });
  people.addEventListener('blur', () => {
    const count = use().people;
    people.value = count ? number(count) : '';
  });
  // The guess is selected on focus, so typing replaces it.
  email.addEventListener('focus', () => !emailEdited && email.select());

  async function send() {
    const { firstName, lastName } = splitName(name.value);
    const agencyName = selected().name;
    const current = use();
    const verify = current.service === 'verify';
    const summary = `Estimate from the pricing page: ${find('math').textContent} = ${
      find('cost').textContent
    } a year.`;
    const fields = {
      5549275172884: firstName,
      5549276309140: lastName,
      4418412738836: agency.value,
      4417514509076: String(current.people),
      4417513940756: verify ? '' : String(current.people * current.months),
      5549997170452: verify ? 'authentication_and_identity_proofing' : 'authencation_only',
      5550320439188: verify ? String(current.people) : '',
    };
    const response = await fetch(ZENDESK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        request: {
          requester: { name: name.value.trim(), email: email.value },
          subject: `Login.gov estimate for ${agencyName}`,
          comment: { body: summary },
          ticket_form_id: 5599398793108,
          custom_fields: Object.entries(fields).map(([id, value]) => ({ id: Number(id), value })),
        },
      }),
    });
    if (response.status !== 201) {
      throw new Error(`Zendesk returned ${response.status}`);
    }

    const { leadUrl, leadOrg } = form.dataset;
    if (leadUrl) {
      // Salesforce doesn't let the page read its answer, so the Zendesk request above is the one
      // that decides whether the person sees "sent".
      await fetch(leadUrl, {
        method: 'POST',
        mode: 'no-cors',
        body: new URLSearchParams({
          oid: leadOrg,
          first_name: firstName,
          last_name: lastName,
          email: email.value,
          company: agencyName,
          lead_source: 'Login.gov pricing page',
          description: summary,
        }),
      }).catch(() => {});
    }
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const captcha = form.querySelector('.g-recaptcha');
    const captchaMissing = captcha && !form.elements['g-recaptcha-response']?.value;
    find('captcha-error').hidden = !captchaMissing;
    find('send-error').hidden = true;
    if (captchaMissing || website.value) {
      return;
    }
    const button = form.querySelector('[type=submit]');
    button.disabled = true;
    try {
      await send();
      find('contact').hidden = true;
      find('sent').hidden = false;
      find('sent').focus();
    } catch {
      find('send-error').hidden = false;
      button.disabled = false;
    }
  });

  update();
}

const form = typeof document === 'undefined' ? null : document.querySelector('.pricing-form');
if (form) {
  setUpPricing(/** @type {HTMLFormElement} */ (form));
}
