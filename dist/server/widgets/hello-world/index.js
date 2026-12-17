function _ts_decorate(decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for(var i = decorators.length - 1; i >= 0; i--)if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
}
import { html, css } from 'lit';
import { customElement } from 'lit/decorators.js';
import { AIUXWidgetElement, decorators } from '@servicenow/aiux/aiux-components-core';
import { i18n } from '@servicenow/aiux/aiux-services';
const { name, description, bestFor, chatCompatible, category, server, discoverable } = decorators;
class HelloWorldWidget extends AIUXWidgetElement {
    static{
        this.properties = {
            _greeting: {
                type: String,
                state: true
            }
        };
    }
    static{
        this.styles = css`
    :host {
      display: block;
    }
  `;
    }
    constructor(){
        super();
        this._greeting = 'Hello from AIUX!';
    }
    render() {
        const greeting = this.data?.greeting || this._greeting;
        return html`
      <div class="flex flex-col items-center gap-4 p-8 text-center">
        <div class="text-4xl font-bold text-text-primary">${greeting}</div>
        <p class="text-sm text-text-tertiary">
          ${i18n.getMessage('Built with AIUX')}
        </p>
      </div>
    `;
    }
}
HelloWorldWidget = _ts_decorate([
    customElement('x-dei-lux-hello-lux-hello-hello-world'),
    name('Hello World'),
    description('A simple greeting widget.'),
    bestFor('Displaying a greeting on the home page.'),
    chatCompatible(false),
    category('custom'),
    server('./server-script.js'),
    discoverable(true)
], HelloWorldWidget);

export { HelloWorldWidget as default };
