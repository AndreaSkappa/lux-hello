import {html, css, nothing} from 'lit';
import {customElement, state} from 'lit/decorators.js';
import {classMap} from 'lit/directives/class-map.js';
import {AIUXElement, decorators} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import '@servicenow/aiux-components-alert';
import '@servicenow/aiux-components-tabs';
import {StoreController} from '../../data/store-controller.js';
import {setDocumentTitle} from '../../utils/document-title.js';
import {notify} from '../../utils/format.js';
import {label} from '../../utils/labels.js';
import {actionButton, goTo} from '../../utils/actions.js';
import '../../components/page-header.js';
import '../../components/global-filters.js';
import '../../components/demo-banner.js';
import '../../components/console-panel.js';
import '../../components/status-badge.js';
import '../../components/action-dialogs.js';

const {global, title} = decorators;

/** Numeric guardrails: [field key, label getter]. */
const LIMIT_FIELDS = [
  ['maxHour', () => i18n.getMessage('Max executions / rolling hour')],
  ['maxDay', () => i18n.getMessage('Max executions / 24h')],
  ['minInterval', () => i18n.getMessage('Minimum interval (min)')],
  ['maxFailures', () => i18n.getMessage('Max consecutive failures')],
  ['timeout', () => i18n.getMessage('Execution timeout (sec)')],
  ['maxConcurrency', () => i18n.getMessage('Max concurrent executions')]
];

const PIPELINE = [
  () => i18n.getMessage('Trigger'),
  () => i18n.getMessage('Pre-Check'),
  () => i18n.getMessage('Policy'),
  () => i18n.getMessage('Approval'),
  () => i18n.getMessage('Reserve'),
  () => i18n.getMessage('Execution'),
  () => i18n.getMessage('Post-Check'),
  () => i18n.getMessage('Outcome'),
  () => i18n.getMessage('Audit')
];

const VERIFICATIONS = [
  () => i18n.getMessage('Telemetry is current and trusted'),
  () => i18n.getMessage('CI / service in approved scope'),
  () => i18n.getMessage('No active blackout or conflicting execution'),
  () => i18n.getMessage('Frequency budget / cooldown / idempotence'),
  () => i18n.getMessage('Credential and orchestrator availability'),
  () => i18n.getMessage('Metric improvement after execution'),
  () => i18n.getMessage('Circuit breaker on repeated failure')
];

const LIFECYCLE = ['Draft', 'Review', 'Approved', 'Active', 'Suspended'];

/**
 * Automation Configuration & Policy Studio. Edits are kept in a local draft
 * across tabs and submitted as a version-controlled change: the active
 * policy only changes once the change is approved in Governance.
 */
@customElement('x-dei-lux-hello-lux-hello-studio-page')
@title('Automation Configuration & Policy Studio')
@global(false)
export default class StudioPage extends AIUXElement {
  _store = new StoreController(this);

  /** Edited fields of the selected procedure, not yet submitted. */
  @state() _draft = {};

  @state() _error = '';

  static styles = css`
    :host {
      display: block;
      min-height: 100%;
      container-type: inline-size;
    }
  `;

  firstUpdated() {
    setDocumentTitle(i18n.getMessage('Automation Configuration & Policy Studio'));
  }

  get _s() {
    return this._store.store;
  }

  get _procedure() {
    return this._s.procedure(this._s.studioId) || this._s.data.procedures[1];
  }

  /** Current value of a field: the draft wins over the saved policy. */
  _value(key) {
    return key in this._draft ? this._draft[key] : this._procedure[key];
  }

  _onProcedureChange = e => {
    this._draft = {};
    this._error = '';
    this._s.selectProcedure(e.target.value);
  };

  _onTabChange = e => {
    this._s.selectStudioTab(e.detail.id);
  };

  _onField = e => {
    const {key, kind} = e.target.dataset;
    const raw = e.target.value;
    this._draft = {...this._draft, [key]: kind === 'number' ? Number(raw) : raw};
  };

  _save = () => {
    const p = this._procedure;
    const changes = Object.fromEntries(
      Object.entries(this._draft).filter(([key, value]) => p[key] !== value)
    );
    const invalid = LIMIT_FIELDS.some(
      ([key]) => key in changes && (!Number.isFinite(changes[key]) || changes[key] < 1)
    );
    if (invalid) {
      this._error = i18n.getMessage('Thresholds must be positive numbers.');
      return;
    }
    this._error = '';
    const result = this._s.savePolicy(p.id, changes);
    if (Object.keys(changes).length) {
      this._draft = {};
      notify(result);
      goTo('/governance');
    } else {
      notify({message: i18n.getMessage('No changes to submit.'), tone: 'info'});
    }
  };

