/**
 * Read-side helpers: global-filter matching and the derived figures the pages
 * show. Ported from the mockup's `filtered()` family.
 */
import {NOW} from './seed.js';

const RANGE_MINUTES = {'1h': 60, '24h': 1440, '7d': 10080, '30d': 43200};

export function withinRange(store, iso) {
  if (!iso) return true;
  const minutes = RANGE_MINUTES[store.filters.range] || 1440;
  return new Date(iso).getTime() >= NOW.getTime() - minutes * 60000;
}

function ciDomain(ciRecord) {
  if (ciRecord.class === 'Database') return 'Database';
  if (ciRecord.class === 'Middleware') return 'Application';
  return 'Infrastructure';
}

/** Applies every global filter to a record list (services, warnings, …). */
export function filtered(store, records) {
  const f = store.filters;
  const serviceOf = x => store.service(x.serviceId || x.id);
  return records.filter(x => {
    const ciRecord = x.ciId ? store.ci(x.ciId) : null;
    if (f.service !== 'all' && (x.serviceId || x.id) !== f.service) return false;
    if (f.app !== 'all') {
      const app = store.data.appServices.find(a => a.id === f.app);
      if (app) {
        if (x.appId) {
          if (x.appId !== f.app) return false;
        } else if (ciRecord) {
          if (ciRecord.appId !== f.app) return false;
        } else if ((x.serviceId || x.id) !== app.serviceId) return false;
      }
    }
    if (f.group !== 'all' && (x.group || serviceOf(x)?.group) !== f.group) return false;
    if (f.domain !== 'all' && ciRecord && ciDomain(ciRecord) !== f.domain) return false;
    if (f.autostatus !== 'all') {
      const p = x.id?.startsWith('AUT')
        ? x
        : x.procedureId
          ? store.procedure(x.procedureId)
          : null;
      if (p && p.status !== f.autostatus) return false;
    }
    if (x.impact && f.severity !== 'all' && x.impact !== f.severity) return false;
    if (x.timestamp && !withinRange(store, x.timestamp)) return false;
    if (f.env !== 'all') {
      const env = x.environment || ciRecord?.environment || serviceOf(x)?.environment;
      if (env !== f.env) return false;
    }
    if (f.location !== 'all') {
      const location = x.location || ciRecord?.location || serviceOf(x)?.location;
      if (location !== f.location) return false;
    }
    return true;
  });
}

const percent = (part, total) => Math.round((part / Math.max(total, 1)) * 100);

/** The twelve Command Center KPIs, computed from the filtered records. */
export function commandKpis(store) {
  const services = filtered(store, store.data.services);
  const warnings = filtered(store, store.data.warnings);
  const procedures = filtered(store, store.data.procedures);
  const risks = filtered(store, store.data.risks);
  const executions = filtered(store, store.data.executions).filter(e =>
    withinRange(store, e.start)
  );
  const pending = store.data.approvals.filter(
    a =>
      a.status === 'Pending' &&
      (store.filters.service === 'all' || a.serviceId === store.filters.service)
  );
  const policyBlocks = store.data.audit.filter(a => a.action.includes('BLOCK')).length;
  const readiness = Math.round(
    services.reduce((sum, s) => sum + s.readiness, 0) / Math.max(services.length, 1)
  );
  return {
    healthPct: percent(
      services.filter(s => s.health === 'Healthy').length,
      services.length
    ),
    critical: services.filter(s => s.health === 'Critical').length,
    warnings: warnings.filter(w => w.status === 'Detected').length,
    openRisks: risks.filter(r => !['Resolved', 'Mitigated'].includes(r.status)).length,
    approvals: pending.length,
    autonomous: executions.filter(e => e.mode === 'Autonomous').length,
    blocked: procedures.filter(p => p.status === 'Suspended').length + policyBlocks,
    repeated: 2,
    atRisk: services.filter(s => ['At Risk', 'Critical', 'Degraded'].includes(s.health))
      .length,
    successPct: percent(
      executions.filter(e => e.status === 'Success').length,
      executions.length
    ),
    allRisks: risks.length,
    readiness,
    policyBlocks,
    proceduresNeedingReview: procedures.filter(p => p.status !== 'Active').length,
    suspended: procedures.filter(p => p.status === 'Suspended')
  };
}

/** Risk Center summary figures. */
export function riskStats(risks) {
  return {
    open: risks.filter(r => !['Resolved', 'Mitigated'].includes(r.status)).length,
    highProbability: risks.filter(r => r.probability >= 75).length,
    unassigned: risks.filter(r => r.owner === 'Unassigned').length,
    closed: risks.filter(r => ['Resolved', 'Mitigated'].includes(r.status)).length
  };
}
