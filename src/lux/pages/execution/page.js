import {html, svg, css} from 'lit';
import {customElement} from 'lit/decorators.js';
import {AIUXElement, decorators} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import '@servicenow/aiux-components-alert';
import {StoreController} from '../../data/store-controller.js';
import {filtered, withinRange} from '../../data/selectors.js';
import {setDocumentTitle} from '../../utils/document-title.js';
import {formatDateTime, formatPercent, notify} from '../../utils/format.js';
import {label} from '../../utils/labels.js';
import {actionButton, goTo} from '../../utils/actions.js';
import {openDetail} from '../../components/detail-panels.js';
import '../../components/page-header.js';
import '../../components/global-filters.js';
import '../../components/demo-banner.js';
import '../../components/console-panel.js';
import '../../components/status-badge.js';
import '../../components/action-dialogs.js';

const {global, title} = decorators;

/** Remediation Execution & Monitoring: every invocation mode, with logs and effect. */
@customElement('x-dei-lux-hello-lux-hello-execution-page')
@title('Remediation Execution & Monitoring')
@global(false)
export default class ExecutionPage extends AIUXElement {
  _store = new StoreController(this);

  static styles = css`
    :host {
      display: block;
      min-height: 100%;
      container-type: inline-size;
    }
    .bars {
      display: block;
      width: 100%;
      height: 135px;
    }
    .bar {
      fill: var(--color-base-300);
    }
    .bar-recent {
      fill: var(--color-primary);
    }
    .axis {
      stroke: var(--color-base-300);
    }
    .tick {
      fill: var(--color-text-tertiary);
      font-size: 9px;
    }
    .swatch {
      display: inline-block;
      width: 0.6rem;
      height: 0.6rem;
      border-radius: 2px;
      margin-inline-end: 0.35rem;
      background: var(--color-base-300);
    }
    .swatch-recent {
      background: var(--color-primary);
    }
  `;

  firstUpdated() {
    setDocumentTitle(i18n.getMessage('Remediation Execution & Monitoring'));
  }

  get _s() {
    return this._store.store;
  }

  _executions() {
    const s = this._s;
    return filtered(s, s.data.executions)
      .filter(e => s.filters.mode === 'all' || e.mode === s.filters.mode)
      .filter(e => withinRange(s, e.start));
  }

  _openExecution = e => {
    openDetail('execution', e.currentTarget.dataset.id, e.currentTarget);
  };

  _frequencyDemo = () => {
    notify(this._s.simulateFrequencyLimit());
    goTo('/governance');
  };

  _renderStats(executions) {
    const success = executions.filter(e => e.status === 'Success').length;
    const items = [
      [i18n.getMessage('Executions in range'), String(executions.length)],
      [
        i18n.getMessage('Technical success'),
        formatPercent(Math.round((success / Math.max(executions.length, 1)) * 100))
      ],
      [
        i18n.getMessage('Manual executions'),
        String(executions.filter(e => e.mode === 'Manual').length)
      ],
      [i18n.getMessage('Failed'), String(executions.length - success)]
    ];
    return html`<div class="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
      ${items.map(
        ([name, value]) => html`<div
          class="rounded-xl border border-base-300 bg-base-100 p-4 shadow-sm"
        >
          <span class="block text-xs text-text-secondary">${name}</span>
          <strong class="mt-1 block text-2xl font-extrabold text-text-primary">${value}</strong>
        </div>`
      )}
    </div>`;
  }

  _renderTrend() {
    const values = this._s.data.executionTrend;
    const max = Math.max(...values, 1);
    const step = 520 / values.length;
    return html`<x-dei-lux-hello-lux-hello-console-panel
      .heading=${i18n.getMessage('Execution trend')}
      .subtitle=${i18n.getMessage('Simulated executions per time bucket')}
    >
      <svg
        class="bars"
        viewBox="0 0 520 120"
        preserveAspectRatio="none"
        role="img"
        aria-label=${i18n.getMessage('Simulated executions per time bucket')}
      >
        ${values.map((n, i) => {
          const h = (n / max) * 97;
          return svg`<rect class=${i >= values.length - 3 ? 'bar-recent' : 'bar'}
            x=${i * step + 5} y=${105 - h} width=${step - 9} height=${h} rx="3"></rect>`;
        })}
        <line class="axis" x1="0" y1="106" x2="520" y2="106"></line>
        ${values
          .map((_, i) => i)
          .filter(i => i % 3 === 0)
          .map(i => svg`<text class="tick" x=${i * step + 13} y="118">${i + 1}</text>`)}
      </svg>
      <ul class="flex flex-wrap gap-4 text-xs text-text-secondary">
        <li><span class="swatch"></span>${i18n.getMessage('Historical volume')}</li>
        <li>
          <span class="swatch swatch-recent"></span>${i18n.getMessage('Recent buckets')}
        </li>
      </ul>
    </x-dei-lux-hello-lux-hello-console-panel>`;
  }

