import {navLayoutContext} from '@servicenow/aiux/aiux-components-nav';
import {i18n} from '@servicenow/aiux/aiux-services';
import {AppTheme} from './theme.js';

/**
 * Sidebar of the Autonomous IT Operations Console. Groups follow the mockup
 * (Overview, Intelligence, Execution, Optimization, Control, Operations,
 * Demo tools); dividers separate them.
 */
function navItems() {
  const item = (icon, title, path) => ({icon, title, action: {type: 'navigate', path}});
  return [
    // Overview
    item('dashboard-dial', i18n.getMessage('Command Center'), '/command'),
    {divider: true},
    // Intelligence
    item('chart-line', i18n.getMessage('Predictive Health'), '/predict'),
    item('triangle-exclamation', i18n.getMessage('Pre-Incident Risk Center'), '/risks'),
    item('target', i18n.getMessage('Root Cause & Impact'), '/rootcause'),
    {divider: true},
    // Execution
    item('rotate-clockwise', i18n.getMessage('Execution & Monitoring'), '/execution'),
    item('gear', i18n.getMessage('Automation Policy Studio'), '/studio'),
    {divider: true},
    // Optimization
    item('lightbulb', i18n.getMessage('AI Automation Advisor'), '/advisor'),
    item('eye', i18n.getMessage('Monitoring Advisor'), '/monitoring'),
    item('checklist', i18n.getMessage('Readiness & Roadmap'), '/readiness'),
    {divider: true},
    // Control
    item('shield-check', i18n.getMessage('Governance & Safety'), '/governance'),
    {divider: true},
    // Operations
    item('playbook', i18n.getMessage('Intelligent Runbooks'), '/runbooks'),
    item('clipboard-check', i18n.getMessage('Shift Handover'), '/handover'),
    {divider: true},
    // Demo tools
    item('play', i18n.getMessage('Demo Scenarios'), '/scenarios')
  ];
}

export default {
  appTheme: AppTheme,
  applicationLayout: 'aiux-nav-layout',

  setup(ctx) {
    const activeRoute = ctx.app?.routes?.find(r => r.active);
    const items = navItems().map(item =>
      item.action?.path && item.action.path === activeRoute?.route
        ? {...item, active: true}
        : item
    );

    const current = navLayoutContext.get();
    navLayoutContext.set({
      ...current,
      appTitle: i18n.getMessage('Autonomous IT Operations'),
      features: {
        unifiedExperience: true
      },
      items,
      defaultLogoFull: 'servicenow',
      defaultLogoIcon: 'servicenow'
    });
  },

  teardown() {}
};
