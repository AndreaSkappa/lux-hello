import{css as e,html as o}from"lit";import{customElement as l}from"lit/decorators.js";import{AIUXElement as a}from"/aiux/assets/core/core.js";import"../../chunks/index-RUstjv8S.js";import"@servicenow/aiux-services";let i="hello-world";class t extends a{static{this.styles=e`
  :host {
    color-scheme: light;
    display: block;
    background: #ffffff;
    color: #222222;
    font-family:
      Inter, -apple-system, system-ui, Roboto, 'Helvetica Neue', sans-serif;
    -webkit-font-smoothing: antialiased;
    min-height: 100vh;
  }
  .container {
    max-width: 1080px;
    margin: 0 auto;
    padding: 64px 32px;
  }
  .eyebrow {
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.32px;
    text-transform: uppercase;
    color: #ff385c;
    margin: 0 0 8px 0;
  }
  h1 {
    margin: 0 0 12px 0;
    color: #222222;
    letter-spacing: -0.02em;
  }
  .subtitle {
    color: #6a6a6a;
    margin: 0 0 32px 0;
    font-size: 16px;
    font-weight: 400;
    line-height: 1.5;
  }
  code, .mono {
    font-family: ui-monospace, 'SF Mono', SFMono-Regular, Menlo, Consolas,
      'Roboto Mono', monospace;
    font-size: 13px;
    background: #f7f7f7;
    padding: 2px 6px;
    border-radius: 4px;
    color: #222222;
  }
  a { color: #ff385c; text-decoration: none; font-weight: 500; }
  a:hover { text-decoration: underline; }

    h1 {
      font-size: 22px;
      font-weight: 500;
      line-height: 1.18;
    }
    .back {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      font-size: 14px;
      font-weight: 500;
      margin: 0 0 24px 0;
    }
    .bare-link {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      font-size: 14px;
      font-weight: 500;
      color: #6a6a6a;
      float: right;
    }
    .meta {
      display: flex;
      flex-wrap: wrap;
      gap: 8px 16px;
      color: #6a6a6a;
      font-size: 14px;
      margin: 0 0 32px 0;
      align-items: center;
    }
    .frame {
      background: #ffffff;
      border: 1px solid #dddddd;
      border-radius: 14px;
      padding: 32px;
      box-shadow:
        rgba(0, 0, 0, 0.02) 0 0 0 1px,
        rgba(0, 0, 0, 0.04) 0 2px 6px 0,
        rgba(0, 0, 0, 0.1) 0 4px 8px 0;
    }
  `}render(){return o`
      <div class="container">
        <a class="back" href="/aiux/lux-hello/.widget-sandbox">← all widgets</a>
        <a class="bare-link" href="/aiux/lux-hello/.widget-sandbox-bare/x-dei-lux-hello-lux-hello-hello-world">widget only →</a>
        <p class="eyebrow">Widget</p>
        <h1>${i}</h1>
        <div class="meta">
          <code>&lt;x-dei-lux-hello-lux-hello-hello-world&gt;</code>
          <span>·</span>
          <span>widgets/${i}/index.js</span>
          <span>·</span>
          <span>SSR</span>
        </div>
        <div class="frame">
          <x-dei-lux-hello-lux-hello-hello-world></x-dei-lux-hello-lux-hello-hello-world>
        </div>
      </div>
    `}}l("aiux-widget-sandbox-x-dei-lux-hello-lux-hello-hello-world-page")(t);export{t as default};
//# sourceMappingURL=page-Bhq4yQY9.js.map
