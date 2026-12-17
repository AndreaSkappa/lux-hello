import {html, css, nothing} from 'lit';
import {customElement} from 'lit/decorators.js';
import {classMap} from 'lit/directives/class-map.js';
import {AIUXElement, decorators} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {StoreController} from '../../data/store-controller.js';
import {filtered} from '../../data/selectors.js';
import {setDocumentTitle} from '../../utils/document-title.js';
import {notify} from '../../utils/format.js';
import {label} from '../../utils/labels.js';
import {actionButton} from '../../utils/actions.js';
import '../../components/page-header.js';
import '../../components/global-filters.js';
import '../../components/demo-banner.js';
import '../../components/console-panel.js';
import '../../components/stat-grid.js';
import '../../components/action-dialogs.js';

const {global, title} = decorators;

const DIMENSIONS = [
  () => i18n.getMessage('Observability coverage'),
  () => i18n.getMessage('Data / dependency quality'),
  () => i18n.getMessage('Automation coverage'),
  () => i18n.getMessage('Automation reliability'),
  () => i18n.getMessage('Operational governance')
];

/** Roadmap steps: [title getter, release getter]. */
const ROADMAP = [
  [
    () => i18n.getMessage('Improve payment transaction latency monitoring'),
    () => i18n.getMessage('R1 · telemetry mapping')
  ],
  [
    () => i18n.getMessage('Remediate missing CMDB relationships'),
    () => i18n.getMessage('R1 · service dependency quality')
  ],
  [
    () => i18n.getMessage('Approve cache remediation pilot'),
    () => i18n.getMessage('R2 · controlled rollout')
  ],
  [
    () => i18n.getMessage('Implement health-check shadow mode'),
    () => i18n.getMessage('R2 · proof of effectiveness')
  ],
  [
    () => i18n.getMessage('Extend limited autonomy only after review'),
    () => i18n.getMessage('R3 · governance gate')
  ]
];

const MATURITY = [
  () => i18n.getMessage('Reactive'),
  () => i18n.getMessage('Monitored'),
  () => i18n.getMessage('Predictive'),
  () => i18n.getMessage('Assisted'),
  () => i18n.getMessage('Controlled')
];

const MAIN_GAPS = [
  () => i18n.getMessage('Telemetry coverage'),
  () => i18n.getMessage('CMDB relationships'),
  () => i18n.getMessage('Automation validation')
];

/** Maturity level label for a readiness score (0–100). */
function levelOf(score) {
  if (score >= 85) return i18n.getMessage('Level 5 · Controlled Autonomous');
  if (score >= 70) return i18n.getMessage('Level 4 · Assisted Remediation');
  if (score >= 55) return i18n.getMessage('Level 3 · Predictive');
  if (score >= 40) return i18n.getMessage('Level 2 · Monitored');
  return i18n.getMessage('Level 1 · Reactive');
}

/** Continuous Improvement & Autonomous Readiness. */
@customElement('x-dei-lux-hello-lux-hello-readiness-page')
@title('Continuous Improvement & Autonomous Readiness')
@global(false)
export default class ReadinessPage extends AIUXElement {
  _store = new StoreController(this);

  static styles = css`
    :host {
      display: block;
      min-height: 100%;
      container-type: inline-size;
    }
  `;

  firstUpdated() {
    setDocumentTitle(i18n.getMessage('Continuous Improvement & Autonomous Readiness'));
  }

