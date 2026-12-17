import {html, css, nothing} from 'lit';
import {customElement} from 'lit/decorators.js';
import {AIUXElement, decorators} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {icon} from '@servicenow/aiux-directive-icon';
import {StoreController} from '../../data/store-controller.js';
import {commandKpis, filtered} from '../../data/selectors.js';
import {setDocumentTitle} from '../../utils/document-title.js';
import {formatPercent} from '../../utils/format.js';
import {label} from '../../utils/labels.js';
import {actionButton, goTo} from '../../utils/actions.js';
import {openDetail} from '../../components/detail-panels.js';
import '../../components/page-header.js';
import '../../components/global-filters.js';
import '../../components/demo-banner.js';
import '../../components/kpi-card.js';
import '../../components/console-panel.js';
import '../../components/status-badge.js';
import '../../components/action-dialogs.js';

const {global, title} = decorators;

/** Ranked next actions: [title getter, rationale getter, serviceId, procedureId]. */
const NEXT_ACTIONS = [
  [
    () => i18n.getMessage('Restart Integration Connector'),
    () => i18n.getMessage('Repeated alerts & constrained retry budget'),
    'BS01',
    'AUT002'
  ],
  [
    () => i18n.getMessage('Increase storage capacity'),
    () => i18n.getMessage('Forecast saturation near 6h horizon'),
    'BS02',
    ''
  ],
  [
    () => i18n.getMessage('Investigate Payment Gateway'),
    () => i18n.getMessage('Repeated restart pattern suggests Problem'),
    'BS01',
    'AUT002'
  ]
];

/**
 * Operations Command Center: a single operating picture to predict, prevent,
 * remediate and improve. Landing page of the console.
 */
@customElement('x-dei-lux-hello-lux-hello-command-page')
@title('Operations Command Center')
@global(false)
export default class CommandPage extends AIUXElement {
  _store = new StoreController(this);

  static styles = css`
    :host {
      display: block;
      min-height: 100%;
      container-type: inline-size;
    }
    .heat {
      border-inline-start-width: 4px;
      border-inline-start-color: var(--color-success);
    }
    .heat[data-tone='warning'] {
      border-inline-start-color: var(--color-warning);
    }
    .heat[data-tone='error'] {
      border-inline-start-color: var(--color-error);
    }
    .heat[data-tone='neutral'] {
      border-inline-start-color: var(--color-base-300);
    }
  `;

  firstUpdated() {
    setDocumentTitle(i18n.getMessage('Operations Command Center'));
  }

  get _s() {
    return this._store.store;
  }

  _filterService = serviceId => {
    this._s.setFilter('service', serviceId);
  };

  _openWarning = e => {
    openDetail('warning', e.currentTarget.dataset.id, e.currentTarget);
  };

  _renderKpis(k) {
    const kpis = [
      [i18n.getMessage('Service Health'), formatPercent(k.healthPct), i18n.getMessage('Across selected business services'), 'heartbeat', 'good'],
      [i18n.getMessage('Critical Services'), String(k.critical), i18n.getMessage('Requires focused attention'), 'hexagon-exclamation', 'bad'],
      [i18n.getMessage('Predictive Warnings'), String(k.warnings), i18n.getMessage('Open predictive observations'), 'chart-line', 'warn'],
      [i18n.getMessage('Preventive Actions'), String(k.openRisks), i18n.getMessage('Pre-incident risks'), 'shield', 'warn'],
      [i18n.getMessage('Human Approvals'), String(k.approvals), i18n.getMessage('Awaiting decision'), 'circle-check', 'warn'],
      [i18n.getMessage('Autonomous Executions'), String(k.autonomous), i18n.getMessage('In selected time range'), 'rotate-clockwise', 'good'],
      [i18n.getMessage('Blocked Automations'), String(k.blocked), i18n.getMessage('Suspensions + policy blocks'), 'lock', 'bad'],
      [i18n.getMessage('Repeated Remediation'), String(k.repeated), i18n.getMessage('Workaround patterns detected'), 'rotate-counter-clockwise', 'warn'],
      [i18n.getMessage('Services at Risk'), String(k.atRisk), i18n.getMessage('Potential business impact'), 'triangle-exclamation', 'warn'],
      [i18n.getMessage('Automation Success'), formatPercent(k.successPct), i18n.getMessage('Technical completion only'), 'target', 'good'],
      [i18n.getMessage('Open Pre-Incident Risks'), String(k.allRisks), i18n.getMessage('Not Incident records'), 'clipboard-exclamation', 'warn'],
      [i18n.getMessage('Autonomy Readiness'), i18n.getMessage('{0}/100', [String(k.readiness)]), i18n.getMessage('Not execution authorization'), 'checklist', '']
    ];
    return html`<div
      class="mb-5 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6"
    >
      ${kpis.map(
        ([heading, value, note, iconName, tone]) => html`<x-dei-lux-hello-lux-hello-kpi-card
          .heading=${heading}
          .value=${value}
          .note=${note}
          .iconName=${iconName}
          .tone=${tone}
        ></x-dei-lux-hello-lux-hello-kpi-card>`
      )}
    </div>`;
  }

