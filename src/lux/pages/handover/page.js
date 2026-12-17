import {html, css} from 'lit';
import {customElement} from 'lit/decorators.js';
import {AIUXElement, decorators} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {StoreController} from '../../data/store-controller.js';
import {setDocumentTitle} from '../../utils/document-title.js';
import {formatDateTime, notify} from '../../utils/format.js';
import {actionButton} from '../../utils/actions.js';
import {openDetail} from '../../components/detail-panels.js';
import '../../components/page-header.js';
import '../../components/global-filters.js';
import '../../components/demo-banner.js';
import '../../components/console-panel.js';
import '../../components/stat-grid.js';
import '../../components/action-dialogs.js';

const {global, title} = decorators;

/** Shift Handover & Operations Collaboration. */
@customElement('x-dei-lux-hello-lux-hello-handover-page')
@title('Shift Handover & Operations Collaboration')
@global(false)
export default class HandoverPage extends AIUXElement {
  _store = new StoreController(this);

  static styles = css`
    :host {
      display: block;
      min-height: 100%;
      container-type: inline-size;
    }
  `;

  firstUpdated() {
    setDocumentTitle(i18n.getMessage('Shift Handover & Operations Collaboration'));
  }

  get _summaryText() {
    return this.renderRoot.querySelector('#shift-summary')?.value ?? '';
  }

  _openRisk = e => {
    openDetail('risk', e.currentTarget.dataset.id, e.currentTarget);
  };

  _renderSummary() {
    const s = this._store.store;
    return html`<x-dei-lux-hello-lux-hello-console-panel
      .heading=${i18n.getMessage('Shift summary · editable')}
    >
      <label class="flex flex-col gap-1">
        <span class="text-xs font-bold text-text-secondary">
          ${i18n.getMessage('Review / edit before finalization')}
        </span>
        <textarea
          id="shift-summary"
          class="aiux-textarea min-h-72 w-full font-mono text-xs"
          .value=${s.data.draftSummary || s.summaryText()}
        ></textarea>
      </label>
      <div class="flex flex-wrap justify-end gap-2">
        ${actionButton({
          text: i18n.getMessage('Save draft'),
          onClick: () => notify(s.saveSummary(this._summaryText))
        })}
        ${actionButton({
          text: i18n.getMessage('Review & finalize'),
          variant: 'primary',
          onClick: () => notify(s.finalizeSummary(this._summaryText))
        })}
      </div>
      <p class="text-xs text-text-tertiary">
        ${i18n.getMessage(
          'No external notification is sent. The finalization changes local demo state and records an audit entry.'
        )}
      </p>
    </x-dei-lux-hello-lux-hello-console-panel>`;
  }

  _renderNextActions() {
    const s = this._store.store;
    const risks = s.data.risks
      .filter(r => !['Resolved', 'Dismissed'].includes(r.status))
      .slice(0, 5);
    return html`<x-dei-lux-hello-lux-hello-console-panel
      .heading=${i18n.getMessage('Next actions & ownership')}
    >
      <ul class="flex flex-col gap-2">
        ${risks.map(
          r => html`<li
            class="flex items-center justify-between gap-3 rounded-field border border-base-300 p-3"
          >
            <span class="min-w-0">
              <b class="block break-words text-sm text-text-primary">${r.type}</b>
              <small class="text-text-tertiary">
                ${i18n.getMessage('{0} · {1}', [s.serviceName(r.serviceId), r.owner])}
              </small>
            </span>
            <button
              type="button"
              class="aiux-btn aiux-btn-xs aiux-btn-outline"
              data-id=${r.id}
              aria-haspopup="dialog"
              aria-label=${i18n.getMessage('Assign {0}', [r.id])}
              @click=${this._openRisk}
            >
              ${i18n.getMessage('Assign')}
            </button>
          </li>`
        )}
      </ul>
    </x-dei-lux-hello-lux-hello-console-panel>`;
  }

  _renderNotes() {
    const {notes} = this._store.store.data;
    return html`<x-dei-lux-hello-lux-hello-console-panel
      class="mt-5 block"
      .heading=${i18n.getMessage('Collaboration notes')}
    >
      ${notes.length
        ? html`<ul class="flex flex-col gap-3">
            ${notes.map(
              n => html`<li class="border-s-4 border-base-300 ps-3 text-sm">
                <strong class="block break-words text-text-primary">${n.text}</strong>
                <small class="text-text-tertiary">
                  ${i18n.getMessage('{0} · {1}', [n.by, formatDateTime(n.time)])}
                </small>
              </li>`
            )}
          </ul>`
        : html`<p class="text-xs text-text-tertiary">
            ${i18n.getMessage(
              'No notes added yet. Use Add operational note to record shift context.'
            )}
          </p>`}
    </x-dei-lux-hello-lux-hello-console-panel>`;
  }

  render() {
    const s = this._store.store;
    const d = s.data;
    const stats = [
      [i18n.getMessage('Open preventive risks'), String(s.openRisks().length)],
      [
        i18n.getMessage('Pending approvals'),
        String(d.approvals.filter(a => a.status === 'Pending').length)
      ],
      [
        i18n.getMessage('Suspended automations'),
        String(d.procedures.filter(p => p.status === 'Suspended').length)
      ],
      [
        i18n.getMessage('Open escalations'),
        String(d.risks.filter(r => r.status === 'Escalated').length)
      ]
    ];
    return html`
      <div class="mx-auto max-w-[1640px] p-4 lg:p-7">
        <x-dei-lux-hello-lux-hello-page-header
          .heading=${i18n.getMessage('Shift Handover & Operations Collaboration')}
          .subtitle=${i18n.getMessage(
            'A verifiable operational summary and explicitly assigned follow-up work.'
          )}
        >
          ${actionButton({
            text: i18n.getMessage('Generate shift summary'),
            variant: 'primary',
            onClick: () => notify(s.generateSummary())
          })}
          ${actionButton({
            text: i18n.getMessage('Add operational note'),
            onClick: () => s.openDialog('addNote')
          })}
        </x-dei-lux-hello-lux-hello-page-header>
        <x-dei-lux-hello-lux-hello-global-filters></x-dei-lux-hello-lux-hello-global-filters>
        <x-dei-lux-hello-lux-hello-demo-banner></x-dei-lux-hello-lux-hello-demo-banner>
        <x-dei-lux-hello-lux-hello-stat-grid .items=${stats}></x-dei-lux-hello-lux-hello-stat-grid>
        <div class="grid grid-cols-1 gap-4 xl:grid-cols-[1.6fr_1fr]">
          ${this._renderSummary()} ${this._renderNextActions()}
        </div>
        ${this._renderNotes()}
        <x-dei-lux-hello-lux-hello-action-dialogs></x-dei-lux-hello-lux-hello-action-dialogs>
      </div>
    `;
  }
}