  _select(key, title, options) {
    const value = this._value(key);
    return html`<label class="flex flex-col gap-1">
      <span class="text-xs font-bold text-text-secondary">${title}</span>
      <select
        class="aiux-select aiux-select-sm w-full"
        data-key=${key}
        .value=${value}
        @change=${this._onField}
      >
        ${options.map(
          ([v, text]) => html`<option value=${v} ?selected=${v === value}>${text}</option>`
        )}
      </select>
    </label>`;
  }

  _input(key, title, {type = 'text', full = false} = {}) {
    return html`<label class="flex flex-col gap-1 ${full ? 'sm:col-span-2' : ''}">
      <span class="text-xs font-bold text-text-secondary">${title}</span>
      <input
        class="aiux-input aiux-input-sm w-full"
        type=${type}
        min=${type === 'number' ? '1' : nothing}
        data-key=${key}
        data-kind=${type}
        .value=${String(this._value(key))}
        @change=${this._onField}
      />
    </label>`;
  }

  _readonly(title, value, full = false) {
    return html`<label class="flex flex-col gap-1 ${full ? 'sm:col-span-2' : ''}">
      <span class="text-xs font-bold text-text-secondary">${title}</span>
      <input class="aiux-input aiux-input-sm w-full" readonly .value=${value} />
    </label>`;
  }

  _flow(steps, activeCount) {
    return html`<ol class="aiux-steps w-full text-xs">
      ${steps.map(
        (text, i) =>
          html`<li class=${classMap({'aiux-step': true, 'aiux-step-primary': i < activeCount})}>
            ${text}
          </li>`
      )}
    </ol>`;
  }

  _renderDefinition() {
    const s = this._s;
    const p = this._procedure;
    return html`<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
      ${this._input('name', i18n.getMessage('Procedure name'))}
      ${this._select('mode', i18n.getMessage('Automation mode'), [
        ['Autonomous', label('Autonomous')],
        ['Human-Approved', label('Human-Approved')]
      ])}
      ${this._select(
        'serviceId',
        i18n.getMessage('Business service'),
        s.data.services.map(x => [x.id, x.name])
      )}
      ${this._select(
        'ciId',
        i18n.getMessage('Target CI'),
        s.data.cis.map(x => [x.id, x.name])
      )}
      ${this._select('risk', i18n.getMessage('Risk level'), [
        ['Low', label('Low')],
        ['Medium', label('Medium')],
        ['High', label('High')]
      ])}
      ${this._readonly(
        i18n.getMessage('Execution technology'),
        i18n.getMessage('Workflow Studio / IntegrationHub')
      )}
      ${this._readonly(i18n.getMessage('Status'), label(p.status))}
      ${this._readonly(i18n.getMessage('Version'), String(p.version))}
      ${this._input('owner', i18n.getMessage('Owner / support group'), {full: true})}
    </div>`;
  }

  _renderTrigger() {
    return html`
      <aiux-alert-message
        type="info"
        message=${i18n.getMessage(
          'Composite evaluation · all conditions must be true before the execution policy is checked. Changes are saved as a draft requiring approval.'
        )}
      ></aiux-alert-message>
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
        ${this._select('trigger', i18n.getMessage('Trigger type'), [
          ['Alert / metric condition', i18n.getMessage('Alert / metric condition')],
          ['Predictive trigger', i18n.getMessage('Predictive trigger')],
          ['Event correlation', i18n.getMessage('Event correlation')],
          ['Manual', label('Manual')]
        ])}
        ${this._readonly(i18n.getMessage('Boolean logic'), i18n.getMessage('AND · all conditions'))}
        ${this._readonly(i18n.getMessage('Condition A'), i18n.getMessage('Memory > 85% for 10 minutes'))}
        ${this._readonly(i18n.getMessage('Condition B'), i18n.getMessage('Response time > 2 seconds'))}
        ${this._readonly(
          i18n.getMessage('Condition C (idempotence)'),
          i18n.getMessage('No equivalent remediation in last 20 minutes'),
          true
        )}
      </div>
      <h3 class="text-xs font-bold uppercase tracking-wide text-text-tertiary">
        ${i18n.getMessage('Rule preview')}
      </h3>
      ${this._flow(
        [
          i18n.getMessage('Memory > 85%'),
          i18n.getMessage('AND'),
          i18n.getMessage('Latency > 2s'),
          i18n.getMessage('AND'),
          i18n.getMessage('Cooldown > 20m')
        ],
        5
      )}
    `;
  }

