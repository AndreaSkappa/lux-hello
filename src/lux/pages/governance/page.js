import {html, css, nothing} from 'lit';
import {customElement} from 'lit/decorators.js';
import {AIUXElement, decorators} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import '@servicenow/aiux-components-alert';
import {StoreController} from '../../data/store-controller.js';
import {filtered} from '../../data/selectors.js';
import {ago} from '../../data/seed.js';
import {setDocumentTitle} from '../../utils/document-title.js';
import {formatDateTime, notify} from '../../utils/format.js';
import {actionButton} from '../../utils/actions.js';
import {openDetail} from '../../components/detail-panels.js';
import '../../components/page-header.js';
import '../../components/global-filters.js';
import '../../components/demo-banner.js';
import '../../components/console-panel.js';
import '../../components/status-badge.js';
import '../../components/action-dialogs.js';

const {global, title} = decorators;

/** Automation Governance, Approval & Safety. */
@customElement('x-dei-lux-hello-lux-hello-governance-page')
@title('Automation Governance, Approval & Safety')
@global(false)
export default class GovernancePage extends AIUXElement {
  _store = new StoreController(this);

  static styles = css`
    :host {
      display: block;
      min-height: 100%;
      container-type: inline-size;
    }
  `;

  firstUpdated() {
    setDocumentTitle(i18n.getMessage('Automation Governance, Approval & Safety'));
  }

  get _s() {
    return this._store.store;
  }

  _open = e => {
    const {kind, id} = e.currentTarget.dataset;
    openDetail(kind, id, e.currentTarget);
  };

