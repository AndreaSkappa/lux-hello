import {html, css} from 'lit';
import {customElement, state} from 'lit/decorators.js';
import {classMap} from 'lit/directives/class-map.js';
import {AIUXElement, decorators} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import '@servicenow/aiux-components-alert';
import '@servicenow/aiux-checklist';
import {StoreController} from '../../data/store-controller.js';
import {setDocumentTitle} from '../../utils/document-title.js';
import {notify} from '../../utils/format.js';
import {actionButton, goTo} from '../../utils/actions.js';
import {openDetail} from '../../components/detail-panels.js';
import '../../components/page-header.js';
import '../../components/global-filters.js';
import '../../components/demo-banner.js';
import '../../components/console-panel.js';
import '../../components/status-badge.js';
import '../../components/action-dialogs.js';

const {global, title} = decorators;

const DIAGNOSTIC_STEPS = [
  () => i18n.getMessage('Validate source metric freshness and service status'),
  () => i18n.getMessage('Check last 1h alert and metric correlation'),
  () => i18n.getMessage('Review deployments in the preceding 2h'),
  () => i18n.getMessage('Inspect connector restart frequency and cooldowns'),
  () => i18n.getMessage('Confirm database dependency health'),
  () => i18n.getMessage('Assess blast radius and authorized runbook'),
  () => i18n.getMessage('Execute pre-checks; verify post-execution service health')
];

/** Suggested questions: [button label getter, question getter]. */
const SUGGESTIONS = [
  [
    () => i18n.getMessage('Why does Payment degrade?'),
    () => i18n.getMessage('Why does Payment Gateway keep degrading?')
  ],
  [
    () => i18n.getMessage('Blocked procedures?'),
    () => i18n.getMessage('Which procedures have been blocked?')
  ],
  [
    () => i18n.getMessage('Restart count today?'),
    () => i18n.getMessage('How many restarts occurred today?')
  ]
];

/** Known issues: [title getter, detail getter]. */
const KNOWN_ISSUES = [
  [
    () => i18n.getMessage('INC001247 · Connector error spike'),
    () => i18n.getMessage('Demo incident history, service Payment Gateway')
  ],
  [
    () => i18n.getMessage('CHG003187 · Payment adapter deployment'),
    () => i18n.getMessage('Temporal correlation: 12 minutes before error increase')
  ],
  [
    () => i18n.getMessage('KB001904 · Integration adapter recovery'),
    () => i18n.getMessage('Illustrative runbook reference, not a verified article')
  ]
];

/** Intelligent Runbook & Guided Troubleshooting. */
@customElement('x-dei-lux-hello-lux-hello-runbooks-page')
@title('Intelligent Runbook & Guided Troubleshooting')
@global(false)
export default class RunbooksPage extends AIUXElement {
  _store = new StoreController(this);

  /** Diagnostic steps ticked by the operator, by index; step 1 starts done. */
  @state() _done = {step1: true};

  static styles = css`
    :host {
      display: block;
      min-height: 100%;
      container-type: inline-size;
    }
  `;

  firstUpdated() {
    setDocumentTitle(i18n.getMessage('Intelligent Runbook & Guided Troubleshooting'));
  }

  get _target() {
    const service = this._store.store.filters.service;
    return service === 'all' ? 'BS01' : service;
  }

  _onStepClick = e => {
    this._done = {...this._done, [e.detail.item.itemId]: e.detail.checked};
  };

  _ask = e => {
    e.preventDefault();
    const input = this.renderRoot.querySelector('#chat-query');
    this._store.store.ask(input.value);
    input.value = '';
  };

  _openExecution = e => {
    openDetail('execution', e.currentTarget.dataset.id, e.currentTarget);
  };

  _renderDiagnosis(name) {
    const s = this._store.store;
    const items = DIAGNOSTIC_STEPS.map((text, i) => ({
      itemId: `step${i + 1}`,
      label: text(),
      order: i + 1,
      checked: Boolean(this._done[`step${i + 1}`])
    }));
    return html`<x-dei-lux-hello-lux-hello-console-panel
      .heading=${i18n.getMessage('Guided Diagnosis · {0}', [name])}
    >
      <aiux-checklist
        size="sm"
        hide-border
        prefix-type="numeric"
        header-title=${i18n.getMessage('Suggested diagnostic sequence')}
        .checklistData=${items}
        @aiux-checklist:item-clicked=${this._onStepClick}
      ></aiux-checklist>
      <div class="flex flex-wrap gap-2">
        ${actionButton({
          text: i18n.getMessage('Inspect related warning'),
          onClick: e => openDetail('warning', 'WN1001', e.currentTarget)
        })}
        ${actionButton({
          text: i18n.getMessage('Check dependencies'),
          onClick: () => goTo('/rootcause')
        })}
        ${actionButton({
          text: i18n.getMessage('Request remediation'),
          permission: 'request',
          variant: 'primary',
          onClick: () => s.openDialog('request', 'AUT002')
        })}
      </div>
    </x-dei-lux-hello-lux-hello-console-panel>`;
  }