  _renderThresholds() {
    const s = this._s;
    const p = this._procedure;
    const used = s.countHour(p.id, p.ciId);
    const stats = [
      [i18n.getMessage('Starts in rolling hour on target CI'), String(used)],
      [i18n.getMessage('Hourly limit'), String(p.maxHour)],
      [i18n.getMessage('Available slots'), String(Math.max(0, p.maxHour - used))],
      [i18n.getMessage('Policy state'), label(p.status)]
    ];
    return html`
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        ${LIMIT_FIELDS.map(([key, title]) => this._input(key, title(), {type: 'number'}))}
        ${this._readonly(i18n.getMessage('Allowed environment'), label('Production'))}
        ${this._select('window', i18n.getMessage('Execution window'), [
          ['24/7', i18n.getMessage('24/7')],
          ['Business hours', i18n.getMessage('Business hours')],
          ['Maintenance only', i18n.getMessage('Maintenance only')]
        ])}
        ${this._readonly(
          i18n.getMessage('Counting semantics'),
          i18n.getMessage('Reserved/started attempts incl. retries')
        )}
      </div>
      <aiux-alert-message
        type="error"
        message=${i18n.getMessage(
          'Hard guardrail: the 4th reservation within a rolling hour is blocked when max/hour = 3. Applies to Manual, Human-Approved and Autonomous, with atomic reservation in production architecture.'
        )}
      ></aiux-alert-message>
      <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
        ${stats.map(
          ([name, value]) => html`<div class="rounded-field border border-base-300 bg-base-200 p-3">
            <span class="block text-xs text-text-secondary">${name}</span>
            <strong class="mt-1 block text-xl font-extrabold text-text-primary">${value}</strong>
          </div>`
        )}
      </div>
    `;
  }

  _renderWorkflow() {
    return html`
      ${this._flow(
        PIPELINE.map(step => step()),
        5
      )}
      <h3 class="text-xs font-bold uppercase tracking-wide text-text-tertiary">
        ${i18n.getMessage('Pre- and post-execution verification')}
      </h3>
      <ul class="flex flex-col gap-2">
        ${VERIFICATIONS.map(
          text => html`<li>
            <label class="flex items-center gap-2 text-sm text-text-secondary">
              <input type="checkbox" class="aiux-checkbox aiux-checkbox-sm" checked disabled />
              ${text()}
            </label>
          </li>`
        )}
      </ul>
      <aiux-alert-message
        type="info"
        message=${i18n.getMessage(
          'Dry runs do not invoke external systems. An approval does not reserve execution capacity: final checks run again immediately before execution.'
        )}
      ></aiux-alert-message>
    `;
  }

  _renderTab() {
    switch (this._s.studioTab) {
      case 'trigger':
        return this._renderTrigger();
      case 'threshold':
        return this._renderThresholds();
      case 'workflow':
        return this._renderWorkflow();
      default:
        return this._renderDefinition();
    }
  }

  _renderDefinitionPanel() {
    const s = this._s;
    const p = this._procedure;
    const pendingEdits = Object.keys(this._draft).length > 0;
    return html`<x-dei-lux-hello-lux-hello-console-panel
      .heading=${i18n.getMessage('Automation definition')}
      .subtitle=${i18n.getMessage(
        'Procedure modification and autonomous-mode changes require governance'
      )}
    >
      <div class="flex flex-wrap items-end justify-between gap-3">
        <label class="flex min-w-0 flex-1 flex-col gap-1 sm:max-w-[70%]">
          <span class="text-xs font-bold text-text-secondary">
            ${i18n.getMessage('Select procedure · {0} demo procedures', [
              String(s.data.procedures.length)
            ])}
          </span>
          <select
            class="aiux-select aiux-select-sm w-full"
            .value=${p.id}
            @change=${this._onProcedureChange}
          >
            ${s.data.procedures.map(
              x => html`<option value=${x.id} ?selected=${x.id === p.id}>
                ${i18n.getMessage('{0} ({1})', [x.name, x.id])}
              </option>`
            )}
          </select>
        </label>
        <x-dei-lux-hello-lux-hello-status-badge .value=${p.status}></x-dei-lux-hello-lux-hello-status-badge>
      </div>
      <aiux-tab-group
        variant="bordered"
        size="sm"
        tablist-label=${i18n.getMessage('Policy sections')}
        .activeTab=${s.studioTab}
        .tabs=${[
          {id: 'definition', label: i18n.getMessage('Definition')},
          {id: 'trigger', label: i18n.getMessage('Trigger & conditions')},
          {id: 'threshold', label: i18n.getMessage('Guardrails & limits')},
          {id: 'workflow', label: i18n.getMessage('Workflow & audit')}
        ]}
        @aiux-tab-group:tab-change=${this._onTabChange}
      ></aiux-tab-group>
      <div class="flex flex-col gap-4" role="region" aria-label=${i18n.getMessage('Policy section')}>
        ${this._renderTab()}
      </div>
      ${pendingEdits
        ? html`<p class="text-xs text-warning">
            ${i18n.getMessage('Unsaved edits: submit them for approval to propose a new version.')}
          </p>`
        : nothing}
      <p class="text-xs text-error" role="alert">${this._error}</p>
      <div class="aiux-divider my-0"></div>
      <div class="flex flex-wrap justify-end gap-2">
        ${actionButton({
          text: i18n.getMessage('Dry run'),
          onClick: () => notify(s.dryRun(p.id))
        })}
        ${actionButton({
          text: i18n.getMessage('Request execution'),
          permission: 'request',
          onClick: () => s.openDialog('request', p.id)
        })}
        ${actionButton({
          text: i18n.getMessage('Manual run'),
          permission: 'manualRequest',
          onClick: () => s.openDialog('manualRun', p.id)
        })}
        ${actionButton({
          text: i18n.getMessage('Save & submit for approval'),
          permission: 'savePolicy',
          variant: 'primary',
          onClick: this._save
        })}
      </div>
    </x-dei-lux-hello-lux-hello-console-panel>`;
  }

