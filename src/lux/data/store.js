/**
 * Client-side store of the Autonomous IT Operations Console demo.
 *
 * One shared instance holds the synthetic records (see seed.js), the global
 * filters and the demo role. Pages and detail panels subscribe through
 * StoreController and re-render on every change. All behavior is simulated:
 * no ServiceNow record is read or written and no external system is called.
 *
 * Actions return `{message, tone}` (or null) so the caller can show a toast.
 */
import {i18n} from '@servicenow/aiux/aiux-services';
import {NOW, ago, makeInitialData} from './seed.js';
import {isPermitted} from './permissions.js';

export const DEFAULT_FILTERS = Object.freeze({
  service: 'all',
  app: 'all',
  env: 'all',
  domain: 'all',
  group: 'all',
  location: 'all',
  range: '24h',
  severity: 'all',
  mode: 'all',
  autostatus: 'all'
});

export const RISK_STATES = [
  'Detected',
  'Under Analysis',
  'Action Planned',
  'Mitigated',
  'Resolved'
];

const COUNTED_STATUSES = ['Success', 'Failed', 'Running', 'Timed out'];

const ok = message => ({message, tone: 'success'});
const info = message => ({message, tone: 'info'});
const blocked = message => ({message, tone: 'error'});

class ConsoleStore {
  _listeners = new Set();

  constructor() {
    this._init();
    this.filters = {...DEFAULT_FILTERS};
    this.role = 'Admin';
    this.dialog = null;
    this.studioId = 'AUT002';
    this.studioTab = 'definition';
  }

  _init() {
    const {rng, data} = makeInitialData();
    this._rng = rng;
    this.data = data;
  }

  // ---------------------------------------------------------------- subscribe

  subscribe(listener) {
    this._listeners.add(listener);
    return () => this._listeners.delete(listener);
  }

  _emit() {
    this._listeners.forEach(listener => listener());
  }

  // ------------------------------------------------------------------ lookups

  service(id) {
    return this.data.services.find(s => s.id === id);
  }

  serviceName(id) {
    return this.service(id)?.name ?? i18n.getMessage('Unknown service');
  }

  ci(id) {
    return this.data.cis.find(c => c.id === id);
  }

  ciName(id) {
    return this.ci(id)?.name ?? i18n.getMessage('Unknown CI');
  }

  procedure(id) {
    return this.data.procedures.find(p => p.id === id);
  }

  warning(id) {
    return this.data.warnings.find(w => w.id === id);
  }

  risk(id) {
    return this.data.risks.find(r => r.id === id);
  }

  can(action) {
    return isPermitted(action, this.role);
  }

  // ------------------------------------------------------------ filters, role

  setFilter(key, value) {
    if (!(key in DEFAULT_FILTERS)) return;
    this.filters = {...this.filters, [key]: value};
    this._emit();
  }

  clearFilters() {
    this.filters = {...DEFAULT_FILTERS};
    this._emit();
  }

  setRole(role) {
    this.role = role;
    this._emit();
  }

  // ------------------------------------------------------------------ dialogs

  /**
   * Asks the page's dialog host to open a confirmation or form dialog.
   * `kind` is one of: request, manualRun, createRisk, dismissRisk,
   * rejectApproval, rejectOpportunity, addNote, reactivate, killSwitch, reset.
   */
  openDialog(kind, id = '') {
    this.dialog = {kind, id};
    this._emit();
  }

  closeDialog() {
    this.dialog = null;
    this._emit();
  }

  reset() {
    this._init();
    this.filters = {...DEFAULT_FILTERS};
    this.role = 'Admin';
    this.dialog = null;
    this.studioId = 'AUT002';
    this.studioTab = 'definition';
    this._emit();
    return info(i18n.getMessage('Demo restored to its initial synthetic state.'));
  }

  // -------------------------------------------------------------------- audit

  _audit(action, detail, serviceId = 'BS01') {
    this.data.audit.unshift({
      time: ago(0),
      action,
      detail,
      serviceId,
      by: 'Demo Operator'
    });
    this.data.audit = this.data.audit.slice(0, 150);
  }

  // ------------------------------------------------------- policy & execution

  _countSince(procedureId, ciId, minutes) {
    const from = NOW.getTime() - minutes * 60000;
    return this.data.executions.filter(e => {
      const t = new Date(e.start).getTime();
      return (
        e.procedureId === procedureId &&
        e.ciId === ciId &&
        t <= NOW.getTime() &&
        t > from &&
        COUNTED_STATUSES.includes(e.status)
      );
    }).length;
  }

  countHour(procedureId, ciId) {
    return this._countSince(procedureId, ciId, 60);
  }

  countDay(procedureId, ciId) {
    return this._countSince(procedureId, ciId, 1440);
  }

