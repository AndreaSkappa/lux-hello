import {html, css} from 'lit';
import {customElement, property} from 'lit/decorators.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';

/** Row of four summary figures shown under the page filters. */
@customElement('x-dei-lux-hello-lux-hello-stat-grid')
export default class StatGrid extends AIUXElement {
  @property({type: Array, description: i18n.getMessage('Figures as [label, value] pairs')})
  items = [];

  static styles = css`
    :host {
      display: block;
      margin-bottom: 1.25rem;
    }
  `;

  render() {
    return html`<dl class="grid grid-cols-2 gap-3 lg:grid-cols-4">
      ${this.items.map(
        ([name, value]) => html`<div
          class="rounded-xl border border-base-300 bg-base-100 p-4 shadow-sm"
        >
          <dt class="text-xs text-text-secondary">${name}</dt>
          <dd class="mt-1 text-2xl font-extrabold text-text-primary">${value}</dd>
        </div>`
      )}
    </dl>`;
  }
}
