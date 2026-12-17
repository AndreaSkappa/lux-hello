import {html, svg, css} from 'lit';
import {customElement, property} from 'lit/decorators.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';

const DEFAULT_SERIES = [
  46, 48, 45, 51, 54, 53, 56, 57, 62, 63, 64, 67, 70, 75, 77, 79, 83, 85, 87, 91
];
const W = 700;
const H = 225;
const LEFT = 39;
const TOP = 11;
const BOTTOM = 28;
const RIGHT = 11;
const X_TICKS = ['09:00', '11:00', '13:00', '15:00', '17:00', '+2h'];

/**
 * Observed metric vs dynamic baseline, warning/critical thresholds and an
 * illustrative forecast with its confidence band. Ported from the mockup's
 * `lineChart()`; colors come from theme tokens.
 */
@customElement('x-dei-lux-hello-lux-hello-forecast-chart')
export default class ForecastChart extends AIUXElement {
  @property({type: Array, description: i18n.getMessage('Observed values, in percent')})
  series = DEFAULT_SERIES;

  @property({type: Number, description: i18n.getMessage('Warning threshold')})
  warning = 85;

  @property({type: Number, description: i18n.getMessage('Critical threshold')})
  critical = 95;

  static styles = css`
    :host {
      display: block;
    }
    svg {
      display: block;
      width: 100%;
      height: 215px;
    }
    .grid {
      stroke: var(--color-base-300);
    }
    .tick {
      fill: var(--color-text-tertiary);
      font-size: 10px;
    }
    .observed {
      stroke: var(--color-primary);
    }
    .baseline {
      stroke: var(--color-text-tertiary);
    }
    .forecast {
      stroke: var(--color-info);
    }
    .band {
      fill: var(--color-info);
      fill-opacity: 0.14;
    }
    .warning-line {
      stroke: var(--color-warning);
    }
    .critical-line {
      stroke: var(--color-error);
    }
    .now-line {
      stroke: var(--color-base-300);
    }
    .swatch {
      display: inline-block;
      width: 0.6rem;
      height: 0.6rem;
      border-radius: 2px;
      margin-inline-end: 0.35rem;
    }
    .swatch-observed {
      background: var(--color-primary);
    }
    .swatch-baseline {
      background: var(--color-text-tertiary);
    }
    .swatch-forecast {
      background: var(--color-info);
    }
    .swatch-warning {
      background: var(--color-warning);
    }
    .swatch-critical {
      background: var(--color-error);
    }
  `;

  render() {
    const series = this.series?.length ? this.series : DEFAULT_SERIES;
    const n = series.length;
    const last = series[n - 1];
    const sx = i => LEFT + (i * (W - LEFT - RIGHT)) / (n - 1);
    const sy = v => H - BOTTOM - (v * (H - TOP - BOTTOM)) / 110;
    const fx = j => LEFT + (j * (W - LEFT - RIGHT)) / (n + 3);
    const observed = series.map((v, i) => `${sx(i)},${sy(v)}`).join(' ');
    const baseline = series.map((_, i) => `${sx(i)},${sy(57 + i * 1.25)}`).join(' ');
    const forecast = [
      [n - 1, last],
      [n + 1, Math.min(105, last + 4)],
      [n + 3, Math.min(109, last + 8)]
    ]
      .map(([j, v]) => `${fx(j)},${sy(v)}`)
      .join(' ');
    const band = `M${fx(n - 1)},${sy(last - 4)} L${fx(n + 2)},${sy(Math.min(109, last + 2))} L${fx(n + 2)},${sy(Math.min(109, last + 16))} L${fx(n - 1)},${sy(last + 4)} Z`;

    return html`
      <svg
        viewBox="0 0 ${W} ${H}"
        preserveAspectRatio="none"
        role="img"
        aria-label=${i18n.getMessage(
          'Historical values, dynamic baseline, warning and critical thresholds with illustrative forecast'
        )}
      >
        ${[20, 40, 60, 80, 100].map(
          v => svg`
            <line class="grid" x1=${LEFT} y1=${sy(v)} x2=${W - RIGHT} y2=${sy(v)}></line>
            <text class="tick" x="6" y=${sy(v) + 4}>${v}</text>`
        )}
        <line class="warning-line" x1=${LEFT} y1=${sy(this.warning)} x2=${W - RIGHT}
          y2=${sy(this.warning)} stroke-dasharray="5,4"></line>
        <line class="critical-line" x1=${LEFT} y1=${sy(this.critical)} x2=${W - RIGHT}
          y2=${sy(this.critical)} stroke-dasharray="5,4"></line>
        <polyline class="baseline" points=${baseline} fill="none" stroke-width="1.8"
          stroke-dasharray="5,4"></polyline>
        <polyline class="observed" points=${observed} fill="none" stroke-width="3"
          stroke-linecap="round" stroke-linejoin="round"></polyline>
        <polyline class="forecast" points=${forecast} fill="none" stroke-width="3"
          stroke-dasharray="5,4"></polyline>
        <path class="band" d=${band}></path>
        <line class="now-line" x1=${fx(n - 1)} x2=${fx(n - 1)} y1=${TOP} y2=${H - BOTTOM}
          stroke-dasharray="3,3"></line>
        ${X_TICKS.map(
          (t, i) =>
            svg`<text class="tick" x=${LEFT + (i * (W - LEFT - RIGHT)) / 5} y=${H - 8}
              text-anchor="middle">${t}</text>`
        )}
      </svg>
      <ul class="mt-2 flex flex-wrap gap-4 text-xs text-text-secondary">
        <li><span class="swatch swatch-observed"></span>${i18n.getMessage('Observed')}</li>
        <li>
          <span class="swatch swatch-baseline"></span>${i18n.getMessage('Dynamic baseline')}
        </li>
        <li>
          <span class="swatch swatch-forecast"></span>${i18n.getMessage(
            'Illustrative forecast'
          )}
        </li>
        <li>
          <span class="swatch swatch-warning"></span>${i18n.getMessage('Warning threshold')}
        </li>
        <li><span class="swatch swatch-critical"></span>${i18n.getMessage('Critical')}</li>
        <li>${i18n.getMessage('Shaded area: confidence band (illustrative)')}</li>
      </ul>
    `;
  }
}