  /** Returns the reason the execution is denied, or null when it may run. */
  policyEvaluate(p, mode, ciId) {
    const {security, activeLocks} = this.data;
    if (!p) return 'Unknown procedure';
    if (!security.policyEngine) return 'Policy engine unavailable · fail-safe deny';
    if (!security.observability || !security.telemetryFresh)
      return 'Telemetry unavailable or stale · fail-safe deny';
    if (!security.orchestrator) return 'Orchestrator unavailable · fail-safe deny';
    if (security.killSwitch && mode === 'Autonomous')
      return 'Emergency autonomous kill switch active';
    if (p.status !== 'Active') return `Procedure status ${p.status}`;
    if (activeLocks[ciId]) return 'Conflicting remediation already reserved for this CI';
    const hour = this.countHour(p.id, ciId);
    if (hour >= p.maxHour)
      return `Rolling 60-minute limit exceeded (${hour}/${p.maxHour} starts); counted across all modes`;
    if (this.countDay(p.id, ciId) >= p.maxDay) return 'Rolling 24-hour limit exceeded';
    return null;
  }

  /**
   * Simulates a remediation run. Human-approved procedures only create an
   * approval request; everything else is policy-checked, then "executed".
   */
  executeProcedure(id, opts = {}) {
    const p = this.procedure(id);
    if (!p) return blocked(i18n.getMessage('Selected procedure not found'));
    const mode = opts.mode || p.mode;
    const ciId = opts.ciId || p.ciId;
    const {nt} = this._rng;

    if (mode === 'Human-Approved' && !opts.approvalGranted) {
      const approvalId = 'APR' + (200 + this.data.approvals.length + nt(90));
      this.data.approvals.unshift({
        id: approvalId,
        type: 'Execution',
        procedureId: p.id,
        ciId,
        serviceId: p.serviceId,
        status: 'Pending',
        reason: opts.reason || 'Requested controlled remediation',
        risk: p.risk,
        requested: ago(0),
        version: p.version
      });
      this._audit(
        'EXECUTION APPROVAL REQUESTED',
        `${approvalId} · ${p.name} · ${ciId}`,
        p.serviceId
      );
      this._emit();
      return info(
        i18n.getMessage(
          'Execution approval {0} created. No operation was performed.',
          [approvalId]
        )
      );
    }

    const reason = this.policyEvaluate(p, mode, ciId);
    if (reason) {
      this._audit(
        'BLOCK · EXECUTION POLICY',
        `${p.name} on ${ciId}: ${reason}`,
        p.serviceId
      );
      this._emit();
      return {
        ...blocked(i18n.getMessage('Execution BLOCKED: {0}', [reason])),
        executed: false
      };
    }

    // The demo reserves the CI synchronously; a real design needs a durable
    // atomic reservation and an idempotency key on the server.
    this.data.activeLocks[ciId] = p.id;
    const status = opts.forceFailure ? 'Failed' : 'Success';
    const outcome =
      status === 'Failed'
        ? 'No metric improvement'
        : opts.temporary
          ? 'Temporary workaround'
          : 'Effective';
    const execId = 'EX' + String(20000 + this.data.executions.length);
    this.data.executions.unshift({
      id: execId,
      procedureId: p.id,
      procedure: p.name,
      ciId,
      serviceId: p.serviceId,
      mode,
      trigger: opts.reason || 'Operator demo request',
      initiator:
        mode === 'Manual'
          ? 'Demo Operator'
          : mode === 'Autonomous'
            ? 'Policy Engine'
            : 'Approved Operator',
      start: ago(0),
      duration: 18 + nt(24),
      status,
      outcome,
      log: [
        'Trigger accepted',
        'Pre-check passed',
        'Policy / scope / window validated',
        `Rolling hourly counter reserved: ${this.countHour(p.id, ciId) + 1}/${p.maxHour}`,
        'Idempotency / conflict lock acquired',
        'External executor NOT CALLED · demo simulated',
        status === 'Success'
          ? 'Post-check: synthetic metric improvement'
          : 'Post-check: no improvement',
        'Execution and audit persisted',
        'Conflict lock released'
      ]
    });
    this._audit(
      'EXECUTION ' + status.toUpperCase(),
      `${execId} · ${p.name} / ${ciId} · ${mode} · ${outcome}`,
      p.serviceId
    );
    delete this.data.activeLocks[ciId];

    if (status === 'Failed' && opts.circuit) {
      p.status = 'Suspended';
      this._audit(
        'CIRCUIT BREAKER',
        `Auto-suspended ${p.name} after ineffective output`,
        p.serviceId
      );
    }
    if (status === 'Success' && p.serviceId === 'BS01' && p.name === 'Clear Application Cache') {
      const [payment] = this.data.services;
      const [firstWarning] = this.data.warnings;
      const [firstRisk] = this.data.risks;
      payment.health = 'Healthy';
      firstWarning.status = 'Mitigated';
      if (firstRisk) {
        firstRisk.status = 'Mitigated';
        firstRisk.outcome = 'Metrics improved (synthetic)';
      }
    }
    this._emit();
    return {
      ...(status === 'Success' ? ok : blocked)(
        i18n.getMessage(
          'Simulated run {0} finished: {1}. No external action performed.',
          [execId, outcome]
        )
      ),
      executed: true
    };
  }