  _renderEffectiveness(executions) {
    const s = this._s;
    const workarounds = executions.filter(e => e.outcome === 'Temporary workaround').length;
    return html`<x-dei-lux-hello-lux-hello-console-panel
      .heading=${i18n.getMessage('Remediation Effectiveness')}
    >
      <div class="flex items-start gap-4">
        <div class="flex w-24 shrink-0 flex-col items-center gap-1">
          <strong class="text-3xl font-extrabold text-success">78</strong>
          <progress
            class="aiux-progress aiux-progress-success w-full"
            value="78"
            max="100"
            aria-label=${i18n.getMessage('Effectiveness score (demo)')}
          ></progress>
        </div>
        <div class="min-w-0 flex-1">
          <b class="text-sm text-text-primary">${i18n.getMessage('Effectiveness score (demo)')}</b>
          <p class="text-xs text-text-secondary">
            ${i18n.getMessage(
              'Technical completion and durable problem resolution are measured separately.'
            )}
          </p>
          <dl>
            <div class="flex justify-between gap-3 border-b border-base-300 py-3 text-sm">
              <dt class="text-text-secondary">${i18n.getMessage('Temporary workarounds')}</dt>
              <dd class="font-bold text-text-primary">${workarounds}</dd>
            </div>
            <div class="flex justify-between gap-3 border-b border-base-300 py-3 text-sm">
              <dt class="text-text-secondary">${i18n.getMessage('Subsequent recurrence')}</dt>
              <dd class="font-bold text-text-primary">
                ${i18n.getMessage('Tracked at 1h / 24h / 7d')}
              </dd>
            </div>
          </dl>
        </div>
      </div>
      <aiux-alert-message
        type="warning"
        message=${i18n.getMessage(
          'Repeated restarts can mask the underlying fault even when every execution succeeds.'
        )}
      ></aiux-alert-message>
      <div>
        ${actionButton({
          text: i18n.getMessage('Create Problem proposal'),
          size: 'xs',
          permission: 'problem',
          onClick: () => notify(s.proposeProblem('BS01'))
        })}
      </div>
    </x-dei-lux-hello-lux-hello-console-panel>`;
  }

  _renderHistory(executions) {
    const s = this._s;
    return html`<x-dei-lux-hello-lux-hello-console-panel
      .heading=${i18n.getMessage('Execution history')}
      .subtitle=${i18n.getMessage(
        'Historical records contain linked synthetic services and CIs'
      )}
    >
      ${actionButton({
        text: i18n.getMessage('Open Automation Studio'),
        size: 'xs',
        slot: 'action',
        onClick: () => goTo('/studio')
      })}
      <div class="overflow-x-auto">
        <table class="aiux-table aiux-table-sm">
          <thead>
            <tr>
              <th scope="col">${i18n.getMessage('Execution ID')}</th>
              <th scope="col">${i18n.getMessage('Procedure')}</th>
              <th scope="col">${i18n.getMessage('Service / CI')}</th>
              <th scope="col">${i18n.getMessage('Invocation')}</th>
              <th scope="col">${i18n.getMessage('When')}</th>
              <th scope="col">${i18n.getMessage('Status')}</th>
              <th scope="col">${i18n.getMessage('Outcome')}</th>
            </tr>
          </thead>
          <tbody>
            ${executions.length
              ? executions.slice(0, 42).map(
                  e => html`<tr class="hover:bg-base-200">
                    <td>
                      <button
                        type="button"
                        class="whitespace-nowrap font-bold text-primary underline-offset-2 hover:underline"
                        data-id=${e.id}
                        aria-haspopup="dialog"
                        @click=${this._openExecution}
                      >
                        ${e.id}
                      </button>
                    </td>
                    <td>${e.procedure}</td>
                    <td>
                      ${s.serviceName(e.serviceId)}
                      <div class="text-xs text-text-tertiary">${s.ciName(e.ciId)}</div>
                    </td>
                    <td>${label(e.mode)}</td>
                    <td class="whitespace-nowrap">${formatDateTime(e.start)}</td>
                    <td>
                      <x-dei-lux-hello-lux-hello-status-badge
                        .value=${e.status}
                      ></x-dei-lux-hello-lux-hello-status-badge>
                    </td>
                    <td>${e.outcome}</td>
                  </tr>`
                )
              : html`<tr>
                  <td colspan="7" class="py-8 text-center text-text-tertiary">
                    ${i18n.getMessage('No records for selected filters')}
                  </td>
                </tr>`}
          </tbody>
        </table>
      </div>
    </x-dei-lux-hello-lux-hello-console-panel>`;
  }

  render() {
    const s = this._s;
    const executions = this._executions();
    return html`
      <div class="mx-auto max-w-[1640px] p-4 lg:p-7">
        <x-dei-lux-hello-lux-hello-page-header
          .heading=${i18n.getMessage('Remediation Execution & Monitoring')}
          .subtitle=${i18n.getMessage(
            'All invocation modes with policies, logs, effect and recurrence.'
          )}
        >
          ${actionButton({
            text: i18n.getMessage('Run safe test'),
            permission: 'request',
            variant: 'primary',
            onClick: () => s.openDialog('request', 'AUT008')
          })}
          ${actionButton({
            text: i18n.getMessage('Frequency demo'),
            permission: 'scenario',
            onClick: this._frequencyDemo
          })}
        </x-dei-lux-hello-lux-hello-page-header>
        <x-dei-lux-hello-lux-hello-global-filters></x-dei-lux-hello-lux-hello-global-filters>
        <x-dei-lux-hello-lux-hello-demo-banner></x-dei-lux-hello-lux-hello-demo-banner>
        ${this._renderStats(executions)}
        <div class="mb-5 grid grid-cols-1 gap-4 xl:grid-cols-[1.38fr_1fr]">
          ${this._renderTrend()} ${this._renderEffectiveness(executions)}
        </div>
        ${this._renderHistory(executions)}
        <x-dei-lux-hello-lux-hello-action-dialogs></x-dei-lux-hello-lux-hello-action-dialogs>
      </div>
    `;
  }
}
