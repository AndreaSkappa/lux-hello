import {html, css, nothing} from 'lit';
import {customElement, property} from 'lit/decorators.js';
import {classMap} from 'lit/directives/class-map.js';
import {
  AIUXElement,
  openSidePanel,
  closeSidePanel,
  sidePanelContext
} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import '@servicenow/aiux-components-alert';
import {StoreController} from '../data/store-controller.js';
import {RISK_STATES} from '../data/store.js';
import {actionButton, goTo} from '../utils/actions.js';
import {formatDateTime, formatPercent, notify} from '../utils/format.js';
import {label} from '../utils/labels.js';
import './status-badge.js';

const PANEL_WIDTH = 'clamp(320px, calc(100vw - 16px), 520px)';

/** Label / value row used by the detail panels. */
const row = (name, value) => html`<div
  class="flex justify-between gap-3 border-b border-base-300 py-3 text-sm"
>
  <dt class="text-text-secondary">${name}</dt>
  <dd class="text-end font-bold text-text-primary">${value}</dd>
</div>`;

/** Runs a store action, shows its toast and closes the panel. */
const runAndClose = result => {
  closeSidePanel();
  notify(result);
};

/** Detail of a predictive warning, shown in the side panel. */
@customElement('x-dei-lux-hello-lux-hello-warning-detail')
export class WarningDetail extends AIUXElement {
  @property({type: String, description: i18n.getMessage('Warning identifier')})
  recordId = '';

  _store = new StoreController(this);

  static styles = css`
    :host {
      display: block;
    }
  `;

  render() {
    const s = this._store.store;
    const w = s.warning(this.recordId);
    if (!w) return nothing;
    return html`
      <div class="flex flex-col gap-4 p-5">
        <p class="text-xs font-bold uppercase tracking-wide text-primary">
          ${i18n.getMessage('Predictive warning · {0}', [w.id])}
        </p>
        <h2 class="text-xl font-extrabold text-text-primary">${w.type}</h2>
        <dl>
          ${row(i18n.getMessage('Service'), s.serviceName(w.serviceId))}
          ${row(i18n.getMessage('Target CI'), s.ciName(w.ciId))}
          ${row(
            i18n.getMessage('Confidence'),
            i18n.getMessage('{0} · synthetic', [formatPercent(w.confidence)])
          )}
          ${row(
            i18n.getMessage('Predicted horizon'),
            i18n.getMessage('~{0} hours', [String(w.hours)])
          )}
          ${row(i18n.getMessage('Status'), html`<x-dei-lux-hello-lux-hello-status-badge
            value=${w.status}
          ></x-dei-lux-hello-lux-hello-status-badge>`)}
          ${row(i18n.getMessage('Evidence'), w.evidence)}
          ${row(i18n.getMessage('Recommended action'), w.recommended)}
        </dl>
        <aiux-alert-message
          type="info"
          message=${i18n.getMessage(
            'Observed telemetry and predicted outcomes are different forms of evidence. Forecasts must be disabled if their supporting data are insufficient.'
          )}
        ></aiux-alert-message>
        <div class="flex flex-wrap gap-2">
          ${actionButton({
            text: i18n.getMessage('Create risk'),
            permission: 'createRisk',
            variant: 'primary',
            onClick: () => runAndClose(s.createRiskFromWarning(w.id))
          })}
          ${actionButton({
            text: i18n.getMessage('Request remediation'),
            permission: 'request',
            onClick: () => s.openDialog('request', 'AUT001')
          })}
          ${actionButton({
            text: i18n.getMessage('Investigate'),
            onClick: () => goTo('/rootcause')
          })}
        </div>
      </div>
    `;
  }
}

/** Detail and workflow of a pre-incident risk, shown in the side panel. */
@customElement('x-dei-lux-hello-lux-hello-risk-detail')
export class RiskDetail extends AIUXElement {
  @property({type: String, description: i18n.getMessage('Risk identifier')})
  recordId = '';

  _store = new StoreController(this);

  static styles = css`
    :host {
      display: block;
    }
  `;