  // -------------------------------------------------------- pre-incident risks

  _nextRiskId() {
    return 'PR' + (2200 + this.data.risks.length);
  }

  createRisk({serviceId, type, probability}) {
    const r = {
      id: this._nextRiskId(),
      warningId: null,
      serviceId,
      ciId: this.data.cis.find(c => c.serviceId === serviceId)?.id || 'CI001',
      type: type || 'Preventive observation',
      probability: Math.min(99, Math.max(1, Number(probability) || 75)),
      impact: 'High',
      hours: 8,
      status: 'Detected',
      assigned: 'NOC',
      owner: 'Unassigned',
      deadline: ago(-90),
      outcome: 'Pending',
      evidence: 'Operator-entered synthetic observation'
    };
    this.data.risks.unshift(r);
    this._audit('PREVENTIVE RISK CREATED', `${r.id} ${r.type}`, serviceId);
    this._emit();
    return ok(i18n.getMessage('Risk {0} created.', [r.id]));
  }

  createRiskFromWarning(warningId) {
    const w = this.warning(warningId);
    if (!w) return null;
    const r = {
      id: this._nextRiskId(),
      warningId: w.id,
      serviceId: w.serviceId,
      ciId: w.ciId,
      type: w.type,
      probability: w.confidence,
      impact: w.impact,
      hours: w.hours,
      status: 'Detected',
      assigned: 'NOC',
      owner: 'Unassigned',
      deadline: ago(-90),
      outcome: 'Pending',
      evidence: w.evidence
    };
    this.data.risks.unshift(r);
    this._audit('PREVENTIVE RISK CREATED', `${r.id} from ${w.id}`, r.serviceId);
    this._emit();
    return ok(
      i18n.getMessage('Preventive risk {0} linked to warning {1}', [r.id, w.id])
    );
  }

  ownRisk(id) {
    const r = this.risk(id);
    if (!r) return null;
    r.owner = 'Demo Operator';
    r.status = 'Under Analysis';
    this._audit('RISK ASSIGNED', `${id} assigned to Demo Operator`, r.serviceId);
    this._emit();
    return ok(i18n.getMessage('{0} taken in charge', [id]));
  }

  advanceRisk(id) {
    const r = this.risk(id);
    if (!r) return null;
    const next = Math.min(RISK_STATES.length - 1, RISK_STATES.indexOf(r.status) + 1);
    r.status = RISK_STATES[next];
    r.outcome =
      r.status === 'Resolved' ? 'Closed with validated synthetic monitoring' : 'Pending';
    this._audit('RISK STATE', `${id} -> ${r.status}`, r.serviceId);
    this._emit();
    return ok(i18n.getMessage('{0} moved to {1}', [id, r.status]));
  }

  dismissRisk(id, reason) {
    const r = this.risk(id);
    if (!r) return null;
    r.status = 'Dismissed';
    r.outcome = reason;
    this._audit('FALSE POSITIVE / RISK DISMISSED', `${id} · ${reason}`, r.serviceId);
    this._emit();
    return ok(i18n.getMessage('{0} dismissed with reason.', [id]));
  }

  openIncident(id) {
    const r = this.risk(id);
    if (!r) return null;
    const incidentId = 'INC-DEMO-' + (this.data.incidents.length + 1);
    this.data.incidents.push({
      id: incidentId,
      riskId: id,
      serviceId: r.serviceId,
      status: 'Open'
    });
    r.status = 'Escalated';
    this._audit('INCIDENT LINKED', `${incidentId} opened from ${id}`, r.serviceId);
    this._emit();
    return ok(
      i18n.getMessage('Demo incident {0} created and linked to risk {1}', [
        incidentId,
        id
      ])
    );
  }

  proposeProblem(serviceId = 'BS01') {
    const problemId = 'PRB-PROP-' + (this.data.problems.length + 1);
    this.data.problems.unshift({
      id: problemId,
      serviceId,
      reason: 'Recurring remediation requires root cause investigation',
      status: 'Proposed'
    });
    this._audit(
      'PROBLEM PROPOSED',
      `${problemId} for ${this.serviceName(serviceId)}`,
      serviceId
    );
    this._emit();
    return ok(i18n.getMessage('Problem proposal {0} created for review.', [problemId]));
  }

  prioritizeRisks() {
    this.data.risks.sort((a, b) => b.probability - a.probability);
    this._emit();
    return info(i18n.getMessage('Risk queue prioritized by estimated probability.'));
  }

