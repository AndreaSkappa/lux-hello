import{css as e,html as t}from"lit";import{customElement as r}from"lit/decorators.js";import{decorators as o,AIUXWidgetElement as i}from"@servicenow/aiux-components-core";import{i18n as l}from"@servicenow/aiux-services";let{name:s,description:c,bestFor:n,chatCompatible:a,category:p,server:g,discoverable:d}=o;class f extends i{static{this.properties={_greeting:{type:String,state:!0}}}static{this.styles=e`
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
    `}}f=function(e,t,r,o){var i,l=arguments.length,s=l<3?t:null===o?o=Object.getOwnPropertyDescriptor(t,r):o;if("object"==typeof Reflect&&"function"==typeof Reflect.decorate)s=Reflect.decorate(e,t,r,o);else for(var c=e.length-1;c>=0;c--)(i=e[c])&&(s=(l<3?i(s):l>3?i(t,r,s):i(t,r))||s);return l>3&&s&&Object.defineProperty(t,r,s),s}([r("x-lux-hello-lux-hello-hello-world"),s("Hello World"),c("A simple greeting widget."),n("Displaying a greeting on the home page."),a(!1),p("custom"),g("./server-script.js"),d(!0)],f);export{f as default};
//# sourceMappingURL=x-lux-hello-lux-hello-hello-world-3BfOkUtL.js.map
