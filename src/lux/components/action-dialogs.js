import {html, css, nothing} from 'lit';
import {customElement, state} from 'lit/decorators.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {closeSidePanel} from '@servicenow/aiux/aiux-components-core';
import {StoreController} from '../data/store-controller.js';
import {label} from '../utils/labels.js';
import {notify} from '../utils/format.js';

/**
 * Hosts the console's blocking dialogs. Any page, panel or button opens one
 * through `consoleStore.openDialog(kind, id)`; this element renders the
 * matching `aiux-modal` and runs the confirmed action on the store.
 * Mount it once per page.
 */
@customElement('x-dei-lux-hello-lux-hello-action-dialogs')
export default class ActionDialogs extends AIUXElement {
  _store = new StoreController(this);

  @state() _error = '';

  static styles = css`
    :host {
      display: contents;
    }
  `;

  get _s() {
    return this._store.store;
  }

  _close = () => {
    this._error = '';
    this._s.closeDialog();
  };

  _onModalClose = e => {
    if (e.target !== e.currentTarget) return;
    this._close();
  };

  _finish(result, {closePanel = false} = {}) {
    this._close();
    if (closePanel) closeSidePanel();
    notify(result);
  }

  _field(id) {
    return this.renderRoot.querySelector(`#${id}`);
  }

  _confirmRequest = () => {
    this._finish(this._s.executeProcedure(this._s.dialog.id), {closePanel: true});
  };

  _confirmCreateRisk = () => {
    this._finish(
      this._s.createRisk({
        serviceId: this._field('risk-service')?.value || 'BS01',
        type: this._field('risk-type')?.value.trim(),
        probability: this._field('risk-probability')?.value
      })
    );
  };

  _confirmDismiss = () => {
    const reason = this._field('dismiss-reason')?.value.trim();
    if (!reason) {
      this._error = i18n.getMessage('A dismissal reason is required.');
      this._field('dismiss-reason')?.focus();
      return;
    }
    this._finish(this._s.dismissRisk(this._s.dialog.id, reason), {closePanel: true});
  };

  _confirmManualRun = () => {
    this._finish(this._s.executeProcedure(this._s.dialog.id, {mode: 'Manual'}), {
      closePanel: true
    });
  };

  _confirmRejectApproval = () => {
    const reason = this._field('dismiss-reason')?.value.trim();
    if (!reason) {
      this._error = i18n.getMessage('A rejection reason is required.');
      this._field('dismiss-reason')?.focus();
      return;
    }
    this._finish(this._s.rejectApproval(this._s.dialog.id, reason), {closePanel: true});
  };

  _confirmRejectOpportunity = () => {
    const reason = this._field('dismiss-reason')?.value.trim();
    if (!reason) {
      this._error = i18n.getMessage('A rejection reason is required.');
      this._field('dismiss-reason')?.focus();
      return;
    }
    this._finish(this._s.rejectOpportunity(this._s.dialog.id, reason), {closePanel: true});
  };

  _confirmAddNote = () => {
    const text = this._field('dismiss-reason')?.value.trim();
    if (!text) {
      this._error = i18n.getMessage('Enter a note.');
      this._field('dismiss-reason')?.focus();
      return;
    }
    this._finish(this._s.addNote(text));
  };

  _confirmReactivate = () => {
    this._finish(this._s.requestReactivation(this._s.dialog.id), {closePanel: true});
  };

  _confirmKillSwitch = () => {
    this._finish(this._s.toggleKillSwitch());
  };

  _confirmReset = () => {
    this._finish(this._s.reset(), {closePanel: true});
  };

  _footer(confirmText, onConfirm, danger = false) {
    return html`<div slot="footer" class="flex flex-wrap justify-end gap-2">
      <button class="aiux-btn aiux-btn-secondary aiux-btn-sm" @click=${this._close}>
        ${i18n.getMessage('Cancel')}
      </button>
      <button
        class="aiux-btn aiux-btn-sm ${danger ? 'aiux-btn-error' : 'aiux-btn-primary'}"
        @click=${onConfirm}
      >
        ${confirmText}
      </button>
    </div>`;
  }

