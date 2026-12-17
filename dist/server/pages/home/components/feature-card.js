function _ts_decorate(decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for(var i = decorators.length - 1; i >= 0; i--)if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
}
import { html, css, nothing } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { AIUXElement } from '@servicenow/aiux/aiux-components-core';
class FeatureCard extends AIUXElement {
    static{
        this.styles = css`
    :host {
      display: block;
      height: 100%;
    }
  `;
    }
    render() {
        return html`
      <div class="aiux-card h-full bg-surface-primary">
        <div class="aiux-card-body">
          <div class="font-mono text-xs font-bold text-text-tertiary">
            ${this.index}${this.linkLabel ? ` — ${this.linkLabel}` : nothing}
          </div>
          <h2 class="aiux-card-title text-text-primary">${this.title}</h2>
          <p class="text-sm leading-relaxed text-text-secondary">
            ${this.description}
          </p>
          ${this.href && this.linkLabel ? html`<div class="aiux-card-actions mt-2">
                <a
                  class="aiux-btn aiux-btn-ghost aiux-btn-sm gap-1"
                  href="${this.href}"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  ${this.linkLabel} ↗
                </a>
              </div>` : nothing}
        </div>
      </div>
    `;
    }
    constructor(...args){
        super(...args), this.index = '', this.title = '', this.description = '', this.href = '', this.linkLabel = '';
    }
}
_ts_decorate([
    property({
        type: String
    })
], FeatureCard.prototype, "index", void 0);
_ts_decorate([
    property({
        type: String
    })
], FeatureCard.prototype, "title", void 0);
_ts_decorate([
    property({
        type: String
    })
], FeatureCard.prototype, "description", void 0);
_ts_decorate([
    property({
        type: String
    })
], FeatureCard.prototype, "href", void 0);
_ts_decorate([
    property({
        type: String
    })
], FeatureCard.prototype, "linkLabel", void 0);
customElement('x-dei-lux-hello-lux-hello-feature-card')(FeatureCard);

export { FeatureCard as default };
