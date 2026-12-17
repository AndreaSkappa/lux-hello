import {html, css, nothing} from 'lit';
import {customElement, state} from 'lit/decorators.js';
import {AIUXElement, decorators} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import '@servicenow/aiux-components-alert';
import '@servicenow/aiux-checklist';
import '@servicenow/aiux-components-coe-node-map';
import {StoreController} from '../../data/store-controller.js';
import {setDocumentTitle} from '../../utils/document-title.js';
import {formatPercent, notify} from '../../utils/format.js';
import {actionButton} from '../../utils/actions.js';
import '../../components/page-header.js';
import '../../components/global-filters.js';
import '../../components/demo-banner.js';
import '../../components/console-panel.js';
import '../../components/status-badge.js';
import '../../components/action-dialogs.js';

const {global, title} = decorators;

/** Root Cause, Change Correlation & Business Impact for the selected service. */
@customElement('x-dei-lux-hello-lux-hello-rootcause-page')
@title('Root Cause, Change Correlation & Business Impact')
@global(false)
export default class RootCausePage extends AIUXElement {
  _store = new StoreController(this);

  /** Validation steps the operator ticked, by item id. */
  @state() _checked = {};

  static styles = css`
    :host {
      display: block;
      min-height: 100%;
      container-type: inline-size;
    }
  `;

  firstUpdated() {
    setDocumentTitle(i18n.getMessage('Root Cause, Change Correlation & Business Impact'));
  }

  get _target() {
    const service = this._store.store.filters.service;
    return service !== 'all' ? service : 'BS01';
  }

  _timeline(payment, name) {
    if (payment) {
      return [
        ['15:42', i18n.getMessage('Deployment CHG003187 applied to payment-adapter-03')],
        ['15:54', i18n.getMessage('Application error rate increased 2.1×')],
        ['16:02', i18n.getMessage('Observability source detected latency deviation')],
        ['16:12', i18n.getMessage('Predictive pre-incident warning created')],
        ['16:35', i18n.getMessage('Two connector restarts completed; condition recurred')],
        ['17:04', i18n.getMessage('SRE investigation recommended')]
      ];
    }
    return [
      ['15:42', i18n.getMessage('{0}: latest metric observations ingested', [name])],
      ['16:02', i18n.getMessage('Service health and telemetry checked')],
      ['16:12', i18n.getMessage('Preventive warnings reviewed')],
      ['17:04', i18n.getMessage('No validated change-to-anomaly linkage in current demo records')]
    ];
  }

  _validationItems() {
    return [
      ['compare', i18n.getMessage('Compare pre/post deployment error signatures')],
      ['db', i18n.getMessage('Check DB latency and connection pools')],
      ['deps', i18n.getMessage('Review dependency telemetry')]
    ].map(([itemId, text], i) => ({
      itemId,
      label: text,
      order: i + 1,
      checked: Boolean(this._checked[itemId])
    }));
  }

  _onValidationClick = e => {
    this._checked = {...this._checked, [e.detail.item.itemId]: e.detail.checked};
  };

  /** Business service → application services → CIs, for aiux-node-map. */
  _graph(target, name, payment) {
    const s = this._store.store;
    const apps = payment
      ? ['Payment API', 'Shared Integration Bus', 'Authentication Service']
      : s.data.appServices.filter(a => a.serviceId === target).slice(0, 3).map(a => a.name);
    const cis = payment
      ? ['pay-app-01', 'pay-integration-02', 'Shared Database']
      : s.data.cis.filter(c => c.serviceId === target).slice(0, 3).map(c => c.name);
    const nodes = [
      {id: 'svc', label: name, sublabel: i18n.getMessage('Business Service'), icon: 'briefcase'},
      ...apps.map((app, i) => ({id: `app${i}`, label: app, icon: 'serverbox-application'})),
      ...cis.map((ci, i) => ({id: `ci${i}`, label: ci, icon: 'serverbox'}))
    ];
    const edges = [
      ...apps.map((_, i) => ({id: `e-svc-${i}`, source: 'svc', target: `app${i}`})),
      ...cis.map((_, i) => ({
        id: `e-app-${i}`,
        source: `app${Math.min(i, apps.length - 1)}`,
        target: `ci${i}`
      }))
    ];
    return {nodes, edges};
  }

  _metric(name, value) {
    return html`<div class="flex justify-between gap-3 border-b border-base-300 py-3 text-sm">
      <dt class="text-text-secondary">${name}</dt>
      <dd class="text-end font-bold text-text-primary">${value}</dd>
    </div>`;
  }

  _renderTimeline(payment, name) {
    return html`<x-dei-lux-hello-lux-hello-console-panel
      .heading=${i18n.getMessage('What changed? · {0}', [name])}
    >
      <ol class="aiux-steps aiux-steps-vertical text-sm">
        ${this._timeline(payment, name).map(
          ([time, text]) => html`<li class="aiux-step aiux-step-primary">
            <span class="text-start">
              <b class="block text-text-primary">${i18n.getMessage('{0} · {1}', [time, text])}</b>
              <small class="text-text-tertiary">
                ${i18n.getMessage('Source: synthetic change / metric / execution records')}
              </small>
            </span>
          </li>`
        )}
      </ol>
    </x-dei-lux-hello-lux-hello-console-panel>`;
  }

