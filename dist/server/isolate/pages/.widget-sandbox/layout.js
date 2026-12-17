!function(e,a,t){"use strict";class s extends t.AIUXAppLayoutElement{static{this.styles=e.css`
    :host {
      color-scheme: light;
      display: block;
      background: #ffffff;
      color: #222222;
      min-height: 100vh;
      font-family:
        Inter, -apple-system, system-ui, Roboto, 'Helvetica Neue', sans-serif;
    }
    header {
      height: 64px;
      background: #ffffff;
      border-bottom: 1px solid #dddddd;
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 32px;
    }
    .mark {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      color: #222222;
      font-size: 16px;
      font-weight: 600;
      letter-spacing: -0.01em;
    }
    .mark .orb {
      width: 24px;
      height: 24px;
      border-radius: 9999px;
      background: #ff385c;
      display: inline-block;
    }
    .mark .sub {
      color: #6a6a6a;
      font-weight: 400;
    }
    .badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 6px 12px;
      border: 1px solid #dddddd;
      border-radius: 9999px;
      font-size: 12px;
      font-weight: 500;
      color: #6a6a6a;
      background: #ffffff;
    }
    main {
      display: block;
    }
    footer {
      border-top: 1px solid #ebebeb;
      padding: 24px 32px;
      color: #6a6a6a;
      font-size: 13px;
    }
  `}renderLayout(){return e.html`
      <header>
        <span class="mark">
          <span class="orb"></span>
          aiux <span class="sub">· widget sandbox</span>
        </span>
        <span class="badge">dev · HMR</span>
      </header>
      <main id="main-content" tabindex="-1">${this.renderPage()}</main>
      <footer>Auto-generated dev sandbox · edits to widgets/ hot-reload</footer>
    `}}a.customElement("aiux-widget-sandbox-layout")(s)}(globalThis.__lit,globalThis.__lit,globalThis.__aiuxCore);
