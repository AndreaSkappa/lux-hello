import{css as e,html as o}from"lit";import{customElement as t}from"lit/decorators.js";import{AIUXElement as a}from"/aiux/assets/core/core.js";let i=[{name:"hello-world",tag:"x-dei-lux-hello-lux-hello-hello-world"}];class n extends a{static{this.styles=e`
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
      font-size: 28px;
      font-weight: 700;
      line-height: 1.18;
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
      gap: 16px;
    }
    .card {
      display: flex;
      flex-direction: column;
      gap: 8px;
      background: #ffffff;
      border: 1px solid #dddddd;
      border-radius: 14px;
      padding: 24px;
      color: #222222;
      font-weight: 400;
      transition: box-shadow 0.15s ease;
    }
    .card:hover {
      text-decoration: none;
      box-shadow:
        rgba(0, 0, 0, 0.02) 0 0 0 1px,
        rgba(0, 0, 0, 0.04) 0 2px 6px 0,
        rgba(0, 0, 0, 0.1) 0 4px 8px 0;
    }
    .card h2 {
      margin: 0;
      font-size: 16px;
      font-weight: 600;
      letter-spacing: 0;
      color: #222222;
    }
    .card .path {
      margin: 0;
      color: #6a6a6a;
      font-size: 14px;
      line-height: 1.43;
    }
    .card .open {
      margin-top: 8px;
      color: #ff385c;
      font-size: 14px;
      font-weight: 500;
    }
  `}render(){return o`
      <div class="container">
        <p class="eyebrow">aiux • widget sandbox</p>
        <h1>Widgets in this project</h1>
        <p class="subtitle">1 widget discovered. Edit any <code>widgets/&lt;name&gt;/index.js</code> — changes hot-reload.</p>
        <div class="grid">
          ${i.map(e=>o`
              <a class="card" href="${"/aiux/lux-hello/.widget-sandbox"}/${e.tag}">
                <h2>${e.name}</h2>
                <code>&lt;${e.tag}&gt;</code>
                <p class="path">widgets/${e.name}/index.js</p>
                <span class="open">Open →</span>
              </a>`)}
        </div>
      </div>
    `}}t("aiux-widget-sandbox-index-page")(n);export{n as default};
//# sourceMappingURL=page-Bd49AHyE.js.map
