import {html, css} from 'lit';
import {customElement} from 'lit/decorators.js';
import {classMap} from 'lit/directives/class-map.js';
import {AIUXElement, decorators} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {icon} from '@servicenow/aiux-directive-icon';
import '@servicenow/aiux-components-alert';
import {StoreController} from '../../data/store-controller.js';
import {filtered} from '../../data/selectors.js';
import {setDocumentTitle} from '../../utils/document-title.js';
import {formatPercent, notify} from '../../utils/format.js';
import {label} from '../../utils/labels.js';
import {actionButton, goTo} from '../../utils/actions.js';
import {openDetail} from '../../components/detail-panels.js';
import '../../components/page-header.js';
import '../../components/global-filters.js';
import '../../components/demo-banner.js';
import '../../components/console-panel.js';
import '../../components/status-badge.js';
import '../../components/stat-grid.js';
import '../../components/action-dialogs.js';

const {global, title} = decorators;

const ROLLOUT = [
  () => i18n.getMessage('1 · Shadow Mode'),
  () => i18n.getMessage('2 · Human-Approved Pilot'),
  () => i18n.getMessage('3 · Limited Autonomous'),
  () => i18n.getMessage('4 · Full Autonomous')
];

/** AI Automation Advisor & Safe Rollout. */
@customElement('x-dei-lux-hello-lux-hello-advisor-page')
@title('AI Automation Advisor & Safe Rollout')
@global(false)
export default class AdvisorPage extends AIUXElement {
  _store = new StoreController(this);

  static styles = css`
    :host {
      display: block;
      min-height: 100%;
      container-type: inline-size;
    }
  `;

  firstUpdated() {
    setDocumentTitle(i18n.getMessage('AI Automation Advisor & Safe Rollout'));
  }

  _openEvidence = e => {
    openDetail('opportunity', e.currentTarget.dataset.id, e.currentTarget);
  };

  _renderBacklog(ops) {
    const s = this._store.store;
    return html`<x-dei-lux-hello-lux-hello-console-panel
      class="mb-5"
      .heading=${i18n.getMessage('Automation opportunity backlog')}
    >
      <ul class="flex flex-col gap-3">
        ${ops.map(
          o => html`<li
            class="flex flex-col gap-3 rounded-field border border-base-300 p-3 lg:flex-row lg:items-center"
          >
            <span
              class="grid h-10 w-10 shrink-0 place-items-center rounded-field bg-base-200 text-primary"
              >${icon({name: 'lightning', size: 'md'})}</span
            >
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <b class="text-sm text-text-primary">${o.name}</b>
                <x-dei-lux-hello-lux-hello-status-badge .value=${o.status}></x-dei-lux-hello-lux-hello-status-badge>
              </div>
              <p class="mt-1 text-xs text-text-secondary">
                ${i18n.getMessage(
                  '{0} · {1} recurring actions/month · {2} historical technical success · {3} confidence',
                  [
                    s.serviceName(o.serviceId),
                    String(o.frequency),
                    formatPercent(o.successRate),
                    formatPercent(o.confidence)
                  ]
                )}
              </p>
              <p class="text-xs text-text-tertiary">
                ${i18n.getMessage('Indicative saving: {0} h/month · rollout {1} · {2} risk', [
                  String(o.saved),
                  o.rollout,
                  label(o.risk)
                ])}
              </p>
            </div>
            <div class="flex flex-wrap gap-2">
              <button
                type="button"
                class="aiux-btn aiux-btn-xs aiux-btn-outline"
                data-id=${o.id}
                aria-haspopup="dialog"
                aria-label=${i18n.getMessage('Evidence for {0}', [o.name])}
                @click=${this._openEvidence}
              >
                ${i18n.getMessage('Evidence')}
              </button>
              ${actionButton({
                text: i18n.getMessage('Simulate'),
                size: 'xs',
                onClick: () => notify(s.shadowOpportunity(o.id))
              })}
              ${actionButton({
                text: i18n.getMessage('Create policy'),
                size: 'xs',
                variant: 'primary',
                permission: 'convertOpportunity',
                onClick: () => {
                  notify(s.convertOpportunity(o.id));
                  goTo('/studio');
                }
              })}
              ${actionButton({
                text: i18n.getMessage('Reject'),
                size: 'xs',
                permission: 'rejectOpportunity',
                disabled: o.status === 'Rejected',
                onClick: () => s.openDialog('rejectOpportunity', o.id)
              })}
            </div>
          </li>`
        )}
      </ul>
    </x-dei-lux-hello-lux-hello-console-panel>`;
  }

  _renderRollout() {
    return html`<x-dei-lux-hello-lux-hello-console-panel
      .heading=${i18n.getMessage('Progressive autonomy: controlled rollout')}
      .subtitle=${i18n.getMessage(
        'Rejection reason suppresses repeat recommendations until new evidence emerges'
      )}
    >
      <ol class="aiux-steps w-full text-xs">
        ${ROLLOUT.map(
          (step, i) => html`<li
            class=${classMap({'aiux-step': true, 'aiux-step-primary': i < 2})}
          >
            ${step()}
          </li>`
        )}
      </ol>
      <aiux-alert-message
        type="info"
        message=${i18n.getMessage(
          'Promotion criteria: sufficient observed executions, stable post-check metrics, zero severe side-effects, reliable telemetry, approved scope and separate policy authorization. No automatic promotion in this demo.'
        )}
      ></aiux-alert-message>
    </x-dei-lux-hello-lux-hello-console-panel>`;
  }

  render() {
    const s = this._store.store;
    const ops = filtered(s, s.data.opportunities);
    const stats = [
      [i18n.getMessage('Opportunities'), String(ops.filter(o => o.status === 'Proposed').length)],
      [
        i18n.getMessage('Potential hours / month'),
        String(ops.reduce((sum, o) => sum + o.saved, 0))
      ],
      [i18n.getMessage('Pilot candidates'), String(ops.filter(o => o.successRate > 90).length)],
      [
        i18n.getMessage('Rejected with feedback'),
        String(ops.filter(o => o.status === 'Rejected').length)
      ]
    ];
    return html`
      <div class="mx-auto max-w-[1640px] p-4 lg:p-7">
        <x-dei-lux-hello-lux-hello-page-header
          .heading=${i18n.getMessage('AI Automation Advisor & Safe Rollout')}
          .subtitle=${i18n.getMessage(
            'Evidence-led automation discovery with bounded progression of autonomy.'
          )}
        >
          ${actionButton({
            text: i18n.getMessage('Generate a new proposal'),
            permission: 'createOpportunity',
            variant: 'primary',
            onClick: () => notify(s.createOpportunity())
          })}
          ${actionButton({
            text: i18n.getMessage('Demonstrate shadow mode'),
            permission: 'scenario',
            onClick: () => notify(s.runScenario('UC11'))
          })}
        </x-dei-lux-hello-lux-hello-page-header>
        <x-dei-lux-hello-lux-hello-global-filters></x-dei-lux-hello-lux-hello-global-filters>
        <x-dei-lux-hello-lux-hello-demo-banner></x-dei-lux-hello-lux-hello-demo-banner>
        <x-dei-lux-hello-lux-hello-stat-grid .items=${stats}></x-dei-lux-hello-lux-hello-stat-grid>
        ${this._renderBacklog(ops)} ${this._renderRollout()}
        <x-dei-lux-hello-lux-hello-action-dialogs></x-dei-lux-hello-lux-hello-action-dialogs>
      </div>
    `;
  }
}
