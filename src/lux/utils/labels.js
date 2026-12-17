import {i18n} from '@servicenow/aiux/aiux-services';

/**
 * Display labels for the demo's enum values. The records keep English keys
 * (they drive the simulation logic); only the label is translated. Getter
 * functions keep each `i18n.getMessage()` argument a literal.
 */
const LABELS = {
  // Service health
  Healthy: () => i18n.getMessage('Healthy'),
  Degraded: () => i18n.getMessage('Degraded'),
  'At Risk': () => i18n.getMessage('At Risk'),
  Critical: () => i18n.getMessage('Critical'),
  Unknown: () => i18n.getMessage('Unknown'),
  // Criticality / impact / risk
  High: () => i18n.getMessage('High'),
  Medium: () => i18n.getMessage('Medium'),
  Low: () => i18n.getMessage('Low'),
  // Warning and risk workflow
  Detected: () => i18n.getMessage('Detected'),
  'Under Analysis': () => i18n.getMessage('Under Analysis'),
  'Action Planned': () => i18n.getMessage('Action Planned'),
  Mitigated: () => i18n.getMessage('Mitigated'),
  Resolved: () => i18n.getMessage('Resolved'),
  Dismissed: () => i18n.getMessage('Dismissed'),
  Escalated: () => i18n.getMessage('Escalated'),
  // Procedures
  Active: () => i18n.getMessage('Active'),
  Suspended: () => i18n.getMessage('Suspended'),
  Draft: () => i18n.getMessage('Draft'),
  Autonomous: () => i18n.getMessage('Autonomous'),
  'Human-Approved': () => i18n.getMessage('Human-Approved'),
  Manual: () => i18n.getMessage('Manual'),
  // Lifecycle, approvals, executions, safety controls
  Review: () => i18n.getMessage('Review'),
  Approved: () => i18n.getMessage('Approved'),
  Pending: () => i18n.getMessage('Pending'),
  Rejected: () => i18n.getMessage('Rejected'),
  'Blocked after approval': () => i18n.getMessage('Blocked after approval'),
  'More information requested': () => i18n.getMessage('More information requested'),
  Success: () => i18n.getMessage('Success'),
  Failed: () => i18n.getMessage('Failed'),
  Unavailable: () => i18n.getMessage('Unavailable'),
  Inactive: () => i18n.getMessage('Inactive'),
  Blocked: () => i18n.getMessage('Blocked'),
  Proposed: () => i18n.getMessage('Proposed'),
  'Under Review': () => i18n.getMessage('Under Review'),
  Simulated: () => i18n.getMessage('Simulated'),
  'Approved / demo published': () => i18n.getMessage('Approved / demo published'),
  // Environments, domains
  Production: () => i18n.getMessage('Production'),
  Staging: () => i18n.getMessage('Staging'),
  Infrastructure: () => i18n.getMessage('Infrastructure'),
  Application: () => i18n.getMessage('Application'),
  Database: () => i18n.getMessage('Database')
};

/** Translated label for an enum value; unknown values are shown as-is. */
export function label(value) {
  return LABELS[value]?.() ?? value ?? '';
}

/** Badge tone for a status, following the mockup's `stateStatus()` rules. */
export function statusTone(value) {
  const x = String(value || 'Unknown').toLowerCase();
  if (/critical|blocked|suspend|reject|fail|harmful|escalat|unavailable/.test(x)) return 'error';
  if (/risk|degrad|pending|warning|temporary|high/.test(x)) return 'warning';
  if (/shadow|review|planned|detect|analy/.test(x)) return 'info';
  if (/active|healthy|success|approv|resolv|effect|mitigat/.test(x)) return 'success';
  return 'neutral';
}
