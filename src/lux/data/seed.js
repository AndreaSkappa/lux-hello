/**
 * Synthetic demo data for the Autonomous IT Operations Console.
 *
 * Ported from mockup/Autonomous_IT_Operations_Console_Interactive.html
 * (`makeInitial()`). The generator is seeded, so the server render and the
 * browser render produce the same records, and every number matches the
 * original mockup. Nothing here touches a ServiceNow table.
 */

/** Fixed "now" of the demo: every relative timestamp is computed from it. */
export const NOW = new Date('2026-11-18T17:30:00Z');

export const SERVICE_NAMES = [
  'Payment Gateway',
  'Digital Banking',
  'Order Management',
  'Customer Portal',
  'Identity & Access',
  'Logistics Platform',
  'Data Analytics',
  'ERP Core'
];

export const SUPPORT_GROUPS = [
  'Platform Operations',
  'Application Operations',
  'Database Operations',
  'Infrastructure Operations'
];

export const LOCATIONS = ['EMEA', 'North America', 'APAC'];

const PROC_NAMES = [
  'Clear Application Cache',
  'Restart Integration Connector',
  'Restart Windows Service',
  'Restart Linux Daemon',
  'Restart Application Pool',
  'Restart Middleware',
  'Cleanup Temporary Files',
  'Execute Health Check',
  'Restart Payment Adapter',
  'Reset Connection Pool',
  'Restart Batch Worker',
  'Trigger External Automation',
  'Execute Diagnostic Script',
  'Refresh Identity Token',
  'Execute Batch Recovery'
];

const APP_NAMES = [
  'Payment API',
  'Payment Clearing',
  'Card Authorization',
  'Mobile Banking API',
  'Core Accounts',
  'Digital Onboarding',
  'Order API',
  'Fulfilment Engine',
  'Customer Web',
  'Customer Data API',
  'IAM Federation',
  'SSO Gateway',
  'Warehouse API',
  'Shipment Tracking',
  'Analytics Pipeline',
  'BI Reporting',
  'ERP Finance',
  'ERP Procurement',
  'Integration Bus',
  'Shared Database'
];

/** Lehmer generator, identical to the mockup so the data set is the same. */
export function createRng(initialSeed = 171) {
  let seed = initialSeed;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  return {
    rand,
    choice: list => list[Math.floor(rand() * list.length)],
    nt: n => Math.floor(rand() * n)
  };
}

/** ISO timestamp `minutes` before the demo's fixed now (negative = future). */
export const ago = minutes =>
  new Date(NOW.getTime() - minutes * 60000).toISOString();

const pad = (n, size) => String(n).padStart(size, '0');

/**
 * Builds the full initial data set. `rng` is returned too: the simulation
 * keeps drawing from the same sequence, as the mockup does.
 */
