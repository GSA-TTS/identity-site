import { populateFormAgencyValues } from './populate_contact_form_agency.js';

function verifyCanSubmitEntry() {
  const form = document.getElementById('contact-us-form');
  const piiError = document.getElementById('pii-warning');
  const descriptionInput = document.getElementById('description');
  let alreadyAttemptedSubmission = false;
  form.addEventListener('submit', (event) => {
    if (form.elements.website.value) {
      event.preventDefault();
    } else if (descriptionInput.value.match(/\d{4,}/) && !alreadyAttemptedSubmission) {
      alreadyAttemptedSubmission = true;
      event.preventDefault();
      piiError.hidden = false;
    }
  });

  descriptionInput.addEventListener('change', (_) => {
    alreadyAttemptedSubmission = false;
    piiError.hidden = true;
  });
}

document.addEventListener('DOMContentLoaded', () => {
  verifyCanSubmitEntry();
  populateFormAgencyValues();
});