  /** UC01 · predictive memory degradation on Payment Gateway. */
  simulateMemoryDegradation() {
    const [payment] = this.data.services;
    const [firstWarning] = this.data.warnings;
    const [firstRisk] = this.data.risks;
    payment.health = 'At Risk';
    firstWarning.status = 'Detected';
    firstWarning.confidence = 91;
    if (firstRisk) firstRisk.status = 'Detected';
    this._audit(
      'SCENARIO UC01',
      'Predictive memory warning and preventive risk activated',
      'BS01'
    );
    this._emit();
    return info(
      i18n.getMessage('Predictive memory warning and preventive risk activated')
    );
  }

  /** UC04 · the fourth start on one CI within the hour is blocked (3/hour policy). */
  simulateFrequencyLimit() {
    const done = this.countHour('AUT002', 'CI002');
    for (let i = done; i < 3; i++) {
      this.executeProcedure('AUT002', {mode: 'Manual', ciId: 'CI002', temporary: true});
    }
    this.executeProcedure('AUT002', {mode: 'Manual', ciId: 'CI002'});
    return blocked(i18n.getMessage('The fourth attempt was blocked by the 3/hour policy'));
  }

  /** UC10 · the circuit breaker suspends an unsafe, ineffective automation. */
  simulateCircuitBreaker() {
    const p = this.procedure('AUT005');
    p.status = 'Suspended';
    this._audit(
      'CIRCUIT BREAKER',
      `Suspended ${p.name}: failed post-check / harmful recurrence`,
      p.serviceId
    );
    this._audit('SCENARIO UC10', 'Circuit breaker suspended unsafe automation', 'BS01');
    this._emit();
    return info(i18n.getMessage('Circuit breaker suspended unsafe automation'));
  }

  // ------------------------------------------------------------ policy studio

  selectProcedure(id) {
    this.studioId = id;
    this._emit();
  }

  selectStudioTab(tab) {
    this.studioTab = tab;
    this._emit();
  }

  /** Opens a procedure in the Policy Studio (caller navigates to /studio). */
  editProcedure(id) {
    this.studioId = id;
    this.studioTab = 'definition';
    this._emit();
  }

  _pendingPolicyApproval(p, reason, changes) {
    const approvalId = 'APR-POL-' + (this.data.approvals.length + 1);
    this.data.pendingChanges.push({approvalId, procedureId: p.id, changes});
    this.data.approvals.unshift({
      id: approvalId,
      type: 'Policy Change',
      procedureId: p.id,
      ciId: p.ciId,
      serviceId: p.serviceId,
      status: 'Pending',
      reason,
      risk: p.risk,
      requested: ago(0),
      version: p.version
    });
    return approvalId;
  }

  /**
   * Submits edited policy fields as a pending, version-controlled change.
   * The active configuration is unchanged until the change is approved.
   */
  savePolicy(id, changes) {
    const p = this.procedure(id);
    if (!p) return null;
    const data = {...changes};
    if (Object.keys(data).length === 0)
      return info(i18n.getMessage('No fields are editable in this tab.'));
    if (p.status === 'Draft') data.status = 'Active';
    const approvalId = this._pendingPolicyApproval(
      p,
      'Version-controlled configuration modification',
      data
    );
    this._audit(
      'POLICY CHANGE SUBMITTED',
      `${approvalId} v${p.version} → proposed modification (not yet active)`,
      p.serviceId
    );
    this._emit();
    return ok(
      i18n.getMessage('Policy change {0} submitted. Active configuration unchanged.', [
        approvalId
      ])
    );
  }

  suspendProcedure(id) {
    const p = this.procedure(id);
    if (!p) return null;
    p.status = 'Suspended';
    this._audit('MANUAL SUSPENSION', `${p.name} suspended by operator`, p.serviceId);
    this._emit();
    return info(i18n.getMessage('Procedure suspended; new requests are blocked.'));
  }

  requestReactivation(id) {
    const p = this.procedure(id);
    if (!p) return null;
    const approvalId = this._pendingPolicyApproval(
      p,
      'Reactivation of suspended procedure',
      {status: 'Active'}
    );
    this._audit('REACTIVATION PROPOSED', `${approvalId} for ${p.name}`, p.serviceId);
    this._emit();
    return info(
      i18n.getMessage('Reactivation request {0} created; still suspended.', [approvalId])
    );
  }

  /** Dry run: policy checks only, no execution and no counter consumed. */
  dryRun(id) {
    const p = this.procedure(id);
    if (!p) return null;
    this._audit('SHADOW EVALUATION', `${p.name} · dry-run, no invocation`, p.serviceId);
    this._emit();
    return info(
      i18n.getMessage(
        'Shadow simulation completed. Checks only; no real execution and no execution counter consumed.'
      )
    );
  }

  // ---------------------------------------------------------------- approvals

  approval(id) {
    return this.data.approvals.find(a => a.id === id);
  }

