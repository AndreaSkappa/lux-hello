import{css as e,html as t}from"lit";import{customElement as r}from"lit/decorators.js";import{decorators as i,AIUXWidgetElement as s}from"/aiux/assets/core/core.js";import{i18n as o}from"@servicenow/aiux-services";let{name:l,description:c,bestFor:n,chatCompatible:a,category:p,server:g,discoverable:f}=i;class d extends s{static{this.properties={_greeting:{type:String,state:!0}}}static{this.styles=e`
    :host {
      display: block;
    }
  `}constructor(){super(),this._greeting="Hello from AIUX!"}render(){let e=this.data?.greeting||this._greeting;return t`
      <div class="flex flex-col items-center gap-4 p-8 text-center">
        <div class="text-4xl font-bold text-text-primary">${e}</div>
        <p class="text-sm text-text-tertiary">
          ${o.getMessage("Built with AIUX")}
        </p>
      </div>
    `}}!function(e,t,r,i){var s,o=arguments.length,l=o<3?t:null===i?i=Object.getOwnPropertyDescriptor(t,r):i;if("object"==typeof Reflect&&"function"==typeof Reflect.decorate)l=Reflect.decorate(e,t,r,i);else for(var c=e.length-1;c>=0;c--)(s=e[c])&&(l=(o<3?s(l):o>3?s(t,r,l):s(t,r))||l);o>3&&l&&Object.defineProperty(t,r,l)}([r("x-dei-lux-hello-lux-hello-hello-world"),l("Hello World"),c("A simple greeting widget."),n("Displaying a greeting on the home page."),a(!1),p("custom"),g("./server-script.js"),f(!0)],d);
//# sourceMappingURL=index-RUstjv8S.js.map