  render() {
    const s = this._store.store;
    const r = s.risk(this.recordId);
    if (!r) return nothing;
    const reached = RISK_STATES.indexOf(r.status);
    return html`
      <div class="flex flex-col gap-4 p-5">
        <p class="text-xs font-bold uppercase tracking-wide text-primary">
          ${i18n.getMessage('Pre-incident risk · {0}', [r.id])}
        </p>
        <h2 class="text-xl font-extrabold text-text-primary">${r.type}</h2>
        <dl>
          ${row(i18n.getMessage('Status'), html`<x-dei-lux-hello-lux-hello-status-badge
            value=${r.status}
          ></x-dei-lux-hello-lux-hello-status-badge>`)}
          ${row(
            i18n.getMessage('Service / CI'),
            `${s.serviceName(r.serviceId)} / ${s.ciName(r.ciId)}`
          )}
          ${row(i18n.getMessage('Probability'), formatPercent(r.probability))}
          ${row(
            i18n.getMessage('Time to impact'),
            i18n.getMessage('~{0} hours', [String(r.hours)])
          )}
          ${row(i18n.getMessage('Owner'), r.owner)}
          ${row(i18n.getMessage('Evidence'), r.evidence)}
          ${r.outcome && r.outcome !== 'Pending'
            ? row(i18n.getMessage('Outcome'), r.outcome)
            : nothing}
        </dl>
        <h3 class="text-xs font-bold uppercase tracking-wide text-text-tertiary">
          ${i18n.getMessage('Workflow')}
        </h3>
        <ol class="aiux-steps w-full text-xs">
          ${RISK_STATES.map(
            (state, i) =>
              html`<li
                class=${classMap({'aiux-step': true, 'aiux-step-primary': i <= reached})}
                aria-current=${i === reached ? 'step' : 'false'}
              >
                ${label(state)}
              </li>`
          )}
        </ol>
        <div class="flex flex-wrap gap-2">
          ${actionButton({
            text: i18n.getMessage('Take ownership'),
            permission: 'ownRisk',
            onClick: () => runAndClose(s.ownRisk(r.id))
          })}
          ${actionButton({
            text: i18n.getMessage('Move to next state'),
            permission: 'advanceRisk',
            variant: 'primary',
            onClick: () => runAndClose(s.advanceRisk(r.id))
          })}
          ${actionButton({
            text: i18n.getMessage('Dismiss with reason'),
            permission: 'dismissRisk',
            onClick: () => s.openDialog('dismissRisk', r.id)
          })}
          ${actionButton({
            text: i18n.getMessage('Open incident'),
            permission: 'incident',
            onClick: () => runAndClose(s.openIncident(r.id))
          })}
          ${actionButton({
            text: i18n.getMessage('Suggest Problem'),
            permission: 'problem',
            onClick: () => runAndClose(s.proposeProblem(r.serviceId))
          })}
        </div>
      </div>
    `;
  }
}

/** One execution record with its structured trace, shown in the side panel. */
@customElement('x-dei-lux-hello-lux-hello-execution-detail')
export class ExecutionDetail extends AIUXElement {
  @property({type: String, description: i18n.getMessage('Execution identifier')})
  recordId = '';

  _store = new StoreController(this);

  static styles = css`
    :host {
      display: block;
    }
  `;

  render() {
    const s = this._store.store;
    const e = s.data.executions.find(x => x.id === this.recordId);
    if (!e) return nothing;
    return html`
      <div class="flex flex-col gap-4 p-5">
        <p class="text-xs font-bold uppercase tracking-wide text-primary">
          ${i18n.getMessage('Execution history · {0}', [e.id])}
        </p>
        <h2 class="text-xl font-extrabold text-text-primary">${e.procedure}</h2>
        <dl>
          ${row(i18n.getMessage('Service'), s.serviceName(e.serviceId))}
          ${row(i18n.getMessage('Target CI'), s.ciName(e.ciId))}
          ${row(i18n.getMessage('Invocation'), label(e.mode))}
          ${row(i18n.getMessage('Initiator'), e.initiator)}
          ${row(i18n.getMessage('Time'), formatDateTime(e.start))}
          ${row(i18n.getMessage('Duration'), i18n.getMessage('{0} seconds', [String(e.duration)]))}
          ${row(i18n.getMessage('Status'), html`<x-dei-lux-hello-lux-hello-status-badge
            .value=${e.status}
          ></x-dei-lux-hello-lux-hello-status-badge>`)}
          ${row(i18n.getMessage('Outcome'), e.outcome)}
          ${row(
            i18n.getMessage('Policy'),
            i18n.getMessage('Per-CI rolling counters and scope validation')
          )}
        </dl>
        <h3 class="text-xs font-bold uppercase tracking-wide text-text-tertiary">
          ${i18n.getMessage('Structured trace')}
        </h3>
        <ul class="aiux-steps aiux-steps-vertical text-sm">
          ${e.log.map(line => html`<li class="aiux-step aiux-step-primary">${line}</li>`)}
        </ul>
        <div>
          ${actionButton({
            text: i18n.getMessage('Open automation policy'),
            variant: 'primary',
            onClick: () => openDetail('procedure', e.procedureId)
          })}
        </div>
      </div>
    `;
  }
}

