import {html, css} from 'lit';
import {customElement, property} from 'lit/decorators.js';
import {classMap} from 'lit/directives/class-map.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {icon} from '@servicenow/aiux-directive-icon';

/** KPI tile: label, icon, large value and a toned footnote. */
@customElement('x-dei-lux-hello-lux-hello-kpi-card')
export default class KpiCard extends AIUXElement {
  @property({type: String, description: i18n.getMessage('KPI label')})
  heading = '';

  @property({type: String, description: i18n.getMessage('KPI value')})
  value = '';

  @property({type: String, description: i18n.getMessage('Footnote under the value')})
  note = '';

  @property({type: String, description: i18n.getMessage('Platform icon name')})
  iconName = 'activity';

  @property({
    type: String,
    description: i18n.getMessage('Footnote tone: good, warn, bad or empty')
  })
  tone = '';

  static styles = css`
    :host {
      display: block;
      min-width: 0;
    }
  `;

  render() {
    return html`
      <div
        class="aiux-card h-full border border-base-300 bg-base-100 shadow-sm"
        role="group"
        aria-label=${this.heading}
      >
        <div class="aiux-card-body gap-2 p-4">
          <div
            class="flex min-h-7 items-center justify-between gap-2 text-xs font-bold text-text-secondary"
          >
            <span class="break-words">${this.heading}</span>
            <span class="text-primary">${icon({name: this.iconName, size: 'sm'})}</span>
          </div>
          <p class="text-2xl font-extrabold text-text-primary">${this.value}</p>
          <p
            class=${classMap({
              'text-xs': true,
              'text-text-tertiary': !this.tone,
              'text-success': this.tone === 'good',
              'text-warning': this.tone === 'warn',
              'text-error': this.tone === 'bad'
            })}
          >
            ${this.note}
          </p>
        </div>
      </div>
    `;
  }
}