  _renderHealth(services) {
    const toneOf = h =>
      h === 'Healthy' ? 'success' : h === 'Critical' ? 'error' : h === 'Unknown' ? 'neutral' : 'warning';
    return html`<x-dei-lux-hello-lux-hello-console-panel
      .heading=${i18n.getMessage('Business Service Health')}
      .subtitle=${i18n.getMessage('Select a service to filter every page')}
    >
      ${actionButton({
        text: i18n.getMessage('View topology'),
        size: 'xs',
        slot: 'action',
        onClick: () => goTo('/rootcause')
      })}
      <ul class="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
        ${services.map(
          s => html`<li>
            <button
              type="button"
              class="heat flex h-full min-h-20 w-full flex-col gap-1 rounded-field border border-base-300 bg-base-200 p-3 text-start hover:bg-base-100"
              data-tone=${toneOf(s.health)}
              aria-pressed=${this._s.filters.service === s.id ? 'true' : 'false'}
              @click=${() => this._filterService(s.id)}
            >
              <span class="flex items-center justify-between gap-2">
                <b class="break-words text-xs text-text-primary">${s.name}</b>
                <span class="text-xs text-text-tertiary">${s.readiness}</span>
              </span>
              <span class="text-xs text-text-secondary">
                ${i18n.getMessage('{0} · {1} priority', [label(s.health), label(s.criticality)])}
              </span>
            </button>
          </li>`
        )}
      </ul>
    </x-dei-lux-hello-lux-hello-console-panel>`;
  }

  _renderNext() {
    return html`<x-dei-lux-hello-lux-hello-console-panel
      .heading=${i18n.getMessage('What Should I Do Next?')}
      .subtitle=${i18n.getMessage('Ranked, explainable recommendations')}
    >
      ${actionButton({
        text: i18n.getMessage('Risk center'),
        size: 'xs',
        slot: 'action',
        onClick: () => goTo('/risks')
      })}
      <ol class="flex flex-col divide-y divide-base-300">
        ${NEXT_ACTIONS.map(
          ([title, why, serviceId, procedureId], i) => html`<li class="flex gap-3 py-3">
            <span
              class="grid h-6 w-6 shrink-0 place-items-center rounded-field bg-base-200 text-xs font-extrabold text-primary"
              aria-hidden="true"
              >0${i + 1}</span
            >
            <div class="min-w-0 flex-1">
              <b class="block text-xs text-text-primary">${title()}</b>
              <p class="my-1 text-xs text-text-secondary">
                ${i18n.getMessage(
                  '{0} · Priority from urgency × business criticality × intervention risk',
                  [why()]
                )}
              </p>
              <div class="flex flex-wrap gap-2">
                ${actionButton({
                  text: i18n.getMessage('Investigate'),
                  size: 'xs',
                  onClick: () => this._filterService(serviceId)
                })}
                ${procedureId
                  ? actionButton({
                      text: i18n.getMessage('Request execution'),
                      size: 'xs',
                      permission: 'request',
                      onClick: () => this._s.openDialog('request', procedureId)
                    })
                  : nothing}
              </div>
            </div>
          </li>`
        )}
      </ol>
    </x-dei-lux-hello-lux-hello-console-panel>`;
  }

  _renderWarnings(warnings) {
    const s = this._s;
    return html`<x-dei-lux-hello-lux-hello-console-panel
      .heading=${i18n.getMessage('Predictive Warnings')}
    >
      ${actionButton({
        text: i18n.getMessage('View all warnings'),
        size: 'xs',
        slot: 'action',
        onClick: () => goTo('/predict')
      })}
      <div class="overflow-x-auto">
        <table class="aiux-table aiux-table-sm">
          <thead>
            <tr>
              <th scope="col">${i18n.getMessage('Signal / CI')}</th>
              <th scope="col">${i18n.getMessage('Service')}</th>
              <th scope="col">${i18n.getMessage('Predicted impact')}</th>
              <th scope="col">${i18n.getMessage('Confidence')}</th>
              <th scope="col">${i18n.getMessage('Recommended action')}</th>
            </tr>
          </thead>
          <tbody>
            ${warnings.length
              ? warnings.slice(0, 6).map(
                  w => html`<tr class="hover:bg-base-200">
                    <td>
                      <button
                        type="button"
                        class="flex items-center gap-2 text-start"
                        data-id=${w.id}
                        aria-haspopup="dialog"
                        @click=${this._openWarning}
                      >
                        <span
                          class="grid h-7 w-7 shrink-0 place-items-center rounded-field bg-base-200 text-primary"
                          >${icon({name: 'chart-line', size: 'sm'})}</span
                        >
                        <span>
                          <b class="block text-primary underline-offset-2 hover:underline"
                            >${w.type}</b
                          >
                          <small class="text-text-tertiary">${s.ciName(w.ciId)}</small>
                        </span>
                      </button>
                    </td>
                    <td>${s.serviceName(w.serviceId)}</td>
                    <td>
                      <x-dei-lux-hello-lux-hello-status-badge
                        .value=${w.impact}
                      ></x-dei-lux-hello-lux-hello-status-badge>
                      <div class="text-xs text-text-tertiary">
                        ${i18n.getMessage('in ~{0}h', [String(w.hours)])}
                      </div>
                    </td>
                    <td>${formatPercent(w.confidence)}</td>
                    <td>${w.recommended}</td>
                  </tr>`
                )
              : html`<tr>
                  <td colspan="5" class="py-8 text-center text-text-tertiary">
                    ${i18n.getMessage('No records for selected filters')}
                  </td>
                </tr>`}
          </tbody>
        </table>
      </div>
    </x-dei-lux-hello-lux-hello-console-panel>`;
  }