/** Automation policy summary with its counters, shown in the side panel. */
@customElement('x-dei-lux-hello-lux-hello-procedure-detail')
export class ProcedureDetail extends AIUXElement {
  @property({type: String, description: i18n.getMessage('Procedure identifier')})
  recordId = '';

  _store = new StoreController(this);

  static styles = css`
    :host {
      display: block;
    }
  `;

  render() {
    const s = this._store.store;
    const p = s.procedure(this.recordId);
    if (!p) return nothing;
    return html`
      <div class="flex flex-col gap-4 p-5">
        <p class="text-xs font-bold uppercase tracking-wide text-primary">
          ${i18n.getMessage('Automation policy · {0} v{1}', [p.id, String(p.version)])}
        </p>
        <h2 class="text-xl font-extrabold text-text-primary">${p.name}</h2>
        <dl>
          ${row(i18n.getMessage('Business service'), s.serviceName(p.serviceId))}
          ${row(i18n.getMessage('CI'), s.ciName(p.ciId))}
          ${row(i18n.getMessage('Execution mode'), label(p.mode))}
          ${row(i18n.getMessage('State'), html`<x-dei-lux-hello-lux-hello-status-badge
            .value=${p.status}
          ></x-dei-lux-hello-lux-hello-status-badge>`)}
          ${row(i18n.getMessage('Risk'), label(p.risk))}
          ${row(
            i18n.getMessage('Rolling hourly starts'),
            i18n.getMessage('{0} / {1}', [String(s.countHour(p.id, p.ciId)), String(p.maxHour)])
          )}
          ${row(
            i18n.getMessage('Rolling day starts'),
            i18n.getMessage('{0} / {1}', [String(s.countDay(p.id, p.ciId)), String(p.maxDay)])
          )}
        </dl>
        <div class="flex flex-wrap gap-2">
          ${actionButton({
            text: i18n.getMessage('Configure'),
            variant: 'primary',
            onClick: () => {
              s.editProcedure(p.id);
              closeSidePanel();
              goTo('/studio');
            }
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
        </div>
      </div>
    `;
  }
}

/** Execution or policy-change approval, shown in the side panel. */
@customElement('x-dei-lux-hello-lux-hello-approval-detail')
export class ApprovalDetail extends AIUXElement {
  @property({type: String, description: i18n.getMessage('Approval identifier')})
  recordId = '';

  _store = new StoreController(this);

  static styles = css`
    :host {
      display: block;
    }
  `;

  render() {
    const s = this._store.store;
    const a = s.approval(this.recordId);
    if (!a) return nothing;
    const p = s.procedure(a.procedureId);
    const pending = a.status === 'Pending';
    return html`
      <div class="flex flex-col gap-4 p-5">
        <p class="text-xs font-bold uppercase tracking-wide text-primary">
          ${i18n.getMessage('{0} · {1}', [a.id, a.status])}
        </p>
        <h2 class="text-xl font-extrabold text-text-primary">
          ${a.type === 'Policy Change'
            ? i18n.getMessage('Policy change approval')
            : i18n.getMessage('Execution approval')}
        </h2>
        <dl>
          ${row(i18n.getMessage('Procedure'), p?.name ?? i18n.getMessage('Policy draft'))}
          ${row(i18n.getMessage('Service'), s.serviceName(a.serviceId))}
          ${row(i18n.getMessage('Target CI'), s.ciName(a.ciId))}
          ${row(i18n.getMessage('Risk'), label(a.risk))}
          ${row(i18n.getMessage('Reason'), a.reason)}
          ${row(i18n.getMessage('Policy version'), String(a.version))}
          ${row(i18n.getMessage('Last 1h starts'), String(p ? s.countHour(p.id, a.ciId) : 0))}
          ${row(i18n.getMessage('Allowed hourly max'), String(p?.maxHour ?? '—'))}
          ${row(i18n.getMessage('Policy state'), label(p?.status))}
        </dl>
        <aiux-alert-message
          type="warning"
          message=${i18n.getMessage(
            'Approval is not execution: immediately before the action, the policy engine checks scope, mode, locks, telemetry and threshold again.'
          )}
        ></aiux-alert-message>
        <div class="flex flex-wrap justify-end gap-2">
          ${actionButton({
            text: i18n.getMessage('Request more information'),
            permission: 'moreInfo',
            disabled: !pending,
            onClick: () => runAndClose(s.requestMoreInfo(a.id))
          })}
          ${actionButton({
            text: i18n.getMessage('Reject'),
            permission: 'rejectApproval',
            disabled: !pending,
            onClick: () => s.openDialog('rejectApproval', a.id)
          })}
          ${actionButton({
            text: i18n.getMessage('Approve'),
            permission: 'approve',
            disabled: !pending,
            variant: 'primary',
            onClick: () => runAndClose(s.approve(a.id))
          })}
        </div>
      </div>
    `;
  }
}