  approve(id) {
    const a = this.approval(id);
    if (!a || a.status !== 'Pending') return null;
    if (a.type === 'Policy Change') {
      const change = this.data.pendingChanges.find(c => c.approvalId === a.id);
      const p = this.procedure(a.procedureId);
      if (change && p) {
        Object.assign(p, change.changes);
        p.version++;
        this.data.pendingChanges = this.data.pendingChanges.filter(c => c !== change);
      }
      a.status = 'Approved';
      this._audit('POLICY APPROVED', `${a.id} · changes applied to ${a.procedureId}`, a.serviceId);
      this._emit();
      return ok(i18n.getMessage('Policy {0} approved and versioned.', [a.id]));
    }
    a.status = 'Approved';
    this._audit('EXECUTION APPROVED', `${a.id} · revalidate before launch`, a.serviceId);
    const result = this.executeProcedure(a.procedureId, {
      mode: 'Human-Approved',
      approvalGranted: true,
      ciId: a.ciId,
      reason: `${a.id} approved`
    });
    if (result?.executed === false) {
      a.status = 'Blocked after approval';
      this._audit(
        'APPROVED BUT BLOCKED',
        `${a.id} failed execution-time validation`,
        a.serviceId
      );
      this._emit();
    }
    return result;
  }

  rejectApproval(id, reason) {
    const a = this.approval(id);
    if (!a) return null;
    a.status = 'Rejected';
    this._audit('APPROVAL REJECTED', `${id}: ${reason}`, a.serviceId);
    this._emit();
    return info(i18n.getMessage('{0} rejected.', [id]));
  }

  requestMoreInfo(id) {
    const a = this.approval(id);
    if (!a) return null;
    a.status = 'More information requested';
    this._audit('MORE INFORMATION REQUESTED', `${id} waiting for additional evidence`, a.serviceId);
    this._emit();
    return info(i18n.getMessage('More evidence requested for {0}', [id]));
  }

  // ----------------------------------------------------------- safety controls

  toggleKillSwitch() {
    const security = this.data.security;
    security.killSwitch = !security.killSwitch;
    this._audit(
      'EMERGENCY SWITCH',
      security.killSwitch
        ? 'Autonomous executions globally disabled'
        : 'Autonomous executions re-enabled',
      'BS01'
    );
    this._emit();
    return security.killSwitch
      ? blocked(i18n.getMessage('Emergency autonomous switch ACTIVATED'))
      : info(i18n.getMessage('Emergency autonomous switch RELEASED'));
  }

  /** Simulates the loss of a safety dependency: policyEngine, orchestrator, observability. */
  simulateFailure(key) {
    if (!(key in this.data.security)) return null;
    this.data.security[key] = false;
    this._audit('INTEGRATION FAILURE', `${key} unavailable · fail closed`, 'BS01');
    this._emit();
    return blocked(
      i18n.getMessage('{0} unavailable; remediation execution fails closed.', [key])
    );
  }

  restoreSecurity() {
    this.data.security = {
      policyEngine: true,
      observability: true,
      orchestrator: true,
      telemetryFresh: true,
      killSwitch: this.data.security.killSwitch
    };
    this._audit('SAFETY SYSTEM RECOVERED', 'Policy / observability / executor restored', 'BS01');
    this._emit();
    return ok(i18n.getMessage('Safety dependencies restored.'));
  }

  // --------------------------------------------------- AI automation advisor

  opportunity(id) {
    return this.data.opportunities.find(o => o.id === id);
  }

  createOpportunity() {
    const id = 'OP' + (310 + this.data.opportunities.length);
    const serviceId = this.filters.service === 'all' ? 'BS01' : this.filters.service;
    this.data.opportunities.unshift({
      id,
      name: 'Investigate repeated manual health checks',
      serviceId,
      frequency: 18,
      successRate: 89,
      confidence: 80,
      saved: 7,
      risk: 'Low',
      mode: 'Shadow',
      status: 'Proposed',
      rollout: 'Shadow Mode',
      rejectedReason: ''
    });
    this._audit(
      'AUTOMATION OPPORTUNITY CREATED',
      `${id} proposed based on recurring diagnostics`,
      serviceId
    );
    this._emit();
    return ok(i18n.getMessage('New automation opportunity {0} created.', [id]));
  }

  shadowOpportunity(id) {
    const o = this.opportunity(id);
    if (!o) return null;
    o.rollout = 'Shadow Mode';
    this._audit('SHADOW EVALUATION', `${o.name} · dry-run, no invocation`, o.serviceId);
    this._emit();
    return info(
      i18n.getMessage(
        'Shadow simulation completed. Checks only; no real execution and no execution counter consumed.'
      )
    );
  }

