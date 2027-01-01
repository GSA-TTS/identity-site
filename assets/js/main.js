import { accordion, banner, comboBox, datePicker, navigation } from '@18f/identity-design-system';
import { storeUrlQueryParams, removeUrlQueryParams } from './query_params.js';
import { showStatus } from './status_bar.js';

const components = [accordion, banner, comboBox, datePicker, navigation];
components.forEach((component) => component.on());

storeUrlQueryParams();
removeUrlQueryParams();

const statusBar = document.querySelector('.status-bar');
if (statusBar) {
  showStatus(statusBar);
}
