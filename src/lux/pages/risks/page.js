import {html, css} from 'lit';
import {customElement} from 'lit/decorators.js';
import {AIUXElement, decorators} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import '@servicenow/aiux-components-alert';
import {StoreController} from '../../data/store-controller.js';
import {filtered, riskStats} from '../../data/selectors.js';
import {setDocumentTitle} from '../../utils/document-title.js';
import {formatPercent, notify} from '../../utils/format.js';
import {actionButton} from '../../utils/actions.js';
import {openDetail} from '../../components/detail-panels.js';
import '../../components/page-header.js';
import '../../components/global-filters.js';
import '../../components/demo-banner.js';
import '../../components/console-panel.js';
import '../../components/status-badge.js';
import '../../components/action-dialogs.js';

const {global, title} = decorators;

/** Example prioritization scores: [label getter, score]. */
const PRIORITY_EXAMPLES = [
  [() => i18n.getMessage('Payment Gateway · memory saturation'), 91],
  [() => i18n.getMessage('Digital Banking · slow response'), 79],
  [() => i18n.getMessage('Identity & Access · error rate'), 73]
];

/** Preventive Action & Pre-Incident Risk Center. */
@customElement('x-dei-lux-hello-lux-hello-risks-page')
@title('Preventive Action & Pre-Incident Risk Center')
@global(false)
export default class RisksPage extends AIUXElement {
  _store = new StoreController(this);

  static styles = css`
    :host {
      display: block;
      min-height: 100%;
      container-type: inline-size;
    }
  `;

  firstUpdated() {
    setDocumentTitle(i18n.getMessage('Preventive Action & Pre-Incident Risk Center'));
  }

  _openRisk = e => {
    openDetail('risk', e.currentTarget.dataset.id, e.currentTarget);
  };