  _renderAssistant() {
    const s = this._store.store;
    const {chat} = s.data;
    return html`<x-dei-lux-hello-lux-hello-console-panel
      .heading=${i18n.getMessage('Contextual Operations Assistant')}
    >
      <aiux-alert-message
        type="info"
        message=${i18n.getMessage(
          'Rule-based grounded demo assistant. Responses use local synthetic records; no LLM or external ServiceNow data is connected.'
        )}
      ></aiux-alert-message>
      <div
        class="flex max-h-64 flex-col gap-2 overflow-y-auto"
        role="log"
        aria-live="polite"
        aria-label=${i18n.getMessage('Assistant conversation')}
      >
        ${chat.length
          ? chat.map(
              m => html`<p
                class=${classMap({
                  'rounded-field': true,
                  'p-3': true,
                  'text-sm': true,
                  'bg-base-200': m.who !== 'user',
                  'text-text-secondary': m.who !== 'user',
                  'ms-12': m.who === 'user',
                  'bg-primary': m.who === 'user',
                  'text-primary-content': m.who === 'user'
                })}
              >
                ${m.text}
              </p>`
            )
          : html`<p class="rounded-field bg-base-200 p-3 text-sm text-text-secondary">
              ${i18n.getMessage(
                'Ask about restarts, approvals, thresholds, service health, or recent deployment correlations.'
              )}
            </p>`}
      </div>
      <form
        class="flex gap-2"
        aria-label=${i18n.getMessage('Ask the operations assistant')}
        @submit=${this._ask}
      >
        <input
          id="chat-query"
          class="aiux-input aiux-input-sm min-w-0 flex-1"
          placeholder=${i18n.getMessage('e.g. Which procedures are blocked?')}
          aria-label=${i18n.getMessage('Question')}
        />
        <button type="submit" class="aiux-btn aiux-btn-sm aiux-btn-primary">
          ${i18n.getMessage('Ask')}
        </button>
      </form>
      <h3 class="text-xs font-bold uppercase tracking-wide text-text-tertiary">
        ${i18n.getMessage('Try one of these')}
      </h3>
      <div class="flex flex-wrap gap-2">
        ${SUGGESTIONS.map(([text, question]) =>
          actionButton({
            text: text(),
            size: 'xs',
            onClick: () => s.ask(question())
          })
        )}
      </div>
    </x-dei-lux-hello-lux-hello-console-panel>`;
  }

  _renderEvidence() {
    const s = this._store.store;
    const executions = s.data.executions.filter(e => e.serviceId === this._target).slice(0, 7);
    return html`<x-dei-lux-hello-lux-hello-console-panel
      .heading=${i18n.getMessage('Relevant execution evidence')}
    >
      <div class="overflow-x-auto">
        <table class="aiux-table aiux-table-sm">
          <thead>
            <tr>
              <th scope="col">${i18n.getMessage('Execution')}</th>
              <th scope="col">${i18n.getMessage('Procedure')}</th>
              <th scope="col">${i18n.getMessage('Status')}</th>
            </tr>
          </thead>
          <tbody>
            ${executions.map(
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
                  <x-dei-lux-hello-lux-hello-status-badge
                    .value=${e.status}
                  ></x-dei-lux-hello-lux-hello-status-badge>
                </td>
              </tr>`
            )}
          </tbody>
        </table>
      </div>
    </x-dei-lux-hello-lux-hello-console-panel>`;
  }

  _renderKnownIssues() {
    return html`<x-dei-lux-hello-lux-hello-console-panel
      .heading=${i18n.getMessage('Known issues / related records')}
    >
      <ul class="flex flex-col gap-3">
        ${KNOWN_ISSUES.map(
          ([title, detail]) => html`<li class="border-s-4 border-base-300 ps-3 text-sm">
            <strong class="block text-text-primary">${title()}</strong>
            <small class="text-text-tertiary">${detail()}</small>
          </li>`
        )}
      </ul>
    </x-dei-lux-hello-lux-hello-console-panel>`;
  }

  render() {
    const s = this._store.store;
    const name = s.serviceName(this._target);
    return html`
      <div class="mx-auto max-w-[1640px] p-4 lg:p-7">
        <x-dei-lux-hello-lux-hello-page-header
          .heading=${i18n.getMessage('Intelligent Runbook & Guided Troubleshooting')}
          .subtitle=${i18n.getMessage(
            'Contextual diagnostics grounded in synthetic records available in this demo.'
          )}
        >
          ${actionButton({
            text: i18n.getMessage('View execution logs'),
            onClick: () => goTo('/execution')
          })}
          ${actionButton({
            text: i18n.getMessage('Start incident investigation'),
            permission: 'scenario',
            variant: 'primary',
            onClick: () => notify(s.runScenario('UC05'))
          })}
        </x-dei-lux-hello-lux-hello-page-header>
        <x-dei-lux-hello-lux-hello-global-filters></x-dei-lux-hello-lux-hello-global-filters>
        <x-dei-lux-hello-lux-hello-demo-banner></x-dei-lux-hello-lux-hello-demo-banner>
        <div class="mb-5 grid grid-cols-1 gap-4 xl:grid-cols-[1.6fr_1fr]">
          ${this._renderDiagnosis(name)} ${this._renderAssistant()}
        </div>
        <div class="grid grid-cols-1 gap-4 xl:grid-cols-[1.38fr_1fr]">
          ${this._renderEvidence()} ${this._renderKnownIssues()}
        </div>
        <x-dei-lux-hello-lux-hello-action-dialogs></x-dei-lux-hello-lux-hello-action-dialogs>
      </div>
    `;
  }
}