  _modal(title, body, footer) {
    return html`<aiux-modal
      open
      size="sm"
      close-on-backdrop
      label=${title}
      @aiux-modal:close=${this._onModalClose}
    >
      <h5 slot="header">${title}</h5>
      <div class="flex flex-col gap-3 text-sm text-text-secondary">${body}</div>
      ${footer}
    </aiux-modal>`;
  }

  _renderRequest(id) {
    const s = this._s;
    const p = s.procedure(id);
    if (!p) return nothing;
    const humanApproved = p.mode === 'Human-Approved';
    return this._modal(
      i18n.getMessage('Request remediation · {0}', [p.name]),
      html`
        <p class="font-bold text-text-primary">
          ${s.serviceName(p.serviceId)} · ${s.ciName(p.ciId)}
        </p>
        <p>
          ${i18n.getMessage('Mode: {0}. Current starts in rolling hour: {1}/{2}.', [
            label(p.mode),
            String(s.countHour(p.id, p.ciId)),
            String(p.maxHour)
          ])}
        </p>
        <p>
          ${humanApproved
            ? i18n.getMessage(
                'This creates a human approval request; it does not execute immediately.'
              )
            : i18n.getMessage(
                'This runs a fully simulated execution after policy validation.'
              )}
        </p>
        <p class="font-bold text-text-primary">
          ${i18n.getMessage('No real technical action will be performed.')}
        </p>
      `,
      this._footer(i18n.getMessage('Confirm controlled request'), this._confirmRequest)
    );
  }

  _renderCreateRisk() {
    const s = this._s;
    const selected = s.filters.service !== 'all' ? s.filters.service : 'BS01';
    return this._modal(
      i18n.getMessage('New preventive risk'),
      html`
        <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label class="flex flex-col gap-1">
            <span class="text-xs font-bold">${i18n.getMessage('Service')}</span>
            <select id="risk-service" class="aiux-select aiux-select-sm w-full">
              ${s.data.services.map(
                svc =>
                  html`<option value=${svc.id} ?selected=${svc.id === selected}>
                    ${svc.name}
                  </option>`
              )}
            </select>
          </label>
          <label class="flex flex-col gap-1">
            <span class="text-xs font-bold">${i18n.getMessage('Probability (%)')}</span>
            <input
              id="risk-probability"
              class="aiux-input aiux-input-sm w-full"
              type="number"
              min="1"
              max="99"
              value="75"
            />
          </label>
          <label class="flex flex-col gap-1 sm:col-span-2">
            <span class="text-xs font-bold">${i18n.getMessage('Anomaly description')}</span>
            <input
              id="risk-type"
              class="aiux-input aiux-input-sm w-full"
              .value=${i18n.getMessage('Potential performance degradation')}
            />
          </label>
        </div>
      `,
      this._footer(i18n.getMessage('Create risk'), this._confirmCreateRisk)
    );
  }

  _renderDismiss(id) {
    return this._modal(
      i18n.getMessage('Dismiss preventive risk {0}', [id]),
      html`
        <p>
          ${i18n.getMessage(
            'Provide a mandatory reason. False-positive feedback is recorded and linked to the original observation.'
          )}
        </p>
        ${this._reasonField(i18n.getMessage('Evidence and reason for dismissal'))}
      `,
      this._footer(i18n.getMessage('Dismiss with reason'), this._confirmDismiss, true)
    );
  }

  /** Required free-text field (a reason by default) with its inline error message. */
  _reasonField(placeholder, title = i18n.getMessage('Reason')) {
    return html`<label class="flex flex-col gap-1">
        <span class="text-xs font-bold">${title}</span>
        <textarea
          id="dismiss-reason"
          class="aiux-textarea w-full"
          placeholder=${placeholder}
          aria-invalid=${this._error ? 'true' : 'false'}
          aria-describedby="dismiss-error"
        ></textarea>
      </label>
      <p id="dismiss-error" class="text-xs text-error" role="alert">${this._error}</p>`;
  }

