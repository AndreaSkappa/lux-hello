import {html, css, nothing} from 'lit';
import {customElement} from 'lit/decorators.js';
import {AIUXElement, decorators} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {StoreController} from '../../data/store-controller.js';
import {setDocumentTitle} from '../../utils/document-title.js';
import {formatDateTime, notify} from '../../utils/format.js';
import {actionButton, goTo} from '../../utils/actions.js';
import '../../components/page-header.js';
import '../../components/demo-banner.js';
import '../../components/console-panel.js';
import '../../components/action-dialogs.js';

const {global, title} = decorators;

/** The 16 scripted stories: [id, name getter, description getter]. */
const SCENARIOS = [
  ['UC01', () => i18n.getMessage('Predictive Memory Degradation'), () => i18n.getMessage('Detects forecasted memory saturation and suggests cache cleanup')],
  ['UC02', () => i18n.getMessage('Autonomous Remediation'), () => i18n.getMessage('Runs a guarded and verified autonomous health check')],
  ['UC03', () => i18n.getMessage('Human-Approved Remediation'), () => i18n.getMessage('Creates an approval; execution starts only after explicit approval')],
  ['UC04', () => i18n.getMessage('Frequency Threshold Exceeded'), () => i18n.getMessage('The fourth invocation on one CI within the hour is blocked')],
  ['UC05', () => i18n.getMessage('Recurring Workaround'), () => i18n.getMessage('Highlights repeated restarts and proposes a Problem')],
  ['UC06', () => i18n.getMessage('New Automation Suggestion'), () => i18n.getMessage('Converts repeated manual work into a governance proposal')],
  ['UC07', () => i18n.getMessage('Monitoring Rule Suggestion'), () => i18n.getMessage('Backtests a new warning threshold')],
  ['UC08', () => i18n.getMessage('Change-Related Degradation'), () => i18n.getMessage('Links performance degradation to a recent deployment')],
  ['UC09', () => i18n.getMessage('Blast Radius Analysis'), () => i18n.getMessage('Simulates downstream dependencies before restart')],
  ['UC10', () => i18n.getMessage('Circuit Breaker'), () => i18n.getMessage('Suspends an unsafe, ineffective automation')],
  ['UC11', () => i18n.getMessage('Shadow Mode'), () => i18n.getMessage('Simulates execution without changing an external system')],
  ['UC12', () => i18n.getMessage('Monitoring Blind Spot'), () => i18n.getMessage('Flags missing telemetry needed for autonomy')],
  ['UC13', () => i18n.getMessage('Shift Handover'), () => i18n.getMessage('Generates an editable shift summary')],
  ['UC14', () => i18n.getMessage('Competing Remediations'), () => i18n.getMessage('Blocks simultaneous conflicting actions on the same CI')],
  ['UC15', () => i18n.getMessage('False Positive Feedback'), () => i18n.getMessage('Captures an explicit dismissal reason')],
  ['UC16', () => i18n.getMessage('Automation Readiness Assessment'), () => i18n.getMessage('Recomputes readiness and displays an improvement roadmap')]
];

/** Demo Scenarios · End-to-End Validation. */
@customElement('x-dei-lux-hello-lux-hello-scenarios-page')
@title('Demo Scenarios · End-to-End Validation')
@global(false)
export default class ScenariosPage extends AIUXElement {
  _store = new StoreController(this);

  static styles = css`
    :host {
      display: block;
      min-height: 100%;
      container-type: inline-size;
    }
  `;

  firstUpdated() {
    setDocumentTitle(i18n.getMessage('Demo Scenarios · End-to-End Validation'));
  }

  _run(id) {
    const result = this._store.store.runScenario(id);
    notify(result);
    if (result?.path) goTo(result.path);
  }