  _renderScore(service) {
    const steps = Math.ceil(service.readiness / 20);
    return html`<x-dei-lux-hello-lux-hello-console-panel
      .heading=${i18n.getMessage('Autonomous Operations Readiness · {0}', [service.name])}
    >
      <div class="flex flex-wrap items-center gap-6">
        <strong
          class=${classMap({
            'text-5xl': true,
            'font-extrabold': true,
            'text-success': service.readiness > 70,
            'text-primary': service.readiness <= 70
          })}
          >${service.readiness}</strong
        >
        <div class="min-w-0 flex-1">
          <b class="text-sm text-text-primary">${levelOf(service.readiness)}</b>
          <p class="text-xs text-text-secondary">
            ${i18n.getMessage('Maturity is descriptive and does not grant authorization to execute.')}
          </p>
          <ul
            class="mt-3 flex gap-1"
            aria-label=${i18n.getMessage('Maturity level {0} of 5', [String(steps)])}
          >
            ${[1, 2, 3, 4, 5].map(
              i => html`<li
                class=${classMap({
                  'h-2': true,
                  'flex-1': true,
                  'rounded-full': true,
                  'bg-primary': i <= steps,
                  'bg-base-300': i > steps
                })}
              ></li>`
            )}
          </ul>
        </div>
      </div>
      <h3 class="text-xs font-bold uppercase tracking-wide text-text-tertiary">
        ${i18n.getMessage('Score dimensions · configurable weights')}
      </h3>
      <dl class="flex flex-col gap-2">
        ${DIMENSIONS.map(
          (name, i) => html`<div class="flex flex-wrap items-center gap-3 text-sm">
            <dt class="min-w-44 text-text-secondary">${name()}</dt>
            <dd class="flex flex-1 items-center gap-3">
              <progress
                class=${classMap({
                  'aiux-progress': true,
                  'flex-1': true,
                  'aiux-progress-warning': service.scores[i] < 50,
                  'aiux-progress-primary': service.scores[i] >= 50
                })}
                value=${service.scores[i]}
                max="100"
                aria-label=${name()}
              ></progress>
              <strong class="w-16 text-end text-text-primary">
                ${i18n.getMessage('{0}/100', [String(service.scores[i])])}
              </strong>
            </dd>
          </div>`
        )}
      </dl>
    </x-dei-lux-hello-lux-hello-console-panel>`;
  }

  _renderRoadmap() {
    const s = this._store.store;
    return html`<x-dei-lux-hello-lux-hello-console-panel
      .heading=${i18n.getMessage('Operational improvement roadmap')}
    >
      <ol class="aiux-steps aiux-steps-vertical text-sm">
        ${ROADMAP.map(
          ([title, release]) => html`<li class="aiux-step aiux-step-primary">
            <span class="text-start">
              <b class="block text-text-primary">${title()}</b>
              <small class="text-text-tertiary">${release()}</small>
            </span>
          </li>`
        )}
      </ol>
      ${s.data.activity.length
        ? html`<ul class="flex flex-col gap-2">
            ${s.data.activity.map(
              a => html`<li class="border-s-4 border-base-300 ps-3 text-sm">
                <strong class="block text-text-primary">
                  ${i18n.getMessage('{0} · {1}', [a.id, a.name])}
                </strong>
                <small class="text-text-tertiary">${s.serviceName(a.serviceId)}</small>
              </li>`
            )}
          </ul>`
        : nothing}
      <div>
        ${actionButton({
          text: i18n.getMessage('Create improvement action'),
          permission: 'createImprovement',
          variant: 'primary',
          onClick: () => notify(s.createImprovement())
        })}
      </div>
    </x-dei-lux-hello-lux-hello-console-panel>`;
  }