  _renderManualRun(id) {
    const p = this._s.procedure(id);
    if (!p) return nothing;
    return this._modal(
      i18n.getMessage('Manual remediation · {0}', [p.name]),
      html`<p>
        ${i18n.getMessage(
          'An authorized operator requests a manual invocation. All rolling counters, CI locks, telemetry checks, scope and procedure states still apply. No real action will be performed.'
        )}
      </p>`,
      this._footer(i18n.getMessage('Execute simulated manual run'), this._confirmManualRun)
    );
  }

  _renderRejectApproval(id) {
    return this._modal(
      i18n.getMessage('Reject approval {0}', [id]),
      html`
        <p>
          ${i18n.getMessage(
            'An explicit reason is required; rejection does not execute any remediation.'
          )}
        </p>
        ${this._reasonField(i18n.getMessage('Reason for rejection'))}
      `,
      this._footer(i18n.getMessage('Reject request'), this._confirmRejectApproval, true)
    );
  }

  _renderRejectOpportunity(id) {
    return this._modal(
      i18n.getMessage('Reject automation opportunity {0}', [id]),
      html`
        <p>
          ${i18n.getMessage(
            'Reason required. Rejected proposals are suppressed until materially new evidence is collected.'
          )}
        </p>
        ${this._reasonField(
          i18n.getMessage('False positive, low ROI, safety risk, duplicate, etc.')
        )}
      `,
      this._footer(i18n.getMessage('Reject proposal'), this._confirmRejectOpportunity, true)
    );
  }

  _renderAddNote() {
    return this._modal(
      i18n.getMessage('Add operational note'),
      this._reasonField(
        i18n.getMessage('Action taken, important context, escalation, next step...'),
        i18n.getMessage('Note')
      ),
      this._footer(i18n.getMessage('Save note'), this._confirmAddNote)
    );
  }

  _renderReactivate() {
    return this._modal(
      i18n.getMessage('Request reactivation'),
      html`<p>
        ${i18n.getMessage(
          'Reactivation requires policy review and a fresh approval. The old state remains suspended until approved.'
        )}
      </p>`,
      this._footer(i18n.getMessage('Submit reactivation'), this._confirmReactivate)
    );
  }

  _renderKillSwitch() {
    return this._modal(
      i18n.getMessage('Emergency autonomous kill switch'),
      html`<p>
        ${i18n.getMessage(
          'This disables new autonomous execution reservations across demo procedures until released. It cannot guarantee termination of an already-started external workflow.'
        )}
      </p>`,
      this._footer(
        i18n.getMessage('Toggle global kill switch'),
        this._confirmKillSwitch,
        true
      )
    );
  }

  _renderReset() {
    return this._modal(
      i18n.getMessage('Reset demo data?'),
      html`<p>
        ${i18n.getMessage(
          'All simulated actions, approvals, changes and comments will be reverted. No external systems are affected.'
        )}
      </p>`,
      this._footer(i18n.getMessage('Reset demo'), this._confirmReset, true)
    );
  }

  render() {
    const dialog = this._s.dialog;
    if (!dialog) return nothing;
    switch (dialog.kind) {
      case 'request':
        return this._renderRequest(dialog.id);
      case 'createRisk':
        return this._renderCreateRisk();
      case 'dismissRisk':
        return this._renderDismiss(dialog.id);
      case 'manualRun':
        return this._renderManualRun(dialog.id);
      case 'rejectApproval':
        return this._renderRejectApproval(dialog.id);
      case 'rejectOpportunity':
        return this._renderRejectOpportunity(dialog.id);
      case 'addNote':
        return this._renderAddNote();
      case 'reactivate':
        return this._renderReactivate();
      case 'killSwitch':
        return this._renderKillSwitch();
      case 'reset':
        return this._renderReset();
      default:
        return nothing;
    }
  }
}