/** Automation opportunity evidence, shown in the side panel. */
@customElement('x-dei-lux-hello-lux-hello-opportunity-detail')
export class OpportunityDetail extends AIUXElement {
  @property({type: String, description: i18n.getMessage('Opportunity identifier')})
  recordId = '';

  _store = new StoreController(this);

  static styles = css`
    :host {
      display: block;
    }
  `;

  render() {
    const s = this._store.store;
    const o = s.opportunity(this.recordId);
    if (!o) return nothing;
    return html`
      <div class="flex flex-col gap-4 p-5">
        <p class="text-xs font-bold uppercase tracking-wide text-primary">
          ${i18n.getMessage('Automation opportunity · {0}', [o.id])}
        </p>
        <h2 class="text-xl font-extrabold text-text-primary">${o.name}</h2>
        <dl>
          ${row(i18n.getMessage('Service'), s.serviceName(o.serviceId))}
          ${row(
            i18n.getMessage('Manual frequency'),
            i18n.getMessage('{0} / month', [String(o.frequency)])
          )}
          ${row(i18n.getMessage('Historical success'), formatPercent(o.successRate))}
          ${row(i18n.getMessage('Opportunity confidence'), formatPercent(o.confidence))}
          ${row(
            i18n.getMessage('Indicative time saved'),
            i18n.getMessage('{0} h / month', [String(o.saved)])
          )}
          ${row(i18n.getMessage('Execution risk'), label(o.risk))}
          ${row(i18n.getMessage('Rollout'), o.rollout)}
          ${row(i18n.getMessage('Evidence'), i18n.getMessage('Synthetic repeated operator actions'))}
          ${o.rejectedReason ? row(i18n.getMessage('Rejection reason'), o.rejectedReason) : nothing}
        </dl>
        <div class="flex flex-wrap justify-end gap-2">
          ${actionButton({
            text: i18n.getMessage('Shadow simulation'),
            onClick: () => runAndClose(s.shadowOpportunity(o.id))
          })}
          ${actionButton({
            text: i18n.getMessage('Create policy'),
            permission: 'convertOpportunity',
            variant: 'primary',
            onClick: () => {
              runAndClose(s.convertOpportunity(o.id));
              goTo('/studio');
            }
          })}
        </div>
      </div>
    `;
  }
}

/** Editable monitoring rule proposal, shown in the side panel. */
@customElement('x-dei-lux-hello-lux-hello-monitor-detail')
export class MonitorDetail extends AIUXElement {
  @property({type: String, description: i18n.getMessage('Monitoring proposal identifier')})
  recordId = '';

  _store = new StoreController(this);

  static styles = css`
    :host {
      display: block;
    }
  `;

  /** Values typed in the form, read when the rule is simulated or published. */
  _fields() {
    const value = id => this.renderRoot.querySelector(`#${id}`)?.value;
    return {
      metric: value('m-metric')?.trim(),
      threshold: Number(value('m-threshold')),
      window: Number(value('m-window')),
      severity: value('m-severity')
    };
  }

