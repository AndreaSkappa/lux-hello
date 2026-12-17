import {html, css} from 'lit';
import {customElement} from 'lit/decorators.js';
import {AIUXElement, decorators} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import '@servicenow/aiux-components-alert';
import {StoreController} from '../../data/store-controller.js';
import {filtered} from '../../data/selectors.js';
import {setDocumentTitle} from '../../utils/document-title.js';
import {formatPercent, notify} from '../../utils/format.js';
import {actionButton} from '../../utils/actions.js';
import {openDetail} from '../../components/detail-panels.js';
import '../../components/page-header.js';
import '../../components/global-filters.js';
import '../../components/demo-banner.js';
import '../../components/console-panel.js';
import '../../components/status-badge.js';
import '../../components/forecast-chart.js';
import '../../components/action-dialogs.js';

const {global, title} = decorators;

const BACKTEST_SERIES = [
  23, 25, 26, 27, 28, 31, 33, 32, 40, 41, 42, 47, 55, 57, 62, 64, 69, 72, 79, 88
];

/** Coverage gaps: [CI id, gap description getter]. */
const COVERAGE_GAPS = [
  ['CI003', () => i18n.getMessage('Database storage trend not ingested')],
  ['CI019', () => i18n.getMessage('Service ownership missing')],
  ['CI032', () => i18n.getMessage('Health check absent')],
  ['CI038', () => i18n.getMessage('Telemetry freshness > 30m')],
  ['CI045', () => i18n.getMessage('Post-remediation validation unavailable')]
];

/** Intelligent Monitoring & Observability Advisor. */
@customElement('x-dei-lux-hello-lux-hello-monitoring-page')
@title('Intelligent Monitoring & Observability Advisor')
@global(false)
export default class MonitoringPage extends AIUXElement {
  _store = new StoreController(this);

  static styles = css`
    :host {
      display: block;
      min-height: 100%;
      container-type: inline-size;
    }
  `;

  firstUpdated() {
    setDocumentTitle(i18n.getMessage('Intelligent Monitoring & Observability Advisor'));
  }

  _openRule = e => {
    openDetail('monitor', e.currentTarget.dataset.id, e.currentTarget);
  };

  _metric(name, value) {
    return html`<div class="flex justify-between gap-3 border-b border-base-300 py-3 text-sm">
      <dt class="text-text-secondary">${name}</dt>
      <dd class="text-end font-bold text-text-primary">${value}</dd>
    </div>`;
  }

  _renderRules(rules) {
    const s = this._store.store;
    return html`<x-dei-lux-hello-lux-hello-console-panel
      .heading=${i18n.getMessage('Monitoring rule recommendations')}
    >
      ${actionButton({
        text: i18n.getMessage('Simulate proposed rule'),
        size: 'xs',
        slot: 'action',
        onClick: e => openDetail('monitor', 'MON401', e.currentTarget)
      })}
      <div class="overflow-x-auto">
        <table class="aiux-table aiux-table-sm">
          <thead>
            <tr>
              <th scope="col">${i18n.getMessage('Recommendation')}</th>
              <th scope="col">${i18n.getMessage('Service')}</th>
              <th scope="col">${i18n.getMessage('Proposed condition')}</th>
              <th scope="col">${i18n.getMessage('Backtest alerts')}</th>
              <th scope="col">${i18n.getMessage('State')}</th>
              <th scope="col"><span class="sr-only">${i18n.getMessage('Actions')}</span></th>
            </tr>
          </thead>
          <tbody>
            ${rules.length
              ? rules.map(
                  m => html`<tr>
                    <td>
                      <b class="text-text-primary">${m.name}</b>
                      <div class="text-xs text-text-tertiary">${m.source}</div>
                    </td>
                    <td>${s.serviceName(m.serviceId)}</td>
                    <td>
                      ${i18n.getMessage('{0} > {1} for {2}m', [
                        m.metric,
                        String(m.threshold),
                        String(m.window)
                      ])}
                    </td>
                    <td>${m.expectedAlerts}</td>
                    <td>
                      <x-dei-lux-hello-lux-hello-status-badge
                        .value=${m.state}
                      ></x-dei-lux-hello-lux-hello-status-badge>
                    </td>
                    <td>
                      <button
                        type="button"
                        class="aiux-btn aiux-btn-xs aiux-btn-outline"
                        data-id=${m.id}
                        aria-haspopup="dialog"
                        aria-label=${i18n.getMessage('Configure {0}', [m.name])}
                        @click=${this._openRule}
                      >
                        ${i18n.getMessage('Configure')}
                      </button>
                    </td>
                  </tr>`
                )
              : html`<tr>
                  <td colspan="6" class="py-8 text-center text-text-tertiary">
                    ${i18n.getMessage('No records for selected filters')}
                  </td>
                </tr>`}
          </tbody>
        </table>
      </div>
    </x-dei-lux-hello-lux-hello-console-panel>`;
  }

