import {html} from 'lit';
import {ifDefined} from 'lit/directives/if-defined.js';
import {classMap} from 'lit/directives/class-map.js';
import {i18n} from '@servicenow/aiux/aiux-services';
import {navigate} from '@servicenow/aiux/aiux-client';
import {consoleStore} from '../data/store.js';
import {notify} from './format.js';

/** Console routes built in this release; other destinations are announced. */
const AVAILABLE_ROUTES = [
  '/command',
  '/predict',
  '/risks',
  '/execution',
  '/studio',
  '/governance',
  '/advisor',
  '/monitoring',
  '/rootcause',
  '/runbooks',
  '/handover',
  '/readiness',
  '/scenarios'
];

/**
 * Button for a store action that the demo role may not be allowed to run.
 * `permission` is the action key checked by the demo role model; when the
 * current role lacks it, the button is disabled and says why.
 */
export function actionButton({
  text,
  permission = '',
  onClick,
  variant = 'outline',
  size = 'sm',
  slot = undefined,
  disabled = false
}) {
  const allowed = !permission || consoleStore.can(permission);
  return html`<button
    type="button"
    slot=${ifDefined(slot)}
    class=${classMap({
      'aiux-btn': true,
      'aiux-btn-sm': size === 'sm',
      'aiux-btn-xs': size === 'xs',
      'aiux-btn-primary': variant === 'primary',
      'aiux-btn-outline': variant === 'outline',
      'aiux-btn-ghost': variant === 'ghost',
      'aiux-btn-error': variant === 'danger',
      'aiux-btn-soft': variant === 'danger'
    })}
    ?disabled=${!allowed || disabled}
    title=${allowed ? '' : i18n.getMessage('Insufficient demo role permissions')}
    @click=${onClick}
  >
    ${text}
  </button>`;
}

/** Navigates within the app, or explains that the page comes in a later phase. */
export function goTo(path) {
  if (AVAILABLE_ROUTES.includes(path)) {
    navigate(path);
    return;
  }
  notify({
    message: i18n.getMessage(
      'This page is part of a later phase of the mockup and is not available yet.'
    ),
    tone: 'info'
  });
}