  _renderCause(target, payment) {
    const s = this._store.store;
    return html`<x-dei-lux-hello-lux-hello-console-panel
      .heading=${i18n.getMessage('Probable cause & confidence')}
    >
      <div
        class="flex items-center justify-between gap-4 rounded-xl border border-base-300 bg-base-200 p-4"
      >
        <div>
          <h3 class="mb-1 text-sm font-extrabold text-text-primary">
            ${payment
              ? i18n.getMessage('Possible deployment-related regression')
              : i18n.getMessage('Insufficient evidence for probable root cause')}
          </h3>
          <p class="text-xs text-text-secondary">
            ${payment
              ? i18n.getMessage('Error-rate increase observed 12 min after deployment.')
              : i18n.getMessage(
                  'No service-specific deployment correlation is available in the synthetic evidence.'
                )}
            <b>${i18n.getMessage('Correlation is not proof of causality.')}</b>
          </p>
        </div>
        <x-dei-lux-hello-lux-hello-status-badge value="Review"></x-dei-lux-hello-lux-hello-status-badge>
      </div>
      <dl>
        ${this._metric(
          i18n.getMessage('Correlation confidence'),
          payment
            ? i18n.getMessage('{0} demo', [formatPercent(78)])
            : i18n.getMessage('Not assessed')
        )}
        ${this._metric(
          i18n.getMessage('Alternative hypothesis'),
          i18n.getMessage('Dependent database latency')
        )}
        ${this._metric(
          i18n.getMessage('Alternative hypothesis'),
          i18n.getMessage('Traffic burst / rate limit')
        )}
      </dl>
      <aiux-checklist
        size="sm"
        hide-border
        header-title=${i18n.getMessage('Recommended validation')}
        .checklistData=${this._validationItems()}
        @aiux-checklist:item-clicked=${this._onValidationClick}
      ></aiux-checklist>
      <div>
        ${actionButton({
          text: i18n.getMessage('Propose Problem record'),
          size: 'xs',
          permission: 'problem',
          onClick: () => notify(s.proposeProblem(target))
        })}
      </div>
    </x-dei-lux-hello-lux-hello-console-panel>`;
  }

  _renderGraph(target, name, payment) {
    const {nodes, edges} = this._graph(target, name, payment);
    return html`<x-dei-lux-hello-lux-hello-console-panel
      .heading=${i18n.getMessage('Business Service Dependency Graph')}
    >
      <aiux-node-map
        .nodes=${nodes}
        .edges=${edges}
        layout="vertical"
        height="360px"
      ></aiux-node-map>
      <p class="text-xs text-text-tertiary">
        ${i18n.getMessage(
          'Illustrative topology; technical blast-radius estimation depends on validated CMDB relationships and application mapping.'
        )}
      </p>
    </x-dei-lux-hello-lux-hello-console-panel>`;
  }

  _renderImpact(target, payment) {
    const s = this._store.store;
    const active = s.data.procedures.find(p => p.serviceId === target && p.status === 'Active');
    return html`<x-dei-lux-hello-lux-hello-console-panel
      .heading=${i18n.getMessage('Simulate Remediation Impact')}
    >
      <dl>
        ${this._metric(
          i18n.getMessage('Proposed intervention'),
          active?.name ?? i18n.getMessage('Review available procedures')
        )}
        ${this._metric(
          i18n.getMessage('Primary target'),
          active ? s.ciName(active.ciId) : i18n.getMessage('Not selected')
        )}
        ${this._metric(
          i18n.getMessage('Potential upstream service'),
          payment ? 'Digital Banking' : i18n.getMessage('Not established')
        )}
        ${this._metric(
          i18n.getMessage('Shared dependency'),
          payment ? 'Integration Bus' : i18n.getMessage('Review topology')
        )}
        ${this._metric(
          i18n.getMessage('Topology confidence'),
          i18n.getMessage('{0} illustrative', [formatPercent(73)])
        )}
      </dl>
      <aiux-alert-message
        type="error"
        message=${i18n.getMessage(
          'A restart may interrupt active transactions. Review blast radius before execution. This is an estimated effect, not verified impact.'
        )}
      ></aiux-alert-message>
      ${active
        ? html`<div>
            ${actionButton({
              text: i18n.getMessage('Request controlled remediation'),
              permission: 'request',
              variant: 'primary',
              onClick: () => s.openDialog('request', active.id)
            })}
          </div>`
        : nothing}
    </x-dei-lux-hello-lux-hello-console-panel>`;
  }

  render() {
    const s = this._store.store;
    const target = this._target;
    const name = s.serviceName(target);
    const payment = target === 'BS01';
    return html`
      <div class="mx-auto max-w-[1640px] p-4 lg:p-7">
        <x-dei-lux-hello-lux-hello-page-header
          .heading=${i18n.getMessage('Root Cause, Change Correlation & Business Impact')}
          .subtitle=${i18n.getMessage(
            'Time-based evidence, competing hypotheses and dependency-aware safe execution.'
          )}
        >
          ${actionButton({
            text: i18n.getMessage('Blast-radius demo'),
            permission: 'scenario',
            variant: 'primary',
            onClick: () => notify(s.runScenario('UC09'))
          })}
          ${actionButton({
            text: i18n.getMessage('Change correlation demo'),
            permission: 'scenario',
            onClick: () => notify(s.runScenario('UC08'))
          })}
        </x-dei-lux-hello-lux-hello-page-header>
        <x-dei-lux-hello-lux-hello-global-filters></x-dei-lux-hello-lux-hello-global-filters>
        <x-dei-lux-hello-lux-hello-demo-banner></x-dei-lux-hello-lux-hello-demo-banner>
        <div class="mb-5 grid grid-cols-1 gap-4 xl:grid-cols-[1.6fr_1fr]">
          ${this._renderTimeline(payment, name)} ${this._renderCause(target, payment)}
        </div>
        <div class="grid grid-cols-1 gap-4 xl:grid-cols-[1.38fr_1fr]">
          ${this._renderGraph(target, name, payment)} ${this._renderImpact(target, payment)}
        </div>
        <x-dei-lux-hello-lux-hello-action-dialogs></x-dei-lux-hello-lux-hello-action-dialogs>
      </div>
    `;
  }
}