  _renderReadiness() {
    const s = this._store.store;
    const {security} = s.data;
    return html`<x-dei-lux-hello-lux-hello-console-panel
      .heading=${i18n.getMessage('Observability Readiness')}
    >
      <div class="flex items-center gap-4">
        <div class="flex w-24 shrink-0 flex-col items-center gap-1">
          <strong class="text-3xl font-extrabold text-primary">71</strong>
          <progress
            class="aiux-progress aiux-progress-primary w-full"
            value="71"
            max="100"
            aria-label=${i18n.getMessage('Observability readiness score')}
          ></progress>
        </div>
        <div class="min-w-0">
          <b class="text-sm text-text-primary">
            ${i18n.getMessage('71 / 100 · Moderate coverage')}
          </b>
          <p class="text-xs text-text-secondary">
            ${i18n.getMessage(
              'Data freshness, metric coverage, CMDB association and post-check telemetry quality.'
            )}
          </p>
        </div>
      </div>
      <dl>
        ${this._metric(i18n.getMessage('CI with up-to-date metric'), i18n.getMessage('{0} / {1}', ['41', '50']))}
        ${this._metric(i18n.getMessage('Service dependencies mapped'), formatPercent(73))}
        ${this._metric(i18n.getMessage('Unmonitored critical CI'), '3')}
        ${this._metric(i18n.getMessage('Missing post-check telemetry'), i18n.getMessage('{0} procedures', ['5']))}
        ${this._metric(
          i18n.getMessage('Telemetry feed'),
          html`<x-dei-lux-hello-lux-hello-status-badge
            .value=${security.observability && security.telemetryFresh ? 'Healthy' : 'Unavailable'}
          ></x-dei-lux-hello-lux-hello-status-badge>`
        )}
      </dl>
      <aiux-alert-message
        type="warning"
        message=${i18n.getMessage(
          'Missing telemetry prevents the launch of autonomous procedures that require validation.'
        )}
      ></aiux-alert-message>
      <div class="flex flex-wrap gap-2">
        ${actionButton({
          text: i18n.getMessage('Simulate connector failure'),
          size: 'xs',
          permission: 'failure',
          onClick: () => notify(s.simulateFailure('observability'))
        })}
        ${actionButton({
          text: i18n.getMessage('Restore controls'),
          size: 'xs',
          permission: 'restoreSecurity',
          onClick: () => notify(s.restoreSecurity())
        })}
      </div>
    </x-dei-lux-hello-lux-hello-console-panel>`;
  }

  _renderBacktest() {
    return html`<x-dei-lux-hello-lux-hello-console-panel
      .heading=${i18n.getMessage('Retrospective rule simulation')}
    >
      <x-dei-lux-hello-lux-hello-forecast-chart
        .series=${BACKTEST_SERIES}
        .warning=${70}
        .critical=${95}
      ></x-dei-lux-hello-lux-hello-forecast-chart>
      <p class="text-xs text-text-tertiary">
        ${i18n.getMessage(
          'Backtest estimate for threshold > 1.8s for five minutes: 6 historical alerts in synthetic data; not a production false-positive assessment.'
        )}
      </p>
    </x-dei-lux-hello-lux-hello-console-panel>`;
  }

  _renderGaps() {
    return html`<x-dei-lux-hello-lux-hello-console-panel
      .heading=${i18n.getMessage('Coverage gaps')}
      .subtitle=${i18n.getMessage('Focus on telemetry quality, not only alert count')}
    >
      <ul class="flex flex-col gap-3">
        ${COVERAGE_GAPS.map(
          ([ciId, gap]) => html`<li class="border-s-4 border-base-300 ps-3 text-sm">
            <strong class="block text-text-primary">
              ${i18n.getMessage('{0} · {1}', [ciId, gap()])}
            </strong>
            <small class="text-text-tertiary">
              ${i18n.getMessage(
                'Gap inhibits dependable incident prevention and autonomous rollout'
              )}
            </small>
          </li>`
        )}
      </ul>
    </x-dei-lux-hello-lux-hello-console-panel>`;
  }

  render() {
    const s = this._store.store;
    const rules = filtered(s, s.data.monitoring);
    return html`
      <div class="mx-auto max-w-[1640px] p-4 lg:p-7">
        <x-dei-lux-hello-lux-hello-page-header
          .heading=${i18n.getMessage('Intelligent Monitoring & Observability Advisor')}
          .subtitle=${i18n.getMessage(
            'Convert monitoring blind spots and incident precursors into governed alarm rules.'
          )}
        >
          ${actionButton({
            text: i18n.getMessage('Discover blind spots'),
            permission: 'scenario',
            onClick: () => notify(s.runScenario('UC12'))
          })}
          ${actionButton({
            text: i18n.getMessage('New rule recommendation'),
            permission: 'createMonitoring',
            variant: 'primary',
            onClick: () => notify(s.createMonitoring())
          })}
        </x-dei-lux-hello-lux-hello-page-header>
        <x-dei-lux-hello-lux-hello-global-filters></x-dei-lux-hello-lux-hello-global-filters>
        <x-dei-lux-hello-lux-hello-demo-banner></x-dei-lux-hello-lux-hello-demo-banner>
        <div class="mb-5 grid grid-cols-1 gap-4 xl:grid-cols-[1.6fr_1fr]">
          ${this._renderRules(rules)} ${this._renderReadiness()}
        </div>
        <div class="grid grid-cols-1 gap-4 xl:grid-cols-[1.38fr_1fr]">
          ${this._renderBacktest()} ${this._renderGaps()}
        </div>
        <x-dei-lux-hello-lux-hello-action-dialogs></x-dei-lux-hello-lux-hello-action-dialogs>
      </div>
    `;
  }
}