  _renderLifecycle() {
    const s = this._s;
    const p = this._procedure;
    const suspended = p.status === 'Suspended';
    const metric = (name, value) => html`<div
      class="flex items-center justify-between gap-3 border-b border-base-300 py-3 text-sm"
    >
      <dt class="text-text-secondary">${name}</dt>
      <dd class="text-end font-bold text-text-primary">${value}</dd>
    </div>`;
    return html`<x-dei-lux-hello-lux-hello-console-panel
      .heading=${i18n.getMessage('Current policy & lifecycle')}
    >
      <dl>
        ${metric(i18n.getMessage('Automation'), p.id)}
        ${metric(
          i18n.getMessage('Lifecycle'),
          html`<x-dei-lux-hello-lux-hello-status-badge .value=${p.status}></x-dei-lux-hello-lux-hello-status-badge>`
        )}
        ${metric(i18n.getMessage('Execution mode'), label(p.mode))}
        ${metric(
          i18n.getMessage('Per-CI rolling/hour'),
          i18n.getMessage('{0} / {1}', [String(s.countHour(p.id, p.ciId)), String(p.maxHour)])
        )}
        ${metric(i18n.getMessage('Policy version'), i18n.getMessage('v{0}', [String(p.version)]))}
        ${metric(
          i18n.getMessage('Risk profile'),
          html`<x-dei-lux-hello-lux-hello-status-badge .value=${p.risk}></x-dei-lux-hello-lux-hello-status-badge>`
        )}
      </dl>
      <h3 class="text-xs font-bold uppercase tracking-wide text-text-tertiary">
        ${i18n.getMessage('Policy lifecycle')}
      </h3>
      ${this._flow(
        LIFECYCLE.map(step => label(step)),
        4
      )}
      <aiux-alert-message
        type="warning"
        message=${i18n.getMessage(
          'Configuration approval is separate from one-off execution approval.'
        )}
      ></aiux-alert-message>
      <div>
        ${suspended
          ? actionButton({
              text: i18n.getMessage('Request reactivation'),
              permission: 'reactivate',
              onClick: () => s.openDialog('reactivate', p.id)
            })
          : actionButton({
              text: i18n.getMessage('Suspend procedure'),
              permission: 'suspend',
              variant: 'danger',
              onClick: () => notify(s.suspendProcedure(p.id))
            })}
      </div>
    </x-dei-lux-hello-lux-hello-console-panel>`;
  }

  render() {
    const s = this._s;
    return html`
      <div class="mx-auto max-w-[1640px] p-4 lg:p-7">
        <x-dei-lux-hello-lux-hello-page-header
          .heading=${i18n.getMessage('Automation Configuration & Policy Studio')}
          .subtitle=${i18n.getMessage(
            'Define reusable runbooks, triggers, safety thresholds and governance.'
          )}
        >
          ${actionButton({
            text: i18n.getMessage('Run threshold demo'),
            permission: 'scenario',
            variant: 'primary',
            onClick: () => {
              notify(s.simulateFrequencyLimit());
              goTo('/governance');
            }
          })}
          ${actionButton({
            text: i18n.getMessage('All execution history'),
            onClick: () => goTo('/execution')
          })}
        </x-dei-lux-hello-lux-hello-page-header>
        <x-dei-lux-hello-lux-hello-global-filters></x-dei-lux-hello-lux-hello-global-filters>
        <x-dei-lux-hello-lux-hello-demo-banner></x-dei-lux-hello-lux-hello-demo-banner>
        <div class="grid grid-cols-1 gap-4 xl:grid-cols-[1.6fr_1fr]">
          ${this._renderDefinitionPanel()} ${this._renderLifecycle()}
        </div>
        <x-dei-lux-hello-lux-hello-action-dialogs></x-dei-lux-hello-lux-hello-action-dialogs>
      </div>
    `;
  }
}
