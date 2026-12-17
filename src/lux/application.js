import {navLayoutContext} from '@servicenow/aiux/aiux-components-nav';
import {i18n} from '@servicenow/aiux/aiux-services';
import {AppTheme} from './theme.js';

/**
 * Sidebar of the Autonomous IT Operations Console. Groups follow the mockup
 * (Overview, Intelligence, Execution, Control); dividers separate them. Only the pages built
 * in this release are listed: the remaining mockup pages are added here as
 * they are implemented.
 */
function navItems() {
  return [
    {
      icon: 'dashboard-dial',
      title: i18n.getMessage('Command Center'),
      action: {type: 'navigate', path: '/command'}
    },
    {divider: true},
    {
      icon: 'chart-line',
      title: i18n.getMessage('Predictive Health'),
      action: {type: 'navigate', path: '/predict'}
    },
    {
      icon: 'triangle-exclamation',
      title: i18n.getMessage('Pre-Incident Risk Center'),
      action: {type: 'navigate', path: '/risks'}
    },
    {divider: true},
    {
      icon: 'rotate-clockwise',
      title: i18n.getMessage('Execution & Monitoring'),
      action: {type: 'navigate', path: '/execution'}
    },
    {
      icon: 'gear',
      title: i18n.getMessage('Automation Policy Studio'),
      action: {type: 'navigate', path: '/studio'}
    },
    {divider: true},
    {
      icon: 'shield-check',
      title: i18n.getMessage('Governance & Safety'),
      action: {type: 'navigate', path: '/governance'}
    }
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
