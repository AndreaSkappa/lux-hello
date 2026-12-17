import {html, css} from 'lit';
import {customElement} from 'lit/decorators.js';
import {AIUXElement, decorators} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import '@servicenow/aiux-components-alert';
import {StoreController} from '../../data/store-controller.js';
import {filtered} from '../../data/selectors.js';
import {setDocumentTitle} from '../../utils/document-title.js';
import {formatPercent} from '../../utils/format.js';
import {actionButton, goTo} from '../../utils/actions.js';
import {openDetail} from '../../components/detail-panels.js';
import '../../components/page-header.js';
import '../../components/global-filters.js';
import '../../components/demo-banner.js';
import '../../components/console-panel.js';
import '../../components/status-badge.js';
import '../../components/forecast-chart.js';
import '../../components/action-dialogs.js';

const {global, title} = decorators;

/** Illustrative capacity projections: [domain, used %, growth/day %, horizon, recommendation]. */
const CAPACITY = [
  [() => i18n.getMessage('Storage · ERP Core'), 82, 1.8, () => i18n.getMessage('~10 days'), () => i18n.getMessage('Scale storage')],
  [() => i18n.getMessage('Memory · Payment'), 87, 2.4, () => i18n.getMessage('~6 hours'), () => i18n.getMessage('Investigate + cache')],
  [() => i18n.getMessage('Queue · Order API'), 71, 3.1, () => i18n.getMessage('~4 days'), () => i18n.getMessage('Tune worker pool')]
];

/** Predictive Health & Capacity Forecast. */
@customElement('x-dei-lux-hello-lux-hello-predict-page')
@title('Predictive Health & Capacity Forecast')
@global(false)
export default class PredictPage extends AIUXElement {
  _store = new StoreController(this);

  static styles = css`
    :host {
      display: block;
      min-height: 100%;
      container-type: inline-size;
    }
  `;

  firstUpdated() {
    setDocumentTitle(i18n.getMessage('Predictive Health & Capacity Forecast'));
  }

  _openWarning = e => {
    openDetail('warning', e.currentTarget.dataset.id, e.currentTarget);
  };

  _stat(name, value) {
    return html`<div class="rounded-field border border-base-300 bg-base-200 p-3">
      <span class="block text-xs text-text-secondary">${name}</span>
      <strong class="mt-1 block text-xl font-extrabold text-text-primary">${value}</strong>
    </div>`;
  }

  _metric(name, value) {
    return html`<div class="flex justify-between gap-3 border-b border-base-300 py-3 text-sm">
      <dt class="text-text-secondary">${name}</dt>
      <dd class="text-end font-bold text-text-primary">${value}</dd>
    </div>`;
  }

  _renderForecast(serviceName) {
    return html`<x-dei-lux-hello-lux-hello-console-panel
      .heading=${i18n.getMessage('Memory utilization · {0}', [serviceName])}
      .subtitle=${i18n.getMessage('Observed data vs illustrative prediction, demo only')}
    >
      ${actionButton({
        text: i18n.getMessage('Analyze trend'),
        size: 'xs',
        slot: 'action',
        onClick: e => openDetail('warning', 'WN1001', e.currentTarget)
      })}
      <x-dei-lux-hello-lux-hello-forecast-chart></x-dei-lux-hello-lux-hello-forecast-chart>
      <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
        ${this._stat(i18n.getMessage('Current observed'), formatPercent(87))}
        ${this._stat(i18n.getMessage('Dynamic baseline'), formatPercent(64))}
        ${this._stat(i18n.getMessage('Warning threshold'), formatPercent(85))}
        ${this._stat(i18n.getMessage('Critical threshold'), formatPercent(95))}
      </div>
    </x-dei-lux-hello-lux-hello-console-panel>`;
  }

  _renderInsight() {
    return html`<x-dei-lux-hello-lux-hello-console-panel
      .heading=${i18n.getMessage('Predictive Insight')}
    >
      <div
        class="flex items-center justify-between gap-4 rounded-xl border border-base-300 bg-base-200 p-4"
      >
        <div>
          <h3 class="mb-1 text-sm font-extrabold text-text-primary">
            ${i18n.getMessage('Memory saturation in ~6 hours')}
          </h3>
          <p class="text-xs text-text-secondary">
            ${i18n.getMessage(
              'Historical acceleration + dynamic baseline deviation. Confidence: {0} (demo).',
              [formatPercent(91)]
            )}
          </p>
        </div>
        <x-dei-lux-hello-lux-hello-status-badge value="At Risk"></x-dei-lux-hello-lux-hello-status-badge>
      </div>
      <dl>
        ${this._metric(i18n.getMessage('Recommended prevention'), i18n.getMessage('Clear Application Cache'))}
        ${this._metric(i18n.getMessage('Business service'), 'Payment Gateway')}
        ${this._metric(i18n.getMessage('Related CI'), 'pay-app-01')}
        ${this._metric(i18n.getMessage('Estimated criticality'), i18n.getMessage('~6 hours'))}
        ${this._metric(i18n.getMessage('Evidence'), i18n.getMessage('14-day simulated baseline'))}
      </dl>
      <aiux-alert-message
        type="warning"
        message=${i18n.getMessage(
          'Confidence is not a permission to execute. All actions require policy and safety checks.'
        )}
      ></aiux-alert-message>
      <div class="flex flex-wrap gap-2">
        ${actionButton({
          text: i18n.getMessage('Open warning'),
          variant: 'primary',
          onClick: e => openDetail('warning', 'WN1001', e.currentTarget)
        })}
        ${actionButton({
          text: i18n.getMessage('Open dependencies'),
          onClick: () => goTo('/rootcause')
        })}
      </div>
    </x-dei-lux-hello-lux-hello-console-panel>`;
  }

