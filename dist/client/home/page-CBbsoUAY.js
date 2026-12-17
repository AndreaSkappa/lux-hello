import{css as e,nothing as t,html as i}from"lit";import{property as a,customElement as s}from"lit/decorators.js";import{AIUXElement as l}from"/aiux/assets/core/core.js";import{i18n as r}from"@servicenow/aiux-services";function o(e,t,i,a){var s,l=arguments.length,r=l<3?t:a;if("object"==typeof Reflect&&"function"==typeof Reflect.decorate)r=Reflect.decorate(e,t,i,a);else for(var o=e.length-1;o>=0;o--)(s=e[o])&&(r=(l<3?s(r):l>3?s(t,i,r):s(t,i))||r);return l>3&&r&&Object.defineProperty(t,i,r),r}class d extends l{static{this.styles=e`
    :host {
      display: block;
      height: 100%;
    }
  `}render(){return i`
      <div class="aiux-card h-full bg-surface-primary">
        <div class="aiux-card-body">
          <div class="font-mono text-xs font-bold text-text-tertiary">
            ${this.index}${this.linkLabel?` — ${this.linkLabel}`:t}
          </div>
          <h2 class="aiux-card-title text-text-primary">${this.title}</h2>
          <p class="text-sm leading-relaxed text-text-secondary">
            ${this.description}
          </p>
          ${this.href&&this.linkLabel?i`<div class="aiux-card-actions mt-2">
                <a
                  class="aiux-btn aiux-btn-ghost aiux-btn-sm gap-1"
                  href="${this.href}"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  ${this.linkLabel} ↗
                </a>
              </div>`:t}
        </div>
      </div>
    `}constructor(...e){super(...e),this.index="",this.title="",this.description="",this.href="",this.linkLabel=""}}o([a({type:String})],d.prototype,"index",void 0),o([a({type:String})],d.prototype,"title",void 0),o([a({type:String})],d.prototype,"description",void 0),o([a({type:String})],d.prototype,"href",void 0),o([a({type:String})],d.prototype,"linkLabel",void 0),s("x-dei-lux-hello-lux-hello-feature-card")(d);class n extends l{static{this.styles=e`
    :host {
      display: block;
    }
  `}render(){return i`
      <div class="mx-auto max-w-6xl">
        <section
          class="mb-8 grid grid-cols-1 gap-4 border-b border-neutral-300 pb-6 lg:grid-cols-3"
        >
          <div class="aiux-card bg-surface-primary lg:col-span-2">
            <div class="aiux-card-body">
              <p
                class="font-mono text-xs uppercase tracking-wide text-primary-900"
              >
                ${r.getMessage("AIUX starter application")}
              </p>
              <h2 class="text-3xl font-bold text-text-primary">
                ${r.getMessage("Build ServiceNow experiences faster.")}
              </h2>
              <p class="text-sm leading-relaxed text-text-secondary">
                ${r.getMessage("We've scaffolded a basic two-page application to accelerate your development.")}
              </p>
              <div class="aiux-card-actions mt-2">
                <a class="aiux-btn aiux-btn-primary" href="./incidents">
                  ${r.getMessage("View incident list")}
                </a>
                <a class="aiux-btn aiux-btn-outline" href="./home">
                  ${r.getMessage("Start from home")}
                </a>
              </div>
            </div>
          </div>

          <aside class="aiux-card bg-surface-primary">
            <div class="aiux-card-body justify-between">
              <div>
                <p
                  class="font-mono text-xs uppercase tracking-wide text-primary-900"
                >
                  ${r.getMessage("Sample widget")}
                </p>
                <h2 class="aiux-card-title text-text-primary">
                  ${r.getMessage("Hello world widget")}
                </h2>
                <p class="text-sm leading-relaxed text-text-secondary">
                  ${r.getMessage("A minimal AIUX widget with a server script, included as a starting point for custom widgets.")}
                </p>
              </div>
              <code
                class="aiux-badge aiux-badge-ghost mt-4 w-fit font-mono text-xs"
              >
                widgets/hello-world
              </code>
            </div>
          </aside>
        </section>

        <ul class="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <li>
            <x-dei-lux-hello-lux-hello-feature-card
              index="01"
              title=${r.getMessage("Documentation")}
              description=${r.getMessage("Explore the AIUX docs for components, APIs, and guides to build your ServiceNow experience.")}
              href=""
              linkLabel=${r.getMessage("Learn")}
            ></x-dei-lux-hello-lux-hello-feature-card>
          </li>
          <li>
            <x-dei-lux-hello-lux-hello-feature-card
              index="02"
              title=${r.getMessage("AI-ready out of the box")}
              description=${r.getMessage("Start building with AIUX agent skills and linting rules already configured — your AI coding agent understands your project conventions from the start.")}
              linkLabel=${r.getMessage("Build")}
            ></x-dei-lux-hello-lux-hello-feature-card>
          </li>
          <li>
            <x-dei-lux-hello-lux-hello-feature-card
              index="03"
              title=${r.getMessage("Deploy to ServiceNow")}
              description=${r.getMessage("When you're ready, push your experience to a ServiceNow instance with a single command using the built-in deploy pipeline.")}
              linkLabel=${r.getMessage("Deploy")}
            ></x-dei-lux-hello-lux-hello-feature-card>
          </li>
        </ul>
      </div>
    `}}s("x-dei-lux-hello-lux-hello-home-page")(n);export{n as default};
//# sourceMappingURL=page-CBbsoUAY.js.map