export function makeInitialData() {
  const rng = createRng(171);
  const {rand, choice, nt} = rng;

  const health = [
    'At Risk',
    'Degraded',
    'Healthy',
    'Healthy',
    'Critical',
    'Healthy',
    'Unknown',
    'Degraded'
  ];
  const services = SERVICE_NAMES.map((name, i) => ({
    id: 'BS' + pad(i + 1, 2),
    name,
    health: health[i],
    criticality: i < 3 ? 'Critical' : i < 6 ? 'High' : 'Medium',
    location: choice(LOCATIONS),
    group: SUPPORT_GROUPS[i % 4],
    environment: 'Production',
    readiness: [67, 81, 74, 56, 45, 63, 32, 71][i],
    scores: [68, 81, 76, 57, 46, 66, 30, 73].map((x, j) =>
      Math.max(20, Math.min(97, x + (((i + j) % 3) - 1) * 8))
    )
  }));

  const appServiceIndex = [0, 0, 0, 1, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 0, 7];
  const appServices = APP_NAMES.map((name, i) => ({
    id: 'AS' + pad(i + 1, 2),
    name,
    serviceId: services[appServiceIndex[i]].id
  }));

  const cis = Array.from({length: 50}, (_, i) => ({
    id: 'CI' + pad(i + 1, 3),
    name:
      ['pay-app-01', 'pay-integration-02', 'pay-db-01', 'bank-app-01'][i] ||
      `ci-${['app', 'db', 'linux', 'windows', 'k8s'][i % 5]}-${pad(i + 1, 2)}`,
    serviceId: appServices[i % 20].serviceId,
    appId: appServices[i % 20].id,
    environment: i % 8 === 7 ? 'Staging' : 'Production',
    class: [
      'Linux Server',
      'Windows Server',
      'Database',
      'Container Cluster',
      'Middleware'
    ][i % 5],
    location: ['EMEA', 'EMEA', 'North America', 'APAC'][i % 4]
  }));
  cis[0].serviceId = services[0].id;
  cis[1].serviceId = services[0].id;
  cis[2].serviceId = services[0].id;
  cis[10].name = 'iam-gw-01';

  const ciForService = (serviceId, i = 0) => {
    const available = cis.filter(x => x.serviceId === serviceId);
    return available[i % available.length] || cis[0];
  };

  const procedures = PROC_NAMES.map((name, i) => ({
    id: 'AUT' + pad(i + 1, 3),
    name,
    serviceId: services[i % 8].id,
    ciId: ciForService(services[i % 8].id, Math.floor(i / 8)).id,
    mode: i % 3 === 0 ? 'Human-Approved' : 'Autonomous',
    status: [2, 6, 9, 12, 14].includes(i) ? 'Suspended' : 'Active',
    risk: i % 4 === 0 ? 'High' : i % 3 === 0 ? 'Medium' : 'Low',
    maxHour: i === 1 ? 3 : 5,
    maxDay: 12,
    minInterval: 10,
    maxFailures: 3,
    timeout: 90,
    window: '24/7',
    version: 2,
    owner: 'Platform Operations',
    trigger: 'Alert / metric condition',
    maxConcurrency: 1,
    changeApproval: true,
    successRate: 78 + nt(20),
    scope: 'Production'
  }));
  procedures[1].ciId = cis[1].id;
  procedures[1].serviceId = 'BS01';
  procedures[1].maxHour = 3;

  const executions = Array.from({length: 165}, (_, i) => {
    const p = procedures[(i * 7 + nt(3)) % procedures.length];
    const ci = cis.find(c => c.id === p.ciId) || cis[i % 50];
    const mode = i % 5 === 0 ? 'Manual' : p.mode;
    return {
      id: 'EX' + String(10001 + i),
      procedureId: p.id,
      procedure: p.name,
      ciId: ci.id,
      serviceId: p.serviceId,
      mode,
      trigger:
        mode === 'Manual'
          ? 'Operator'
          : choice(['Metric anomaly', 'Alert correlation', 'Predicted warning']),
      initiator: mode === 'Manual' ? 'L1 Operator' : 'Policy Engine',
      start: ago(i * 19 + nt(11) + 80),
      duration: 14 + nt(89),
      status: i % 16 === 0 ? 'Failed' : 'Success',
      outcome:
        i % 16 === 0
          ? 'No improvement'
          : i % 11 === 0
            ? 'Temporary workaround'
            : 'Effective',
      log: [
        'Pre-check: passed',
        'Policy check: passed',
        'Atomic slot acquired',
        'Execution: simulated',
        'Post-check: evaluated',
        'Audit persisted'
      ]
    };
  });
  // Three successful starts of the same procedure and CI in the last hour.
  for (let i = 0; i < 3; i++) {
    executions[i] = {
      ...executions[i],
      id: 'EX-LIMIT-' + (i + 1),
      procedureId: 'AUT002',
      procedure: procedures[1].name,
      ciId: 'CI002',
      serviceId: 'BS01',
      mode: i === 0 ? 'Manual' : 'Autonomous',
      start: ago(5 + i * 11),
      status: 'Success',
      outcome: 'Temporary workaround',
      duration: 32 + i * 4
    };
  }

  const warningTypes = [
    'Memory saturation trend',
    'Response-time anomaly',
    'Storage growth',
    'Error-rate increase',
    'Event-volume spike',
    'Queue backlog'
  ];
  const warnings = Array.from({length: 50}, (_, i) => {
    const s = services[i % 8];
    const ci = ciForService(s.id, Math.floor(i / 8));
    return {
      id: 'WN' + String(1001 + i),
      serviceId: s.id,
      ciId: ci.id,
      timestamp: ago(22 + i * 38),
      type: warningTypes[i % 6],
      impact: i % 7 === 0 ? 'Critical' : 'High',
      confidence: Math.round(68 + rand() * 28),
      hours: 1 + nt(12),
      trend: Math.round(9 + rand() * 25),
      status: i % 8 === 2 ? 'Under Analysis' : 'Detected',
      source: i % 4 === 0 ? 'Metric Intelligence' : 'External observability',
      evidence: 'Observed synthetic metric deviations over the past 4 hours',
      recommended: i % 6 === 0 ? 'Clear Application Cache' : 'Investigate anomaly',
      hasForecast: true,
      confidenceReason: 'Stable metric coverage, 14-day baseline'
    };
  });
  warnings[0] = {
    ...warnings[0],
    serviceId: 'BS01',
    ciId: 'CI001',
    type: 'Memory saturation predicted',
    impact: 'High',
    confidence: 91,
    hours: 6,
    status: 'Detected',
    source: 'Metric Intelligence',
    recommended: 'Clear Application Cache'
  };

  const risks = Array.from({length: 5}, (_, i) => ({
    id: 'PR' + String(2101 + i),
    warningId: warnings[i].id,
    serviceId: services[i % 8].id,
    ciId: warnings[i].ciId,
    type: warnings[i].type,
    probability: [87, 76, 69, 82, 63][i],
    impact: i === 0 ? 'Critical' : 'High',
    hours: i + 2,
    status: i % 3 === 0 ? 'Detected' : 'Under Analysis',
    assigned: 'SRE / NOC',
    owner: i === 0 ? 'Unassigned' : 'Operations',
    deadline: ago(-90 - i * 120),
    outcome: 'Pending',
    evidence: warnings[i].evidence
  }));

  const opportunityNames = [
    'Automate daily cache cleanup',
    'Automate connector recovery',
    'Pre-check payment queues',
    'Scheduled token validation',
    'Restart stuck worker',
    'Automate disk cleanup',
    'Detect batch delays',
    'Perform SSO health check',
    'Automated diagnostics',
    'Check storage saturation'
  ];
  const opportunities = opportunityNames.map((name, i) => ({
    id: 'OP' + (301 + i),
    name,
    serviceId: services[i % 8].id,
    frequency: 11 + nt(54),
    successRate: 80 + nt(19),
    confidence: 71 + nt(24),
    saved: 4 + nt(15),
    risk: i % 4 === 0 ? 'Medium' : 'Low',
    mode: i % 3 === 0 ? 'Human-Approved' : 'Shadow',
    status: 'Proposed',
    rollout: 'Shadow Mode',
    rejectedReason: ''
  }));

  const monitoringNames = [
    'Payment latency warning',
    'IAM login error rate',
    'Integration queue depth',
    'DB free storage',
    'API 5xx error burst',
    'Batch duration',
    'Cache hit ratio',
    'Network saturation',
    'Application memory',
    'Missing CI health check'
  ];
  const monitoring = monitoringNames.map((name, i) => ({
    id: 'MON' + (401 + i),
    name,
    serviceId: services[i % 8].id,
    metric: [
      'Response time',
      'Error rate',
      'Queue length',
      'Free storage',
      'HTTP 5xx',
      'Duration',
      'Cache hit ratio',
      'Network',
      'Memory',
      'Health check'
    ][i],
    threshold: [1.8, 3, 100, 20, 5, 12, 65, 90, 85, 0][i],
    window: 5,
    severity: 'Warning',
    source: 'Observability connector',
    state: 'Proposed',
    expectedAlerts: 3 + nt(14)
  }));

  const approvals = [
    {
      id: 'APR101',
      type: 'Execution',
      procedureId: 'AUT001',
      ciId: 'CI001',
      serviceId: 'BS01',
      status: 'Pending',
      reason: 'Pre-incident memory degradation',
      risk: 'Medium',
      requested: ago(12),
      version: 2
    },
    {
      id: 'APR102',
      type: 'Policy Change',
      procedureId: 'AUT004',
      ciId: 'CI004',
      serviceId: 'BS01',
      status: 'Pending',
      reason: 'Raise max executions per hour',
      risk: 'High',
      requested: ago(39),
      version: 1
    },
    {
      id: 'APR103',
      type: 'Execution',
      procedureId: 'AUT005',
      ciId: 'CI005',
      serviceId: 'BS02',
      status: 'Pending',
      reason: 'Recovery after anomaly',
      risk: 'High',
      requested: ago(63),
      version: 2
    }
  ];

  const alerts = Array.from({length: 220}, (_, i) => ({
    id: 'AL' + (31001 + i),
    serviceId: services[i % 8].id,
    ciId: ciForService(services[i % 8].id, Math.floor(i / 8)).id,
    kind: [
      'Application latency',
      'Resource warning',
      'Connection timeout',
      'Metric anomaly'
    ][i % 4],
    time: ago(i * 13),
    severity: i % 11 === 0 ? 'Critical' : 'Warning'
  }));

  // Executions per time bucket for the Execution trend chart.
  const executionTrend = Array.from(
    {length: 16},
    (_, i) => 8 + Math.round((i % 4) * 3 + rand() * 4)
  );

  return {
    rng,
    data: {
      executionTrend,
      services,
      appServices,
      cis,
      procedures,
      executions,
      warnings,
      risks,
      opportunities,
      monitoring,
      approvals,
      alerts,
      audit: [],
      problems: [],
      activity: [],
      notes: [],
      chat: [],
      scenarios: {},
      draftSummary: '',
      incidents: [],
      pendingChanges: [],
      activeLocks: {},
      security: {
        policyEngine: true,
        observability: true,
        orchestrator: true,
        telemetryFresh: true,
        killSwitch: false
      }
    }
  };
}