  _renderCapacity() {
    return html`<x-dei-lux-hello-lux-hello-console-panel
      .heading=${i18n.getMessage('Capacity Planning')}
      .subtitle=${i18n.getMessage(
        'Illustrative demo projections; insufficient data suppresses forecasts in production'
      )}
    >
      <div class="overflow-x-auto">
        <table class="aiux-table aiux-table-sm">
          <thead>
            <tr>
              <th scope="col">${i18n.getMessage('Capacity domain')}</th>
              <th scope="col">${i18n.getMessage('Used')}</th>
              <th scope="col">${i18n.getMessage('Growth / day')}</th>
              <th scope="col">${i18n.getMessage('Forecast horizon')}</th>
              <th scope="col">${i18n.getMessage('Recommendation')}</th>
            </tr>
          </thead>
          <tbody>
            ${CAPACITY.map(
              ([domain, used, growth, horizon, advice]) => html`<tr>
                <td>${domain()}</td>
                <td>${formatPercent(used)}</td>
                <td>${formatPercent(growth)}</td>
                <td>${horizon()}</td>
                <td>${advice()}</td>
              </tr>`
            )}
          </tbody>
        </table>
      </div>
    </x-dei-lux-hello-lux-hello-console-panel>`;
  }

  _renderSignals(warnings) {
    const s = this._store.store;
    return html`<x-dei-lux-hello-lux-hello-console-panel
      .heading=${i18n.getMessage('Signals requiring investigation')}
    >
      <div class="overflow-x-auto">
        <table class="aiux-table aiux-table-sm">
          <thead>
            <tr>
              <th scope="col">${i18n.getMessage('Warning')}</th>
              <th scope="col">${i18n.getMessage('CI')}</th>
              <th scope="col">${i18n.getMessage('Confidence')}</th>
              <th scope="col">${i18n.getMessage('Horizon')}</th>
            </tr>
          </thead>
          <tbody>
            ${warnings.length
              ? warnings.slice(0, 7).map(
                  w => html`<tr class="hover:bg-base-200">
                    <td>
                      <button
                        type="button"
                        class="text-start font-bold text-primary underline-offset-2 hover:underline"
                        data-id=${w.id}
                        aria-haspopup="dialog"
                        @click=${this._openWarning}
                      >
                        ${w.type}
                      </button>
                    </td>
                    <td>${s.ciName(w.ciId)}</td>
                    <td>${formatPercent(w.confidence)}</td>
                    <td>${i18n.getMessage('~{0}h', [String(w.hours)])}</td>
                  </tr>`
                )
              : html`<tr>
                  <td colspan="4" class="py-8 text-center text-text-tertiary">
                    ${i18n.getMessage('No records for selected filters')}
                  </td>
                </tr>`}
          </tbody>
        </table>
      </div>
    </x-dei-lux-hello-lux-hello-console-panel>`;
  }

  render() {
    const s = this._store.store;
    const warnings = filtered(s, s.data.warnings);
    const serviceName =
      s.filters.service !== 'all' ? s.serviceName(s.filters.service) : 'Payment Gateway';
    return html`
      <div class="mx-auto max-w-[1640px] p-4 lg:p-7">
        <x-dei-lux-hello-lux-hello-page-header
          .heading=${i18n.getMessage('Predictive Health & Capacity Forecast')}
          .subtitle=${i18n.getMessage(
            'Observed metrics, predictive signals, confidence and operator actions.'
          )}
        >
          ${actionButton({
            text: i18n.getMessage('Create preventive action'),
            permission: 'createRisk',
            onClick: () => s.openDialog('createRisk')
          })}
          ${actionButton({
            text: i18n.getMessage('Suggest monitoring rule'),
            variant: 'primary',
            onClick: () => goTo('/monitoring')
          })}
        </x-dei-lux-hello-lux-hello-page-header>
        <x-dei-lux-hello-lux-hello-global-filters></x-dei-lux-hello-lux-hello-global-filters>
        <x-dei-lux-hello-lux-hello-demo-banner></x-dei-lux-hello-lux-hello-demo-banner>
        <div class="mb-5 grid grid-cols-1 gap-4 xl:grid-cols-[1.6fr_1fr]">
          ${this._renderForecast(serviceName)} ${this._renderInsight()}
        </div>
        <div class="grid grid-cols-1 gap-4 xl:grid-cols-[1.38fr_1fr]">
          ${this._renderCapacity()} ${this._renderSignals(warnings)}
        </div>
        <x-dei-lux-hello-lux-hello-action-dialogs></x-dei-lux-hello-lux-hello-action-dialogs>
      </div>
    `;
  }
}
