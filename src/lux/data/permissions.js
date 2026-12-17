/**
 * Demo role model, ported from the mockup's `permitted()`.
 * Only the roles listed for an action may perform it; actions not listed are
 * open to every role. These are demo roles, not ServiceNow roles: platform
 * ACLs are unaffected.
 */
export const DEMO_ROLES = ['Admin', 'Operator', 'Approver', 'Owner', 'Viewer'];

const OPERATE = ['Admin', 'Operator', 'Owner'];
const APPROVE = ['Admin', 'Approver'];

const RESTRICTED = {
  approve: APPROVE,
  rejectApproval: APPROVE,
  moreInfo: APPROVE,
  savePolicy: ['Admin', 'Owner'],
  suspend: ['Admin', 'Owner'],
  reactivate: ['Admin', 'Owner'],
  killSwitch: ['Admin'],
  failure: ['Admin'],
  restoreSecurity: ['Admin'],
  request: OPERATE,
  manualRequest: OPERATE,
  ownRisk: OPERATE,
  advanceRisk: OPERATE,
  createRisk: OPERATE,
  dismissRisk: OPERATE,
  incident: OPERATE,
  problem: OPERATE,
  prioritize: OPERATE,
  scenario: OPERATE,
  convertOpportunity: ['Admin', 'Owner'],
  createOpportunity: ['Admin', 'Owner'],
  rejectOpportunity: ['Admin', 'Owner'],
  publishMonitoring: ['Admin', 'Owner'],
  rejectMonitoring: ['Admin', 'Owner'],
  createMonitoring: ['Admin', 'Owner'],
  createImprovement: ['Admin', 'Owner']
};

export function isPermitted(action, role) {
  const allowed = RESTRICTED[action];
  return !allowed || allowed.includes(role);
}
