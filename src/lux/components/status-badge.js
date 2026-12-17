import {html, css} from 'lit';
import {customElement, property} from 'lit/decorators.js';
import {classMap} from 'lit/directives/class-map.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {label, statusTone} from '../utils/labels.js';

/** Soft badge whose color follows the status value (healthy, at risk, …). */
@customElement('x-dei-lux-hello-lux-hello-status-badge')
export default class StatusBadge extends AIUXElement {
  @property({type: String, description: i18n.getMessage('Status value to show')})
  value = '';

  static styles = css`
    :host {
      display: inline-flex;
    }
  `;

  render() {
    const tone = statusTone(this.value);
    return html`<span
      class=${classMap({
        'aiux-badge': true,
        'aiux-badge-sm': true,
        'aiux-badge-soft': true,
        'whitespace-nowrap': true,
        'aiux-badge-error': tone === 'error',
        'aiux-badge-warning': tone === 'warning',
        'aiux-badge-info': tone === 'info',
        'aiux-badge-success': tone === 'success',
        'aiux-badge-neutral': tone === 'neutral'
      })}
      >${label(this.value)}</span
    >`;
  }
}
