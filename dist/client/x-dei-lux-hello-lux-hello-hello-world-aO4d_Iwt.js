import{css as e,html as t}from"lit";import{customElement as r}from"lit/decorators.js";import{decorators as i,AIUXWidgetElement as o}from"@servicenow/aiux-components-core";import{i18n as l}from"@servicenow/aiux-services";let{name:s,description:c,bestFor:n,chatCompatible:a,category:p,server:g,discoverable:d}=i;class f extends o{static{this.properties={_greeting:{type:String,state:!0}}}static{this.styles=e`
    :host {
      display: block;
    }
  `}constructor(){super(),this._greeting="Hello from AIUX!"}render(){let e=this.data?.greeting||this._greeting;return t`
      <div class="flex flex-col items-center gap-4 p-8 text-center">
        <div class="text-4xl font-bold text-text-primary">${e}</div>
        <p class="text-sm text-text-tertiary">
          ${l.getMessage("Built with AIUX")}
        </p>
      </div>
    `}}f=function(e,t,r,i){var o,l=arguments.length,s=l<3?t:null===i?i=Object.getOwnPropertyDescriptor(t,r):i;if("object"==typeof Reflect&&"function"==typeof Reflect.decorate)s=Reflect.decorate(e,t,r,i);else for(var c=e.length-1;c>=0;c--)(o=e[c])&&(s=(l<3?o(s):l>3?o(t,r,s):o(t,r))||s);return l>3&&s&&Object.defineProperty(t,r,s),s}([r("x-dei-lux-hello-lux-hello-hello-world"),s("Hello World"),c("A simple greeting widget."),n("Displaying a greeting on the home page."),a(!1),p("custom"),g("./server-script.js"),d(!0)],f);export{f as default};
//# sourceMappingURL=x-dei-lux-hello-lux-hello-hello-world-aO4d_Iwt.js.map
