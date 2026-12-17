import {html, css, nothing} from 'lit';
import {customElement, property} from 'lit/decorators.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';

/**
 * Titled card used for every section of the console. The `action` slot holds
 * a header button or link; the default slot holds the body.
 */
@customElement('x-dei-lux-hello-lux-hello-console-panel')
export default class ConsolePanel extends AIUXElement {
  @property({type: String, description: i18n.getMessage('Panel title')})
  heading = '';

  @property({type: String, description: i18n.getMessage('Panel subtitle')})
  subtitle = '';

  static styles = css`
    :host {
      display: block;
      min-width: 0;
    }
  `;

  render() {
    return html`
      <section
        class="aiux-card h-full border border-base-300 bg-base-100 shadow-sm"
        aria-label=${this.heading}
      >
        <div class="aiux-card-body gap-4 p-5">
          <div class="flex items-start justify-between gap-3">
            <div class="min-w-0">
              <h2 class="break-words text-sm font-extrabold text-text-primary">
                ${this.heading}
              </h2>
              ${this.subtitle
                ? html`<p class="mt-1 text-xs text-text-tertiary">${this.subtitle}</p>`
                : nothing}
            </div>
            <slot name="action"></slot>
          </div>
          <slot></slot>
        </div>
      </section>
    `;
  }
}