  _renderComparison(services) {
    const s = this._store.store;
    return html`<x-dei-lux-hello-lux-hello-console-panel
      class="mt-5 block"
      .heading=${i18n.getMessage('Service readiness comparison')}
      .subtitle=${i18n.getMessage(
        'Five equally weighted dimensions in the prototype; actual weights require policy approval'
      )}
    >
      <div class="overflow-x-auto">
        <table class="aiux-table aiux-table-sm">
          <thead>
            <tr>
              <th scope="col">${i18n.getMessage('Business service')}</th>
              <th scope="col">${i18n.getMessage('Criticality')}</th>
              <th scope="col">${i18n.getMessage('Readiness score')}</th>
              <th scope="col">${i18n.getMessage('Maturity')}</th>
              <th scope="col">${i18n.getMessage('Main gap')}</th>
            </tr>
          </thead>
          <tbody>
            ${services.map(
              o => html`<tr class="hover:bg-base-200">
                <td>
                  <button
                    type="button"
                    class="text-start font-bold text-primary underline-offset-2 hover:underline"
                    aria-pressed=${s.filters.service === o.id ? 'true' : 'false'}
                    @click=${() => s.setFilter('service', o.id)}
                  >
                    ${o.name}
                  </button>
                </td>
                <td>${label(o.criticality)}</td>
                <td>
                  <span class="flex items-center gap-3">
                    <progress
                      class="aiux-progress aiux-progress-primary w-32"
                      value=${o.readiness}
                      max="100"
                      aria-label=${i18n.getMessage('Readiness of {0}', [o.name])}
                    ></progress>
                    <strong>${o.readiness}</strong>
                  </span>
                </td>
                <td>${MATURITY[Math.min(4, Math.floor(o.readiness / 20))]()}</td>
                <td>${MAIN_GAPS[Number(o.id.slice(-1)) % 3]()}</td>
              </tr>`
            )}
          </tbody>
        </table>
      </div>
    </x-dei-lux-hello-lux-hello-console-panel>`;
  }

  render() {
    const s = this._store.store;
    const d = s.data;
    const services = filtered(s, d.services);
    const selected = s.service(s.filters.service === 'all' ? 'BS01' : s.filters.service) || d.services[0];
    const average = Math.round(
      services.reduce((sum, x) => sum + x.readiness, 0) / Math.max(services.length, 1)
    );
    const stats = [
      [i18n.getMessage('Average readiness'), i18n.getMessage('{0}/100', [String(average)])],
      [
        i18n.getMessage('Automation opportunities'),
        String(d.opportunities.filter(o => o.status === 'Proposed').length)
      ],
      [
        i18n.getMessage('Monitoring improvements'),
        String(d.monitoring.filter(m => m.state === 'Proposed').length)
      ],
      [i18n.getMessage('Problem proposals'), String(d.problems.length)]
    ];
    return html`
      <div class="mx-auto max-w-[1640px] p-4 lg:p-7">
        <x-dei-lux-hello-lux-hello-page-header
          .heading=${i18n.getMessage('Continuous Improvement & Autonomous Readiness')}
          .subtitle=${i18n.getMessage(
            'Operational value is based on durable outcomes, safety and reduced recurring work.'
          )}
        >
          ${actionButton({
            text: i18n.getMessage('Run readiness assessment'),
            variant: 'primary',
            onClick: () => notify(s.assessReadiness())
          })}
          ${actionButton({
            text: i18n.getMessage('Compare services'),
            onClick: () => {
              s.setFilter('service', 'all');
              notify({
                message: i18n.getMessage(
                  'Showing readiness comparison across all business services.'
                ),
                tone: 'info'
              });
            }
          })}
        </x-dei-lux-hello-lux-hello-page-header>
        <x-dei-lux-hello-lux-hello-global-filters></x-dei-lux-hello-lux-hello-global-filters>
        <x-dei-lux-hello-lux-hello-demo-banner></x-dei-lux-hello-lux-hello-demo-banner>
        <x-dei-lux-hello-lux-hello-stat-grid .items=${stats}></x-dei-lux-hello-lux-hello-stat-grid>
        <div class="grid grid-cols-1 gap-4 xl:grid-cols-[1.6fr_1fr]">
          ${this._renderScore(selected)} ${this._renderRoadmap()}
        </div>
        ${this._renderComparison(services)}
        <x-dei-lux-hello-lux-hello-action-dialogs></x-dei-lux-hello-lux-hello-action-dialogs>
      </div>
    `;
  }
}