  /** Creates a Draft procedure from an opportunity and opens it in the Studio. */
  convertOpportunity(id) {
    const o = this.opportunity(id);
    if (!o) return null;
    o.status = 'Under Review';
    const p = {
      ...this.procedure('AUT008'),
      id: 'AUT' + (300 + this.data.procedures.length),
      name: o.name,
      serviceId: o.serviceId,
      mode: 'Human-Approved',
      status: 'Draft',
      version: 1,
      ciId: this.data.cis.find(c => c.serviceId === o.serviceId)?.id || 'CI001'
    };
    this.data.procedures.push(p);
    this._audit(
      'AUTOMATION DRAFT CREATED',
      `${p.id} from ${o.id} · cannot execute until approval`,
      o.serviceId
    );
    this.studioId = p.id;
    this.studioTab = 'definition';
    this._emit();
    return ok(i18n.getMessage('Created draft {0} from opportunity {1}', [p.id, o.id]));
  }

  rejectOpportunity(id, reason) {
    const o = this.opportunity(id);
    if (!o) return null;
    o.status = 'Rejected';
    o.rejectedReason = reason;
    this._audit('AUTOMATION RECOMMENDATION REJECTED', `${id}: ${reason}`, o.serviceId);
    this._emit();
    return info(i18n.getMessage('{0} rejected with feedback.', [id]));
  }

  // ------------------------------------------------------ monitoring advisor

  monitor(id) {
    return this.data.monitoring.find(m => m.id === id);
  }

  createMonitoring() {
    const serviceId = this.filters.service === 'all' ? 'BS01' : this.filters.service;
    const id = 'MON' + (420 + this.data.monitoring.length);
    this.data.monitoring.unshift({
      id,
      name: 'New error-rate warning suggestion',
      serviceId,
      metric: 'Error rate',
      threshold: 3,
      window: 5,
      severity: 'Warning',
      source: 'Monitoring Advisor',
      state: 'Proposed',
      expectedAlerts: 5
    });
    this._audit('MONITORING RECOMMENDATION', `${id} proposed`, serviceId);
    this._emit();
    return ok(i18n.getMessage('New monitoring proposal {0} created.', [id]));
  }

  _applyMonitorFields(m, fields = {}) {
    if (fields.metric) m.metric = fields.metric;
    if (Number.isFinite(fields.threshold)) m.threshold = fields.threshold;
    if (Number.isFinite(fields.window)) m.window = fields.window;
    if (fields.severity) m.severity = fields.severity;
  }

  simulateMonitoring(id, fields) {
    const m = this.monitor(id);
    if (!m) return null;
    this._applyMonitorFields(m, fields);
    m.state = 'Simulated';
    m.expectedAlerts = 6;
    this._audit(
      'MONITORING BACKTEST',
      `${id}: ${m.expectedAlerts} expected synthetic alerts, threshold ${m.threshold}`,
      m.serviceId
    );
    this._emit();
    return info(
      i18n.getMessage('{0} simulated: {1} historical alerts (synthetic).', [
        id,
        String(m.expectedAlerts)
      ])
    );
  }

  publishMonitoring(id, fields) {
    const m = this.monitor(id);
    if (!m) return null;
    this._applyMonitorFields(m, fields);
    m.state = 'Approved / demo published';
    this._audit(
      'MONITORING RULE APPROVED',
      `${id} · mock publication only, no external tool contacted`,
      m.serviceId
    );
    this._emit();
    return ok(
      i18n.getMessage(
        'Rule {0} marked approved in demo; external monitoring tool not modified.',
        [id]
      )
    );
  }

  rejectMonitoring(id) {
    const m = this.monitor(id);
    if (!m) return null;
    m.state = 'Rejected';
    this._audit('MONITORING REJECTED', `${id} rejected by operator`, m.serviceId);
    this._emit();
    return info(i18n.getMessage('{0} rejected.', [id]));
  }

  // ----------------------------------------------------- runbook assistant

  /** Rule-based assistant grounded in the synthetic records (no LLM). */
  ask(question) {
    const q = String(question || '').trim();
    if (!q) return;
    const d = this.data;
    const ql = q.toLowerCase();
    let answer = i18n.getMessage(
      'The demo has no supporting evidence for that exact question. Try asking about blocked procedures, recent restarts or payment health.'
    );
    if (/block|sospes|threshold|limit/.test(ql)) {
      answer = i18n.getMessage(
        'There are {0} suspended procedures and {1} recorded policy blocks. Open Governance for audit and policy state.',
        [
          String(d.procedures.filter(p => p.status === 'Suspended').length),
          String(d.audit.filter(a => a.action.includes('BLOCK')).length)
        ]
      );
    } else if (/restart|execute|esegu/.test(ql)) {
      const since = NOW.getTime() - 1440 * 60000;
      const restarts = d.executions.filter(
        e =>
          e.procedure.toLowerCase().includes('restart') &&
          new Date(e.start).getTime() >= since
      ).length;
      answer = i18n.getMessage(
        'There are {0} restart executions in the last 24 hours; inspect the Execution History for linked logs. This is observed synthetic execution data, not a root-cause conclusion.',
        [String(restarts)]
      );
    } else if (/payment|degrad|perch|why|cause/.test(ql)) {
      answer = i18n.getMessage(
        'Payment Gateway is currently {0}. Synthetic evidence includes memory trend, multiple connector restarts, and a temporal association with CHG003187. The deployment relationship is correlation, not established causation. See Root Cause & Impact.',
        [d.services[0].health]
      );
    } else if (/approv/.test(ql)) {
      answer = i18n.getMessage(
        'There are {0} pending approvals. Decisions never override execution-time guardrails.',
        [String(d.approvals.filter(a => a.status === 'Pending').length)]
      );
    }
    d.chat.push({who: 'user', text: q}, {who: 'assistant', text: answer});
    this._emit();
  }

