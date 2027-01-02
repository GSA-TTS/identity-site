const STATUS_URL = 'https://status.login.gov/api/v2/status.json';

// Levels come from Statuspage: https://status.login.gov/api/v2#status
const STATES = {
  none: 'working',
  minor: 'problems',
  major: 'outage',
  critical: 'outage',
  maintenance: 'maintenance',
};

/**
 * Shows the current Login.gov status. If it can't be loaded, the bar stays a plain link to the
 * status page and makes no claim either way.
 *
 * @param {HTMLElement} bar
 */
export async function showStatus(bar) {
  let state;
  try {
    const response = await fetch(STATUS_URL, { signal: AbortSignal.timeout(5000) });
    if (!response.ok) {
      return;
    }
    const { status } = await response.json();
    state = STATES[status.indicator];
  } catch {
    return;
  }

  if (!state) {
    return;
  }

  bar.classList.add(`status-bar--${state}`);
  bar.querySelector('.status-bar__text').textContent = bar.dataset[state];

  if (state !== 'working') {
    const details = bar.querySelector('.status-bar__details');
    details.textContent = bar.dataset.details;
    details.hidden = false;
  }
}
