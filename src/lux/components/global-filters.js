import {html, css} from 'lit';
import {customElement} from 'lit/decorators.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {StoreController} from '../data/store-controller.js';
import {LOCATIONS, SUPPORT_GROUPS} from '../data/seed.js';
import {label} from '../utils/labels.js';

/**
 * Global filter bar shared by every console page. Filters live in the store,
 * so a choice made on one page carries over to the others.
 */
@customElement('x-dei-lux-hello-lux-hello-global-filters')
export default class GlobalFilters extends AIUXElement {
  _store = new StoreController(this);

  static styles = css`
    :host {
      display: block;
    }
  `;

  _onChange = e => {
    this._store.store.setFilter(e.target.dataset.filter, e.target.value);
  };

  _onClear = () => {
    this._store.store.clearFilters();
  };

  /** One labelled select; `options` is a list of [value, text]. */
  _select(key, title, options, wide = false) {
    const value = this._store.store.filters[key];
    return html`
      <label
        class="flex min-w-[8rem] flex-1 flex-col gap-1 ${wide ? 'lg:flex-[1.3]' : ''}"
      >
        <span class="text-[0.625rem] font-bold uppercase tracking-wide text-text-tertiary"
          >${title}</span
        >
        <select
          class="aiux-select aiux-select-sm w-full"
          data-filter=${key}
          .value=${value}
          @change=${this._onChange}
        >
          ${options.map(
            ([v, text]) => html`<option value=${v} ?selected=${v === value}>${text}</option>`
          )}
        </select>
      </label>
    `;
  }

  render() {
    const {data} = this._store.store;
    const all = i18n.getMessage('All');
    return html`
      <form
        class="mb-5 flex flex-wrap items-end gap-3 rounded-xl border border-base-300 bg-base-100 p-4"
        role="search"
        aria-label=${i18n.getMessage('Global filters')}
        @submit=${e => e.preventDefault()}
      >
        ${this._select(
          'service',
          i18n.getMessage('Business service'),
          [
            ['all', i18n.getMessage('All business services')],
            ...data.services.map(s => [s.id, s.name])
          ],
          true
        )}
        ${this._select(
          'app',
          i18n.getMessage('Application service'),
          [
            ['all', i18n.getMessage('All application services')],
            ...data.appServices.map(s => [s.id, s.name])
          ],
          true
        )}
        ${this._select('env', i18n.getMessage('Environment'), [
          ['all', i18n.getMessage('All environments')],
          ['Production', label('Production')],
          ['Staging', label('Staging')]
        ])}
        ${this._select('domain', i18n.getMessage('Domain'), [
          ['all', i18n.getMessage('All domains')],
          ['Infrastructure', label('Infrastructure')],
          ['Application', label('Application')],
          ['Database', label('Database')]
        ])}
        ${this._select('group', i18n.getMessage('Support group'), [
          ['all', i18n.getMessage('All groups')],
          ...SUPPORT_GROUPS.map(g => [g, g])
        ])}
        ${this._select('location', i18n.getMessage('Location'), [
          ['all', i18n.getMessage('All locations')],
          ...LOCATIONS.map(l => [l, l])
        ])}
        ${this._select('range', i18n.getMessage('Time range'), [
          ['1h', i18n.getMessage('Last hour')],
          ['24h', i18n.getMessage('Last 24 hours')],
          ['7d', i18n.getMessage('Last 7 days')],
          ['30d', i18n.getMessage('Last 30 days')]
        ])}
        ${this._select('severity', i18n.getMessage('Severity'), [
          ['all', all],
          ['High', label('High')],
          ['Critical', label('Critical')]
        ])}
        ${this._select('mode', i18n.getMessage('Automation'), [
          ['all', i18n.getMessage('All modes')],
          ['Autonomous', label('Autonomous')],
          ['Human-Approved', label('Human-Approved')],
          ['Manual', label('Manual')]
        ])}
        ${this._select('autostatus', i18n.getMessage('Automation status'), [
          ['all', i18n.getMessage('Any status')],
          ['Active', label('Active')],
          ['Suspended', label('Suspended')],
          ['Draft', label('Draft')]
        ])}
        <button
          type="button"
          class="aiux-btn aiux-btn-ghost aiux-btn-sm text-primary"
          @click=${this._onClear}
        >
          ${i18n.getMessage('Clear filters')}
        </button>
      </form>
    `;
  }
}
