import {html, css} from 'lit';
import {customElement} from 'lit/decorators.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import '@servicenow/aiux-components-alert';

/** "Synthetic data" disclaimer shown on every console page. */
@customElement('x-dei-lux-hello-lux-hello-demo-banner')
export default class DemoBanner extends AIUXElement {
  static styles = css`
    :host {
      display: block;
      margin-bottom: 1.25rem;
    }
  `;

  render() {
    return html`<aiux-alert-message
      type="info"
      alert-title=${i18n.getMessage('Synthetic data')}
      message=${i18n.getMessage(
        'This prototype does not connect to ServiceNow or execute real remediation. Metrics, models, outcomes and confidence values are illustrative.'
      )}
    ></aiux-alert-message>`;
  }
}