  _renderStats(pending, suspended) {
    const s = this._s;
    const items = [
      [
        i18n.getMessage('Pending execution approvals'),
        pending.filter(a => a.type === 'Execution').length
      ],
      [
        i18n.getMessage('Pending configuration approvals'),
        pending.filter(a => a.type === 'Policy Change').length
      ],
      [i18n.getMessage('Suspended automations'), suspended.length],
      [
        i18n.getMessage('Policy blocks'),
        s.data.audit.filter(a => a.action.includes('BLOCK')).length
      ]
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

  _renderApprovals(pending) {
    const s = this._s;
    return html`<x-dei-lux-hello-lux-hello-console-panel
      .heading=${i18n.getMessage('Human approvals')}
      .subtitle=${i18n.getMessage('Approval never bypasses the final safety evaluation')}
    >
      <div class="overflow-x-auto">
        <table class="aiux-table aiux-table-sm">
          <thead>
            <tr>
              <th scope="col">${i18n.getMessage('Approval / type')}</th>
              <th scope="col">${i18n.getMessage('Procedure & service')}</th>
              <th scope="col">${i18n.getMessage('Risk')}</th>
              <th scope="col">${i18n.getMessage('Requested')}</th>
              <th scope="col">${i18n.getMessage('Decision')}</th>
            </tr>
          </thead>
          <tbody>
            ${pending.length
              ? pending.map(
                  a => html`<tr>
                    <td>
                      <b class="text-text-primary">${a.id}</b>
                      <div class="text-xs text-text-tertiary">${a.type}</div>
                    </td>
                    <td>
                      ${s.procedure(a.procedureId)?.name ?? i18n.getMessage('Policy draft')}
                      <div class="text-xs text-text-tertiary">
                        ${s.serviceName(a.serviceId)} / ${s.ciName(a.ciId)}
                      </div>
                    </td>
                    <td>
                      <x-dei-lux-hello-lux-hello-status-badge
                        .value=${a.risk}
                      ></x-dei-lux-hello-lux-hello-status-badge>
                    </td>
                    <td class="whitespace-nowrap">${formatDateTime(a.requested)}</td>
                    <td>
                      <div class="flex flex-wrap gap-2">
                        <button
                          type="button"
                          class="aiux-btn aiux-btn-xs aiux-btn-primary"
                          data-kind="approval"
                          data-id=${a.id}
                          aria-haspopup="dialog"
                          @click=${this._open}
                        >
                          ${i18n.getMessage('Review')}
                        </button>
                        ${actionButton({
                          text: i18n.getMessage('Reject'),
                          size: 'xs',
                          permission: 'rejectApproval',
                          onClick: () => s.openDialog('rejectApproval', a.id)
                        })}
                      </div>
                    </td>
                  </tr>`
                )
              : html`<tr>
                  <td colspan="5" class="py-8 text-center text-text-tertiary">
                    ${i18n.getMessage('No pending approvals for selected filters')}
                  </td>
                </tr>`}
          </tbody>
        </table>
      </div>
    </x-dei-lux-hello-lux-hello-console-panel>`;
  }

  _renderSafety() {
    const s = this._s;
    const {security} = s.data;
    const metric = (name, value) => html`<div
      class="flex items-center justify-between gap-3 border-b border-base-300 py-3 text-sm"
    >
      <dt class="text-text-secondary">${name}</dt>
      <dd>
        <x-dei-lux-hello-lux-hello-status-badge .value=${value}></x-dei-lux-hello-lux-hello-status-badge>
      </dd>
    </div>`;
    return html`<x-dei-lux-hello-lux-hello-console-panel
      .heading=${i18n.getMessage('Safety control surface')}
    >
      <dl>
        ${metric(i18n.getMessage('Policy engine'), security.policyEngine ? 'Healthy' : 'Unavailable')}
        ${metric(
          i18n.getMessage('Observability feed'),
          security.observability && security.telemetryFresh ? 'Healthy' : 'Unavailable'
        )}
        ${metric(i18n.getMessage('Orchestrator'), security.orchestrator ? 'Healthy' : 'Unavailable')}
        ${metric(i18n.getMessage('Emergency switch'), security.killSwitch ? 'Blocked' : 'Inactive')}
      </dl>
      <h3 class="text-xs font-bold uppercase tracking-wide text-text-tertiary">
        ${i18n.getMessage('Fail-safe simulation')}
      </h3>
      <div class="flex flex-wrap gap-2">
        ${actionButton({
          text: i18n.getMessage('Policy engine failure'),
          size: 'xs',
          permission: 'failure',
          onClick: () => notify(s.simulateFailure('policyEngine'))
        })}
        ${actionButton({
          text: i18n.getMessage('Orchestrator failure'),
          size: 'xs',
          permission: 'failure',
          onClick: () => notify(s.simulateFailure('orchestrator'))
        })}
        ${actionButton({
          text: i18n.getMessage('Restore controls'),
          size: 'xs',
          permission: 'restoreSecurity',
          onClick: () => notify(s.restoreSecurity())
        })}
      </div>
      <aiux-alert-message
        type="info"
        message=${i18n.getMessage(
          'All dangerous control actions use least privilege and a durable, tamper-resistant audit in production (not provided by this browser demo).'
        )}
      ></aiux-alert-message>
    </x-dei-lux-hello-lux-hello-console-panel>`;
  }

  _renderSuspended(suspended) {
    const s = this._s;
    return html`<x-dei-lux-hello-lux-hello-console-panel
      .heading=${i18n.getMessage('Suspended procedures')}
    >
      <div class="overflow-x-auto">
        <table class="aiux-table aiux-table-sm">
          <thead>
            <tr>
              <th scope="col">${i18n.getMessage('Procedure')}</th>
              <th scope="col">${i18n.getMessage('Service')}</th>
              <th scope="col">${i18n.getMessage('Safety state')}</th>
              <th scope="col"><span class="sr-only">${i18n.getMessage('Actions')}</span></th>
            </tr>
          </thead>
          <tbody>
            ${suspended.length
              ? suspended.map(
                  p => html`<tr>
                    <td><b class="text-text-primary">${p.name}</b></td>
                    <td>${s.serviceName(p.serviceId)}</td>
                    <td>
                      <x-dei-lux-hello-lux-hello-status-badge
                        .value=${p.status}
                      ></x-dei-lux-hello-lux-hello-status-badge>
                    </td>
                    <td>
                      <button
                        type="button"
                        class="aiux-btn aiux-btn-xs aiux-btn-outline"
                        data-kind="procedure"
                        data-id=${p.id}
                        aria-haspopup="dialog"
                        aria-label=${i18n.getMessage('Review {0}', [p.name])}
                        @click=${this._open}
                      >
                        ${i18n.getMessage('Review')}
                      </button>
                    </td>
                  </tr>`
                )
              : html`<tr>
                  <td colspan="4" class="py-8 text-center text-text-tertiary">
                    ${i18n.getMessage('No suspended procedures for selected filters')}
                  </td>
                </tr>`}
          </tbody>
        </table>
      </div>
    </x-dei-lux-hello-lux-hello-console-panel>`;
  }

  _renderAudit() {
    const audit = this._s.data.audit.length
      ? this._s.data.audit.slice(0, 7)
      : [{time: ago(8), action: 'POLICY REVIEW', detail: 'Initial policies loaded'}];
    return html`<x-dei-lux-hello-lux-hello-console-panel
      .heading=${i18n.getMessage('Recent decisions & policy audit')}
      .subtitle=${i18n.getMessage('Immutable event ledger is an implementation requirement')}
    >
      <ul class="flex flex-col gap-3">
        ${audit.map(
          a => html`<li class="border-s-4 border-base-300 ps-3 text-sm">
            <strong class="block break-words text-text-primary">${a.action}</strong>
            <small class="break-words text-text-tertiary">
              ${i18n.getMessage('{0} · {1}', [a.detail, formatDateTime(a.time)])}
            </small>
          </li>`
        )}
      </ul>
    </x-dei-lux-hello-lux-hello-console-panel>`;
  }

  render() {
    const s = this._s;
    const pending = filtered(
      s,
      s.data.approvals.filter(a => a.status === 'Pending')
    );
    const suspended = filtered(
      s,
      s.data.procedures.filter(p => p.status === 'Suspended')
    );
    return html`
      <div class="mx-auto max-w-[1640px] p-4 lg:p-7">
        <x-dei-lux-hello-lux-hello-page-header
          .heading=${i18n.getMessage('Automation Governance, Approval & Safety')}
          .subtitle=${i18n.getMessage(
            'Policy decisions, execution approvals, emergency controls and audit.'
          )}
        >
          ${actionButton({
            text: i18n.getMessage('Circuit breaker demo'),
            permission: 'scenario',
            onClick: () => notify(s.simulateCircuitBreaker())
          })}
          ${actionButton({
            text: i18n.getMessage('Emergency controls'),
            permission: 'killSwitch',
            variant: 'danger',
            onClick: () => s.openDialog('killSwitch')
          })}
        </x-dei-lux-hello-lux-hello-page-header>
        <x-dei-lux-hello-lux-hello-global-filters></x-dei-lux-hello-lux-hello-global-filters>
        <x-dei-lux-hello-lux-hello-demo-banner></x-dei-lux-hello-lux-hello-demo-banner>
        ${this._renderStats(pending, suspended)}
        ${s.data.security.killSwitch
          ? html`<aiux-alert-message
              class="mb-5 block"
              type="error"
              alert-title=${i18n.getMessage('Emergency kill switch ACTIVE')}
              message=${i18n.getMessage(
                'New autonomous executions are blocked in demo. Started external procedures cannot be assumed stopped.'
              )}
            ></aiux-alert-message>`
          : nothing}
        <div class="mb-5 grid grid-cols-1 gap-4 xl:grid-cols-[1.6fr_1fr]">
          ${this._renderApprovals(pending)} ${this._renderSafety()}
        </div>
        <div class="grid grid-cols-1 gap-4 xl:grid-cols-[1.38fr_1fr]">
          ${this._renderSuspended(suspended)} ${this._renderAudit()}
        </div>
        <x-dei-lux-hello-lux-hello-action-dialogs></x-dei-lux-hello-lux-hello-action-dialogs>
      </div>
    `;
  }
}