  _renderStats(stats) {
    const items = [
      [i18n.getMessage('Open risks'), stats.open],
      [i18n.getMessage('High probability'), stats.highProbability],
      [i18n.getMessage('Unassigned'), stats.unassigned],
      [i18n.getMessage('Resolved / mitigated'), stats.closed]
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

  _renderRegister(risks) {
    const s = this._store.store;
    return html`<x-dei-lux-hello-lux-hello-console-panel
      class="mb-5"
      .heading=${i18n.getMessage('Pre-incident risk register')}
      .subtitle=${i18n.getMessage(
        'Select a risk to assign, investigate, mitigate, dismiss or open an incident'
      )}
    >
      ${actionButton({
        text: i18n.getMessage('Prioritize'),
        size: 'xs',
        slot: 'action',
        permission: 'prioritize',
        onClick: () => notify(s.prioritizeRisks())
      })}
      <div class="overflow-x-auto">
        <table class="aiux-table aiux-table-sm">
          <thead>
            <tr>
              <th scope="col">${i18n.getMessage('Risk ID')}</th>
              <th scope="col">${i18n.getMessage('Business service / CI')}</th>
              <th scope="col">${i18n.getMessage('Anomaly')}</th>
              <th scope="col">${i18n.getMessage('Probability')}</th>
              <th scope="col">${i18n.getMessage('Time to critical')}</th>
              <th scope="col">${i18n.getMessage('Status')}</th>
              <th scope="col">${i18n.getMessage('Owner')}</th>
            </tr>
          </thead>
          <tbody>
            ${risks.length
              ? risks.map(
                  r => html`<tr class="hover:bg-base-200">
                    <td>
                      <button
                        type="button"
                        class="font-bold text-primary underline-offset-2 hover:underline"
                        data-id=${r.id}
                        aria-haspopup="dialog"
                        @click=${this._openRisk}
                      >
                        ${r.id}
                      </button>
                    </td>
                    <td>
                      ${s.serviceName(r.serviceId)}
                      <div class="text-xs text-text-tertiary">${s.ciName(r.ciId)}</div>
                    </td>
                    <td>${r.type}</td>
                    <td>${formatPercent(r.probability)}</td>
                    <td>${i18n.getMessage('~{0} h', [String(r.hours)])}</td>
                    <td>
                      <x-dei-lux-hello-lux-hello-status-badge
                        .value=${r.status}
                      ></x-dei-lux-hello-lux-hello-status-badge>
                    </td>
                    <td>${r.owner}</td>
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

  _renderPrioritization() {
    return html`<x-dei-lux-hello-lux-hello-console-panel
      .heading=${i18n.getMessage('Operational Prioritization Engine')}
    >
      <aiux-alert-message
        type="info"
        message=${i18n.getMessage(
          'Example priority = 25% service criticality + 20% expected business impact + 15% probability + 15% time to impact + 10% prediction confidence + 10% critical dependencies − 5% intervention risk. Scores are configurable and must be calibrated.'
        )}
      ></aiux-alert-message>
      <dl>
        ${PRIORITY_EXAMPLES.map(
          ([name, score]) => html`<div
            class="flex justify-between gap-3 border-b border-base-300 py-3 text-sm"
          >
            <dt class="text-text-secondary">${name()}</dt>
            <dd class="font-bold text-text-primary">
              ${i18n.getMessage('Risk score {0} / 100', [String(score)])}
            </dd>
          </div>`
        )}
      </dl>
    </x-dei-lux-hello-lux-hello-console-panel>`;
  }

  _renderDefinitions() {
    const items = [
      [
        i18n.getMessage('Pre-incident risk'),
        i18n.getMessage(
          'Predicted hazard, monitoring or mitigation before verified outage'
        )
      ],
      [
        i18n.getMessage('ITSM Incident'),
        i18n.getMessage(
          'Service interruption or degradation that satisfies incident criteria: create or link promptly'
        )
      ],
      [
        i18n.getMessage('Problem'),
        i18n.getMessage(
          'Significant recurrence or workaround pointing to a potential underlying cause'
        )
      ]
    ];
    return html`<x-dei-lux-hello-lux-hello-console-panel
      .heading=${i18n.getMessage('Preventive vs Incident')}
    >
      <dl class="flex flex-col gap-3">
        ${items.map(
          ([term, text]) => html`<div class="border-s-4 border-base-300 ps-3 text-sm">
            <dt class="font-bold text-text-primary">${term}</dt>
            <dd class="mt-1 text-xs text-text-secondary">${text}</dd>
          </div>`
        )}
      </dl>
    </x-dei-lux-hello-lux-hello-console-panel>`;
  }

  render() {
    const s = this._store.store;
    const risks = filtered(s, s.data.risks);
    return html`
      <div class="mx-auto max-w-[1640px] p-4 lg:p-7">
        <x-dei-lux-hello-lux-hello-page-header
          .heading=${i18n.getMessage('Preventive Action & Pre-Incident Risk Center')}
          .subtitle=${i18n.getMessage(
            'Structured operational risks separate from incident records.'
          )}
        >
          ${actionButton({
            text: i18n.getMessage('New preventive risk'),
            permission: 'createRisk',
            variant: 'primary',
            onClick: () => s.openDialog('createRisk')
          })}
          ${actionButton({
            text: i18n.getMessage('Simulate memory degradation'),
            permission: 'scenario',
            onClick: () => notify(s.simulateMemoryDegradation())
          })}
        </x-dei-lux-hello-lux-hello-page-header>
        <x-dei-lux-hello-lux-hello-global-filters></x-dei-lux-hello-lux-hello-global-filters>
        <x-dei-lux-hello-lux-hello-demo-banner></x-dei-lux-hello-lux-hello-demo-banner>
        ${this._renderStats(riskStats(risks))} ${this._renderRegister(risks)}
        <div class="grid grid-cols-1 gap-4 xl:grid-cols-[1.38fr_1fr]">
          ${this._renderPrioritization()} ${this._renderDefinitions()}
        </div>
        <x-dei-lux-hello-lux-hello-action-dialogs></x-dei-lux-hello-lux-hello-action-dialogs>
      </div>
    `;
  }
}