  render() {
    const s = this._store.store;
    const m = s.monitor(this.recordId);
    if (!m) return nothing;
    return html`
      <div class="flex flex-col gap-4 p-5">
        <p class="text-xs font-bold uppercase tracking-wide text-primary">
          ${i18n.getMessage('Monitoring proposal · {0}', [m.id])}
        </p>
        <h2 class="text-xl font-extrabold text-text-primary">${m.name}</h2>
        <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label class="flex flex-col gap-1">
            <span class="text-xs font-bold text-text-secondary">${i18n.getMessage('Metric')}</span>
            <input id="m-metric" class="aiux-input aiux-input-sm w-full" .value=${m.metric} />
          </label>
          <label class="flex flex-col gap-1">
            <span class="text-xs font-bold text-text-secondary">${i18n.getMessage('Threshold')}</span>
            <input
              id="m-threshold"
              class="aiux-input aiux-input-sm w-full"
              type="number"
              step="0.1"
              .value=${String(m.threshold)}
            />
          </label>
          <label class="flex flex-col gap-1">
            <span class="text-xs font-bold text-text-secondary"
              >${i18n.getMessage('Evaluation window · min')}</span
            >
            <input
              id="m-window"
              class="aiux-input aiux-input-sm w-full"
              type="number"
              .value=${String(m.window)}
            />
          </label>
          <label class="flex flex-col gap-1">
            <span class="text-xs font-bold text-text-secondary">${i18n.getMessage('Severity')}</span>
            <select id="m-severity" class="aiux-select aiux-select-sm w-full" .value=${m.severity}>
              <option value="Warning" ?selected=${m.severity === 'Warning'}>
                ${i18n.getMessage('Warning')}
              </option>
              <option value="Critical" ?selected=${m.severity === 'Critical'}>
                ${label('Critical')}
              </option>
            </select>
          </label>
        </div>
        <aiux-alert-message
          type="info"
          message=${i18n.getMessage(
            'Backtest estimates {0} historical alerts. External monitoring configuration must use a reviewed integration adapter.',
            [String(m.expectedAlerts)]
          )}
        ></aiux-alert-message>
        <div class="flex flex-wrap justify-end gap-2">
          ${actionButton({
            text: i18n.getMessage('Reject'),
            permission: 'rejectMonitoring',
            onClick: () => runAndClose(s.rejectMonitoring(m.id))
          })}
          ${actionButton({
            text: i18n.getMessage('Simulate'),
            onClick: () => runAndClose(s.simulateMonitoring(m.id, this._fields()))
          })}
          ${actionButton({
            text: i18n.getMessage('Approve / publish'),
            permission: 'publishMonitoring',
            variant: 'primary',
            onClick: () => runAndClose(s.publishMonitoring(m.id, this._fields()))
          })}
        </div>
      </div>
    `;
  }
}

let lastTrigger = null;
let unsubscribePanel = null;

/** Returns focus to the element that opened the panel once it closes (WCAG 2.4.3). */
function watchPanelClose() {
  if (unsubscribePanel) return;
  unsubscribePanel = sidePanelContext.subscribe(() => {
    if (sidePanelContext.get()?.open || !lastTrigger) return;
    const trigger = lastTrigger;
    lastTrigger = null;
    if (trigger.isConnected) trigger.focus();
  });
}

const DETAIL_KINDS = {
  warning: {
    title: () => i18n.getMessage('Predictive warning'),
    content: id => html`<x-dei-lux-hello-lux-hello-warning-detail
      .recordId=${id}
    ></x-dei-lux-hello-lux-hello-warning-detail>`
  },
  risk: {
    title: () => i18n.getMessage('Pre-incident risk'),
    content: id => html`<x-dei-lux-hello-lux-hello-risk-detail
      .recordId=${id}
    ></x-dei-lux-hello-lux-hello-risk-detail>`
  },
  execution: {
    title: () => i18n.getMessage('Execution history'),
    content: id => html`<x-dei-lux-hello-lux-hello-execution-detail
      .recordId=${id}
    ></x-dei-lux-hello-lux-hello-execution-detail>`
  },
  procedure: {
    title: () => i18n.getMessage('Automation policy'),
    content: id => html`<x-dei-lux-hello-lux-hello-procedure-detail
      .recordId=${id}
    ></x-dei-lux-hello-lux-hello-procedure-detail>`
  },
  opportunity: {
    title: () => i18n.getMessage('Automation opportunity'),
    content: id => html`<x-dei-lux-hello-lux-hello-opportunity-detail
      .recordId=${id}
    ></x-dei-lux-hello-lux-hello-opportunity-detail>`
  },
  monitor: {
    title: () => i18n.getMessage('Monitoring proposal'),
    content: id => html`<x-dei-lux-hello-lux-hello-monitor-detail
      .recordId=${id}
    ></x-dei-lux-hello-lux-hello-monitor-detail>`
  },
  approval: {
    title: () => i18n.getMessage('Approval'),
    content: id => html`<x-dei-lux-hello-lux-hello-approval-detail
      .recordId=${id}
    ></x-dei-lux-hello-lux-hello-approval-detail>`
  }
};

/**
 * Opens a record's detail in the layout's side panel. `kind` is warning,
 * risk, execution, procedure, approval, opportunity or monitor. `trigger` is the element that
 * opened it; it gets focus back when the panel closes.
 */
export function openDetail(kind, id, trigger) {
  const detail = DETAIL_KINDS[kind];
  if (!detail) return;
  lastTrigger = trigger || null;
  watchPanelClose();
  openSidePanel({
    title: detail.title(),
    width: PANEL_WIDTH,
    content: () => detail.content(id)
  });
}