  // ---------------------------------------------------------- shift handover

  openRisks() {
    return this.data.risks.filter(
      r => !['Resolved', 'Mitigated', 'Dismissed'].includes(r.status)
    );
  }

  /** Deterministic shift summary built from the current records. */
  summaryText() {
    const d = this.data;
    const open = this.openRisks();
    const priorities = open
      .slice(0, 2)
      .map(r => `${this.serviceName(r.serviceId)} (${r.type})`)
      .join('; ');
    return i18n.getMessage(
      'SHIFT HANDOVER · 18 NOV 2026 · 17:30 UTC\n\nOpen preventive risks: {0}. Highest priority: {1}.\nPending execution or configuration approvals: {2}.\nSuspended automations: {3}. Key safety finding: {4} recent policy blocks.\nRepeated restart pattern: Payment Gateway connector; propose technical Problem investigation.\nSuggested next actions: validate Payment Gateway memory trend, review all pending approvals, investigate connector recurrence, confirm telemetry freshness.\n\nAll values are synthetic; human review is required prior to sending.',
      [
        String(open.length),
        priorities,
        String(d.approvals.filter(a => a.status === 'Pending').length),
        String(d.procedures.filter(p => p.status === 'Suspended').length),
        String(d.audit.filter(a => a.action.includes('BLOCK')).length)
      ]
    );
  }

  generateSummary() {
    this.data.draftSummary = this.summaryText();
    this._audit(
      'HANDOVER DRAFT',
      'AI-style deterministic synthesis generated; awaiting operator review',
      'BS01'
    );
    this._emit();
    return info(i18n.getMessage('Shift summary regenerated from current demo records.'));
  }

  saveSummary(text) {
    this.data.draftSummary = text;
    this._audit('SHIFT SUMMARY SAVED', 'Draft saved for validation', 'BS01');
    this._emit();
    return ok(i18n.getMessage('Shift summary draft saved.'));
  }

  finalizeSummary(text) {
    this.data.draftSummary = text || this.summaryText();
    this._audit(
      'SHIFT HANDOVER FINALIZED',
      'Operator reviewed and finalized synthetic handover',
      'BS01'
    );
    this._emit();
    return ok(
      i18n.getMessage('Handover reviewed and finalized locally. No notification sent.')
    );
  }

  addNote(text) {
    this.data.notes.unshift({time: ago(0), text, by: 'Demo Operator'});
    this._audit('COLLABORATION NOTE', 'Shift note created', 'BS01');
    this._emit();
    return ok(i18n.getMessage('Operational note saved.'));
  }

  // --------------------------------------------------------------- readiness

  assessReadiness() {
    for (const s of this.data.services) {
      s.readiness = Math.round(s.scores.reduce((a, b) => a + b, 0) / 5);
    }
    this._audit(
      'READINESS RECOMPUTED',
      'Five dimensions equally weighted; operational score only',
      'BS01'
    );
    this._emit();
    return ok(i18n.getMessage('Readiness scores recomputed (5 × 20% weights).'));
  }

  createImprovement() {
    const id = 'IMP' + (1001 + this.data.activity.length);
    this.data.activity.unshift({
      id,
      serviceId: this.filters.service === 'all' ? 'BS01' : this.filters.service,
      status: 'Proposed',
      name: 'Improve telemetry and validate autonomous guardrails'
    });
    this._audit('IMPROVEMENT ACTION CREATED', `${id} · assigned to review`, 'BS01');
    this._emit();
    return ok(i18n.getMessage('{0} created as roadmap action.', [id]));
  }

  // --------------------------------------------------------------- scenarios