  _renderWatch(k) {
    const s = this._s;
    return html`<x-dei-lux-hello-lux-hello-console-panel
      .heading=${i18n.getMessage('Automation Watch')}
    >
      ${actionButton({
        text: i18n.getMessage('Governance'),
        size: 'xs',
        slot: 'action',
        onClick: () => goTo('/governance')
      })}
      <ul class="flex flex-col gap-3">
        ${k.suspended.slice(0, 4).map(
          p => html`<li class="flex items-center justify-between gap-3">
            <span class="flex min-w-0 items-center gap-2">
              <span
                class="grid h-7 w-7 shrink-0 place-items-center rounded-field bg-base-200 text-error"
                >${icon({name: 'lock', size: 'sm'})}</span
              >
              <span class="min-w-0">
                <b class="block break-words text-xs text-text-primary">${p.name}</b>
                <small class="text-text-tertiary">${s.serviceName(p.serviceId)}</small>
              </span>
            </span>
            <x-dei-lux-hello-lux-hello-status-badge
              .value=${p.status}
            ></x-dei-lux-hello-lux-hello-status-badge>
          </li>`
        )}
      </ul>
      <div class="aiux-divider my-0"></div>
      <div class="grid grid-cols-2 gap-3">
        <div class="rounded-field border border-base-300 bg-base-200 p-3">
          <span class="text-xs text-text-secondary">${i18n.getMessage('Frequency violations')}</span>
          <strong class="mt-1 block text-xl font-extrabold">${k.policyBlocks}</strong>
        </div>
        <div class="rounded-field border border-base-300 bg-base-200 p-3">
          <span class="text-xs text-text-secondary"
            >${i18n.getMessage('Procedures needing review')}</span
          >
          <strong class="mt-1 block text-xl font-extrabold">${k.proceduresNeedingReview}</strong>
        </div>
      </div>
    </x-dei-lux-hello-lux-hello-console-panel>`;
  }

  render() {
    const s = this._s;
    const k = commandKpis(s);
    const services = filtered(s, s.data.services);
    const warnings = filtered(s, s.data.warnings);
    return html`
      <div class="mx-auto max-w-[1640px] p-4 lg:p-7">
        <x-dei-lux-hello-lux-hello-page-header
          .heading=${i18n.getMessage('Operations Command Center')}
          .subtitle=${i18n.getMessage(
            'A single operating picture to predict, prevent, remediate and improve.'
          )}
        >
          ${actionButton({
            text: i18n.getMessage('Run a demo scenario'),
            onClick: () => goTo('/scenarios')
          })}
          ${actionButton({
            text: i18n.getMessage('Reset demo'),
            variant: 'ghost',
            onClick: () => s.openDialog('reset')
          })}
        </x-dei-lux-hello-lux-hello-page-header>
        <x-dei-lux-hello-lux-hello-global-filters></x-dei-lux-hello-lux-hello-global-filters>
        <x-dei-lux-hello-lux-hello-demo-banner></x-dei-lux-hello-lux-hello-demo-banner>
        ${this._renderKpis(k)}
        <div class="mb-5 grid grid-cols-1 gap-4 xl:grid-cols-[1.38fr_1fr]">
          ${this._renderHealth(services)} ${this._renderNext()}
        </div>
        <div class="grid grid-cols-1 gap-4 xl:grid-cols-[1.6fr_1fr]">
          ${this._renderWarnings(warnings)} ${this._renderWatch(k)}
        </div>
        <x-dei-lux-hello-lux-hello-action-dialogs></x-dei-lux-hello-lux-hello-action-dialogs>
      </div>
    `;
  }
}