  _tile([id, name, description]) {
    const done = Boolean(this._store.store.data.scenarios[id]);
    return html`<li
      class="grid grid-cols-[3.5rem_1fr_auto] items-center gap-3 rounded-field border border-base-300 bg-base-100 p-3"
    >
      <span class="text-sm font-extrabold text-primary">${id}</span>
      <span class="min-w-0">
        <b class="block text-sm text-text-primary">${name()}</b>
        <small class="text-xs text-text-secondary">${description()}</small>
      </span>
      <span class="flex flex-wrap items-center justify-end gap-2">
        ${done
          ? html`<span class="aiux-badge aiux-badge-success aiux-badge-soft aiux-badge-sm">
              ${i18n.getMessage('Run')}
            </span>`
          : nothing}
        ${actionButton({
          text: i18n.getMessage('Run →'),
          size: 'xs',
          variant: 'primary',
          permission: 'scenario',
          onClick: () => this._run(id)
        })}
      </span>
    </li>`;
  }

  _renderAudit() {
    const audit = this._store.store.data.audit.slice(0, 12);
    return html`<x-dei-lux-hello-lux-hello-console-panel
      class="mt-5 block"
      .heading=${i18n.getMessage('Latest demo scenario audit')}
    >
      <div class="overflow-x-auto">
        <table class="aiux-table aiux-table-sm">
          <thead>
            <tr>
              <th scope="col">${i18n.getMessage('Time')}</th>
              <th scope="col">${i18n.getMessage('Scenario / event')}</th>
              <th scope="col">${i18n.getMessage('Details')}</th>
            </tr>
          </thead>
          <tbody>
            ${audit.length
              ? audit.map(
                  a => html`<tr>
                    <td class="whitespace-nowrap">${formatDateTime(a.time)}</td>
                    <td><b class="text-text-primary">${a.action}</b></td>
                    <td>${a.detail}</td>
                  </tr>`
                )
              : html`<tr>
                  <td colspan="3" class="py-8 text-center text-text-tertiary">
                    ${i18n.getMessage('No scenario has been run yet.')}
                  </td>
                </tr>`}
          </tbody>
        </table>
      </div>
    </x-dei-lux-hello-lux-hello-console-panel>`;
  }

  render() {
    const s = this._store.store;
    return html`
      <div class="mx-auto max-w-[1640px] p-4 lg:p-7">
        <x-dei-lux-hello-lux-hello-page-header
          .heading=${i18n.getMessage('Demo Scenarios · End-to-End Validation')}
          .subtitle=${i18n.getMessage(
            '16 executable stories demonstrating operational decisions, visible state changes and audit.'
          )}
        >
          ${actionButton({
            text: i18n.getMessage('Reset all demo data'),
            variant: 'danger',
            onClick: () => s.openDialog('reset')
          })}
          ${actionButton({
            text: i18n.getMessage('Command Center'),
            variant: 'primary',
            onClick: () => goTo('/command')
          })}
        </x-dei-lux-hello-lux-hello-page-header>
        <x-dei-lux-hello-lux-hello-demo-banner></x-dei-lux-hello-lux-hello-demo-banner>
        <div class="mb-5 rounded-xl border border-base-300 bg-base-200 p-4">
          <h2 class="mb-1 text-sm font-extrabold text-text-primary">
            ${i18n.getMessage('Choose a scenario to trigger its scripted synthetic conditions')}
          </h2>
          <p class="text-xs text-text-secondary">
            ${i18n.getMessage(
              'Changes propagate through the command center, service health, execution history, governance and analytics. Scenario execution itself never reaches an external system.'
            )}
          </p>
        </div>
        <div class="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <ul class="flex flex-col gap-2">${SCENARIOS.slice(0, 8).map(sc => this._tile(sc))}</ul>
          <ul class="flex flex-col gap-2">${SCENARIOS.slice(8).map(sc => this._tile(sc))}</ul>
        </div>
        ${this._renderAudit()}
        <x-dei-lux-hello-lux-hello-action-dialogs></x-dei-lux-hello-lux-hello-action-dialogs>
      </div>
    `;
  }
}