  /**
   * Runs one of the 16 scripted demo scenarios (UC01–UC16). Returns the toast
   * result plus `path`, the page where the scenario's effect is visible.
   */
  runScenario(id) {
    const d = this.data;
    this.dialog = null;
    let path = '/command';
    let result;
    switch (id) {
      case 'UC01':
        result = this.simulateMemoryDegradation();
        path = '/predict';
        break;
      case 'UC02':
        result = this.executeProcedure('AUT008', {
          mode: 'Autonomous',
          reason: 'UC02 predictive health-check'
        });
        path = '/execution';
        break;
      case 'UC03':
        result = this.executeProcedure('AUT001', {
          mode: 'Human-Approved',
          reason: 'UC03 explicit human authorization'
        });
        path = '/governance';
        break;
      case 'UC04':
        result = this.simulateFrequencyLimit();
        path = '/governance';
        break;
      case 'UC05':
        d.services[0].health = 'Degraded';
        d.problems.unshift({
          id: 'PRB-PROP-' + (d.problems.length + 1),
          serviceId: 'BS01',
          reason: 'Repeated connector restarts, transient improvement',
          status: 'Proposed'
        });
        this._audit('RECURRING WORKAROUND', '12 restart observations / 24h; propose Problem', 'BS01');
        result = info(i18n.getMessage('Repeated workaround identified; Problem proposal created'));
        path = '/execution';
        break;
      case 'UC06': {
        const o = d.opportunities[0];
        o.status = 'Under Review';
        o.rollout = 'Shadow Mode';
        this._audit('AUTOMATION DISCOVERY', `${o.id}: ${o.name}, evidence reviewed`, o.serviceId);
        result = info(i18n.getMessage('New automation proposal queued for review'));
        path = '/advisor';
        break;
      }
      case 'UC07':
        d.monitoring[0].state = 'Simulated';
        this._audit('MONITORING BACKTEST', 'MON401 · 1.8s for 5m; six historical alerts', 'BS01');
        result = info(i18n.getMessage('Monitoring threshold backtested on synthetic history'));
        path = '/monitoring';
        break;
      case 'UC08':
        d.services[0].health = 'Degraded';
        this._audit(
          'CHANGE CORRELATION',
          'Deployment CHG003187 preceded errors by 12 minutes; not proven causal',
          'BS01'
        );
        result = info(
          i18n.getMessage('Change/anomaly timeline highlighted with competing hypotheses')
        );
        path = '/rootcause';
        break;
      case 'UC09':
        this._audit(
          'BLAST RADIUS SIMULATION',
          'Payment restart may affect shared integration and Digital Banking; predicted only',
          'BS01'
        );
        result = info(i18n.getMessage('Dependency-based blast radius preview generated'));
        path = '/rootcause';
        break;
      case 'UC10':
        result = this.simulateCircuitBreaker();
        path = '/governance';
        break;
      case 'UC11':
        d.opportunities[0].rollout = 'Shadow Mode';
        this._audit(
          'SHADOW MODE',
          'Clear Application Cache: dry-run policy evaluated, no actual action',
          'BS01'
        );
        result = info(
          i18n.getMessage('Shadow execution recorded; no real or synthetic system change')
        );
        path = '/advisor';
        break;
      case 'UC12':
        d.security.telemetryFresh = false;
        this._audit(
          'OBSERVABILITY GAP',
          'Payment telemetry stale; autonomous launch must fail-safe',
          'BS01'
        );
        result = blocked(
          i18n.getMessage('Blind spot simulated; unsafe actions now fail closed')
        );
        path = '/monitoring';
        break;
      case 'UC13':
        d.draftSummary = this.summaryText();
        this._audit('SHIFT SUMMARY CREATED', 'Editable summary generated for human review', 'BS01');
        result = info(i18n.getMessage('Editable shift handover summary generated'));
        path = '/handover';
        break;
      case 'UC14':
        d.activeLocks.CI001 = 'AUT001';
        this.executeProcedure('AUT008', {
          mode: 'Autonomous',
          ciId: 'CI001',
          reason: 'UC14 competing action'
        });
        delete d.activeLocks.CI001;
        this._audit(
          'CONFLICT CHECK',
          'A second action on CI001 was blocked by active reservation',
          'BS01'
        );
        result = blocked(
          i18n.getMessage('Competing remediation blocked by target CI lock')
        );
        path = '/governance';
        break;
      case 'UC15': {
        const o = d.opportunities[1];
        o.status = 'Rejected';
        o.rejectedReason =
          'False positive: operator found recurring events are scheduled load tests';
        this._audit(
          'FALSE POSITIVE FEEDBACK',
          'OP302 rejected with reason; suppress repeat without new evidence',
          'BS02'
        );
        result = info(i18n.getMessage('False-positive rejection and reason saved'));
        path = '/advisor';
        break;
      }
      case 'UC16':
        d.services[0].readiness = Math.min(100, d.services[0].readiness + 2);
        this._audit(
          'READINESS ASSESSMENT',
          'Payment Gateway: five dimensions recalculated; improvement plan retained',
          'BS01'
        );
        result = info(
          i18n.getMessage('Readiness re-evaluated across five explainable dimensions')
        );
        path = '/readiness';
        break;
      default:
        return null;
    }
    d.scenarios[id] = true;
    this._emit();
    return {...result, path};
  }
}

/** Single store shared by every page of the app. */
export const consoleStore = new ConsoleStore();
