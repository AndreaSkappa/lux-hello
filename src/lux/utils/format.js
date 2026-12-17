import {isServer} from 'lit';
import {triggerTransientToast} from '@servicenow/aiux-components-toast';

/** The user's locale: the document language in the browser, `en` on the server. */
export function resolveLocale() {
  if (isServer) return 'en';
  const tag = (document.documentElement.lang || 'en').replace('_', '-');
  try {
    return Intl.getCanonicalLocales(tag)[0] || 'en';
  } catch {
    return 'en';
  }
}

/** Short date and time in UTC, the demo's reference time zone. */
export function formatDateTime(iso) {
  if (!iso) return '—';
  return new Intl.DateTimeFormat(resolveLocale(), {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'UTC'
  }).format(new Date(iso));
}

export function formatNumber(value) {
  return new Intl.NumberFormat(resolveLocale()).format(value || 0);
}

/** Percentage with at most one decimal: `formatPercent(1.8)` → "1.8%" in English. */
export function formatPercent(value) {
  return new Intl.NumberFormat(resolveLocale(), {
    style: 'percent',
    maximumFractionDigits: 1
  }).format((value || 0) / 100);
}

/** Shows the result of a store action, if any, as a transient toast. */
export function notify(result) {
  if (!result?.message) return;
  triggerTransientToast(result.message, result.tone || 'success');
}
