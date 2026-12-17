import {html, css} from 'lit';
import {customElement, property} from 'lit/decorators.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {StoreController} from '../data/store-controller.js';
import {NOW} from '../data/seed.js';
import {formatDateTime} from '../utils/format.js';

const ROLE_OPTIONS = [
  ['Admin', () => i18n.getMessage('Admin')],
  ['Operator', () => i18n.getMessage('NOC Operator')],
  ['Approver', () => i18n.getMessage('Approver')],
  ['Owner', () => i18n.getMessage('Automation Owner')],
  ['Viewer', () => i18n.getMessage('Read only')]
];

/**
 * Console page header: demo context bar (environment, demo clock, demo role)
 * followed by the eyebrow, page title, subtitle and the page's action buttons
 * (default slot).
 */
@customElement('x-dei-lux-hello-lux-hello-page-header')
export default class PageHeader extends AIUXElement {
  @property({type: String, description: i18n.getMessage('Page title')})
  heading = '';

  @property({type: String, description: i18n.getMessage('Page subtitle')})
  subtitle = '';

  _store = new StoreController(this);

  static styles = css`
    :host {
      display: block;
    }
  `;

  _onRoleChange = e => {
    this._store.store.setRole(e.target.value);
  };

  render() {
    const {role} = this._store.store;
    return html`
      <div
        class="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-base-300 pb-3"
      >
        <p class="text-xs text-text-secondary">
          ${i18n.getMessage('Service Operations')}
          <span aria-hidden="true" class="mx-2">/</span>
          <strong class="text-text-primary">${this.heading}</strong>
        </p>
        <div class="flex flex-wrap items-center gap-3">
          <span class="aiux-badge aiux-badge-success aiux-badge-soft aiux-badge-sm">
            <span class="aiux-status aiux-status-success" aria-hidden="true"></span>
            ${i18n.getMessage('Demo environment')}
          </span>
          <span class="text-xs text-text-tertiary">
            ${i18n.getMessage('{0} UTC', [formatDateTime(NOW.toISOString())])}
          </span>
          <label class="flex items-center gap-2 text-xs text-text-secondary">
            ${i18n.getMessage('Demo role')}
            <select
              class="aiux-select aiux-select-sm w-auto"
              .value=${role}
              @change=${this._onRoleChange}
            >
              ${ROLE_OPTIONS.map(
                ([value, text]) =>
                  html`<option value=${value} ?selected=${value === role}>
                    ${text()}
                  </option>`
              )}
            </select>
          </label>
        </div>
      </div>
      <div class="mb-5 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div class="min-w-0">
          <p class="mb-1 text-xs font-bold uppercase tracking-widest text-primary">
            ${i18n.getMessage('Autonomous IT / Operations Intelligence')}
          </p>
          <h1 class="mb-1 break-words text-2xl font-extrabold text-text-primary">
            ${this.heading}
          </h1>
          <p class="break-words text-sm text-text-secondary">${this.subtitle}</p>
        </div>
        <div class="flex flex-wrap items-center gap-2 lg:justify-end">
          <slot></slot>
        </div>
      </div>
    `;
  }
}
