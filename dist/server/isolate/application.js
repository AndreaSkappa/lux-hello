var __isolateModuleExports = (function (exports, aiuxComponentsNav, node_async_hooks, node_perf_hooks, lit, aiuxComponentsCore) {
  'use strict';

  var _documentCurrentScript = typeof document !== 'undefined' ? document.currentScript : null;
  var aiuxClient = {};

  /**
   * Request context via AsyncLocalStorage.
   *
   * Owns its own ALS instance — independent of components/core scope so it
   * works in proxy, router, and service layers without circular dependencies.
   *
   * Two modes:
   *   - runWithContext(ctx, fn)  — scoped to callback (auto-cleanup)
   *   - enterContext(ctx)        — sets context for current async chain
   *                                (use in middleware / hooks)
   */

  const als = new node_async_hooks.AsyncLocalStorage();

  function getContext() {
    return als.getStore() ?? null;
  }

  /**
   * Log record formatter with pluggable color adapters.
   *
   * Output format:  abc123 [10:30:00.123] [LEVEL] message  {key="value", key=42}
   *
   * Three built-in adapters:
   *   ansiColors — 256-color ANSI escapes for terminal output
   *   htmlColors — <span class="log-*"> for HTML rendering (lab pages, SSE)
   *   noColor    — plain text, no formatting
   */

  const RESET = '\x1b[0m';
  const fg = n => `\x1b[38;5;${n}m`;
  const bg = n => `\x1b[48;5;${n}m`;

  const ANSI_LEVEL = {
    TRACE: fg(243),
    DEBUG: fg(75),
    INFO: fg(78),
    WARN: fg(214),
    ERROR: fg(196),
    FATAL: `${fg(15)}${bg(196)}`
  };

  const ansiColors = {
    reqId: t => `${fg(180)}${t}${RESET}`,
    time: t => `${fg(139)}${t}${RESET}`,
    level: (sev, t) => `${ANSI_LEVEL[sev] ?? ''}${t}${RESET}`,
    body: t => t,
    props: t => `${fg(243)}${t}${RESET}`
  };

  const noColor = {
    reqId: t => t,
    time: t => t,
    level: (sev, t) => t,
    body: t => t,
    props: t => t
  };

  function getDefaultColors() {
    const noColorSet =
      typeof process !== 'undefined' &&
      // eslint-disable-next-line no-undef
      process.env.NO_COLOR != null &&
      // eslint-disable-next-line no-undef
      process.env.NO_COLOR !== '';
    return noColorSet ? noColor : ansiColors;
  }

  function formatValue(v) {
    return typeof v === 'string' ? `"${v}"` : v;
  }

  /**
   * Format a log record into a human-readable line.
   *
   * @param {object} record - OTel log record from Logger._emit()
   * @param {object} [colors=ansiColors|noColor] - Color adapter (ansiColors, htmlColors, or noColor). Defaults based on process.env.NO_COLOR
   * @returns {string} Formatted line ending with \n
   */
  function formatRecord(record, colors = getDefaultColors()) {
    const reqId = record.requestId ? record.requestId.slice(-6) : '------';
    const time = record.timestamp?.slice(0, 23).replace('T', ' ') ?? '';
    const level = (record.severityText ?? 'INFO').padEnd(5);

    const scope = record.scope ?? '';
    const bodyRaw = record.body ?? '';
    const body =
      scope && !bodyRaw.startsWith('[') ? `[${scope}] ${bodyRaw}` : bodyRaw;

    const attrs = record.attributes ?? {};
    const keys = Object.keys(attrs);
    const propsStr =
      keys.length > 0
        ? '  ' +
          colors.props(
            '{' + keys.map(k => `${k}=${formatValue(attrs[k])}`).join(', ') + '}'
          )
        : '';

    return (
      `${colors.reqId(reqId)} ` +
      `${colors.time(`[${time}]`)} ` +
      `${colors.level(record.severityText, `[${level}]`)} ` +
      `${colors.body(body)}` +
      `${propsStr}\n`
    );
  }

  /**
   * Human-readable text log processor.
   * Writes colored, formatted lines to stdout (all severity levels).
   * Used in local development (pnpm dev, Kind) where LOG_FORMAT is unset or 'text'.
   */

  class TextProcessor {
    emit(record) {
      process.stdout.write(formatRecord(record));
    }
  }

  /**
   * JSON log processor for deployed K8s environments (SnowsK8s).
   * Writes one JSON line per record to stdout, or stderr for ERROR/FATAL.
   * Flattens attributes and resource to top level for direct Splunk field indexing.
   * Used when LOG_FORMAT=json (set by Helm in lab and snc overlays).
   */
  class JsonProcessor {
    emit(record) {
      // Spread resource and attributes first so core fields cannot be overwritten
      const entry = {
        ...record.resource,
        ...record.attributes,
        timestamp: record.timestamp,
        level: record.severityText,
        severityNumber: record.severityNumber,
        message: record.body,
        scope: record.scope
      };

      if (record.requestId) entry.request_id = record.requestId;
      if (record.traceId) entry.trace_id = record.traceId;
      if (record.spanId) entry.span_id = record.spanId;

      const output = JSON.stringify(entry) + '\n';

      if (record.severityText === 'ERROR' || record.severityText === 'FATAL') {
        process.stderr.write(output);
      } else {
        process.stdout.write(output);
      }
    }
  }

  /**
   * Log processor architecture - pluggable output sinks.
   *
   * Format-specific processors live in their own files:
   *   text-processor.js  - TextProcessor (colored human-readable, local dev)
   *   json-processor.js  - JsonProcessor (single-line JSON, Splunk/K8s)
   *
   * This module provides the processor registry (set/get) and a factory
   * function (createOutputProcessor) that selects the right processor
   * based on the LOG_FORMAT env var.
   */

  let _processor = null;

  function getProcessor() {
    return (_processor ??= createOutputProcessor());
  }

  /**
   * Create a new output processor based on LOG_FORMAT env var.
   * Defaults to TextProcessor for local dev where LOG_FORMAT is unset.
   * Helm sets LOG_FORMAT=json for deployed K8s environments.
   */
  function createOutputProcessor() {
    switch (process.env.LOG_FORMAT) {
      case 'json':
        return new JsonProcessor();
      case 'text':
      default:
        return new TextProcessor();
    }
  }

  /**
   * OTel severity levels mapped to their specification-defined numbers.
   * @see https://opentelemetry.io/docs/specs/otel/logs/data-model/#severity-fields
   */
  const SeverityNumber = Object.freeze({
    TRACE: 1,
    DEBUG: 5,
    INFO: 9,
    WARN: 13,
    ERROR: 17,
    FATAL: 21
  });

  const LEVELS = Object.freeze([
    'trace',
    'debug',
    'info',
    'warn',
    'error',
    'fatal'
  ]);

  const LEVEL_TO_NUMBER = Object.freeze(
    Object.fromEntries(
      LEVELS.map(level => [level, SeverityNumber[level.toUpperCase()]])
    )
  );

  function severityText(level) {
    return level.toUpperCase();
  }

  function severityNumber(level) {
    const num = LEVEL_TO_NUMBER[level];
    if (num === undefined) {
      throw new TypeError(
        `Invalid severity level: "${level}". Must be one of: ${LEVELS.join(', ')}`
      );
    }
    return num;
  }

  /**
   * Per-request WARN+ log capture for `?sysparm_render_server_error=true`.
   *
   * Main thread only: server-timing.js puts a `logCapture` array on the
   * request's ALS context and the logger pushes into it. The page tail renders
   * it as a debug banner (buildCapturedLogBanner in aiux-commons).
   *
   * Ambient logs from SSR worker threads are deliberately NOT captured. Isolate
   * console output reaches the worker logger stamped with
   * `globalThis.__activeRequestId`, one global per isolate shared by every
   * concurrent operation, so it can carry another request's id (DEF0878117) —
   * capturing on it would render one user's error text on another user's page.
   * Worker-side failures reach the banner only as records built from the task's
   * own result (see task-error-records.js in aiux-commons), merged here with
   * appendCapturedLogs().
   */

  // Bounds per-request memory when a request opts into log capture.
  const MAX_CAPTURED_LOGS = 50;

  /**
   * Called by the logger for every WARN+ record.
   * @param {object} record - Fully built log record
   * @param {object|null} ctx - Current ALS context
   */
  function captureRecord(record, ctx) {
    const target = ctx?.logCapture;
    if (!target || target.length >= MAX_CAPTURED_LOGS) return;
    target.push(record);
  }

  /**
   * Structured logger with Pino-like DX and OTel-compliant output.
   *
   * Usage:
   *   const log = createLogger('proxy', { 'service.name': 'aiux-proxy' });
   *   log.info('started');
   *   log.info({ port: 80 }, 'Listening');
   *
   *   const reqLog = log.child({ requestId: 'abc' });
   *   reqLog.warn({ latency: 120 }, 'Slow response');
   */


  /**
   * @typedef {(attrsOrMsg: string | Record<string, unknown>, msg?: string) => void} LogFn
   */

  /**
   * @typedef {object} Logger
   * @property {LogFn} trace
   * @property {LogFn} debug
   * @property {LogFn} info
   * @property {LogFn} warn
   * @property {LogFn} error
   * @property {LogFn} fatal
   * @property {(attrs: Record<string, unknown>) => Logger} child
   */

  // Cache deployment context at module load - these env vars never change at runtime.
  // Uses globalThis.process (not bare process) because this module is isomorphic -
  // in the browser, process is undefined and the optional chain safely returns null.
  const _deploymentEnv = globalThis.process?.env?.ENV_NAME || null;
  const _envType = globalThis.process?.env?.ENV_TYPE || null;

  // LOG_LEVEL is set on every Helm deployment. Unset or unrecognised keeps the
  // log-everything default rather than throwing at import time.
  const _envLevel = globalThis.process?.env?.LOG_LEVEL?.toLowerCase();
  /** @type {number} */
  let _minLevel = LEVELS.includes(_envLevel) ? severityNumber(_envLevel) : 0;

  class Logger {
    constructor(scope, resource, bindings) {
      this._scope = scope;
      this._resource = resource;
      this._bindings = bindings;
    }

    child(attrs) {
      return new Logger(this._scope, this._resource, {
        ...this._bindings,
        ...attrs
      });
    }

    _emit(level, attrsOrMsg, msg) {
      const num = severityNumber(level);
      if (num < _minLevel) return;

      const [attrs, body] =
        typeof attrsOrMsg === 'string' ? [{}, attrsOrMsg] : [attrsOrMsg, msg];

      const ctx = getContext();
      const record = {
        timestamp: new Date().toISOString(),
        severityText: severityText(level),
        severityNumber: num,
        body,
        resource: this._resource,
        scope: this._scope,
        attributes: {...this._bindings, ...attrs}
      };

      if (ctx?.requestId) record.requestId = ctx.requestId;
      if (!record.requestId && record.attributes.requestId) {
        record.requestId = record.attributes.requestId;
        delete record.attributes.requestId;
      }
      if (ctx?.traceId) record.traceId = ctx.traceId;
      if (ctx?.spanId) record.spanId = ctx.spanId;
      if (ctx?.parentSpanId) record.parentSpanId = ctx.parentSpanId;
      // Emitted as `source_instance` (not `host`): in a shared off-glide
      // deployment the origin host IS the originating ServiceNow instance, but
      // `host` collides with Splunk's reserved metadata field (pod/container
      // host) and gets shadowed at index time, hiding per-instance attribution.
      if (ctx?.originHost) record.attributes.source_instance = ctx.originHost;
      // Truncate to 8 chars so as to avoid logging live JSESSIONID verbatim —
      // opaque enough to grep/correlate logs by session
      if (ctx?.sessionId)
        record.attributes.session_id = ctx.sessionId?.slice(0, 8);
      if (ctx?.clientIp) record.attributes.client_ip = ctx.clientIp;

      if (_deploymentEnv) record.attributes.deployment_env = _deploymentEnv;
      if (_envType) record.attributes.env_type = _envType;

      // Per-request WARN+ capture for `?sysparm_render_server_error=true`; the
      // page tail renders it as a banner. See log-capture.js.
      if (num >= SeverityNumber.WARN) captureRecord(record, ctx);

      getProcessor().emit(record);
    }
  }

  for (const level of LEVELS) {
    Logger.prototype[level] = function (attrsOrMsg, msg) {
      this._emit(level, attrsOrMsg, msg);
    };
  }

  /**
   * @param {string} scope
   * @param {Record<string, unknown>} [resource]
   * @param {Record<string, unknown>} [bindings]
   * @returns {Logger}
   */
  function createLogger(scope, resource = {}, bindings = {}) {
    return /** @type {Logger} */ (new Logger(scope, resource, bindings));
  }

  /**
   * W3C Trace Context utilities.
   *
   * Implements traceparent header parsing/formatting per
   * https://www.w3.org/TR/trace-context/#traceparent-header
   *
   * Format: 00-<traceId 32hex>-<spanId 16hex>-<flags 2hex>
   *
   * Isomorphic — uses globalThis.crypto (available in Node >=15 and all
   * modern browsers) so this module works in both environments without
   * any node:crypto import.
   */


  Array.from({length: 256}, (_, i) =>
    i.toString(16).padStart(2, '0')
  );

  // Span IDs are drawn from one pooled random buffer rather than a fresh
  // getRandomValues() call each: a span is minted per fetch, request and proxy
  // hop, and the per-call allocation, crypto call and Array.from/join cost
  // ~1.8 µs against ~60 ns pooled. Span IDs only need to be unique, not secret.
  const SPAN_POOL = new Uint8Array(4096);
  SPAN_POOL.length;

  /**
   * Shared SSR-environment helper used by every service in this package.
   *
   * Each service has methods that must be no-ops on the server (DOM mutations,
   * fetch calls, listener registration). The check is the same everywhere:
   *
   *   1. `isServer` from `lit` — set by `@lit-labs/ssr` during server render.
   *   2. `globalThis.window` — defensive fallback for environments where
   *      `isServer` isn't reliable (workers, Vitest's Node env, etc.).
   *
   * Internal module — not exported from `src/index.js`.
   *
   * @module services/_ssr
   */


  /** @returns {boolean} `true` when running in a real browser context */
  const isBrowser = () => !lit.isServer && Boolean(globalThis.window);

  /**
   * Location Service — simplified API for route access and navigation from
   * pages, layouts, and components. Mirrors the aiux-kit `locationService`
   * shape so consumer code (handlers, controllers) can be moved between the
   * two runtimes without surface changes.
   *
   * Read methods proxy `window.location`, `window.__ROUTE_PARAMS__`, and
   * `history.state`. Navigation delegates to the global router installed by
   * the app layout. Search-param and hash mutations go through `history`
   * directly — they do not trigger CSR navigation, only update the URL.
   *
   * SSR-safe: when `window` is unavailable (server render, worker init), every
   * method is a no-op and returns a sensible default (`undefined`, `{}`, or
   * `() => {}` for the unsubscribe-returning methods).
   *
   * @example
   *   import {locationService} from '@servicenow/aiux/aiux-components-core';
   *   const id = locationService.searchParam('sys_id');
   *   locationService.navigate('/details/abc');
   *   const off = locationService.subscribe((route, prev) => { ... });
   */


  // createLogger directly, not getLogger from @servicenow/aiux-components-core —
  // aiux-components-core re-exports this service, so that import is circular
  // (same reasoning as jelly-loader.js).
  const log = createLogger('location-service');

  const ROUTE_CHANGED = 'aiux:route-changed';

  /** Methods that must always return a function (unsubscribe shape). */
  const RETURNS_FUNCTION = new Set([
    'subscribe',
    'onBeforeNavigate',
    'onHashChange'
  ]);

  /** Methods that must always return an object. */
  const RETURNS_OBJECT = new Set([
    'params',
    'search',
    'state',
    'getUIStates',
    'createRouteContext',
    'workspace'
  ]);

  const NOOP$1 = () => {};

  /**
   * Reads that can mix the pending target's URL with the previous page's route
   * globals while an early-committed navigation is pending. Logged at DEBUG so
   * a misbehaving reader can be found; direct `window.location` reads can't be
   * intercepted.
   */
  const ROUTE_READS = new Set([
    'path',
    'pathWithoutExperience',
    'fullPath',
    'page',
    'pagePattern',
    'pagePathIdentifier',
    'workspace',
    'params',
    'param',
    'getPatternParam',
    'search',
    'searchParam',
    'hasSearchParam',
    'getUIStates',
    'matches',
    'url',
    'absUrl',
    'state',
    'createRouteContext'
  ]);

  /**
   * Compute the path with the app's basePath stripped. Falls back to the raw
   * pathname when `window.__BASE_PATH__` isn't set (e.g. examples that boot
   * without the app-layout setup). Normalizes the root alias to the configured
   * landing page via withLandingDefault (imported from @servicenow/aiux-client).
   */
  function pathWithoutBase() {
    const pathname = window.location.pathname;
    const base = window.__BASE_PATH__ || '';
    const stripped =
      base && pathname.startsWith(base)
        ? pathname.slice(base.length) || '/'
        : pathname;
    return aiuxClient.withLandingDefault(stripped);
  }

  // ---------------------------------------------------------------------------
  // Workspace route identity
  //
  // `/workspace/now/<app>/<page>[/params/...]` routes are framed UXF content —
  // `window.__ROUTE_PARAMS__`/`__PAGE_PATH__` describe the `/workspace/*` splat
  // route itself, not the app/page inside the frame, so a plain path string
  // can't answer "which workspace app/page is this" the way `page()` answers
  // it for every other route. `page()` keeps its existing string-only
  // contract unchanged (mirrors aiux-kit's `route.page`, confirmed with the
  // Page Insights consumer that a separate accessor is acceptable); the
  // `workspace()` accessor below answers that question instead, additively.
  //
  // The real app identity (a sys_ux_page_registry sys_id, not the URL's
  // `now/<app>` slug) lives in `localStorage[WORKSPACE_TOOLBAR_ITEMS_KEY]`,
  // written by components/nav's `storeWorkspaceToolbarItems()`
  // (menu-helper.js) whenever the workspace's L1 chrome toolbar is fetched.
  //
  // The key is duplicated here, not imported, because components/nav depends
  // on this package (@servicenow/aiux-services) — importing menu-helper.js
  // back would be circular. Keep this in sync with menu-helper.js's
  // TOOLBAR_ITEMS_KEY if that constant's value ever changes.
  // ---------------------------------------------------------------------------

  const WORKSPACE_TOOLBAR_ITEMS_KEY = 'aiux.nav.workspace.toolbarItems';

  /**
   * @returns {Array<{basePath: string, pageRegistryId: string}>|null}
   */
  function readWorkspaceToolbarItems() {
    if (!isBrowser() || !window.localStorage) return null;
    try {
      const raw = window.localStorage.getItem(WORKSPACE_TOOLBAR_ITEMS_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : null;
    } catch {
      return null;
    }
  }

  /**
   * Finds the stored workspace entry that owns a workspace-relative path
   * (e.g. "now/cmdb/insights"), preferring the longest matching `basePath` so
   * nested workspace scopes resolve to their most specific owner rather than
   * whichever entry happens to come first (mirrors nav's
   * findWorkspaceForPath/DEF0899905 reasoning).
   *
   * @param {Array<{basePath: string}>|null} entries
   * @param {string} workspacePath
   */
  function findWorkspaceEntryForPath(entries, workspacePath) {
    if (!workspacePath || !Array.isArray(entries)) return null;
    let best = null;
    for (const entry of entries) {
      const basePath = entry?.basePath;
      if (!basePath) continue;
      const matches =
        workspacePath === basePath || workspacePath.startsWith(`${basePath}/`);
      if (matches && (!best || basePath.length > best.basePath.length)) {
        best = entry;
      }
    }
    return best;
  }

  /**
   * Shapes a basePath-relative workspace page path (e.g. "list/incident",
   * "record/incident/<sys_id>", "sub/record/incident/<sys_id>", "insights")
   * into the `<route>-<table>` pageId form the platform's own usage-analytics
   * overlay uses (ported from polaris-app-shell's `getWorkspaceUrl` —
   * `selectedContentUtil.js`). That function reads `{route, fields.table}`
   * off a live `selectedContent` object; karuna's workspace URLs already
   * encode both in the path itself for list/record routes (the same pattern
   * `extractTableFromPath` in core-ui's workspace page relies on), so this
   * derives the identical shape from the URL alone — no live event needed.
   * Any other route shape falls back to its bare first segment, matching
   * `getWorkspaceUrl`'s own `pageName ?? route` fallback.
   *
   * Also the shape core-ui's own `/list/<table>` and `/record/<table>[/<id>]`
   * routes use, so callers outside this file (nav's Page Insights) share one
   * implementation instead of copying it.
   *
   * @param {string} pageWithoutParams
   */
  function derivePlatformPageId(pageWithoutParams) {
    const [first, second, third] = pageWithoutParams.split('/');
    if (first === 'record' && second) return `record-${second}`;
    if (first === 'sub' && second === 'record' && third) {
      return `sub-record-${third}`;
    }
    if (first === 'list' && second) return `list-${second}`;
    return first || '';
  }

  /**
   * True while the router has committed a navigation's URL early
   * (DEF0909771) and the target page hasn't rendered —
   * the URL describes the target while the previous page is still mounted.
   */
  function isUrlCommitPending() {
    return aiuxClient.getGlobalRouter()?.isUrlCommitPending === true;
  }

  /**
   * Apply a partial param update to current search params and commit via
   * pushState/replaceState. Setting a value to null/undefined removes the key.
   *
   * Dropped while an early-committed navigation is pending: the write would
   * come from the previous page, land on the target's entry, and be silently
   * overwritten by the router's final commit anyway.
   *
   * @param {Record<string, string | number | boolean | null | undefined>} params
   * @param {{replace?: boolean, state?: any, method?: string}} options
   */
  function applySearchParamUpdate(
    params,
    {replace = false, state, method = 'applySearchParamUpdate'} = {}
  ) {
    if (isUrlCommitPending()) {
      log.warn(
        {
          pending_path: window.location.pathname,
          dropped_params: Object.keys(params),
          method
        },
        '[location-service] search-param write dropped during pending navigation'
      );
      return;
    }
    const current = aiuxClient.parseQueryString(window.location.search);
    for (const [key, value] of Object.entries(params)) {
      if (value === null || value === undefined) {
        delete current[key];
      } else {
        current[key] = String(value);
      }
    }
    const queryString = aiuxClient.buildQueryString(current);
    const newUrl = `${window.location.pathname}${queryString}${window.location.hash}`;
    const nextState = state ?? history.state;
    if (replace) {
      history.replaceState(nextState, '', newUrl);
    } else {
      history.pushState(nextState, '', newUrl);
    }
  }

  // ---------------------------------------------------------------------------
  // Hash segment encoding
  //
  // A hash like `#a/foo?x=1&b/bar` decodes to:
  //   { a: 'foo?x=1', b: 'bar' }
  // Each segment is `<resourceName>` optionally followed by `/<path>` and/or
  // `?<query>`. Segments are joined with `&` so a single resource's content
  // can include `/`, `?`, `=` without escaping.
  // ---------------------------------------------------------------------------

  function parseHashSegments(hash) {
    const map = new Map();
    if (!hash) return map;
    const stripped = hash.startsWith('#') ? hash.slice(1) : hash;
    if (!stripped) return map;
    // Default resource (empty-string key): hash starts with '?' (e.g. #?chat_mode=OMNI).
    // aiux-kit stores these as key '' with value '?chat_mode=OMNI'.
    if (stripped.startsWith('?')) {
      map.set('', `?${stripped.slice(1)}`);
      return map;
    }
    for (const raw of stripped.split('&')) {
      if (!raw) continue;
      // Resource name is everything up to the first `/` or `?`, whichever comes first.
      const slash = raw.indexOf('/');
      const qmark = raw.indexOf('?');
      let cut;
      if (slash === -1 && qmark === -1) cut = raw.length;
      else if (slash === -1) cut = qmark;
      else if (qmark === -1) cut = slash;
      else cut = Math.min(slash, qmark);
      const name = raw.slice(0, cut);
      const value = raw.slice(cut);
      if (name) map.set(name, value);
    }
    return map;
  }

  function serializeHashSegments(map) {
    const parts = [];
    for (const [name, value] of map) {
      if (name === '') {
        // Default resource: emit raw value (already has leading '?')
        parts.push(value);
      } else {
        parts.push(`${name}${value}`);
      }
    }
    return parts.length === 0 ? '' : `#${parts.join('&')}`;
  }

  function commitHash(newHash, replace = true, state) {
    const newUrl = `${window.location.pathname}${window.location.search}${newHash}`;
    const nextState = state ?? history.state;
    if (replace) {
      history.replaceState(nextState, '', newUrl);
    } else {
      history.pushState(nextState, '', newUrl);
    }
    // Manually fire hashchange — pushState/replaceState don't trigger it.
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  }

  // ---------------------------------------------------------------------------
  // Hash-change subscription registry
  //
  // Single shared `hashchange` listener installed lazily on first subscribe.
  // Subscribers register against a `resourceName` (or `null` for "the whole
  // hash"). On each event the listener parses the hash once, walks every
  // keyed-subscriber set, and invokes callbacks only for resources whose value
  // changed.
  // ---------------------------------------------------------------------------

  /** Sentinel key for `resourceName === null` ("listen to whole hash"). */
  const ALL_HASH = Symbol('all-hash');

  /** Map<resourceKey, Set<callback>> */
  const _hashSubscribers = new Map();

  /** Map<resourceKey, lastSeenValue> — for diffing on each event. */
  const _hashLastValues = new Map();

  /**
   * Track the window the listener is bound to, not just a boolean. In tests,
   * `globalThis.window` is replaced between cases — a boolean would leave the
   * listener on the *old* window, so events on the new window wouldn't reach
   * the registry. In production this only ever evaluates to one window.
   */
  let _hashListenerWindow = null;

  function readHashValue(resourceKey) {
    if (resourceKey === ALL_HASH) return window.location.hash;
    const segments = parseHashSegments(window.location.hash);
    return segments.get(resourceKey) ?? null;
  }

  function notifyHashSubscribers() {
    for (const [resourceKey, callbacks] of _hashSubscribers) {
      const oldValue = _hashLastValues.get(resourceKey);
      const newValue = readHashValue(resourceKey);
      if (oldValue === newValue) continue;
      _hashLastValues.set(resourceKey, newValue);
      for (const cb of callbacks) {
        try {
          cb(newValue, oldValue ?? null);
        } catch (err) {
          console.error('[locationService] onHashChange callback error:', err);
        }
      }
    }
  }

  function ensureHashListener() {
    if (_hashListenerWindow === globalThis.window) return;
    // Window swapped (test isolation only). Drop stale per-window state and
    // bind a fresh listener; old subscribers belonged to the old window.
    _hashListenerWindow = globalThis.window;
    _hashSubscribers.clear();
    _hashLastValues.clear();
    globalThis.window.addEventListener('hashchange', notifyHashSubscribers);
  }

  // ---------------------------------------------------------------------------
  // Route-change subscription registry
  //
  // Single shared `aiux:route-changed` listener installed lazily on first
  // subscribe. Mirrors the hash-change registry above and aiux-kit's
  // `locationService.subscribe` pattern (one Set, one listener, fan-out).
  // ---------------------------------------------------------------------------

  /** Set<callback> */
  const _routeSubscribers = new Set();

  /** Per-window listener tracking — same rationale as `_hashListenerWindow`. */
  let _routeListenerWindow = null;

  function readCurrentRoute() {
    return createRouteContextFromUrl(window.location.href, {
      state: history.state ?? null,
      params: {...(window.__ROUTE_PARAMS__ || {})}
    });
  }

  function notifyRouteSubscribers(event) {
    // Router-dispatched events carry both route and previousRoute in the
    // detail. If something else dispatched the event without a detail (tests,
    // synthetic triggers), fall back to a current snapshot with no previous.
    const route = event?.detail?.route ?? readCurrentRoute();
    const previousRoute = event?.detail?.previousRoute ?? null;
    for (const cb of _routeSubscribers) {
      try {
        cb(route, previousRoute);
      } catch (err) {
        console.error('[locationService] subscribe callback error:', err);
      }
    }
  }

  function ensureRouteListener() {
    if (_routeListenerWindow === globalThis.window) return;
    // Window swapped (test isolation). Drop stale subscribers and bind fresh.
    _routeListenerWindow = globalThis.window;
    _routeSubscribers.clear();
    globalThis.window.addEventListener(ROUTE_CHANGED, notifyRouteSubscribers);
  }

  function subscribeRoute(callback) {
    ensureRouteListener();
    _routeSubscribers.add(callback);

    // Initial fire with current route, matching aiux-kit semantics.
    try {
      callback(readCurrentRoute(), null);
    } catch (err) {
      console.error('[locationService] subscribe initial callback error:', err);
    }

    return () => _routeSubscribers.delete(callback);
  }

  function subscribeHash(resourceName, callback) {
    ensureHashListener();
    const resourceKey = resourceName === null ? ALL_HASH : resourceName;

    if (!_hashSubscribers.has(resourceKey)) {
      _hashSubscribers.set(resourceKey, new Set());
      _hashLastValues.set(resourceKey, readHashValue(resourceKey));
    }
    _hashSubscribers.get(resourceKey).add(callback);

    // Initial fire with current value, matching aiux-kit semantics.
    try {
      callback(readHashValue(resourceKey), null);
    } catch (err) {
      console.error(
        '[locationService] onHashChange initial callback error:',
        err
      );
    }

    return () => {
      const set = _hashSubscribers.get(resourceKey);
      if (!set) return;
      set.delete(callback);
      if (set.size === 0) {
        _hashSubscribers.delete(resourceKey);
        _hashLastValues.delete(resourceKey);
      }
    };
  }

  // ---------------------------------------------------------------------------
  // Route context construction
  //
  // Parses a URL string into a route-shaped object mirroring aiux-kit's
  // RouteContext. This is the single source of truth for the shape passed to
  // `subscribe()` callbacks (current URL + live state/params) and the shape
  // returned by `createRouteContext(url)` (arbitrary URL, empty state/params).
  //
  // The returned object is frozen and self-contained — it doesn't read from
  // window after construction, so consumers can hold on to it across
  // navigations to compare "before/after" state.
  //
  // Naming note: this runtime uses `path` for the basePath-stripped path (the
  // karuna convention) and `fullPath` for the raw pathname. aiux-kit uses the
  // opposite — `path` is raw, `pathWithoutExperience` is stripped. Both names
  // are exposed here so consumer code from either runtime keeps working.
  // ---------------------------------------------------------------------------

  function createRouteContextFromUrl(url, options = {}) {
    const {state = null, params: routeParams = {}} = options;
    const base = window.__BASE_PATH__ || '';
    const parsed = new URL(url, window.location.origin);
    const fullPath = parsed.pathname;

    const strippedPath =
      base && fullPath.startsWith(base)
        ? fullPath.slice(base.length) || '/'
        : fullPath;

    const pathWithoutExperience = aiuxClient.withLandingDefault(strippedPath);

    const baseSegments = base.split('/').filter(Boolean);
    const experience = baseSegments.at(-1) || '';

    const page = pathWithoutExperience.startsWith('/')
      ? pathWithoutExperience.slice(1)
      : pathWithoutExperience;
    const pagePathIdentifier = page.split('/')[0] || '';

    const queryObj = aiuxClient.parseQueryString(parsed.search);
    const hashMap = parseHashSegments(parsed.hash);

    return Object.freeze({
      // Path family
      path: pathWithoutExperience,
      pathWithoutExperience,
      fullPath,

      // Page identity
      page,
      pagePathIdentifier,
      experience,

      // Path params — server-resolved at request time; empty for arbitrary URLs
      params: routeParams,
      patternParams: routeParams,

      // Search / query — plain object form (karuna convention)
      query: queryObj,
      searchParams: queryObj,
      uiState: queryObj,

      // Hash
      hashMap,
      hash: parsed.hash,

      // History state
      state,

      // Helpers
      getParam: key =>
        Object.prototype.hasOwnProperty.call(routeParams, key)
          ? routeParams[key]
          : null,
      getPatternParam: key =>
        Object.prototype.hasOwnProperty.call(routeParams, key)
          ? routeParams[key]
          : null,
      getQuery: key =>
        Object.prototype.hasOwnProperty.call(queryObj, key)
          ? queryObj[key]
          : null,
      hasQuery: key => Object.prototype.hasOwnProperty.call(queryObj, key),
      getHashSegment: name => (hashMap.has(name) ? hashMap.get(name) : null),
      hasHashSegment: name => hashMap.has(name)
    });
  }

  /**
   * Normalize a navigate()/replace() argument into a path string. Either a string
   * path or a route descriptor `{pagePath, query, hash}`. `query` may be a
   * string ("a=1&b=2") or a plain object ({a: 1}); `hash` may include a leading
   * "#". String inputs pass through unchanged.
   *
   * @param {string | {pagePath?: string, query?: string|object, hash?: string}} input
   * @returns {string}
   */
  function normalizeNavInput(input) {
    if (!input || typeof input !== 'object') return input;
    const {pagePath = '', query = '', hash = ''} = input;
    let built = pagePath || '';
    if (query) {
      const qs =
        typeof query === 'string'
          ? query.startsWith('?')
            ? query
            : `?${query}`
          : aiuxClient.buildQueryString(query);
      built += qs;
    }
    if (hash) {
      built += hash.startsWith('#') ? hash : `#${hash}`;
    }
    return built;
  }

  /**
   * Append an options-level query object to a URL that may already carry its own
   * query string and/or hash. Guards against producing a malformed double query
   * (e.g. `/p?x=1?y=2`) when both the path and `options.query` supply params: the
   * second set is merged with `&`, and inserted before any existing hash so the
   * resulting URL stays well-formed.
   *
   * @param {string} url - URL that may already contain `?query` and/or `#hash`
   * @param {object} [query] - Extra params from `navigate()` options
   * @returns {string}
   */
  function appendQuery(url, query) {
    const qs = aiuxClient.buildQueryString(query); // '?a=1&b=2' or ''
    if (!qs) return url;
    const hashIndex = url.indexOf('#');
    const hash = hashIndex === -1 ? '' : url.slice(hashIndex);
    const beforeHash = hashIndex === -1 ? url : url.slice(0, hashIndex);
    const separator = beforeHash.includes('?') ? '&' : '?';
    return `${beforeHash}${separator}${qs.slice(1)}${hash}`;
  }

  // ---------------------------------------------------------------------------
  // Service implementation (raw — wrapped with SSR guard at the bottom)
  // ---------------------------------------------------------------------------

  const _locationService = {
    // ============================================
    // Route Getters
    // ============================================

    /** @returns {string} Path without app basePath (e.g. "/home") */
    path: () => pathWithoutBase(),

    /**
     * @returns {string} Path with the experience (basePath) prefix stripped.
     *   Alias of `path()` — provided for parity with aiux-kit's router API so
     *   consumer code can be ported without renames.
     */
    pathWithoutExperience: () => pathWithoutBase(),

    /** @returns {string} Full path including basePath (e.g. "/aiux/aict/home") */
    fullPath: () => window.location.pathname,

    /**
     * @returns {string} App basename (e.g. "aict"). Best-effort — derived from
     *   `window.__BASE_PATH__` when set; empty string otherwise.
     */
    experience: () => {
      const base = window.__BASE_PATH__ || '';
      if (!base) return '';
      // basePath shape: "/aiux/aict" → return last non-empty segment
      const segments = base.split('/').filter(Boolean);
      return segments.at(-1) || '';
    },

    /**
     * @returns {string} The concrete page portion of the URL — the path with
     *   the app basePath stripped and the leading "/" removed. For URL
     *   `/aiux/aict/list/incident` with basePath `/aiux/aict` this returns
     *   `"list/incident"`. Mirrors aiux-kit's `route.page`.
     *
     *   For the route *pattern* (e.g. `"list/:table"`), see `pagePattern()`.
     *
     *   Unchanged for `/workspace/*` routes too (returns the raw
     *   `/workspace/...` path with the leading slash stripped) — see
     *   `workspace()` for the resolved app/page identity inside the frame.
     */
    page: () => {
      const stripped = pathWithoutBase();
      return stripped.startsWith('/') ? stripped.slice(1) : stripped;
    },

    /**
     * @returns {{appRoute: string, page: string, pageId: string, applicationId: string|null}|{}}
     *   Workspace-aware route identity for `/workspace/now/<app>/<page>[/params/...]`
     *   routes — for consumers (e.g. Page Insights) that need the registry
     *   `applicationId` and a shaped `pageId` for the app/page inside the UXF
     *   frame, which `page()` can't describe (confirmed additive, not a
     *   `page()` change: the Page Insights consumer is fine calling a
     *   separate accessor). Returns `{}` for non-workspace routes.
     *
     *   `applicationId` is the sys_ux_page_registry sys_id for the app (the
     *   same id UXA metadata reports as "application id"), read from the
     *   registry data nav's sidebar caches in `localStorage`. `pageId` is
     *   `<route>-<table>` shaped (e.g. "list-incident", "record-incident",
     *   "sub-record-incident"), matching the real platform's usage-analytics
     *   overlay naming (see `derivePlatformPageId`).
     *
     *   Deterministic by route shape, not by async cache state: a
     *   `/workspace/*` route always returns the object (never `{}` or a
     *   partial shape based on timing), even before the workspace's registry
     *   entry has been cached (e.g. a hard refresh before nav's sidebar
     *   finishes loading its toolbar) — `applicationId` is `null` and
     *   `appRoute`/`pageId` are a best-effort naive split in that case.
     */
    workspace: () => {
      const stripped = pathWithoutBase();
      if (!stripped.startsWith('/workspace/')) return {};

      const workspacePath = stripped.slice('/workspace/'.length);
      const entry = findWorkspaceEntryForPath(
        readWorkspaceToolbarItems(),
        workspacePath
      );

      if (entry) {
        const page = workspacePath
          .slice(entry.basePath.length)
          .replace(/^\//, '');
        const pageWithoutParams = page.split('/params/')[0] || '';
        return {
          appRoute: entry.basePath,
          page,
          pageId: derivePlatformPageId(pageWithoutParams),
          applicationId: entry.pageRegistryId ?? null
        };
      }

      // No cached registry entry for this basePath yet — still return the
      // full object shape, with a naive one-segment app/page split and no
      // applicationId, rather than {} or a partial shape.
      const naiveMatch = workspacePath.match(/^(now\/[^/]+)\/(.*)$/);
      const appRoute = naiveMatch ? naiveMatch[1] : workspacePath;
      const page = naiveMatch ? naiveMatch[2] : '';
      const pageWithoutParams = page.split('/params/')[0] || '';
      return {
        appRoute,
        page,
        pageId: page ? derivePlatformPageId(pageWithoutParams) : '',
        applicationId: null
      };
    },

    /**
     * @returns {string} The route pattern matched for the current page (e.g.
     *   `"/list/:table"`). Useful for analytics / "what page template am I on"
     *   when you don't care about the concrete params. Empty string if the
     *   app layout hasn't published `window.__PAGE_PATH__`.
     */
    pagePattern: () => window.__PAGE_PATH__ || '',

    /**
     * @returns {string} First non-empty segment of the basePath-stripped path.
     *   Mirrors aiux-kit's `router.pagePathIdentifier` — used for telemetry to
     *   group dynamic pages (e.g. `/knowledge/abc123` → `"knowledge"`).
     */
    pagePathIdentifier: () => {
      const stripped = pathWithoutBase();
      const noLead = stripped.startsWith('/') ? stripped.slice(1) : stripped;
      return noLead.split('/')[0] || '';
    },

    /** @returns {Record<string, string>} All path params from the matched route */
    params: () => ({...(window.__ROUTE_PARAMS__ || {})}),

    /** @returns {string|null} Single path param, or null if not present */
    param: key => {
      const all = window.__ROUTE_PARAMS__ || {};
      return Object.prototype.hasOwnProperty.call(all, key) ? all[key] : null;
    },

    /**
     * @returns {string|null} Single path param. Alias of `param()` for parity
     *   with aiux-kit, where `patternParams` (client-side URLPattern groups)
     *   and `params` (server-resolved) were distinct. Karuna resolves params
     *   on the server only, so both names point at the same source.
     */
    getPatternParam: key => {
      const all = window.__ROUTE_PARAMS__ || {};
      return Object.prototype.hasOwnProperty.call(all, key) ? all[key] : null;
    },

    /** @returns {Record<string, string>} All search params parsed */
    search: () => aiuxClient.parseQueryString(window.location.search),

    /** @returns {string|null} Single search param value, or null */
    searchParam: key => {
      const params = aiuxClient.parseQueryString(window.location.search);
      return Object.prototype.hasOwnProperty.call(params, key)
        ? params[key]
        : null;
    },

    /** @returns {boolean} Whether the search param exists */
    hasSearchParam: key => {
      const params = aiuxClient.parseQueryString(window.location.search);
      return Object.prototype.hasOwnProperty.call(params, key);
    },

    /**
     * Batched read of multiple search params.
     * @param {string[]} keys
     * @returns {Record<string, string|null>} Map of key → value (or null when
     *   the key is absent). Useful when a component depends on several params.
     */
    getUIStates: keys => {
      const params = aiuxClient.parseQueryString(window.location.search);
      const out = {};
      for (const key of keys || []) {
        out[key] = Object.prototype.hasOwnProperty.call(params, key)
          ? params[key]
          : null;
      }
      return out;
    },

    /**
     * Test whether the current page path matches a URLPattern-style pattern
     * (segments prefixed with `:` are treated as wildcards). Matches segment
     * counts strictly. Mirrors aiux-kit's `router.matches()`.
     *
     * @param {string} pattern - e.g. `"/list/:table"`
     * @returns {boolean}
     */
    matches: pattern => {
      if (!pattern) return false;
      const currentSegments = pathWithoutBase().split('/').filter(Boolean);
      const patternSegments = pattern.split('/').filter(Boolean);
      if (currentSegments.length !== patternSegments.length) return false;
      return patternSegments.every(
        (segment, i) => segment.startsWith(':') || segment === currentSegments[i]
      );
    },

    /** @returns {string} Relative URL: path (without basePath) + search + hash */
    url: () =>
      `${pathWithoutBase()}${window.location.search}${window.location.hash}`,

    /** @returns {string} Absolute URL */
    absUrl: () => window.location.href,

    // ============================================
    // Navigation
    // ============================================

    /**
     * Navigate to a path. Uses the global router for CSR when available;
     * falls back to a full page load otherwise.
     * @param {string | {pagePath?: string, query?: string|object, hash?: string}} input
     *   Target path (without basePath), or a route descriptor `navigate({pagePath, query, hash})` shape.
     * @param {{replace?: boolean, query?: object}} [options]
     * @returns {Promise<boolean>} Resolves `true` if navigation proceeded,
     *   `false` if cancelled by a guard.
     */
    navigate: (input, options) => {
      const path = normalizeNavInput(input);
      const base = window.__BASE_PATH__ || '';
      const normalized = aiuxClient.stripBasePath(path, base);
      const router = aiuxClient.getGlobalRouter();
      if (router) return router.navigate(normalized, options);
      // Fallback: hard navigate through the beforeNavigate pipeline. Merge any
      // options.query without producing a malformed double query string.
      return aiuxClient.browserNavigate(appendQuery(base + normalized, options?.query));
    },

    /**
     * Navigate with replace history (no new entry).
     * @param {string | {pagePath?: string, query?: string|object, hash?: string}} input
     */
    replace: input => {
      const path = normalizeNavInput(input);
      const base = window.__BASE_PATH__ || '';
      const normalized = aiuxClient.stripBasePath(path, base);
      const router = aiuxClient.getGlobalRouter();
      if (router) return router.navigate(normalized, {replace: true});
      window.location.replace(base + normalized);
    },

    /** Step back in history. */
    back: () => window.history.back(),

    /** Reload the current page. */
    reload: () => window.location.reload(),

    /**
     * Full-page navigation with beforeNavigate guards (including dirty-state).
     * Delegates to the router-level `browserNavigate`.
     *
     * @param {string} url - Absolute or root-relative URL to navigate to.
     * @returns {Promise<boolean>} `true` if navigation proceeded, `false` if
     *   cancelled by a guard.
     */
    browserNavigate: url => aiuxClient.browserNavigate(url),

    // ============================================
    // Search Params
    // ============================================

    /** Push history with merged search params. `null` value removes a key. */
    setSearchParams: (params, state) =>
      applySearchParamUpdate(params, {
        replace: false,
        state,
        method: 'setSearchParams'
      }),

    /** Replace history with merged search params. `null` value removes a key. */
    updateSearchParams: (params, state) =>
      applySearchParamUpdate(params, {
        replace: true,
        state,
        method: 'updateSearchParams'
      }),

    /** Remove a single search param (replaceState). */
    removeSearchParam: key =>
      applySearchParamUpdate(
        {[key]: null},
        {replace: true, method: 'removeSearchParam'}
      ),

    // ============================================
    // Hash
    // ============================================

    /** Set the entire hash (replaces existing). */
    setHash: hash => {
      const value = hash.startsWith('#') || hash === '' ? hash : `#${hash}`;
      commitHash(value, true);
    },

    /** Clear the hash. */
    clearHash: () => commitHash('', true),

    // ============================================
    // Hash segments (per-resource)
    // ============================================

    /**
     * Set or update a hash segment for a resource.
     * @param {string} resourceName - Resource identifier (e.g. "modal")
     * @param {string} value - Segment value, may include path/query
     *   (e.g. "/abc?x=1", "?mode=DEFAULT", "")
     * @param {{replace?: boolean, state?: any}} [options] - `replace` defaults
     *   to `true` (no new history entry). `state` overrides `history.state`.
     */
    setHashSegment: (resourceName, value, options = {}) => {
      if (resourceName == null) return;
      const {replace = true, state} = options;
      const segments = parseHashSegments(window.location.hash);
      // Normalize the value to a delimiter-prefixed form, so values passed without a leading '/' or '?' still
      // serialize correctly for both the default and named resources:
      //   - bare `key=value` (no path separator) → `?key=value`  (query)
      //   - anything else                        → `/value`      (path)
      // Values already starting with '/' or '?' pass through unchanged.
      let normalizedValue = value || '';
      if (
        normalizedValue &&
        !normalizedValue.startsWith('?') &&
        !normalizedValue.startsWith('/')
      ) {
        normalizedValue =
          normalizedValue.includes('=') && !normalizedValue.includes('/')
            ? `?${normalizedValue}`
            : `/${normalizedValue}`;
      }
      segments.set(resourceName, normalizedValue);
      commitHash(serializeHashSegments(segments), replace, state);
    },

    /**
     * Remove a hash segment for a resource.
     * @param {string} resourceName
     * @param {{replace?: boolean, state?: any}} [options]
     */
    removeHashSegment: (resourceName, options = {}) => {
      if (resourceName == null) return;
      const {replace = true, state} = options;
      const segments = parseHashSegments(window.location.hash);
      if (!segments.has(resourceName)) return;
      segments.delete(resourceName);
      commitHash(serializeHashSegments(segments), replace, state);
    },

    /** @returns {string|null} Full segment value (path+query) or null */
    getHashSegment: resourceName => {
      const segments = parseHashSegments(window.location.hash);
      return segments.has(resourceName) ? segments.get(resourceName) : null;
    },

    /** @returns {boolean} Whether the segment exists */
    hasHashSegment: resourceName =>
      parseHashSegments(window.location.hash).has(resourceName),

    /**
     * @returns {string|null} Path portion of the segment (the part between
     *   the first `/` and the first `?`, exclusive). `null` if the segment
     *   doesn't exist; empty string when the segment has no path.
     */
    getHashPath: resourceName => {
      const segments = parseHashSegments(window.location.hash);
      if (!segments.has(resourceName)) return null;
      const value = segments.get(resourceName);
      if (!value.startsWith('/')) return '';
      const qmark = value.indexOf('?');
      return qmark === -1 ? value.slice(1) : value.slice(1, qmark);
    },

    /**
     * @returns {URLSearchParams|null} Parsed query params from the segment,
     *   or null if the segment doesn't exist.
     */
    getHashQuery: resourceName => {
      const segments = parseHashSegments(window.location.hash);
      if (!segments.has(resourceName)) return null;
      const value = segments.get(resourceName);
      const qmark = value.indexOf('?');
      return new URLSearchParams(qmark === -1 ? '' : value.slice(qmark + 1));
    },

    /** @returns {string|null} Single query param value from the segment */
    getHashQueryParam: (resourceName, key) => {
      const segments = parseHashSegments(window.location.hash);
      if (!segments.has(resourceName)) return null;
      const value = segments.get(resourceName);
      const qmark = value.indexOf('?');
      if (qmark === -1) return null;
      return new URLSearchParams(value.slice(qmark + 1)).get(key);
    },

    /**
     * Subscribe to changes of a specific hash segment, or the whole hash when
     * `resourceName` is `null`. Callback fires immediately with the current
     * value (matching aiux-kit), then on every change. All subscribers share a
     * single `hashchange` listener and the hash is parsed once per event.
     *
     * @param {string|null} resourceName
     * @param {(newValue: string|null, oldValue: string|null) => void} callback
     * @returns {() => void} Unsubscribe function
     */
    onHashChange: (resourceName, callback) =>
      subscribeHash(resourceName, callback),

    // ============================================
    // History State
    // ============================================

    /** @returns {object} Current history.state, or {} when null */
    state: () => history.state ?? {},

    // ============================================
    // Subscriptions
    // ============================================

    /**
     * Subscribe to route changes. Callback fires immediately with the current
     * route, then on every successful navigation. All subscribers share a
     * single `aiux:route-changed` listener.
     *
     * @param {(route: object, previousRoute: object|null) => void} callback
     * @returns {() => void} Unsubscribe function
     */
    subscribe: callback => subscribeRoute(callback),

    /**
     * Parse an arbitrary URL into a route-shaped object. Useful for inspecting
     * link targets before navigation (e.g. "what page would this URL land
     * on?"). Mirrors aiux-kit's `locationService.createRouteContext(url)`.
     *
     * Path params (`params` / `patternParams`) are always empty objects: those
     * are resolved server-side at request time and can't be derived from a
     * URL alone in this runtime.
     *
     * @param {string} url - Absolute or relative URL
     * @returns {object} Frozen route-context view of the URL
     */
    createRouteContext: url => createRouteContextFromUrl(url),

    // ============================================
    // URL Resolution
    // ============================================

    /**
     * Resolve a Service Portal or .do URL to its AIUX path equivalent
     * without triggering navigation. Returns the resolved AIUX path
     * string, or null if no rewrite rule matches.
     *
     * Uses the experience's URL rewrite rules from the page configuration
     * by default (reads from window.__EXPERIENCE_CONFIG__ and
     * window.__GLOBAL_URL_REWRITES__). Pass explicit rules to override.
     *
     * @param {string} url - SP or .do URL to resolve
     * @param {boolean} [isSpUrl=false] - Whether the URL is SP-format
     * @param {Object} [options]
     * @param {Object} [options.urlRewriteRules] - Override rewrite rules
     * @returns {string|null} Resolved AIUX path, or null
     */
    resolveUrlRewrite: (url, isSpUrl = false, options) => {
      const urlRewriteRules = (options != null && options.urlRewriteRules) || {
        experienceRules:
          window.__EXPERIENCE_CONFIG__?.urlRewriteRules?.experienceRules ?? [],
        globalRules: window.__GLOBAL_URL_REWRITES__ ?? []
      };
      return aiuxClient.resolveUrlRewrite(url, isSpUrl, {urlRewriteRules});
    },

    /**
     * Register a beforeNavigate callback. Returns an unsubscribe function.
     * Returns a no-op unsubscribe if the global router isn't installed yet.
     * @param {(targetUrl: string, currentPath: string, state: any) =>
     *   boolean | string | void} callback
     */
    onBeforeNavigate: callback => {
      const router = aiuxClient.getGlobalRouter();
      if (!router?.onBeforeNavigate) return NOOP$1;
      return router.onBeforeNavigate(callback);
    }
  };

  // ---------------------------------------------------------------------------
  // SSR guard wrapper
  //
  // When window is unavailable, every method becomes a no-op returning a
  // type-appropriate default. This lets pages/layouts call into locationService
  // from constructors and render() without isServer guards everywhere.
  // ---------------------------------------------------------------------------

  function logReadDuringPendingNav(method) {
    if (!isUrlCommitPending()) return;
    log.debug(
      {
        event: 'read_during_pending_nav',
        method,
        pending_path: window.location.pathname,
        rendered_path: aiuxClient.getGlobalRouter()?.currentPath
      },
      '[location-service] route read during pending navigation'
    );
  }

  function guardedMethod(rawImpl, name) {
    const impl = ROUTE_READS.has(name)
      ? (...args) => {
          logReadDuringPendingNav(name);
          return rawImpl(...args);
        }
      : rawImpl;
    if (RETURNS_FUNCTION.has(name)) {
      return (...args) => (isBrowser() ? impl(...args) : NOOP$1);
    }
    if (RETURNS_OBJECT.has(name)) {
      return (...args) => (isBrowser() ? impl(...args) : {});
    }
    return (...args) => (isBrowser() ? impl(...args) : undefined);
  }

  const locationService = Object.freeze(
    Object.fromEntries(
      Object.entries(_locationService).map(([key, value]) => [
        key,
        typeof value === 'function' ? guardedMethod(value, key) : value
      ])
    )
  );

  /**
   * Expose at `window.NOW.aiux.locationService`. No-op on the server.
   */
  function registerGlobal() {
    if (!isBrowser()) return;
    window.NOW = window.NOW || {};
    window.NOW.aiux = window.NOW.aiux || {};
    window.NOW.aiux.locationService = locationService;
  }

  registerGlobal();

  /**
   * Notification Service.
   *
   *   import {notifications} from '@servicenow/aiux/aiux-services';
   *   notifications.addSuccessNotification('Saved!');
   *
   * Manages an application-wide notification list. Widgets add notifications
   * here; a UI container subscribes to render them as alerts.
   *
   * The singleton is backed on `window.NOW.aiux.notifications` so that EVERY
   * bundle that talks to notifications — this package, the aiux-kit client
   * bundle's `aiux-notification-container`, page widgets — shares ONE
   * instance. A notification added here is therefore seen by the container even
   * though they resolve the service through different specifiers. (Previously
   * this package kept its own module-level list, so its notifications never
   * reached that container.)
   *
   * SSR-safe: on the server a throwaway instance is returned. Its mutators still
   * work in-memory but nothing renders, and `isBrowser()` keeps the shared
   * global from being created during request-scoped server renders.
   *
   * @example
   *   notifications.addInfoNotification('Heads up');
   *   notifications.addSuccessNotification('Saved');
   *   notifications.add({message: 'Custom', type: 'warning'});
   *   const off = notifications.subscribe(list => render(list));
   *
   * @module services/notifications
   */


  const NOOP = () => {};
  const AUTO_DISMISS_DURATION = 8000;
  const GLOBAL_KEY = 'notifications';

  // ---------------------------------------------------------------------------
  // HTML entity decoding
  //
  // Server messages arrive HTML-encoded (e.g. `&#39;` instead of `'`). The map
  // covers the 5 HTML special characters in both their named and numeric forms.
  // ---------------------------------------------------------------------------

  const HTML_ENTITIES = {
    '&amp;': '&',
    '&#38;': '&',
    '&lt;': '<',
    '&#60;': '<',
    '&gt;': '>',
    '&#62;': '>',
    '&quot;': '"',
    '&#34;': '"',
    '&#39;': "'"
  };
  const decodeHtmlEntities = str =>
    str.replace(/&(?:amp|lt|gt|quot|#3[489]|#6[02]);/g, m => HTML_ENTITIES[m]);

  const serverTypeMap = {
    error: 'error',
    info: 'info',
    msg: 'success',
    auth: 'warning'
  };

  /**
   * Build a notification service instance. Each `add*` call produces a distinct
   * notification — identical (title, message, type) are NOT coalesced. This
   * matches the contract the aiux-kit notification container renders against.
   */
  function createNotificationsService() {
    /** @type {Array<Object>} Newest-first via unshift. */
    let list = [];
    /** @type {Set<Function>} */
    const listeners = new Set();
    let idCounter = 0;
    let resetKeyCounter = 0;

    const notify = () => {
      const copy = [...list];
      for (const callback of listeners) {
        try {
          callback(copy);
        } catch (err) {
          console.error('[notifications] subscriber callback error:', err);
        }
      }
    };

    const addNotification = (type, message, options = {}) => {
      const id = `notification-${++idCounter}`;
      const duration =
        options.autoDismiss === false
          ? 0
          : (options.duration ?? AUTO_DISMISS_DURATION);
      list.unshift({
        id,
        type,
        title: options.title ?? '',
        message,
        dismissible: true,
        duration,
        icon: options.icon,
        // 'html' only for platform session messages, which Glide authors write as
        // markup. Everything else is text, whatever characters it contains.
        format: options.format ?? 'text',
        action: options.action ?? null,
        count: 1,
        resetKey: ++resetKeyCounter
      });
      notify();
      return id;
    };

    // Every public method guards on `isBrowser()` so that on the server (where
    // the module is worker-cached across requests) nothing accumulates — toasts
    // only make sense in the browser.
    return {
      getNotifications: () => (isBrowser() ? [...list] : []),
      subscribe: callback => {
        if (!isBrowser()) return NOOP;
        listeners.add(callback);
        return () => listeners.delete(callback);
      },
      add: ({message, type = 'info', autoDismiss, duration, icon}) =>
        isBrowser()
          ? addNotification(type, message, {autoDismiss, duration, icon})
          : undefined,
      addInfoNotification: (message, options = {}) =>
        isBrowser() ? addNotification('info', message, options) : undefined,
      addSuccessNotification: (message, options = {}) =>
        isBrowser() ? addNotification('success', message, options) : undefined,
      addWarningNotification: (message, options = {}) =>
        isBrowser() ? addNotification('warning', message, options) : undefined,
      addErrorNotification: (message, options = {}) =>
        isBrowser() ? addNotification('error', message, options) : undefined,
      remove: id => {
        if (!isBrowser()) return;
        const index = list.findIndex(n => n.id === id);
        if (index !== -1) {
          list.splice(index, 1);
          notify();
        }
      },
      clear: () => {
        if (!isBrowser()) return;
        list = [];
        notify();
      },
      processServerNotifications: uiNotifications => {
        if (!isBrowser()) return;
        if (!Array.isArray(uiNotifications)) return;
        for (const {type, message} of uiNotifications) {
          if (!message) continue;
          addNotification(
            serverTypeMap[type] || 'info',
            decodeHtmlEntities(message),
            {format: 'html'}
          );
        }
      }
    };
  }

  /**
   * Resolve the single global-backed service instance. On the browser the
   * instance lives on `window.NOW.aiux.notifications` so all bundles share it
   * (reused if another bundle created it first); on the server a throwaway
   * instance is returned.
   */
  function resolveSingleton() {
    if (!isBrowser()) return createNotificationsService();
    window.NOW = window.NOW || {};
    window.NOW.aiux = window.NOW.aiux || {};
    if (!window.NOW.aiux[GLOBAL_KEY]) {
      window.NOW.aiux[GLOBAL_KEY] = createNotificationsService();
    }
    return window.NOW.aiux[GLOBAL_KEY];
  }

  /**
   * Notification service singleton. `notifications`.
   */
  resolveSingleton();

  /**
   * Inline style that hides the regions visually while keeping them in the
   * accessibility tree.
   * @type {string}
   */
  const VISUALLY_HIDDEN_STYLE =
    'position:absolute;width:1px;height:1px;overflow:hidden;' +
    'clip:rect(0,0,0,0);white-space:nowrap;border:0;padding:0;margin:-1px';

  /**
   * Region pairs keyed by aria-live value. Each pair has two alternating
   * regions (A/B) and a slot counter.
   *
   * Screen readers (NVDA, JAWS, VoiceOver) register MutationObservers on
   * aria-live elements when the page loads — elements created dynamically
   * after load are often never observed. By inserting all regions before any
   * announce() call we ensure the browser/SR has already registered them.
   *
   * Two regions per live value are used so that identical back-to-back
   * messages still trigger a fresh announcement: each flush alternates
   * between A and B, so the mutation always lands on an element whose
   * content is changing.
   *
   * Rapid-fire announce() calls are queued and flushed one per macrotask with a
   * 150 ms delay between each, giving screen readers time to process each
   * mutation individually instead of coalescing rapid writes into just the
   * last one. The queue and its flush timer live on the pair, not on each
   * controller: NavSidebar and NavLayout both construct their own 'polite'
   * instance, and independent per-instance timers writing to the same two DOM
   * nodes could blank one instance's message before a screen reader read it.
   * A single flush chain per `live` value orders every writer's messages into
   * one FIFO sequence instead.
   *
   * @type {Map<string, {ids: [string, string], slot: number, queue: {message: string, owner: AriaLiveController}[], timer: (ReturnType<typeof setTimeout>|null)}>}
   */
  const _regionPairs = new Map();

  /**
   * Creates or returns the region pair for the given aria-live value.
   * Each pair consists of two DOM elements appended to document.body
   * with their aria-live attribute set once at creation time.
   *
   * @param {string} liveValue - 'polite' or 'assertive'
   * @returns {{ids: [string, string], slot: number, queue: {message: string, owner: AriaLiveController}[], timer: (ReturnType<typeof setTimeout>|null)}}
   */
  function getRegionPair(liveValue) {
    if (_regionPairs.has(liveValue)) {
      return _regionPairs.get(liveValue);
    }

    const ids = [
      `aria-live-region-${liveValue}-a`,
      `aria-live-region-${liveValue}-b`
    ];

    if (
      typeof document !== 'undefined' &&
      typeof document.getElementById === 'function' &&
      typeof document.createElement === 'function' &&
      document.body
    ) {
      ids.forEach(id => {
        if (document.getElementById(id)) return;
        const el = document.createElement('div');
        el.id = id;
        el.setAttribute('aria-live', liveValue);
        el.setAttribute('style', VISUALLY_HIDDEN_STYLE);
        document.body.appendChild(el);
      });
    }

    const pair = {ids, slot: 0, queue: [], timer: null};
    _regionPairs.set(liveValue, pair);
    return pair;
  }

  // Eagerly create the two standard pairs at module load so screen readers
  // observe them before any JS-driven mutations. Skip on the server: Karuna's
  // SSR shim stack (core/commons/ssr-shims.js + @lit-labs/ssr's dom-shim)
  // passes the in-function `typeof document` guard but returns a stub from
  // createElement() with no setAttribute, crashing module load.
  if (!lit.isServer) {
    getRegionPair('polite');
    getRegionPair('assertive');
  }

  globalThis.__captureReqCtx||=()=>null;globalThis.__restoreReqCtx||=()=>{};/**
   * i18n service — translation lookup for pages, layouts, and widgets.
   * Mirrors aiux-kit's `@servicenow/aiux-services` i18n shape so consumer
   * code can be authored once and run in either runtime:
   *
   *   import {i18n} from '@servicenow/aiux/aiux-services';
   *   const label = i18n.getMessage('Save');
   *
   * `t` is a shorthand for `i18n.getMessage` (see its JSDoc below). aiux-kit
   * does not export it, so code that must run in both runtimes uses
   * `i18n.getMessage`.
   *
   * Translation delivery:
   *   - **Client**: the server injects `window.__WIDGET_MESSAGES__` into the
   *     page HTML (via html-document-utils.js); this module auto-loads it on
   *     init so any widget that imports i18n gets translations immediately
   *     without an extra async step.
   *   - **SSR isolate**: `renderer.js` seeds the per-request dict onto
   *     `globalThis.__WIDGET_MESSAGES__` before each render. `getMessage()`
   *     consults it when `typeof window === 'undefined'`, so server-rendered
   *     markup carries translated values matching the client hydration dict.
   *
   * @example
   *   // Look up a key — returns the fallback if not found
   *   i18n.getMessage('Save');  // → 'Speichern'
   *   i18n.getMessage({code: 'WIDGET_SAVE', message: 'Save'});  // code-first lookup
   *
   *   // Interpolation
   *   i18n.getMessage('Hello {name}', {name: 'World'});  // → 'Hello World'
   */

  /**
   * Compound-key separator: `:` + U+001F Unit Separator + `:`. Server-emitted
   * lookup keys for entries with both `code` and `message` use this exact
   * sequence — must match `Translations.I18N_KEY_SEPARATOR` (Java backend),
   * `KEY_SEP` in `core/commons/widget-translations.js`, and the same constant
   * in aiux-kit's i18n.js. A mismatch here silently misses every keyed
   * translation and falls back to the untranslated source string.
   */
  const KEY_SEPARATOR = ':\x1f:';

  /** Shared translation store — all imports of this module share the same dict. */
  const messages = {};

  /** Matches `{placeholder}` tokens shared by format() and withValues(). */
  const PLACEHOLDER_REGEX = /{([^{}]*)}/g;

  function format(string, ...rest) {
    const args =
      rest.length === 1 && typeof rest[0] === 'object' ? rest[0] : rest;
    return string.replace(PLACEHOLDER_REGEX, (match, key) => {
      return Object.hasOwn(args, key) ? args[key] : match;
    });
  }

  // Ports sp_min.js's String.prototype.withValues so widgets migrated from SP
  // keep working: i18n.getMessage('{0} copied').withValues([this.copiedId]).
  if (typeof String !== 'undefined' && !String.prototype.withValues) {
    String.prototype.withValues = function withValues(values) {
      return this.replace(PLACEHOLDER_REGEX, (match, key) => {
        const value = values[key];
        return typeof value === 'string' || typeof value === 'number'
          ? value
          : match;
      });
    };
  }

  /**
   * Normalise the messageKey argument, which may be a plain string or a
   * `{code, message}` object (when the widget registers a key with both a
   * system code and a human-readable fallback).
   */
  function parseMessageKey(messageKey) {
    if (typeof messageKey === 'object' && messageKey !== null) {
      const fallback = messageKey.message ?? '';
      const key = messageKey.code
        ? `${messageKey.code}${KEY_SEPARATOR}${fallback}`
        : fallback;
      return {key, fallback};
    }
    return {key: messageKey, fallback: messageKey};
  }

  const i18n = {
    /**
     * Look up a translation for `messageKey`. Falls back to the raw key when
     * no translation is loaded. Supports `{placeholder}` interpolation.
     * A `null` or `undefined` key is returned unchanged; any other key yields a
     * string, so a literal key types as `string` rather than `string | null`.
     * @template {string | {code: string, message: string} | null | undefined} T
     * @param {T} messageKey
     * @param {...any} args Interpolation values (positional or named object)
     * @returns {T extends null | undefined ? T : string}
     */
    getMessage: (messageKey, ...args) => {
      if (messageKey == null) return messageKey;
      const {key, fallback} = parseMessageKey(messageKey);
      // On the SSR isolate there is no `window`, so the module-init auto-load
      // below never ran and the local `messages` dict is empty. The renderer
      // seeds per-request translations on globalThis.__WIDGET_MESSAGES__
      // instead; consult it so server-rendered markup carries translated values
      // (matching the client hydration dict). No-op on the client — `window` is
      // defined there so this branch is skipped and behaviour is unchanged.
      const serverMessages =
        typeof window === 'undefined' ? globalThis.__WIDGET_MESSAGES__ : null;
      const translation =
        messages[key] ??
        messages[fallback] ??
        serverMessages?.[key] ??
        serverMessages?.[fallback] ??
        fallback;
      const result = format(translation, ...args);
      return typeof window !== 'undefined' && window.NOW?.i18nDebugEnabled
        ? `MSG: ${result}`
        : result;
    },

    /**
     * Bulk-load translations. Called by any programmatic loader in the
     * metadata-driven path.
     *
     * On the client, also mirrored onto `window.__WIDGET_MESSAGES__`. That global
     * starts out as the SSR transport for the *initial* page's dict, but
     * `getWidgetMessage()` in `@servicenow/aiux-client` reads it as the shared
     * dict — packages this one depends on cannot import `i18n` back without
     * closing a cycle. Without the mirror, translations fetched during CSR
     * navigation would land only in the private store above and those callers
     * would keep resolving the previous page's dict (or, on a cold CSR nav, none
     * at all).
     *
     * Client-only on purpose. On the SSR isolate the same global is the
     * renderer's per-request seed and `getMessage()`'s own fallback source
     * (see below) — mirroring there would let a programmatic loadMessages call
     * rewrite the dict the renderer chose for the request.
     *
     * Accumulates across navigation rather than resetting per page, which is
     * why there is no `clear()` call on nav the way `fieldTranslations` has one.
     * The two stores key differently: `fieldTranslations` is keyed by
     * table+sysId+field, so a stale entry is wrong data for a record the new
     * page may also render, and it must be cleared. These keys are the source
     * strings themselves, so an entry is either the correct translation of that
     * string or absent — it cannot go stale, and a leftover entry from a
     * previous page is a cache hit, not a correctness risk. Matches the
     * behaviour of the private `messages` dict above, which has always
     * accumulated.
     * @param {Record<string, string>} newMessages
     */
    loadMessages: newMessages => {
      Object.assign(messages, newMessages);
      if (
        typeof window !== 'undefined' &&
        newMessages &&
        typeof newMessages === 'object' &&
        // The module-init auto-load below passes the global itself. Spreading it
        // back onto itself would allocate a fresh object with identical content;
        // skip so that first call stays a true no-op for the mirror.
        newMessages !== window.__WIDGET_MESSAGES__
      ) {
        window.__WIDGET_MESSAGES__ = {
          ...window.__WIDGET_MESSAGES__,
          ...newMessages
        };
      }
    },

    /**
     * Load a single translation entry.
     *
     * Deliberately does NOT mirror onto `window.__WIDGET_MESSAGES__` the way
     * `loadMessages()` does. This is a programmatic single-entry setter, not part
     * of the server-delivered translation path, so nothing served through the
     * mirror depends on it. If it ever becomes a widget-message registration
     * point, it needs the same mirror — `getWidgetMessage()` callers in
     * `@servicenow/aiux-client` read the global, not this module's dict.
     *
     * @param {string} messageKey
     * @param {string} messageValue
     */
    loadMessage: (messageKey, messageValue) =>
      (messages[messageKey] = messageValue),

    /**
     * Drop every loaded translation, including the client-side
     * `window.__WIDGET_MESSAGES__` mirror.
     *
     * Provided so callers never have to reach into the transport global
     * directly; mirrors `fieldTranslations.clear()` and `dirtyState.clearAll()`.
     * Nothing calls it in production today — see `loadMessages()` for why these
     * source-string keys accumulate safely across navigation. Useful for tests
     * and for any future caller that genuinely needs a reset (e.g. a language
     * switch, where every loaded value is for the *previous* language).
     *
     * The mirror is only cleared on the client, matching `loadMessages()`: on the
     * SSR isolate that global is the renderer's per-request seed and is not this
     * module's to discard.
     */
    clear: () => {
      for (const key of Object.keys(messages)) {
        delete messages[key];
      }
      if (typeof window !== 'undefined') {
        delete window.__WIDGET_MESSAGES__;
      }
    }
  };

  // Browser-side wiring:
  //   - Initial SSR load reads window.__WIDGET_MESSAGES__ on module init below.
  //   - CSR navigation: the router dispatches `aiux:load-translations` and
  //     awaits the promise written back on event.detail. The event bridge
  //     avoids a circular dep (aiux-services already depends on aiux-client).
  //     The fetch hits a karuna-served endpoint (NOT the Glide REST endpoint
  //     directly) so the request flows through karuna's service identity —
  //     end users without the AIUX role would otherwise 401 hitting Glide.
  //     Browser HTTP cache on the response handles dedup within max-age.

  const TRANSLATION_ENDPOINT_PATH = '/translations';

  /**
   * Fetch page-content translations from the karuna translations endpoint and
   * merge them into the i18n dict. Only page-scoped widget translations are
   * fetched here — experience layout and app-shell translations are fetched
   * separately via `loadExperienceShellTranslations` so the browser can cache
   * them across all page navigations within the same experience.
   *
   * Exported for testability; production calls go through the
   * `aiux:load-translations` event dispatched by the router.
   *
   * @param {string} pageId - sys_aix_page sys_id
   * @param {string} lang - language code (e.g. "de")
   * @param {string} [basePath] - app base path (e.g. "/aiux/aict"); when omitted
   *   defaults to "" so the URL becomes a relative `/translations?...`. The
   *   router passes this through event.detail so the i18n module doesn't have
   *   to discover the basePath itself.
   * @param {AbortSignal} [signal] - abort signal from the navigation controller;
   *   when a new navigation starts the previous signal is aborted, cancelling
   *   in-flight fetches so stale translations don't overwrite fresh ones.
   * @returns {Promise<void>}
   */
  async function loadPageTranslations(
    pageId,
    lang,
    basePath = '',
    signal
  ) {
    let __ctxA__,__ctxV__;if (!pageId || !lang || typeof window === 'undefined') return;

    const url = `${basePath}${TRANSLATION_ENDPOINT_PATH}?pageId=${encodeURIComponent(pageId)}&lang=${encodeURIComponent(lang)}`;

    try {
      const response = (__ctxA__=globalThis.__captureReqCtx(),__ctxV__=await fetch(url, {
        method: 'GET',
        credentials: 'same-origin',
        headers: {Accept: 'application/json'},
        signal
      }),globalThis.__restoreReqCtx(__ctxA__),__ctxV__);
      // 304 is handled transparently by the browser — fetch() returns 200
      // with the cached body. Any other non-2xx is a real failure.
      if (!response.ok) return;

      const data = (__ctxA__=globalThis.__captureReqCtx(),__ctxV__=await response.json(),globalThis.__restoreReqCtx(__ctxA__),__ctxV__);
      const messages = data?.result?.messages ?? data?.messages;
      if (messages && typeof messages === 'object') {
        i18n.loadMessages(messages);
      }
    } catch {
      // Network failure — page renders with source strings.
    }
  }

  // Tracks the (experienceId, appShellSysId) pair whose translations are
  // already in the i18n dict. Within an experience these IDs are constant,
  // so every CSR navigation produces the exact same URL.  Rather than
  // relying solely on the browser HTTP cache (max-age=300), we skip the
  // fetch() call entirely when the key matches — eliminating the JSON
  // parse + loadMessages merge overhead on every in-experience navigation.
  // On cross-experience navigation the key changes and a fresh fetch fires.
  let _loadedExpShellKey = null;

  /**
   * Fetch experience-scoped translations (experience layout + app shell) from
   * the karuna translations endpoint and merge them into the i18n dict.
   *
   * Fires a separate request from page-content translations so the browser
   * can cache it across all page navigations within the same experience —
   * both experienceId and appShellId are constant within an experience, so
   * the URL is identical for every page and the browser HTTP cache (max-age)
   * serves subsequent navigations instantly without a network round-trip.
   *
   * Called in parallel with loadPageTranslations from the aiux:load-translations
   * listener when the event detail carries experienceId and/or appShellSysId.
   *
   * @param {string} [experienceId] - sys_aix_experience sys_id
   * @param {string} [appShellSysId] - sys_aix_app_shell sys_id
   * @param {string} lang - language code
   * @param {string} [basePath] - app base path
   * @param {AbortSignal} [signal] - abort signal from the navigation controller
   * @returns {Promise<void>}
   */
  async function loadExperienceShellTranslations(
    experienceId,
    appShellSysId,
    lang,
    basePath = '',
    signal
  ) {
    let __ctxA__,__ctxV__;if (
      (!experienceId && !appShellSysId) ||
      !lang ||
      typeof window === 'undefined'
    )
      return;

    // Deduplicate: skip when the same experience shell was already loaded.
    // The initial SSR page load seeds translations via __WIDGET_MESSAGES__,
    // so the first CSR navigation triggers one browser-cache-hit fetch (the
    // key is null at that point). All subsequent in-experience navigations
    // skip the call entirely.
    const expShellKey = `${experienceId || ''}:${appShellSysId || ''}`;
    if (_loadedExpShellKey === expShellKey) return;
    _loadedExpShellKey = expShellKey;

    const params = new URLSearchParams();
    if (experienceId) params.set('experienceId', experienceId);
    if (appShellSysId) params.set('appShellId', appShellSysId);
    params.set('lang', lang);
    const url = `${basePath}${TRANSLATION_ENDPOINT_PATH}?${params}`;

    try {
      const response = (__ctxA__=globalThis.__captureReqCtx(),__ctxV__=await fetch(url, {
        method: 'GET',
        credentials: 'same-origin',
        headers: {Accept: 'application/json'},
        signal
      }),globalThis.__restoreReqCtx(__ctxA__),__ctxV__);
      if (!response.ok) return;

      const data = (__ctxA__=globalThis.__captureReqCtx(),__ctxV__=await response.json(),globalThis.__restoreReqCtx(__ctxA__),__ctxV__);
      const messages = data?.result?.messages ?? data?.messages;
      if (messages && typeof messages === 'object') {
        i18n.loadMessages(messages);
      }
    } catch {
      // Network failure — experience shell renders with source strings.
    }
  }

  /**
   * Fetch translations for dynamically-loaded widgets identified by their
   * custom-element tag names. Used by `loadWidgetIfNotLoaded` to close the
   * translation gap for widgets outside the page's widget tree (playbook
   * cards, dashboard widget-selector additions, etc.).
   *
   * The karuna `/translations` endpoint resolves the tagNames to sys_ids via
   * `widget_id_lookup` and returns per-widget translations from cache (with
   * Glide fallback). Results are merged into the shared i18n dict.
   *
   * @param {string} basePath - App base path (e.g. "/aiux/employeeslate")
   * @param {string} lang - Language code (e.g. "de")
   * @param {Array<{tag: string, scope?: string}>} widgets - Widget descriptors
   *   to load translations for. Each entry carries the custom-element tag name
   *   and an optional scope. Supports the same tag with different scopes.
   * @param {AbortSignal} [signal] - abort signal from the navigation controller
   * @returns {Promise<void>}
   */
  async function loadWidgetTranslations(
    basePath = '',
    lang,
    widgets,
    signal
  ) {
    let __ctxA__,__ctxV__;if (
      !widgets ||
      widgets.length === 0 ||
      !lang ||
      typeof window === 'undefined'
    )
      return;

    const tagParams = widgets
      .map(w => `widgetTag=${encodeURIComponent(w.tag)}`)
      .join('&');
    let url = `${basePath}${TRANSLATION_ENDPOINT_PATH}?${tagParams}&lang=${encodeURIComponent(lang)}`;

    // Append positionally-aligned widgetScope params when at least one
    // widget has a scope. The nth widgetScope corresponds to the nth
    // widgetTag, allowing the server to pair them (supports same tag
    // name with different scopes in a single request).
    const hasScopes = widgets.some(w => w.scope);
    if (hasScopes) {
      const scopeParams = widgets
        .map(w => `widgetScope=${encodeURIComponent(w.scope || '')}`)
        .join('&');
      url += `&${scopeParams}`;
    }

    try {
      const response = (__ctxA__=globalThis.__captureReqCtx(),__ctxV__=await fetch(url, {
        method: 'GET',
        credentials: 'same-origin',
        headers: {Accept: 'application/json'},
        signal
      }),globalThis.__restoreReqCtx(__ctxA__),__ctxV__);
      if (!response.ok) return;

      const data = (__ctxA__=globalThis.__captureReqCtx(),__ctxV__=await response.json(),globalThis.__restoreReqCtx(__ctxA__),__ctxV__);
      const messages = data?.result?.messages ?? data?.messages;
      if (messages && typeof messages === 'object') {
        i18n.loadMessages(messages);
      }
    } catch {
      // Network or abort failure — widget renders with source strings.
    }
  }

  if (typeof window !== 'undefined') {
    if (window.__WIDGET_MESSAGES__) {
      i18n.loadMessages(window.__WIDGET_MESSAGES__);
    }
    // addEventListener guarded for tests that stub window as a plain object.
    if (typeof window.addEventListener === 'function') {
      window.addEventListener('aiux:load-translations', e => {
        if (!e?.detail) return;
        e.detail._handled = true;
        const {
          pageId,
          lang,
          basePath,
          experienceId,
          appShellSysId,
          signal,
          resolve
        } = e.detail;

        // Fire page-content and experience-shell translation fetches
        // concurrently. Both results are merged into the same i18n dict;
        // the router awaits the deferred promise so the next render sees
        // all translations.
        //
        // Split rationale: pageId changes on every navigation, so the page
        // URL is never reusable across pages. experienceId + appShellId are
        // constant within an experience, so the experience-shell URL is
        // identical for every page — the browser HTTP cache (max-age=300)
        // serves it instantly on subsequent navigations.
        //
        // The signal comes from the router's navAbortController — when the
        // user navigates again before these fetches complete, the signal is
        // aborted, cancelling the in-flight requests so stale translations
        // from a superseded page don't overwrite the current page's values.
        const fetches = [];
        if (pageId) {
          fetches.push(loadPageTranslations(pageId, lang, basePath, signal));
        }
        if (experienceId || appShellSysId) {
          fetches.push(
            loadExperienceShellTranslations(
              experienceId,
              appShellSysId,
              lang,
              basePath,
              signal
            )
          );
        }
        const done =
          fetches.length > 0 ? Promise.all(fetches) : Promise.resolve();
        if (typeof resolve === 'function') {
          done.then(resolve, resolve);
        }
      });

      // Event bridge for dynamic widget translations — dispatched by the
      // debounced batcher in loadWidget.js. Multiple concurrent
      // loadWidgetIfNotLoaded() calls within the debounce window are
      // coalesced into a single event with all tagNames. The batcher awaits
      // the deferred promise so translations are in the i18n dict before the
      // widget's first render (same guarantee as the router's
      // await dispatchLoadTranslations for page navigations).
      window.addEventListener('aiux:load-widget-translations', e => {
        if (!e?.detail) return;
        e.detail._handled = true;
        const {widgets, lang, basePath, resolve} = e.detail;
        if (!widgets || widgets.length === 0 || !lang) {
          if (typeof resolve === 'function') resolve();
          return;
        }
        const done = loadWidgetTranslations(basePath, lang, widgets);
        if (typeof resolve === 'function') {
          done.then(resolve, resolve);
        }
      });
    }
  }

  globalThis.__captureReqCtx||=()=>null;globalThis.__restoreReqCtx||=()=>{};/**
   * IndexedDB-backed cache for pinned widget payloads. Keyed by a stable hash of
   * the toolContext object so repeated pins of the same widget hit the same row.
   */

  aiuxComponentsCore.getLogger('pinned-widget-cache');

  globalThis.__captureReqCtx||=()=>null;globalThis.__restoreReqCtx||=()=>{};/**
   * Pins widgets to the user's dashboard.
   *  - Calls the personalize endpoint with a single "added" item
   *  - Caches the widget payload in IndexedDB for the dashboard renderer to read
   *  - Surfaces success/error via the notification service
   *  - Dispatches `dashboard:widget-pinned` on `window` so live dashboards can
   *    insert the widget optimistically without refetching
   */

  aiuxComponentsCore.getLogger('widget-pinning-service');

  /*! @license DOMPurify 3.5.0 | (c) Cure53 and other contributors | Released under the Apache license 2.0 and Mozilla Public License 2.0 | github.com/cure53/DOMPurify/blob/3.5.0/LICENSE */
  function _arrayLikeToArray(r, a) {
  	(null == a || a > r.length) && (a = r.length);
  	for (var e = 0, n = Array(a); e < a; e++) n[e] = r[e];
  	return n;
  }
  function _arrayWithHoles(r) {
  	if (Array.isArray(r)) return r;
  }
  function _iterableToArrayLimit(r, l) {
  	var t = null == r ? null : "undefined" != typeof Symbol && r[Symbol.iterator] || r["@@iterator"];
  	if (null != t) {
  		var e, n, i, u, a = [], f = true, o = false;
  		try {
  			if (i = (t = t.call(r)).next, 0 === l) ; else for (; !(f = (e = i.call(t)).done) && (a.push(e.value), a.length !== l); f = !0);
  		} catch (r) {
  			o = true, n = r;
  		} finally {
  			try {
  				if (!f && null != t.return && (u = t.return(), Object(u) !== u)) return;
  			} finally {
  				if (o) throw n;
  			}
  		}
  		return a;
  	}
  }
  function _nonIterableRest() {
  	throw new TypeError("Invalid attempt to destructure non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
  }
  /*! regenerator-runtime -- Copyright (c) 2014-present, Facebook, Inc. -- license (MIT): https://github.com/babel/babel/blob/main/packages/babel-helpers/LICENSE */
  function _slicedToArray(r, e) {
  	return _arrayWithHoles(r) || _iterableToArrayLimit(r, e) || _unsupportedIterableToArray(r, e) || _nonIterableRest();
  }
  function _unsupportedIterableToArray(r, a) {
  	if (r) {
  		if ("string" == typeof r) return _arrayLikeToArray(r, a);
  		var t = {}.toString.call(r).slice(8, -1);
  		return "Object" === t && r.constructor && (t = r.constructor.name), "Map" === t || "Set" === t ? Array.from(r) : "Arguments" === t || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(t) ? _arrayLikeToArray(r, a) : void 0;
  	}
  }
  const entries = Object.entries;
  const objectKeys = Object.keys;
  const setPrototypeOf = Object.setPrototypeOf;
  const isFrozen = Object.isFrozen;
  const getPrototypeOf = Object.getPrototypeOf;
  const getOwnPropertyDescriptor = Object.getOwnPropertyDescriptor;
  let freeze = Object.freeze;
  let seal = Object.seal;
  let create = Object.create;
  let _ref = typeof Reflect !== "undefined" && Reflect;
  let apply = _ref.apply;
  let construct = _ref.construct;
  if (!freeze) freeze = function freeze(x) {
  	return x;
  };
  if (!seal) seal = function seal(x) {
  	return x;
  };
  if (!apply) apply = function apply(func, thisArg) {
  	for (var _len = arguments.length, args = new Array(_len > 2 ? _len - 2 : 0), _key = 2; _key < _len; _key++) args[_key - 2] = arguments[_key];
  	return func.apply(thisArg, args);
  };
  if (!construct) construct = function construct(Func) {
  	for (var _len2 = arguments.length, args = new Array(_len2 > 1 ? _len2 - 1 : 0), _key2 = 1; _key2 < _len2; _key2++) args[_key2 - 1] = arguments[_key2];
  	return new Func(...args);
  };
  const arrayForEach = unapply(Array.prototype.forEach);
  const arrayLastIndexOf = unapply(Array.prototype.lastIndexOf);
  const arrayPop = unapply(Array.prototype.pop);
  const arrayPush = unapply(Array.prototype.push);
  const arraySlice = unapply(Array.prototype.slice);
  const arraySplice = unapply(Array.prototype.splice);
  const arrayIsArray = Array.isArray;
  const setCreate = unconstruct(Set);
  const setAdd = unapply(Set.prototype.add);
  const setHas = unapply(Set.prototype.has);
  const setDelete = unapply(Set.prototype.delete);
  const mapCreate = unconstruct(Map);
  const mapGet = unapply(Map.prototype.get);
  const mapSet = unapply(Map.prototype.set);
  const stringToLowerCase = unapply(String.prototype.toLowerCase);
  const stringToString = unapply(String.prototype.toString);
  const stringMatch = unapply(String.prototype.match);
  const stringReplace = unapply(String.prototype.replace);
  const stringIndexOf = unapply(String.prototype.indexOf);
  const stringTrim = unapply(String.prototype.trim);
  const numberToString = unapply(Number.prototype.toString);
  const booleanToString = unapply(Boolean.prototype.toString);
  const bigintToString = typeof BigInt === "undefined" ? null : unapply(BigInt.prototype.toString);
  const symbolToString = typeof Symbol === "undefined" ? null : unapply(Symbol.prototype.toString);
  const objectHasOwnProperty = unapply(Object.prototype.hasOwnProperty);
  const objectToString = unapply(Object.prototype.toString);
  const regExpTestRaw = RegExp.prototype.test;
  const regExpTest = function regExpTest(regExp, value) {
  	if (regExp instanceof RegExp) regExp.lastIndex = 0;
  	return apply(regExpTestRaw, regExp, [value]);
  };
  const typeErrorCreate = unconstruct(TypeError);
  /**
  * Creates a new function that calls the given function with a specified thisArg and arguments.
  *
  * @param func - The function to be wrapped and called.
  * @returns A new function that calls the given function with a specified thisArg and arguments.
  */
  function unapply(func) {
  	return function(thisArg) {
  		for (var _len3 = arguments.length, args = new Array(_len3 > 1 ? _len3 - 1 : 0), _key3 = 1; _key3 < _len3; _key3++) args[_key3 - 1] = arguments[_key3];
  		return apply(func, thisArg, args);
  	};
  }
  /**
  * Creates a new function that constructs an instance of the given constructor function with the provided arguments.
  *
  * @param func - The constructor function to be wrapped and called.
  * @returns A new function that constructs an instance of the given constructor function with the provided arguments.
  */
  function unconstruct(Func) {
  	return function() {
  		for (var _len4 = arguments.length, args = new Array(_len4), _key4 = 0; _key4 < _len4; _key4++) args[_key4] = arguments[_key4];
  		return construct(Func, args);
  	};
  }
  /**
  * Add properties to a lookup table
  *
  * @param set - The set to which elements will be added.
  * @param array - The array containing elements to be added to the set.
  * @param transformCaseFunc - An optional function to transform the case of each element before adding to the set.
  * @returns The modified set with added elements.
  */
  function addToSet(set, array) {
  	let transformCaseFunc = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : stringToLowerCase;
  	if (setPrototypeOf) setPrototypeOf(set, null);
  	if (!arrayIsArray(array)) return set;
  	let l = array.length;
  	while (l--) {
  		let element = array[l];
  		if (typeof element === "string") {
  			const lcElement = transformCaseFunc(element);
  			if (lcElement !== element) {
  				if (!isFrozen(array)) array[l] = lcElement;
  				element = lcElement;
  			}
  		}
  		set[element] = true;
  	}
  	return set;
  }
  /**
  * Clean up an array to harden against CSPP
  *
  * @param array - The array to be cleaned.
  * @returns The cleaned version of the array
  */
  function cleanArray(array) {
  	for (let index = 0; index < array.length; index++) if (!objectHasOwnProperty(array, index)) array[index] = null;
  	return array;
  }
  /**
  * Shallow clone an object
  *
  * @param object - The object to be cloned.
  * @returns A new object that copies the original.
  */
  function clone(object) {
  	const newObject = create(null);
  	for (const _ref2 of entries(object)) {
  		var _ref3 = _slicedToArray(_ref2, 2);
  		const property = _ref3[0];
  		const value = _ref3[1];
  		if (objectHasOwnProperty(object, property)) {
  			if (arrayIsArray(value)) newObject[property] = cleanArray(value);
  			else if (value && typeof value === "object" && value.constructor === Object) newObject[property] = clone(value);
  			else newObject[property] = value;
  		}
  	}
  	return newObject;
  }
  /**
  * Copy a flat lookup table
  *
  * @param set - The set to copy.
  * @returns A new prototype-free set with the same entries.
  */
  function cloneSet(set) {
  	const newSet = create(null);
  	const keys = objectKeys(set);
  	let l = keys.length;
  	while (l--) newSet[keys[l]] = set[keys[l]];
  	return newSet;
  }
  /**
  * Convert non-node values into strings without depending on direct property access.
  *
  * @param value - The value to stringify.
  * @returns A string representation of the provided value.
  */
  function stringifyValue(value) {
  	switch (typeof value) {
  		case "string": return value;
  		case "number": return numberToString(value);
  		case "boolean": return booleanToString(value);
  		case "bigint": return bigintToString ? bigintToString(value) : "0";
  		case "symbol": return symbolToString ? symbolToString(value) : "Symbol()";
  		case "undefined": return objectToString(value);
  		case "function":
  		case "object": {
  			if (value === null) return objectToString(value);
  			const valueAsRecord = value;
  			const valueToString = lookupGetter(valueAsRecord, "toString");
  			if (typeof valueToString === "function") {
  				const stringified = valueToString(valueAsRecord);
  				return typeof stringified === "string" ? stringified : objectToString(stringified);
  			}
  			return objectToString(value);
  		}
  		default: return objectToString(value);
  	}
  }
  /**
  * This method automatically checks if the prop is function or getter and behaves accordingly.
  *
  * @param object - The object to look up the getter function in its prototype chain.
  * @param prop - The property name for which to find the getter function.
  * @returns The getter function found in the prototype chain or a fallback function.
  */
  function lookupGetter(object, prop) {
  	while (object !== null) {
  		const desc = getOwnPropertyDescriptor(object, prop);
  		if (desc) {
  			if (desc.get) return unapply(desc.get);
  			if (typeof desc.value === "function") return unapply(desc.value);
  		}
  		object = getPrototypeOf(object);
  	}
  	function fallbackValue() {
  		return null;
  	}
  	return fallbackValue;
  }
  /**
  * Like lookupGetter, but for accessor properties only, and returns null
  * instead of a null-returning fallback when no getter exists on the chain.
  * Lets a caller fall back to a direct property read in environments that
  * lack the getter, where a fallback returning null would be indistinguishable
  * from a legitimate null value (e.g. namespaceURI of a no-namespace element).
  *
  * @param object - The object (usually a prototype) to start the lookup at.
  * @param prop - The accessor property name.
  * @returns The unapplied getter, or null if none was found.
  */
  function lookupAccessor(object, prop) {
  	while (object !== null) {
  		const desc = getOwnPropertyDescriptor(object, prop);
  		if (desc) return desc.get ? unapply(desc.get) : null;
  		object = getPrototypeOf(object);
  	}
  	return null;
  }
  function isRegex(value) {
  	if (!value) return false;
  	try {
  		regExpTest(value, "");
  		return true;
  	} catch (_unused) {
  		return false;
  	}
  }
  const html$1 = freeze([
  	"a",
  	"abbr",
  	"acronym",
  	"address",
  	"area",
  	"article",
  	"aside",
  	"audio",
  	"b",
  	"bdi",
  	"bdo",
  	"big",
  	"blink",
  	"blockquote",
  	"body",
  	"br",
  	"button",
  	"canvas",
  	"caption",
  	"center",
  	"cite",
  	"code",
  	"col",
  	"colgroup",
  	"content",
  	"data",
  	"datalist",
  	"dd",
  	"decorator",
  	"del",
  	"details",
  	"dfn",
  	"dialog",
  	"dir",
  	"div",
  	"dl",
  	"dt",
  	"element",
  	"em",
  	"fieldset",
  	"figcaption",
  	"figure",
  	"font",
  	"footer",
  	"form",
  	"h1",
  	"h2",
  	"h3",
  	"h4",
  	"h5",
  	"h6",
  	"head",
  	"header",
  	"hgroup",
  	"hr",
  	"html",
  	"i",
  	"img",
  	"input",
  	"ins",
  	"kbd",
  	"label",
  	"legend",
  	"li",
  	"main",
  	"map",
  	"mark",
  	"marquee",
  	"menu",
  	"menuitem",
  	"meter",
  	"nav",
  	"nobr",
  	"ol",
  	"optgroup",
  	"option",
  	"output",
  	"p",
  	"picture",
  	"pre",
  	"progress",
  	"q",
  	"rp",
  	"rt",
  	"ruby",
  	"s",
  	"samp",
  	"search",
  	"section",
  	"select",
  	"shadow",
  	"slot",
  	"small",
  	"source",
  	"spacer",
  	"span",
  	"strike",
  	"strong",
  	"style",
  	"sub",
  	"summary",
  	"sup",
  	"table",
  	"tbody",
  	"td",
  	"template",
  	"textarea",
  	"tfoot",
  	"th",
  	"thead",
  	"time",
  	"tr",
  	"track",
  	"tt",
  	"u",
  	"ul",
  	"var",
  	"video",
  	"wbr"
  ]);
  const svg$1 = freeze([
  	"svg",
  	"a",
  	"altglyph",
  	"altglyphdef",
  	"altglyphitem",
  	"animatecolor",
  	"animatemotion",
  	"animatetransform",
  	"circle",
  	"clippath",
  	"defs",
  	"desc",
  	"ellipse",
  	"filter",
  	"font",
  	"g",
  	"glyph",
  	"glyphref",
  	"hkern",
  	"image",
  	"line",
  	"lineargradient",
  	"marker",
  	"mask",
  	"metadata",
  	"mpath",
  	"path",
  	"pattern",
  	"polygon",
  	"polyline",
  	"radialgradient",
  	"rect",
  	"stop",
  	"style",
  	"switch",
  	"symbol",
  	"text",
  	"textpath",
  	"title",
  	"tref",
  	"tspan",
  	"view",
  	"vkern"
  ]);
  const svgFilters = freeze([
  	"feBlend",
  	"feColorMatrix",
  	"feComponentTransfer",
  	"feComposite",
  	"feConvolveMatrix",
  	"feDiffuseLighting",
  	"feDisplacementMap",
  	"feDistantLight",
  	"feDropShadow",
  	"feFlood",
  	"feFuncA",
  	"feFuncB",
  	"feFuncG",
  	"feFuncR",
  	"feGaussianBlur",
  	"feImage",
  	"feMerge",
  	"feMergeNode",
  	"feMorphology",
  	"feOffset",
  	"fePointLight",
  	"feSpecularLighting",
  	"feSpotLight",
  	"feTile",
  	"feTurbulence"
  ]);
  const svgDisallowed = freeze([
  	"animate",
  	"color-profile",
  	"cursor",
  	"discard",
  	"font-face",
  	"font-face-format",
  	"font-face-name",
  	"font-face-src",
  	"font-face-uri",
  	"foreignobject",
  	"hatch",
  	"hatchpath",
  	"mesh",
  	"meshgradient",
  	"meshpatch",
  	"meshrow",
  	"missing-glyph",
  	"script",
  	"set",
  	"solidcolor",
  	"unknown",
  	"use"
  ]);
  const mathMl$1 = freeze([
  	"math",
  	"menclose",
  	"merror",
  	"mfenced",
  	"mfrac",
  	"mglyph",
  	"mi",
  	"mlabeledtr",
  	"mmultiscripts",
  	"mn",
  	"mo",
  	"mover",
  	"mpadded",
  	"mphantom",
  	"mroot",
  	"mrow",
  	"ms",
  	"mspace",
  	"msqrt",
  	"mstyle",
  	"msub",
  	"msup",
  	"msubsup",
  	"mtable",
  	"mtd",
  	"mtext",
  	"mtr",
  	"munder",
  	"munderover",
  	"mprescripts"
  ]);
  const mathMlDisallowed = freeze([
  	"maction",
  	"maligngroup",
  	"malignmark",
  	"mlongdiv",
  	"mscarries",
  	"mscarry",
  	"msgroup",
  	"mstack",
  	"msline",
  	"msrow",
  	"semantics",
  	"annotation",
  	"annotation-xml",
  	"mprescripts",
  	"none"
  ]);
  const text = freeze(["#text"]);
  const html = freeze([
  	"accept",
  	"action",
  	"align",
  	"alt",
  	"autocapitalize",
  	"autocomplete",
  	"autopictureinpicture",
  	"autoplay",
  	"background",
  	"bgcolor",
  	"border",
  	"capture",
  	"cellpadding",
  	"cellspacing",
  	"checked",
  	"cite",
  	"class",
  	"clear",
  	"color",
  	"cols",
  	"colspan",
  	"command",
  	"commandfor",
  	"controls",
  	"controlslist",
  	"coords",
  	"crossorigin",
  	"datetime",
  	"decoding",
  	"default",
  	"dir",
  	"disabled",
  	"disablepictureinpicture",
  	"disableremoteplayback",
  	"download",
  	"draggable",
  	"enctype",
  	"enterkeyhint",
  	"exportparts",
  	"face",
  	"for",
  	"headers",
  	"height",
  	"hidden",
  	"high",
  	"href",
  	"hreflang",
  	"id",
  	"inert",
  	"inputmode",
  	"integrity",
  	"ismap",
  	"kind",
  	"label",
  	"lang",
  	"list",
  	"loading",
  	"loop",
  	"low",
  	"max",
  	"maxlength",
  	"media",
  	"method",
  	"min",
  	"minlength",
  	"multiple",
  	"muted",
  	"name",
  	"nonce",
  	"noshade",
  	"novalidate",
  	"nowrap",
  	"open",
  	"optimum",
  	"part",
  	"pattern",
  	"placeholder",
  	"playsinline",
  	"popover",
  	"popovertarget",
  	"popovertargetaction",
  	"poster",
  	"preload",
  	"pubdate",
  	"radiogroup",
  	"readonly",
  	"rel",
  	"required",
  	"rev",
  	"reversed",
  	"role",
  	"rows",
  	"rowspan",
  	"spellcheck",
  	"scope",
  	"selected",
  	"shape",
  	"size",
  	"sizes",
  	"slot",
  	"span",
  	"srclang",
  	"start",
  	"src",
  	"srcset",
  	"step",
  	"style",
  	"summary",
  	"tabindex",
  	"title",
  	"translate",
  	"type",
  	"usemap",
  	"valign",
  	"value",
  	"width",
  	"wrap",
  	"xmlns"
  ]);
  const svg = freeze([
  	"accent-height",
  	"accumulate",
  	"additive",
  	"alignment-baseline",
  	"amplitude",
  	"ascent",
  	"attributename",
  	"attributetype",
  	"azimuth",
  	"basefrequency",
  	"baseline-shift",
  	"begin",
  	"bias",
  	"by",
  	"class",
  	"clip",
  	"clippathunits",
  	"clip-path",
  	"clip-rule",
  	"color",
  	"color-interpolation",
  	"color-interpolation-filters",
  	"color-profile",
  	"color-rendering",
  	"cx",
  	"cy",
  	"d",
  	"dx",
  	"dy",
  	"diffuseconstant",
  	"direction",
  	"display",
  	"divisor",
  	"dominant-baseline",
  	"dur",
  	"edgemode",
  	"elevation",
  	"end",
  	"exponent",
  	"fill",
  	"fill-opacity",
  	"fill-rule",
  	"filter",
  	"filterunits",
  	"flood-color",
  	"flood-opacity",
  	"font-family",
  	"font-size",
  	"font-size-adjust",
  	"font-stretch",
  	"font-style",
  	"font-variant",
  	"font-weight",
  	"fx",
  	"fy",
  	"g1",
  	"g2",
  	"glyph-name",
  	"glyphref",
  	"gradientunits",
  	"gradienttransform",
  	"height",
  	"href",
  	"id",
  	"image-rendering",
  	"in",
  	"in2",
  	"intercept",
  	"k",
  	"k1",
  	"k2",
  	"k3",
  	"k4",
  	"kerning",
  	"keypoints",
  	"keysplines",
  	"keytimes",
  	"lang",
  	"lengthadjust",
  	"letter-spacing",
  	"kernelmatrix",
  	"kernelunitlength",
  	"lighting-color",
  	"local",
  	"marker-end",
  	"marker-mid",
  	"marker-start",
  	"markerheight",
  	"markerunits",
  	"markerwidth",
  	"maskcontentunits",
  	"maskunits",
  	"max",
  	"mask",
  	"mask-type",
  	"media",
  	"method",
  	"mode",
  	"min",
  	"name",
  	"numoctaves",
  	"offset",
  	"operator",
  	"opacity",
  	"order",
  	"orient",
  	"orientation",
  	"origin",
  	"overflow",
  	"paint-order",
  	"path",
  	"pathlength",
  	"patterncontentunits",
  	"patterntransform",
  	"patternunits",
  	"pointer-events",
  	"points",
  	"preservealpha",
  	"preserveaspectratio",
  	"primitiveunits",
  	"r",
  	"rx",
  	"ry",
  	"radius",
  	"refx",
  	"refy",
  	"repeatcount",
  	"repeatdur",
  	"restart",
  	"result",
  	"rotate",
  	"scale",
  	"seed",
  	"shape-rendering",
  	"slope",
  	"specularconstant",
  	"specularexponent",
  	"spreadmethod",
  	"startoffset",
  	"stddeviation",
  	"stitchtiles",
  	"stop-color",
  	"stop-opacity",
  	"stroke-dasharray",
  	"stroke-dashoffset",
  	"stroke-linecap",
  	"stroke-linejoin",
  	"stroke-miterlimit",
  	"stroke-opacity",
  	"stroke",
  	"stroke-width",
  	"style",
  	"surfacescale",
  	"systemlanguage",
  	"tabindex",
  	"tablevalues",
  	"targetx",
  	"targety",
  	"transform",
  	"transform-origin",
  	"text-anchor",
  	"text-decoration",
  	"text-orientation",
  	"text-rendering",
  	"textlength",
  	"type",
  	"u1",
  	"u2",
  	"unicode",
  	"values",
  	"vector-effect",
  	"viewbox",
  	"visibility",
  	"version",
  	"vert-adv-y",
  	"vert-origin-x",
  	"vert-origin-y",
  	"width",
  	"word-spacing",
  	"wrap",
  	"writing-mode",
  	"xchannelselector",
  	"ychannelselector",
  	"x",
  	"x1",
  	"x2",
  	"xmlns",
  	"y",
  	"y1",
  	"y2",
  	"z",
  	"zoomandpan"
  ]);
  const mathMl = freeze([
  	"accent",
  	"accentunder",
  	"align",
  	"bevelled",
  	"close",
  	"columnalign",
  	"columnlines",
  	"columnspacing",
  	"columnspan",
  	"denomalign",
  	"depth",
  	"dir",
  	"display",
  	"displaystyle",
  	"encoding",
  	"fence",
  	"frame",
  	"height",
  	"href",
  	"id",
  	"largeop",
  	"length",
  	"linethickness",
  	"lquote",
  	"lspace",
  	"mathbackground",
  	"mathcolor",
  	"mathsize",
  	"mathvariant",
  	"maxsize",
  	"minsize",
  	"movablelimits",
  	"notation",
  	"numalign",
  	"open",
  	"rowalign",
  	"rowlines",
  	"rowspacing",
  	"rowspan",
  	"rspace",
  	"rquote",
  	"scriptlevel",
  	"scriptminsize",
  	"scriptsizemultiplier",
  	"selection",
  	"separator",
  	"separators",
  	"stretchy",
  	"subscriptshift",
  	"supscriptshift",
  	"symmetric",
  	"voffset",
  	"width",
  	"xmlns"
  ]);
  const xml = freeze([
  	"xlink:href",
  	"xml:id",
  	"xlink:title",
  	"xml:space",
  	"xmlns:xlink"
  ]);
  const MUSTACHE_EXPR = seal(/{{[\w\W]*|^[\w\W]*}}/g);
  const ERB_EXPR = seal(/<%[\w\W]*|^[\w\W]*%>/g);
  const TMPLIT_EXPR = seal(/\${[\w\W]*/g);
  const TMPL_MARKER = seal(/{{|}}|\${|<%|%>/);
  const NON_WHITESPACE = seal(/[^\t\n\f\r ]/);
  const NUL = seal(/\u0000/g);
  const DATA_ATTR = seal(/^data-[\-\w.\u00B7-\uFFFF]+$/);
  const ARIA_ATTR = seal(/^aria-[\-\w]+$/);
  const IS_ALLOWED_URI = seal(/^(?:(?:(?:f|ht)tps?|mailto|tel|callto|sms|cid|xmpp|matrix):|[^a-z]|[a-z+.\-]+(?:[^a-z+.\-:]|$))/i);
  const IS_SCRIPT_OR_DATA = seal(/^(?:\w+script|data):/i);
  const ATTR_WHITESPACE = seal(/[\u0000-\u0020\u00A0\u1680\u180E\u2000-\u2029\u205F\u3000]/g);
  const DOCTYPE_NAME = seal(/^html$/i);
  const CUSTOM_ELEMENT = seal(/^[a-z][.\w]*(-[.\w]+)+$/i);
  const ELEMENT_MARKUP_PROBE = seal(/<[/\w!]/g);
  const COMMENT_MARKUP_PROBE = seal(/<[/\w]/g);
  const COMMENT_UNSAFE = seal(/<[/\w]|^-?>|--!?>|<!-$/g);
  const FALLBACK_TAG_CLOSE = seal(/<\/no(script|embed|frames)/i);
  const SELF_CLOSING_TAG = seal(/\/>/i);
  const ATTR_VALUE_BREAKOUT = seal(/((--!?|])>)|<\/(style|script|title|xmp|textarea|noscript|iframe|noembed|noframes)/i);
  const LEADING_WHITESPACE = seal(/^[\r\n\t ]+/);
  const NODE_TYPE = {
  	element: 1,
  	text: 3,
  	processingInstruction: 7,
  	comment: 8,
  	document: 9,
  	documentFragment: 11
  };
  const LITERAL_TEXT_ELEMENTS = freeze(addToSet({}, [
  	"style",
  	"script",
  	"xmp",
  	"iframe",
  	"noembed",
  	"noframes",
  	"plaintext",
  	"noscript"
  ]));
  const ESCAPABLE_TEXT_ELEMENTS = freeze(addToSet({}, ["textarea", "title"]));
  const VOID_ELEMENTS = freeze(addToSet({}, [
  	"area",
  	"base",
  	"basefont",
  	"bgsound",
  	"br",
  	"col",
  	"embed",
  	"frame",
  	"hr",
  	"img",
  	"input",
  	"keygen",
  	"link",
  	"meta",
  	"param",
  	"source",
  	"track",
  	"wbr"
  ]));
  const getGlobal = function getGlobal() {
  	return typeof window === "undefined" ? null : window;
  };
  /**
  * Creates a no-op policy for internal use only.
  * Don't export this function outside this module!
  * @param trustedTypes The policy factory.
  * @param purifyHostElement The Script element used to load DOMPurify (to determine policy name suffix).
  * @return The policy created (or null, if Trusted Types
  * are not supported or creating the policy failed).
  */
  const _createTrustedTypesPolicy = function _createTrustedTypesPolicy(trustedTypes, purifyHostElement) {
  	if (typeof trustedTypes !== "object" || typeof trustedTypes.createPolicy !== "function") return null;
  	let suffix = null;
  	const ATTR_NAME = "data-tt-policy-suffix";
  	if (purifyHostElement && purifyHostElement.hasAttribute(ATTR_NAME)) suffix = purifyHostElement.getAttribute(ATTR_NAME);
  	const policyName = "dompurify" + (suffix ? "#" + suffix : "");
  	try {
  		return trustedTypes.createPolicy(policyName, {
  			createHTML(html) {
  				return html;
  			},
  			createScriptURL(scriptUrl) {
  				return scriptUrl;
  			}
  		});
  	} catch (_) {
  		console.warn("TrustedTypes policy " + policyName + " could not be created.");
  		return null;
  	}
  };
  const _createHooksMap = function _createHooksMap() {
  	return {
  		afterSanitizeAttributes: [],
  		afterSanitizeElements: [],
  		afterSanitizeShadowDOM: [],
  		beforeSanitizeAttributes: [],
  		beforeSanitizeElements: [],
  		beforeSanitizeShadowDOM: [],
  		uponSanitizeAttribute: [],
  		uponSanitizeElement: [],
  		uponSanitizeShadowNode: []
  	};
  };
  /**
  * Resolve a set-valued configuration option.
  *
  * @param cfg the cloned, prototype-free configuration object
  * @param key the configuration property to read
  * @param fallback the set to use when the option is absent or not an array
  * @param options case transform, and an optional base set to extend a copy of
  * @returns a fresh set built from cfg[key], or the fallback
  */
  const _resolveSetOption = function _resolveSetOption(cfg, key, fallback, options) {
  	return objectHasOwnProperty(cfg, key) && arrayIsArray(cfg[key]) ? addToSet(options.base ? cloneSet(options.base) : {}, cfg[key], options.transform) : fallback;
  };
  /**
  * Resolve an object-valued configuration option.
  *
  * @param cfg the cloned, prototype-free configuration object
  * @param key the configuration property to read
  * @param fallback the read-only value to use when the option is absent
  * @returns a prototype-free clone of cfg[key], or the fallback
  */
  const _resolveObjectOption = function _resolveObjectOption(cfg, key, fallback) {
  	const value = objectHasOwnProperty(cfg, key) ? cfg[key] : void 0;
  	return value && typeof value === "object" ? clone(value) : fallback;
  };
  function createDOMPurify() {
  	let window = arguments.length > 0 && arguments[0] !== void 0 ? arguments[0] : getGlobal();
  	const DOMPurify = (root) => createDOMPurify(root);
  	DOMPurify.version = "3.5.0";
  	DOMPurify.removed = [];
  	if (!window || !window.document || window.document.nodeType !== NODE_TYPE.document || !window.Element) {
  		DOMPurify.isSupported = false;
  		return DOMPurify;
  	}
  	let document = window.document;
  	const originalDocument = document;
  	const currentScript = originalDocument.currentScript;
  	const HTMLTemplateElement = window.HTMLTemplateElement, Node = window.Node, Element = window.Element, NodeFilter = window.NodeFilter, DOMParser = window.DOMParser, trustedTypes = window.trustedTypes;
  	const ElementPrototype = Element.prototype;
  	const cloneNode = lookupGetter(ElementPrototype, "cloneNode");
  	const remove = lookupGetter(ElementPrototype, "remove");
  	const removeChild = lookupGetter(ElementPrototype, "removeChild");
  	const removeAttributeNode = lookupGetter(ElementPrototype, "removeAttributeNode");
  	const getNextSibling = lookupGetter(ElementPrototype, "nextSibling");
  	const getChildNodes = lookupGetter(ElementPrototype, "childNodes");
  	const getParentNode = lookupGetter(ElementPrototype, "parentNode");
  	const getShadowRoot = lookupGetter(ElementPrototype, "shadowRoot");
  	const getAttributes = lookupGetter(ElementPrototype, "attributes");
  	const getNodeType = Node && Node.prototype ? lookupGetter(Node.prototype, "nodeType") : null;
  	const getNodeName = Node && Node.prototype ? lookupGetter(Node.prototype, "nodeName") : null;
  	const getOwnerDocument = Node && Node.prototype ? lookupGetter(Node.prototype, "ownerDocument") : null;
  	const _readNodeType = function _readNodeType(node) {
  		return getNodeType ? getNodeType(node) : node.nodeType;
  	};
  	const _readNodeName = function _readNodeName(node) {
  		return getNodeName ? getNodeName(node) : node.nodeName;
  	};
  	const getNamespaceURI = lookupAccessor(ElementPrototype, "namespaceURI");
  	const _readNamespaceURI = function _readNamespaceURI(element) {
  		return getNamespaceURI ? getNamespaceURI(element) : element.namespaceURI;
  	};
  	const _readAttributes = function _readAttributes(node) {
  		return _readNodeType(node) === NODE_TYPE.element ? getAttributes(node) : null;
  	};
  	if (typeof HTMLTemplateElement === "function") {
  		const template = document.createElement("template");
  		if (template.content && template.content.ownerDocument) document = template.content.ownerDocument;
  	}
  	let trustedTypesPolicy;
  	let emptyHTML = "";
  	let defaultTrustedTypesPolicy;
  	let defaultTrustedTypesPolicyResolved = false;
  	let IN_TRUSTED_TYPES_POLICY = 0;
  	const _assertNotInTrustedTypesPolicy = function _assertNotInTrustedTypesPolicy() {
  		if (IN_TRUSTED_TYPES_POLICY > 0) throw typeErrorCreate("A configured TRUSTED_TYPES_POLICY callback (createHTML or createScriptURL) must not call DOMPurify.sanitize, as that causes infinite recursion. Do not pass a policy whose callbacks wrap DOMPurify as TRUSTED_TYPES_POLICY; see the \"DOMPurify and Trusted Types\" section of the README.");
  	};
  	const _createTrustedHTML = function _createTrustedHTML(html) {
  		_assertNotInTrustedTypesPolicy();
  		IN_TRUSTED_TYPES_POLICY++;
  		try {
  			return trustedTypesPolicy.createHTML(html);
  		} finally {
  			IN_TRUSTED_TYPES_POLICY--;
  		}
  	};
  	const _signOutput = function _signOutput(html) {
  		return trustedTypesPolicy && RETURN_TRUSTED_TYPE ? _createTrustedHTML(html) : html;
  	};
  	const _createTrustedScriptURL = function _createTrustedScriptURL(scriptUrl) {
  		_assertNotInTrustedTypesPolicy();
  		IN_TRUSTED_TYPES_POLICY++;
  		try {
  			return trustedTypesPolicy.createScriptURL(scriptUrl);
  		} finally {
  			IN_TRUSTED_TYPES_POLICY--;
  		}
  	};
  	const _getDefaultTrustedTypesPolicy = function _getDefaultTrustedTypesPolicy() {
  		if (!defaultTrustedTypesPolicyResolved) {
  			defaultTrustedTypesPolicy = _createTrustedTypesPolicy(trustedTypes, currentScript);
  			defaultTrustedTypesPolicyResolved = true;
  		}
  		return defaultTrustedTypesPolicy;
  	};
  	const _document = document, implementation = _document.implementation, createNodeIterator = _document.createNodeIterator, createDocumentFragment = _document.createDocumentFragment, getElementsByTagName = _document.getElementsByTagName;
  	const importNode = originalDocument.importNode;
  	let hooks = _createHooksMap();
  	/**
  	* Expose whether this browser supports running the full DOMPurify.
  	*/
  	DOMPurify.isSupported = typeof entries === "function" && typeof getParentNode === "function" && implementation && implementation.createHTMLDocument !== void 0;
  	const MUSTACHE_EXPR$1 = MUSTACHE_EXPR, ERB_EXPR$1 = ERB_EXPR, TMPLIT_EXPR$1 = TMPLIT_EXPR, DATA_ATTR$1 = DATA_ATTR, ARIA_ATTR$1 = ARIA_ATTR, IS_SCRIPT_OR_DATA$1 = IS_SCRIPT_OR_DATA, ATTR_WHITESPACE$1 = ATTR_WHITESPACE, CUSTOM_ELEMENT$1 = CUSTOM_ELEMENT;
  	let IS_ALLOWED_URI$1 = IS_ALLOWED_URI;
  	/**
  	* We consider the elements and attributes below to be safe. Ideally
  	* don't add any new ones but feel free to remove unwanted ones.
  	*/
  	let ALLOWED_TAGS = null;
  	const DEFAULT_ALLOWED_TAGS = addToSet({}, [
  		...html$1,
  		...svg$1,
  		...svgFilters,
  		...mathMl$1,
  		...text
  	]);
  	let ALLOWED_ATTR = null;
  	const DEFAULT_ALLOWED_ATTR = addToSet({}, [
  		...html,
  		...svg,
  		...mathMl,
  		...xml
  	]);
  	let CUSTOM_ELEMENT_HANDLING = null;
  	let FORBID_TAGS = null;
  	let FORBID_ATTR = null;
  	const EXTRA_ELEMENT_HANDLING = Object.seal(create(null, {
  		tagCheck: {
  			writable: true,
  			configurable: false,
  			enumerable: true,
  			value: null
  		},
  		attributeCheck: {
  			writable: true,
  			configurable: false,
  			enumerable: true,
  			value: null
  		}
  	}));
  	let ALLOW_ARIA_ATTR = true;
  	let ALLOW_DATA_ATTR = true;
  	let ALLOW_UNKNOWN_PROTOCOLS = false;
  	let ALLOW_SELF_CLOSE_IN_ATTR = true;
  	let SAFE_FOR_TEMPLATES = false;
  	let SAFE_FOR_XML = true;
  	let WHOLE_DOCUMENT = false;
  	let SET_CONFIG = false;
  	let SET_CONFIG_ALLOWED_TAGS = null;
  	let SET_CONFIG_ALLOWED_ATTR = null;
  	let FORCE_BODY = false;
  	let RETURN_DOM = false;
  	let RETURN_DOM_FRAGMENT = false;
  	let RETURN_TRUSTED_TYPE = false;
  	let SANITIZE_DOM = true;
  	let SANITIZE_NAMED_PROPS = false;
  	const SANITIZE_NAMED_PROPS_PREFIX = "user-content-";
  	let KEEP_CONTENT = true;
  	let IN_PLACE = false;
  	let IN_PLACE_VISITED = null;
  	let IN_PLACE_RETURNS = null;
  	let USE_PROFILES = false;
  	let FORBID_CONTENTS = null;
  	const DEFAULT_FORBID_CONTENTS = addToSet({}, [
  		"annotation-xml",
  		"audio",
  		"colgroup",
  		"desc",
  		"foreignobject",
  		"head",
  		"iframe",
  		"math",
  		"mi",
  		"mn",
  		"mo",
  		"ms",
  		"mtext",
  		"noembed",
  		"noframes",
  		"noscript",
  		"plaintext",
  		"script",
  		"selectedcontent",
  		"style",
  		"svg",
  		"template",
  		"thead",
  		"title",
  		"video",
  		"xmp"
  	]);
  	let DATA_URI_TAGS = null;
  	const DEFAULT_DATA_URI_TAGS = addToSet({}, [
  		"audio",
  		"video",
  		"img",
  		"source",
  		"image",
  		"track"
  	]);
  	let URI_SAFE_ATTRIBUTES = null;
  	const DEFAULT_URI_SAFE_ATTRIBUTES = addToSet({}, [
  		"alt",
  		"class",
  		"for",
  		"id",
  		"label",
  		"name",
  		"pattern",
  		"placeholder",
  		"role",
  		"summary",
  		"title",
  		"value",
  		"style",
  		"xmlns"
  	]);
  	const MATHML_NAMESPACE = "http://www.w3.org/1998/Math/MathML";
  	const SVG_NAMESPACE = "http://www.w3.org/2000/svg";
  	const HTML_NAMESPACE = "http://www.w3.org/1999/xhtml";
  	let NAMESPACE = HTML_NAMESPACE;
  	let IS_EMPTY_INPUT = false;
  	let ALLOWED_NAMESPACES = null;
  	const DEFAULT_ALLOWED_NAMESPACES = addToSet({}, [
  		MATHML_NAMESPACE,
  		SVG_NAMESPACE,
  		HTML_NAMESPACE
  	], stringToString);
  	const DEFAULT_MATHML_TEXT_INTEGRATION_POINTS = freeze(addToSet({}, [
  		"mi",
  		"mo",
  		"mn",
  		"ms",
  		"mtext"
  	]));
  	let MATHML_TEXT_INTEGRATION_POINTS = null;
  	const DEFAULT_HTML_INTEGRATION_POINTS = freeze(addToSet({}, ["annotation-xml"]));
  	let HTML_INTEGRATION_POINTS = null;
  	const DEFAULT_CUSTOM_ELEMENT_HANDLING = freeze(create(null));
  	const COMMON_SVG_AND_HTML_ELEMENTS = addToSet({}, [
  		"title",
  		"style",
  		"font",
  		"a",
  		"script"
  	]);
  	let PARSER_MEDIA_TYPE = null;
  	const SUPPORTED_PARSER_MEDIA_TYPES = ["application/xhtml+xml", "text/html"];
  	const DEFAULT_PARSER_MEDIA_TYPE = "text/html";
  	let transformCaseFunc = null;
  	let CONFIG = null;
  	let ACTIVE_CONFIG = null;
  	const formElement = document.createElement("form");
  	const isRegexOrFunction = function isRegexOrFunction(testValue) {
  		return testValue instanceof RegExp || testValue instanceof Function;
  	};
  	/**
  	* _parseConfig
  	*
  	* @param cfg optional config literal
  	*/
  	const _parseConfig = function _parseConfig() {
  		let cfg = arguments.length > 0 && arguments[0] !== void 0 ? arguments[0] : {};
  		if (!cfg || typeof cfg !== "object") cfg = {};
  		cfg = clone(cfg);
  		PARSER_MEDIA_TYPE = SUPPORTED_PARSER_MEDIA_TYPES.indexOf(cfg.PARSER_MEDIA_TYPE) === -1 ? DEFAULT_PARSER_MEDIA_TYPE : cfg.PARSER_MEDIA_TYPE;
  		transformCaseFunc = PARSER_MEDIA_TYPE === "application/xhtml+xml" ? stringToString : stringToLowerCase;
  		ALLOWED_TAGS = _resolveSetOption(cfg, "ALLOWED_TAGS", DEFAULT_ALLOWED_TAGS, { transform: transformCaseFunc });
  		ALLOWED_ATTR = _resolveSetOption(cfg, "ALLOWED_ATTR", DEFAULT_ALLOWED_ATTR, { transform: transformCaseFunc });
  		ALLOWED_NAMESPACES = _resolveSetOption(cfg, "ALLOWED_NAMESPACES", DEFAULT_ALLOWED_NAMESPACES, { transform: stringToString });
  		URI_SAFE_ATTRIBUTES = _resolveSetOption(cfg, "ADD_URI_SAFE_ATTR", DEFAULT_URI_SAFE_ATTRIBUTES, {
  			transform: transformCaseFunc,
  			base: DEFAULT_URI_SAFE_ATTRIBUTES
  		});
  		DATA_URI_TAGS = _resolveSetOption(cfg, "ADD_DATA_URI_TAGS", DEFAULT_DATA_URI_TAGS, {
  			transform: transformCaseFunc,
  			base: DEFAULT_DATA_URI_TAGS
  		});
  		FORBID_CONTENTS = _resolveSetOption(cfg, "FORBID_CONTENTS", DEFAULT_FORBID_CONTENTS, { transform: transformCaseFunc });
  		FORBID_TAGS = _resolveSetOption(cfg, "FORBID_TAGS", create(null), { transform: transformCaseFunc });
  		FORBID_ATTR = _resolveSetOption(cfg, "FORBID_ATTR", create(null), { transform: transformCaseFunc });
  		USE_PROFILES = objectHasOwnProperty(cfg, "USE_PROFILES") ? cfg.USE_PROFILES && typeof cfg.USE_PROFILES === "object" ? clone(cfg.USE_PROFILES) : cfg.USE_PROFILES : false;
  		ALLOW_ARIA_ATTR = cfg.ALLOW_ARIA_ATTR !== false;
  		ALLOW_DATA_ATTR = cfg.ALLOW_DATA_ATTR !== false;
  		ALLOW_UNKNOWN_PROTOCOLS = cfg.ALLOW_UNKNOWN_PROTOCOLS || false;
  		ALLOW_SELF_CLOSE_IN_ATTR = cfg.ALLOW_SELF_CLOSE_IN_ATTR !== false;
  		SAFE_FOR_TEMPLATES = cfg.SAFE_FOR_TEMPLATES || false;
  		SAFE_FOR_XML = cfg.SAFE_FOR_XML !== false;
  		WHOLE_DOCUMENT = cfg.WHOLE_DOCUMENT || false;
  		RETURN_DOM = cfg.RETURN_DOM || false;
  		RETURN_DOM_FRAGMENT = cfg.RETURN_DOM_FRAGMENT || false;
  		RETURN_TRUSTED_TYPE = cfg.RETURN_TRUSTED_TYPE || false;
  		FORCE_BODY = cfg.FORCE_BODY || false;
  		SANITIZE_DOM = cfg.SANITIZE_DOM !== false;
  		SANITIZE_NAMED_PROPS = cfg.SANITIZE_NAMED_PROPS || false;
  		KEEP_CONTENT = cfg.KEEP_CONTENT !== false;
  		IN_PLACE = cfg.IN_PLACE || false;
  		IS_ALLOWED_URI$1 = isRegex(cfg.ALLOWED_URI_REGEXP) ? cfg.ALLOWED_URI_REGEXP : IS_ALLOWED_URI;
  		NAMESPACE = typeof cfg.NAMESPACE === "string" ? cfg.NAMESPACE : HTML_NAMESPACE;
  		MATHML_TEXT_INTEGRATION_POINTS = _resolveObjectOption(cfg, "MATHML_TEXT_INTEGRATION_POINTS", DEFAULT_MATHML_TEXT_INTEGRATION_POINTS);
  		HTML_INTEGRATION_POINTS = _resolveObjectOption(cfg, "HTML_INTEGRATION_POINTS", DEFAULT_HTML_INTEGRATION_POINTS);
  		const customElementHandling = _resolveObjectOption(cfg, "CUSTOM_ELEMENT_HANDLING", DEFAULT_CUSTOM_ELEMENT_HANDLING);
  		CUSTOM_ELEMENT_HANDLING = create(null);
  		if (objectHasOwnProperty(customElementHandling, "tagNameCheck") && isRegexOrFunction(customElementHandling.tagNameCheck)) CUSTOM_ELEMENT_HANDLING.tagNameCheck = customElementHandling.tagNameCheck;
  		if (objectHasOwnProperty(customElementHandling, "attributeNameCheck") && isRegexOrFunction(customElementHandling.attributeNameCheck)) CUSTOM_ELEMENT_HANDLING.attributeNameCheck = customElementHandling.attributeNameCheck;
  		if (objectHasOwnProperty(customElementHandling, "allowCustomizedBuiltInElements") && typeof customElementHandling.allowCustomizedBuiltInElements === "boolean") CUSTOM_ELEMENT_HANDLING.allowCustomizedBuiltInElements = customElementHandling.allowCustomizedBuiltInElements;
  		seal(CUSTOM_ELEMENT_HANDLING);
  		if (SAFE_FOR_TEMPLATES) ALLOW_DATA_ATTR = false;
  		if (RETURN_DOM_FRAGMENT) RETURN_DOM = true;
  		if (USE_PROFILES) {
  			if ((objectHasOwnProperty(cfg, "ALLOWED_TAGS") || objectHasOwnProperty(cfg, "ALLOWED_ATTR")) && typeof console !== "undefined" && typeof console.warn === "function") console.warn("DOMPurify: USE_PROFILES overrides ALLOWED_TAGS and ALLOWED_ATTR. Do not use these options together.");
  			ALLOWED_TAGS = addToSet({}, text);
  			ALLOWED_ATTR = create(null);
  			if (USE_PROFILES.html === true) {
  				addToSet(ALLOWED_TAGS, html$1);
  				addToSet(ALLOWED_ATTR, html);
  			}
  			if (USE_PROFILES.svg === true) {
  				addToSet(ALLOWED_TAGS, svg$1);
  				addToSet(ALLOWED_ATTR, svg);
  				addToSet(ALLOWED_ATTR, xml);
  			}
  			if (USE_PROFILES.svgFilters === true) {
  				addToSet(ALLOWED_TAGS, svgFilters);
  				addToSet(ALLOWED_ATTR, svg);
  				addToSet(ALLOWED_ATTR, xml);
  			}
  			if (USE_PROFILES.mathMl === true) {
  				addToSet(ALLOWED_TAGS, mathMl$1);
  				addToSet(ALLOWED_ATTR, mathMl);
  				addToSet(ALLOWED_ATTR, xml);
  			}
  		}
  		EXTRA_ELEMENT_HANDLING.tagCheck = null;
  		EXTRA_ELEMENT_HANDLING.attributeCheck = null;
  		if (objectHasOwnProperty(cfg, "ADD_TAGS")) {
  			if (typeof cfg.ADD_TAGS === "function") EXTRA_ELEMENT_HANDLING.tagCheck = cfg.ADD_TAGS;
  			else if (arrayIsArray(cfg.ADD_TAGS)) {
  				if (ALLOWED_TAGS === DEFAULT_ALLOWED_TAGS) ALLOWED_TAGS = cloneSet(ALLOWED_TAGS);
  				addToSet(ALLOWED_TAGS, cfg.ADD_TAGS, transformCaseFunc);
  			}
  		}
  		if (objectHasOwnProperty(cfg, "ADD_ATTR")) {
  			if (typeof cfg.ADD_ATTR === "function") EXTRA_ELEMENT_HANDLING.attributeCheck = cfg.ADD_ATTR;
  			else if (arrayIsArray(cfg.ADD_ATTR)) {
  				if (ALLOWED_ATTR === DEFAULT_ALLOWED_ATTR) ALLOWED_ATTR = cloneSet(ALLOWED_ATTR);
  				addToSet(ALLOWED_ATTR, cfg.ADD_ATTR, transformCaseFunc);
  			}
  		}
  		if (objectHasOwnProperty(cfg, "ADD_FORBID_CONTENTS") && arrayIsArray(cfg.ADD_FORBID_CONTENTS)) {
  			if (FORBID_CONTENTS === DEFAULT_FORBID_CONTENTS) FORBID_CONTENTS = cloneSet(FORBID_CONTENTS);
  			addToSet(FORBID_CONTENTS, cfg.ADD_FORBID_CONTENTS, transformCaseFunc);
  		}
  		if (KEEP_CONTENT) ALLOWED_TAGS["#text"] = true;
  		if (WHOLE_DOCUMENT) addToSet(ALLOWED_TAGS, [
  			"html",
  			"head",
  			"body"
  		]);
  		if (ALLOWED_TAGS.table) {
  			ALLOWED_TAGS.tbody = true;
  			delete FORBID_TAGS.tbody;
  		}
  		if (cfg.TRUSTED_TYPES_POLICY) {
  			if (typeof cfg.TRUSTED_TYPES_POLICY.createHTML !== "function") throw typeErrorCreate("TRUSTED_TYPES_POLICY configuration option must provide a \"createHTML\" hook.");
  			if (typeof cfg.TRUSTED_TYPES_POLICY.createScriptURL !== "function") throw typeErrorCreate("TRUSTED_TYPES_POLICY configuration option must provide a \"createScriptURL\" hook.");
  			const previousTrustedTypesPolicy = trustedTypesPolicy;
  			trustedTypesPolicy = cfg.TRUSTED_TYPES_POLICY;
  			try {
  				emptyHTML = _createTrustedHTML("");
  			} catch (error) {
  				trustedTypesPolicy = previousTrustedTypesPolicy;
  				throw error;
  			}
  		} else if (cfg.TRUSTED_TYPES_POLICY === null) {
  			trustedTypesPolicy = void 0;
  			emptyHTML = "";
  		} else {
  			if (trustedTypesPolicy === void 0) trustedTypesPolicy = _getDefaultTrustedTypesPolicy();
  			if (trustedTypesPolicy && typeof emptyHTML === "string") emptyHTML = _createTrustedHTML("");
  		}
  		CONFIG = freeze(cfg);
  	};
  	const ALL_SVG_TAGS = addToSet({}, [
  		...svg$1,
  		...svgFilters,
  		...svgDisallowed
  	]);
  	const ALL_MATHML_TAGS = addToSet({}, [...mathMl$1, ...mathMlDisallowed]);
  	/**
  	* Namespace rules for an element in the SVG namespace.
  	*
  	* @param tagName the element's lowercase tag name
  	* @param parentNamespace the (possibly simulated) parent's namespace
  	* @param parentTagName the parent's lowercase tag name
  	* @returns true if a spec-compliant parser could produce this element
  	*/
  	const _checkSvgNamespace = function _checkSvgNamespace(tagName, parentNamespace, parentTagName) {
  		if (parentNamespace === HTML_NAMESPACE) return tagName === "svg";
  		if (parentNamespace === MATHML_NAMESPACE) return tagName === "svg" && (parentTagName === "annotation-xml" || MATHML_TEXT_INTEGRATION_POINTS[parentTagName]);
  		return Boolean(ALL_SVG_TAGS[tagName]);
  	};
  	/**
  	* Namespace rules for an element in the MathML namespace.
  	*
  	* @param tagName the element's lowercase tag name
  	* @param parentNamespace the (possibly simulated) parent's namespace
  	* @param parentTagName the parent's lowercase tag name
  	* @returns true if a spec-compliant parser could produce this element
  	*/
  	const _checkMathMlNamespace = function _checkMathMlNamespace(tagName, parentNamespace, parentTagName) {
  		if (parentNamespace === HTML_NAMESPACE) return tagName === "math";
  		if (parentNamespace === SVG_NAMESPACE) return tagName === "math" && HTML_INTEGRATION_POINTS[parentTagName];
  		return Boolean(ALL_MATHML_TAGS[tagName]);
  	};
  	/**
  	* Namespace rules for an element in the HTML namespace.
  	*
  	* @param tagName the element's lowercase tag name
  	* @param parentNamespace the (possibly simulated) parent's namespace
  	* @param parentTagName the parent's lowercase tag name
  	* @returns true if a spec-compliant parser could produce this element
  	*/
  	const _checkHtmlNamespace = function _checkHtmlNamespace(tagName, parentNamespace, parentTagName) {
  		if (parentNamespace === SVG_NAMESPACE && !HTML_INTEGRATION_POINTS[parentTagName]) return false;
  		if (parentNamespace === MATHML_NAMESPACE && !MATHML_TEXT_INTEGRATION_POINTS[parentTagName]) return false;
  		return !ALL_MATHML_TAGS[tagName] && (COMMON_SVG_AND_HTML_ELEMENTS[tagName] || !ALL_SVG_TAGS[tagName]);
  	};
  	/**
  	* @param element a DOM element whose namespace is being checked
  	* @returns Return false if the element has a
  	*  namespace that a spec-compliant parser would never
  	*  return. Return true otherwise.
  	*/
  	const _checkValidNamespace = function _checkValidNamespace(element) {
  		const elementNamespace = _readNamespaceURI(element);
  		const tagName = stringToLowerCase(_readNodeName(element));
  		const parentNode = getParentNode(element);
  		let parentNamespace = NAMESPACE;
  		let parentTagName = "template";
  		if (parentNode && _readNodeType(parentNode) === NODE_TYPE.element) {
  			parentNamespace = _readNamespaceURI(parentNode);
  			parentTagName = stringToLowerCase(_readNodeName(parentNode));
  		}
  		if (!ALLOWED_NAMESPACES[elementNamespace]) return false;
  		if (elementNamespace === SVG_NAMESPACE) return _checkSvgNamespace(tagName, parentNamespace, parentTagName);
  		if (elementNamespace === MATHML_NAMESPACE) return _checkMathMlNamespace(tagName, parentNamespace, parentTagName);
  		if (elementNamespace === HTML_NAMESPACE) return _checkHtmlNamespace(tagName, parentNamespace, parentTagName);
  		return PARSER_MEDIA_TYPE === "application/xhtml+xml";
  	};
  	/**
  	* _forceRemove
  	*
  	* @param node a DOM node
  	*/
  	const _forceRemove = function _forceRemove(node) {
  		arrayPush(DOMPurify.removed, { element: node });
  		_unmarkVisited(node);
  		try {
  			getParentNode(node).removeChild(node);
  		} catch (_) {
  			remove(node);
  			if (!getParentNode(node)) throw typeErrorCreate("a node selected for removal could not be detached from its tree and cannot be safely returned; refusing to sanitize in place");
  		}
  	};
  	/**
  	* Removes an Attr node as that exact node, without book-keeping. Name-based
  	* removal lowercases the name in HTML documents and would miss a
  	* case-preserved one such as `ONERROR`, so it is only the fallback for
  	* clobbered or detached nodes.
  	*
  	* @param element the element to strip the attribute from
  	* @param attribute the Attr node to remove
  	* @param name the attribute's name, for the fallback path
  	*/
  	const _stripAttributeNode = function _stripAttributeNode(element, attribute, name) {
  		try {
  			removeAttributeNode(element, attribute);
  		} catch (_) {
  			try {
  				element.removeAttribute(name);
  			} catch (_) {}
  		}
  	};
  	/**
  	* Fail-closed teardown of an in-place root: strip every disallowed attribute
  	* in the subtree first, so nothing armed is left behind, then remove all
  	* children and the root's own attributes.
  	*
  	* @param root the in-place root to empty
  	*/
  	const _neutralizeRoot = function _neutralizeRoot(root) {
  		_neutralizeSubtree(root);
  		const childNodes = getChildNodes(root);
  		if (childNodes) arrayForEach(arraySlice(childNodes), (child) => {
  			try {
  				removeChild(root, child);
  			} catch (_) {}
  		});
  		if (_readNodeType(root) === NODE_TYPE.element) _stripAttributes(root, false);
  	};
  	/**
  	* Removes an attribute, preferably as its exact Attr node: name-based
  	* removal lowercases the name in HTML documents and misses case-preserved
  	* names, e.g. from imported XHTML.
  	*
  	* @param name an Attribute name
  	* @param element a DOM node
  	* @param attr the exact Attr node to remove, when the caller has it
  	*/
  	const _removeAttribute = function _removeAttribute(name, element, attr) {
  		if (!attr) try {
  			attr = element.getAttributeNode(name);
  		} catch (_) {
  			attr = null;
  		}
  		arrayPush(DOMPurify.removed, {
  			attribute: attr || null,
  			from: element
  		});
  		if (attr) _stripAttributeNode(element, attr, name);
  		else try {
  			element.removeAttribute(name);
  		} catch (_) {}
  		if (name === "is") {
  			if (RETURN_DOM || RETURN_DOM_FRAGMENT) try {
  				_forceRemove(element);
  			} catch (_) {}
  			else try {
  				element.setAttribute(name, "");
  			} catch (_) {}
  		}
  	};
  	/**
  	* Removes an element's attributes without book-keeping. Used to neutralize
  	* nodes discarded from an in-place tree.
  	*
  	* @param element the element to strip
  	* @param keepAllowed whether attributes on the allowlist stay
  	*/
  	const _stripAttributes = function _stripAttributes(element, keepAllowed) {
  		const attributes = getAttributes(element);
  		if (!attributes) return;
  		for (let i = attributes.length - 1; i >= 0; --i) {
  			const attribute = attributes[i];
  			const name = attribute && attribute.name;
  			if (typeof name === "string" && !(keepAllowed && ALLOWED_ATTR[transformCaseFunc(name)])) _stripAttributeNode(element, attribute, name);
  		}
  	};
  	/**
  	* Iterative depth-first walk, so deep trees cannot overflow the call stack,
  	* reading through the cached getters, so clobbering cannot hide children.
  	* When `visit` returns false, the node's children are skipped. With
  	* `intoShadow`, open shadow roots are walked after their host's children.
  	*
  	* @param root where to start
  	* @param visit called for every node
  	* @param intoShadow whether to enter open shadow roots
  	*/
  	const _walkTree = function _walkTree(root, visit) {
  		let intoShadow = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : false;
  		const stack = [root];
  		while (stack.length > 0) {
  			const node = stack.pop();
  			if (visit(node) === false) continue;
  			if (intoShadow && _readNodeType(node) === NODE_TYPE.element) {
  				const shadowRoot = getShadowRoot(node);
  				if (_isDocumentFragment(shadowRoot)) stack.push(shadowRoot);
  			}
  			const childNodes = getChildNodes(node);
  			if (childNodes) for (let i = childNodes.length - 1; i >= 0; --i) stack.push(childNodes[i]);
  		}
  	};
  	/**
  	* Strips disallowed attributes from every element of a discarded subtree,
  	* so a handler that is already queued (a loading image) cannot fire.
  	*
  	* @param root the root of a removed subtree
  	*/
  	const _neutralizeSubtree = function _neutralizeSubtree(root) {
  		_walkTree(root, (node) => {
  			if (_readNodeType(node) === NODE_TYPE.element) _stripAttributes(node, true);
  		});
  	};
  	/**
  	* All nodes under `root`, root first, including open shadow roots. Template
  	* content is not entered, it is inert.
  	*
  	* @param root the in-place root
  	* @return the nodes
  	*/
  	const _collectLiveNodes = function _collectLiveNodes(root) {
  		const nodes = [];
  		_walkTree(root, (node) => {
  			nodes.push(node);
  		}, true);
  		return nodes;
  	};
  	/**
  	* Strips disallowed attributes from every element that was under the
  	* in-place root when the call started and no longer is, whatever removed
  	* or moved it.
  	*
  	* @param root the in-place root
  	* @param before the root's nodes, collected before the walk
  	*/
  	const _neutralizeEscapedElements = function _neutralizeEscapedElements(root, before) {
  		const reachable = setCreate();
  		arrayForEach(_collectLiveNodes(root), (node) => {
  			if (_readNodeType(node) === NODE_TYPE.element) setAdd(reachable, node);
  		});
  		arrayForEach(before, (node) => {
  			if (_readNodeType(node) === NODE_TYPE.element && !setHas(reachable, node)) _stripAttributes(node, true);
  		});
  	};
  	/**
  	* Neutralizes everything that left the in-place tree during the call: what
  	* DOMPurify removed, and what hooks or custom elements removed or moved out.
  	*
  	* @param root the in-place root
  	* @param before the root's nodes, collected before the walk
  	* @return true if the root itself was removed
  	*/
  	const _neutralizeDiscarded = function _neutralizeDiscarded(root, before) {
  		let rootRemoved = false;
  		arrayForEach(DOMPurify.removed, (entry) => {
  			if (entry.element) {
  				rootRemoved = rootRemoved || entry.element === root;
  				_neutralizeSubtree(entry.element);
  			}
  		});
  		_neutralizeEscapedElements(root, before);
  		return rootRemoved;
  	};
  	/**
  	* Fail-closed teardown of an in-place tree that cannot be returned: empties
  	* the root and neutralizes everything that was under it, open shadow roots
  	* included.
  	*
  	* @param root the in-place root
  	* @param before the root's nodes, collected before the walk
  	*/
  	const _failClosed = function _failClosed(root, before) {
  		_neutralizeRoot(root);
  		_neutralizeDiscarded(root, before);
  	};
  	const MAX_UNVISITED_ROUNDS = 8;
  	/**
  	* The walk only moves forward, so a node moved to a position it already
  	* passed is never visited. Give every original node that is still in the
  	* tree but unvisited the normal treatment, hooks included. Nodes created
  	* during the call are left alone. Fails closed if the tree keeps changing.
  	*
  	* @param root the in-place root
  	* @param before the root's nodes, collected before the walk
  	*/
  	const _sanitizeUnvisitedNodes = function _sanitizeUnvisitedNodes(root, before) {
  		const visited = IN_PLACE_VISITED;
  		let original = null;
  		const getOriginal = () => {
  			if (!original) {
  				original = setCreate();
  				arrayForEach(before, (beforeNode) => {
  					setAdd(original, beforeNode);
  				});
  			}
  			return original;
  		};
  		for (let round = 0;; round++) {
  			const live = _collectLiveNodes(root);
  			const containers = [root];
  			let pending = false;
  			arrayForEach(live, (node) => {
  				if (_readNodeType(node) === NODE_TYPE.documentFragment) arrayPush(containers, node);
  				else if (!pending && !setHas(visited, node)) pending = setHas(getOriginal(), node);
  			});
  			if (!pending) return;
  			if (round >= MAX_UNVISITED_ROUNDS) throw typeErrorCreate("the tree kept changing during in-place sanitization; refusing to return it");
  			arrayForEach(containers, (container, index) => {
  				_sanitizeUnvisitedIn(container, index > 0, root, getOriginal());
  			});
  		}
  	};
  	/**
  	* One _sanitizeUnvisitedNodes pass over the root or an open shadow root.
  	*
  	* @param container the root or an open shadow root
  	* @param inShadow whether container is a shadow root
  	* @param root the in-place root
  	* @param original the root's nodes collected before the walk, as a set
  	*/
  	const _sanitizeUnvisitedIn = function _sanitizeUnvisitedIn(container, inShadow, root, original) {
  		const iterator = _createNodeIterator(container);
  		let node;
  		while (node = iterator.nextNode()) {
  			if (!setHas(original, node) || setHas(IN_PLACE_VISITED, node)) continue;
  			if (inShadow) _executeHooks(hooks.uponSanitizeShadowNode, node, null);
  			_sanitizeNode(node, root);
  		}
  	};
  	/**
  	* Records that _sanitizeElements processed `node`. No-op outside IN_PLACE.
  	* Fails closed when a node that left the tree comes back too often.
  	*
  	* @param node the node being processed
  	*/
  	const _markVisited = function _markVisited(node) {
  		if (!IN_PLACE_VISITED) return;
  		setAdd(IN_PLACE_VISITED, node);
  		const returns = mapGet(IN_PLACE_RETURNS, node);
  		if (returns === void 0) return;
  		if (returns >= MAX_UNVISITED_ROUNDS) throw typeErrorCreate("the tree kept changing during in-place sanitization; refusing to return it");
  		mapSet(IN_PLACE_RETURNS, node, returns + 1);
  	};
  	/**
  	* Forgets that `node` was processed: it was removed or detached. If a hook
  	* or custom element puts it back, _sanitizeUnvisitedNodes handles it again.
  	*
  	* @param node the node that left the tree
  	*/
  	const _unmarkVisited = function _unmarkVisited(node) {
  		if (!IN_PLACE_VISITED) return;
  		setDelete(IN_PLACE_VISITED, node);
  		if (mapGet(IN_PLACE_RETURNS, node) === void 0) mapSet(IN_PLACE_RETURNS, node, 0);
  	};
  	/**
  	* Patch-linkage attributes (declarative partial updates): `patchsrc`
  	* always, `for` everywhere except on <label> and <output>. Gated on
  	* SAFE_FOR_XML. Shared by the IN_PLACE pre-pass and _isValidAttribute.
  	*
  	* @param lcName the transformCaseFunc'd attribute name
  	* @param lcTag the transformCaseFunc'd tag name of the carrying element
  	* @return true if the attribute is patch linkage and must be dropped
  	*/
  	const _isPatchLinkageAttribute = function _isPatchLinkageAttribute(lcName, lcTag) {
  		if (!SAFE_FOR_XML) return false;
  		if (lcName === "patchsrc") return true;
  		return lcName === "for" && lcTag !== "label" && lcTag !== "output";
  	};
  	/**
  	* IN_PLACE pre-pass: sever all patch linkage before the walk, so no patch
  	* can fire mid-walk into a part of the tree the walker already passed.
  	* Removes range markers (processing instructions, comments with markup)
  	* and strips linkage attributes. It cannot undo a patch that already fired.
  	*
  	* TODO: if the shipped feature can patch through `for` on <label>/<output>,
  	* drop that pair here too.
  	*
  	* @param root the in-place root to sweep
  	*/
  	const _neutralizePatchLinkage = function _neutralizePatchLinkage(root) {
  		if (!SAFE_FOR_XML) return;
  		_walkTree(root, (node) => {
  			const nodeType = _readNodeType(node);
  			if (nodeType === NODE_TYPE.processingInstruction || nodeType === NODE_TYPE.comment && regExpTest(COMMENT_MARKUP_PROBE, node.data)) {
  				try {
  					remove(node);
  				} catch (_) {}
  				return false;
  			}
  			if (nodeType === NODE_TYPE.element) {
  				const element = node;
  				const lcTag = transformCaseFunc(_readNodeName(node));
  				try {
  					if (element.hasAttribute && element.hasAttribute("patchsrc")) element.removeAttribute("patchsrc");
  					if (element.hasAttribute && element.hasAttribute("for") && _isPatchLinkageAttribute("for", lcTag)) element.removeAttribute("for");
  				} catch (_) {}
  			}
  			return true;
  		});
  	};
  	/**
  	* _initDocument
  	*
  	* @param dirty - a string of dirty markup
  	* @return a DOM, filled with the dirty markup
  	*/
  	const _initDocument = function _initDocument(dirty) {
  		let doc = null;
  		let leadingWhitespace = null;
  		if (FORCE_BODY) dirty = "<remove></remove>" + dirty;
  		else {
  			const matches = stringMatch(dirty, LEADING_WHITESPACE);
  			leadingWhitespace = matches && matches[0];
  		}
  		if (PARSER_MEDIA_TYPE === "application/xhtml+xml" && NAMESPACE === HTML_NAMESPACE) dirty = "<html xmlns=\"http://www.w3.org/1999/xhtml\"><head></head><body>" + dirty + "</body></html>";
  		const dirtyPayload = trustedTypesPolicy ? _createTrustedHTML(dirty) : dirty;
  		if (NAMESPACE === HTML_NAMESPACE) try {
  			doc = new DOMParser().parseFromString(dirtyPayload, PARSER_MEDIA_TYPE);
  		} catch (_) {}
  		if (!doc || !doc.documentElement) {
  			doc = implementation.createDocument(NAMESPACE, "template", null);
  			try {
  				doc.documentElement.innerHTML = IS_EMPTY_INPUT ? emptyHTML : dirtyPayload;
  			} catch (_) {}
  		}
  		const body = doc.body || doc.documentElement;
  		if (dirty && leadingWhitespace) body.insertBefore(document.createTextNode(leadingWhitespace), body.childNodes[0] || null);
  		if (NAMESPACE === HTML_NAMESPACE) return getElementsByTagName.call(doc, WHOLE_DOCUMENT ? "html" : "body")[0];
  		return WHOLE_DOCUMENT ? doc.documentElement : body;
  	};
  	/**
  	* Creates a NodeIterator over `root`. ownerDocument is read through the
  	* cached getter: a form child named "ownerDocument" shadows the direct
  	* read and would make createNodeIterator throw.
  	*
  	* @param root The node to start traversing on.
  	* @param characterDataOnly whether to skip elements
  	* @return The created NodeIterator
  	*/
  	const _createNodeIterator = function _createNodeIterator(root) {
  		let characterDataOnly = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : false;
  		const doc = getOwnerDocument ? getOwnerDocument(root) : root.ownerDocument;
  		return createNodeIterator.call(doc || root, root, (characterDataOnly ? 0 : NodeFilter.SHOW_ELEMENT) | NodeFilter.SHOW_COMMENT | NodeFilter.SHOW_TEXT | NodeFilter.SHOW_PROCESSING_INSTRUCTION | NodeFilter.SHOW_CDATA_SECTION, null);
  	};
  	/**
  	* Replace template expression syntax (mustache, ERB, template
  	* literal) with a space; shared by all SAFE_FOR_TEMPLATES scrub
  	* sites. Order matters: mustache, then ERB, then template literal.
  	*
  	* @param value the string to scrub
  	* @returns the scrubbed string
  	*/
  	const _stripTemplateExpressions = function _stripTemplateExpressions(value) {
  		value = stringReplace(value, MUSTACHE_EXPR$1, " ");
  		value = stringReplace(value, ERB_EXPR$1, " ");
  		value = stringReplace(value, TMPLIT_EXPR$1, " ");
  		return value;
  	};
  	/**
  	* Strips template expressions from the character data under `node`,
  	* template contents included. Runs after the walk, since an expression can
  	* also form when a removed element leaves two text nodes adjacent. Works on
  	* the nodes rather than on markup, which keeps node references intact and
  	* sees `<%` unescaped. Attribute values are handled in _sanitizeAttributes.
  	*
  	* @param node The root element whose character data should be scrubbed.
  	*/
  	const _scrubTemplateExpressions2 = function _scrubTemplateExpressions(node) {
  		var _node$querySelectorAl;
  		_scrubOwnCharacterData(node);
  		const templates = (_node$querySelectorAl = node.querySelectorAll) === null || _node$querySelectorAl === void 0 ? void 0 : _node$querySelectorAl.call(node, "template");
  		if (templates) arrayForEach(templates, (tmpl) => {
  			if (_isDocumentFragment(tmpl.content)) _scrubTemplateExpressions2(tmpl.content);
  		});
  	};
  	const TABLE_STRUCTURE = "table,tbody,thead,tfoot,tr,colgroup";
  	const TABLE_CONTENT = addToSet({}, [
  		"caption",
  		"colgroup",
  		"col",
  		"thead",
  		"tbody",
  		"tfoot",
  		"tr",
  		"td",
  		"th",
  		"style",
  		"script",
  		"template"
  	]);
  	/**
  	* Moves content the HTML parser would foster-parent to where it would put
  	* it: in front of the table. Only a tree the parser did not build, or one
  	* changed after the parse, holds such content. Without this, a reparse
  	* reorders the text and can join fragments that were not neighbours.
  	*
  	* @param root The root whose tables should be checked.
  	*/
  	const _fosterTableContent = function _fosterTableContent(root) {
  		var _root$querySelectorAl;
  		if (PARSER_MEDIA_TYPE === "application/xhtml+xml") return;
  		const structures = (_root$querySelectorAl = root.querySelectorAll) === null || _root$querySelectorAl === void 0 ? void 0 : _root$querySelectorAl.call(root, TABLE_STRUCTURE);
  		if (!structures || structures.length === 0) return;
  		arrayForEach(structures, (structure) => {
  			arrayForEach(arraySlice(getChildNodes(structure)), (child) => {
  				const nodeType = _readNodeType(child);
  				if (!(nodeType === NODE_TYPE.text ? regExpTest(NON_WHITESPACE, child.data) : nodeType === NODE_TYPE.element && !TABLE_CONTENT[stringToLowerCase(_readNodeName(child))])) return;
  				let table = structure;
  				while (table && stringToLowerCase(_readNodeName(table)) !== "table") table = table === root ? null : getParentNode(table);
  				const tableParent = table && table !== root ? getParentNode(table) : null;
  				if (tableParent) try {
  					tableParent.insertBefore(child, table);
  				} catch (_) {}
  			});
  		});
  	};
  	/**
  	* Normalizes `node` and strips template expressions from its own character
  	* data. Template contents and shadow roots are not entered, their own
  	* _sanitizeShadowDOM call scrubs them.
  	*
  	* @param node The root whose own character data should be scrubbed.
  	*/
  	const _scrubOwnCharacterData = function _scrubOwnCharacterData(node) {
  		_fosterTableContent(node);
  		node.normalize();
  		const walker = _createNodeIterator(node, true);
  		let previousText = null;
  		let currentNode = walker.nextNode();
  		while (currentNode) {
  			let data = currentNode.data;
  			if (regExpTest(NUL, data)) {
  				data = stringReplace(data, NUL, "");
  				currentNode.data = data;
  			}
  			if (regExpTest(TMPL_MARKER, data)) {
  				data = _stripTemplateExpressions(data);
  				currentNode.data = data;
  			}
  			if (data && _readNodeType(currentNode) === NODE_TYPE.text) {
  				if (previousText) {
  					const tail = previousText.data;
  					const boundary = tail[tail.length - 1] + data[0];
  					if (regExpTest(TMPL_MARKER, boundary)) previousText.data = _stripTemplateExpressions(tail + data[0]);
  				}
  				previousText = currentNode;
  			}
  			currentNode = walker.nextNode();
  		}
  	};
  	/**
  	* Detects DOM clobbering on a form, the only element whose named children
  	* shadow its own properties. Each probe compares a direct read with what
  	* the property has to be.
  	*
  	* @param element element to check for clobbering attacks
  	* @return true if clobbered, false if safe
  	*/
  	const _isClobbered = function _isClobbered(element) {
  		const realTagName = getNodeName ? getNodeName(element) : null;
  		if (typeof realTagName !== "string") return false;
  		if (transformCaseFunc(realTagName) !== "form") return false;
  		return typeof element.nodeName !== "string" || typeof element.textContent !== "string" || typeof element.removeChild !== "function" || element.attributes !== getAttributes(element) || typeof element.removeAttribute !== "function" || typeof element.removeAttributeNode !== "function" || typeof element.getAttributeNode !== "function" || typeof element.setAttribute !== "function" || typeof element.namespaceURI !== "string" || typeof element.insertBefore !== "function" || typeof element.hasChildNodes !== "function" || element.nodeType !== getNodeType(element) || element.childNodes !== getChildNodes(element);
  	};
  	/**
  	* Reads nodeType through the cached getter, so the result holds for nodes
  	* from any realm (GHSA-4w3q-35jp-p934) and cannot be clobbered.
  	*
  	* @param value anything
  	* @return the node type, or null if value is not a DOM node
  	*/
  	const _nodeTypeOf = function _nodeTypeOf(value) {
  		if (!getNodeType || typeof value !== "object" || value === null) return null;
  		try {
  			const nodeType = getNodeType(value);
  			return typeof nodeType === "number" ? nodeType : null;
  		} catch (_) {
  			return null;
  		}
  	};
  	const _isDocumentFragment = function _isDocumentFragment(value) {
  		return _nodeTypeOf(value) === NODE_TYPE.documentFragment;
  	};
  	const _isNode = function _isNode(value) {
  		return _nodeTypeOf(value) !== null;
  	};
  	function _executeHooks(hooks, currentNode, data) {
  		if (hooks.length === 0) return;
  		arrayForEach(hooks, (hook) => {
  			hook.call(DOMPurify, currentNode, data, CONFIG);
  		});
  	}
  	/**
  	* Elements in a state the HTML parser never produces: a void element with
  	* children, a text-only element with an element child or, for literal-text
  	* elements, with markup-like text. See VOID_ELEMENTS, LITERAL_TEXT_ELEMENTS
  	* and ESCAPABLE_TEXT_ELEMENTS. Reads textContent, as an XML document
  	* escapes innerHTML. Elements only: a processing instruction's nodeName is
  	* its target and can collide with these names.
  	*
  	* @param currentNode the element to inspect
  	* @param tagName the element's transformCaseFunc'd tag name
  	* @return true if the element must be removed
  	*/
  	const _isMalformedElement = function _isMalformedElement(currentNode, tagName) {
  		const isVoid = Boolean(VOID_ELEMENTS[tagName]);
  		const literal = Boolean(LITERAL_TEXT_ELEMENTS[tagName]);
  		if (!isVoid && !literal && !ESCAPABLE_TEXT_ELEMENTS[tagName]) return false;
  		if (_readNamespaceURI(currentNode) !== HTML_NAMESPACE) return false;
  		if (isVoid) return currentNode.hasChildNodes();
  		if (_isNode(currentNode.firstElementChild)) return true;
  		return literal && typeof currentNode.textContent === "string" && regExpTest(ELEMENT_MARKUP_PROBE, currentNode.textContent);
  	};
  	/**
  	* Structural-threat checks that condemn a node regardless of the
  	* allowlists: mXSS via namespace confusion, risky CSS construction,
  	* processing instructions, markup-bearing comments. Pure predicate;
  	* the caller removes. Check order is load-bearing.
  	*
  	* @param currentNode the node to inspect
  	* @param tagName the node's transformCaseFunc'd tag name
  	* @param nodeType the node's type, read through the cached getter
  	* @return true if the node must be removed
  	*/
  	const _isUnsafeNode = function _isUnsafeNode(currentNode, tagName, nodeType) {
  		if (SAFE_FOR_XML && nodeType === NODE_TYPE.element && currentNode.hasChildNodes() && !_isNode(currentNode.firstElementChild) && regExpTest(ELEMENT_MARKUP_PROBE, currentNode.textContent) && regExpTest(ELEMENT_MARKUP_PROBE, currentNode.innerHTML)) return true;
  		if (SAFE_FOR_XML && nodeType === NODE_TYPE.element && _isMalformedElement(currentNode, tagName)) return true;
  		if (nodeType === NODE_TYPE.processingInstruction) return true;
  		if (SAFE_FOR_XML && nodeType === NODE_TYPE.comment && regExpTest(COMMENT_UNSAFE, currentNode.data)) return true;
  		return false;
  	};
  	/**
  	* Evaluate a CUSTOM_ELEMENT_HANDLING check (a RegExp or a predicate
  	* function, per the validation in _parseConfig) against a name.
  	* Additional arguments are forwarded to predicate functions - the
  	* attributeNameCheck predicate receives the tag name as its second
  	* argument. A null/absent check never matches.
  	*
  	* @param check the configured tagNameCheck / attributeNameCheck value
  	* @param name the name to test
  	* @param args extra arguments forwarded to a predicate function
  	* @return true if the check matches the name
  	*/
  	const _matchesNameCheck = function _matchesNameCheck(check, name) {
  		if (check instanceof RegExp) return regExpTest(check, name);
  		if (check instanceof Function) {
  			for (var _len = arguments.length, args = new Array(_len > 2 ? _len - 2 : 0), _key = 2; _key < _len; _key++) args[_key - 2] = arguments[_key];
  			return Boolean(check(name, ...args));
  		}
  		return false;
  	};
  	/**
  	* Handles a node whose tag is forbidden or not allowlisted: hoists its
  	* content per KEEP_CONTENT and removes it. The one exception is a custom
  	* element allowed via CUSTOM_ELEMENT_HANDLING, which is kept.
  	*
  	* @param currentNode the disallowed node
  	* @param tagName the node's transformCaseFunc'd tag name
  	* @return true if the node was removed, false if kept
  	*/
  	const _sanitizeDisallowedNode = function _sanitizeDisallowedNode(currentNode, tagName, root) {
  		if (!FORBID_TAGS[tagName] && _isBasicCustomElement(tagName) && _matchesNameCheck(CUSTOM_ELEMENT_HANDLING.tagNameCheck, tagName)) return false;
  		if (KEEP_CONTENT && !FORBID_CONTENTS[tagName] && !FORBID_CONTENTS[stringToLowerCase(tagName)]) {
  			const parentNode = getParentNode(currentNode);
  			const childNodes = getChildNodes(currentNode);
  			if (childNodes && parentNode) {
  				const childCount = childNodes.length;
  				for (let i = childCount - 1; i >= 0; --i) {
  					const hoisted = currentNode === root ? cloneNode(childNodes[i], true) : childNodes[i];
  					parentNode.insertBefore(hoisted, getNextSibling(currentNode));
  				}
  			}
  		}
  		_forceRemove(currentNode);
  		return true;
  	};
  	/**
  	* Forks an allowlist off its shared binding (the instance default or the
  	* setConfig() capture) before a hook sees it, so a hook's widening stays
  	* within the call. A set that is already call-local is returned as is.
  	*
  	* @param hookList the uponSanitize* hook array for this event
  	* @param set the current ALLOWED_TAGS / ALLOWED_ATTR binding
  	* @param defaultSet the per-instance DEFAULT_ALLOWED_* constant
  	* @param setConfigSet the captured setConfig() binding, or null
  	* @return a call-local clone if a hook is present and set is still shared,
  	*   else set unchanged
  	*/
  	const _forkSharedAllowlist = function _forkSharedAllowlist(hookList, set, defaultSet, setConfigSet) {
  		if (hookList.length === 0) return set;
  		return set === defaultSet || set === setConfigSet ? cloneSet(set) : set;
  	};
  	/**
  	* A hook may have detached the node it was called for. If so, treat it as
  	* removed and stop processing it; the walk root is exempt. On the IN_PLACE
  	* path the detached subtree is neutralized right away.
  	*
  	* @param currentNode the node a hook may have detached
  	* @param root the current walk root
  	* @return true if the node was detached
  	*/
  	const _handleHookDetachedNode = function _handleHookDetachedNode(currentNode, root) {
  		if (currentNode === root || getParentNode(currentNode) !== null) return false;
  		if (IN_PLACE) _neutralizeSubtree(currentNode);
  		_unmarkVisited(currentNode);
  		return true;
  	};
  	/**
  	* _sanitizeElements
  	*
  	* @protect nodeName
  	* @protect textContent
  	* @protect removeChild
  	* @param currentNode to check for permission to exist
  	* @return true if node was killed, false if left alive
  	*/
  	const _sanitizeElements = function _sanitizeElements(currentNode, root) {
  		_markVisited(currentNode);
  		_executeHooks(hooks.beforeSanitizeElements, currentNode, null);
  		if (_handleHookDetachedNode(currentNode, root)) return true;
  		if (_isClobbered(currentNode)) {
  			_forceRemove(currentNode);
  			return true;
  		}
  		const tagName = transformCaseFunc(_readNodeName(currentNode));
  		const nodeType = _readNodeType(currentNode);
  		ALLOWED_TAGS = _forkSharedAllowlist(hooks.uponSanitizeElement, ALLOWED_TAGS, DEFAULT_ALLOWED_TAGS, SET_CONFIG_ALLOWED_TAGS);
  		_executeHooks(hooks.uponSanitizeElement, currentNode, {
  			tagName,
  			allowedTags: ALLOWED_TAGS
  		});
  		if (_handleHookDetachedNode(currentNode, root)) return true;
  		if (_isUnsafeNode(currentNode, tagName, nodeType)) {
  			_forceRemove(currentNode);
  			return true;
  		}
  		if ((FORBID_TAGS[tagName] || !(EXTRA_ELEMENT_HANDLING.tagCheck instanceof Function && EXTRA_ELEMENT_HANDLING.tagCheck(tagName)) && !ALLOWED_TAGS[tagName]) && _sanitizeDisallowedNode(currentNode, tagName, root)) return true;
  		if (nodeType === NODE_TYPE.element && !_checkValidNamespace(currentNode)) {
  			_forceRemove(currentNode);
  			return true;
  		}
  		if ((tagName === "noscript" || tagName === "noembed" || tagName === "noframes") && regExpTest(FALLBACK_TAG_CLOSE, currentNode.innerHTML)) {
  			_forceRemove(currentNode);
  			return true;
  		}
  		if (SAFE_FOR_TEMPLATES && nodeType === NODE_TYPE.text) {
  			const text = currentNode.textContent;
  			const content = _stripTemplateExpressions(text);
  			if (text !== content) {
  				arrayPush(DOMPurify.removed, { element: currentNode.cloneNode() });
  				currentNode.textContent = content;
  			}
  		}
  		_executeHooks(hooks.afterSanitizeElements, currentNode, null);
  		return _handleHookDetachedNode(currentNode, root);
  	};
  	/**
  	* _isValidAttribute
  	*
  	* @param lcTag Lowercase tag name of containing element.
  	* @param lcName Lowercase attribute name.
  	* @param value Attribute value.
  	* @return Returns true if `value` is valid, otherwise false.
  	*/
  	const _isValidAttribute = function _isValidAttribute(lcTag, lcName, value) {
  		if (FORBID_ATTR[lcName]) return false;
  		if (_isPatchLinkageAttribute(lcName, lcTag)) return false;
  		if (SANITIZE_DOM && (lcName === "id" || lcName === "name") && (value in document || value in formElement)) return false;
  		const nameIsPermitted = ALLOWED_ATTR[lcName] || EXTRA_ELEMENT_HANDLING.attributeCheck instanceof Function && EXTRA_ELEMENT_HANDLING.attributeCheck(lcName, lcTag);
  		if (ALLOW_DATA_ATTR && regExpTest(DATA_ATTR$1, lcName)) return true;
  		if (ALLOW_ARIA_ATTR && regExpTest(ARIA_ATTR$1, lcName)) return true;
  		if (!nameIsPermitted) return _isBasicCustomElement(lcTag) && _matchesNameCheck(CUSTOM_ELEMENT_HANDLING.tagNameCheck, lcTag) && _matchesNameCheck(CUSTOM_ELEMENT_HANDLING.attributeNameCheck, lcName, lcTag) || lcName === "is" && CUSTOM_ELEMENT_HANDLING.allowCustomizedBuiltInElements && _matchesNameCheck(CUSTOM_ELEMENT_HANDLING.tagNameCheck, value);
  		if (URI_SAFE_ATTRIBUTES[lcName]) return true;
  		const compactValue = stringReplace(value, ATTR_WHITESPACE$1, "");
  		if (regExpTest(IS_ALLOWED_URI$1, compactValue)) return true;
  		if ((lcName === "src" || lcName === "xlink:href" || lcName === "href") && lcTag !== "script" && stringIndexOf(value, "data:") === 0 && DATA_URI_TAGS[lcTag]) return true;
  		if (ALLOW_UNKNOWN_PROTOCOLS && !regExpTest(IS_SCRIPT_OR_DATA$1, compactValue)) return true;
  		return !value;
  	};
  	const RESERVED_CUSTOM_ELEMENT_NAMES = addToSet({}, [
  		"annotation-xml",
  		"color-profile",
  		"font-face",
  		"font-face-format",
  		"font-face-name",
  		"font-face-src",
  		"font-face-uri",
  		"missing-glyph"
  	]);
  	/**
  	* _isBasicCustomElement
  	* checks if at least one dash is included in tagName, and it's not the first char
  	* for more sophisticated checking see https://github.com/sindresorhus/validate-element-name
  	*
  	* @param tagName name of the tag of the node to sanitize
  	* @returns Returns true if the tag name meets the basic criteria for a custom element, otherwise false.
  	*/
  	const _isBasicCustomElement = function _isBasicCustomElement(tagName) {
  		return !RESERVED_CUSTOM_ELEMENT_NAMES[stringToLowerCase(tagName)] && regExpTest(CUSTOM_ELEMENT$1, tagName);
  	};
  	/**
  	* Wrap an attribute value in the matching Trusted Types object when
  	* the active policy requires it. Namespaced attributes pass through
  	* unchanged (no TT support yet, see
  	* https://bugs.chromium.org/p/chromium/issues/detail?id=1305293).
  	*
  	* @param lcTag lowercase tag name of the containing element
  	* @param lcName lowercase attribute name
  	* @param namespaceURI the attribute's namespace, if any
  	* @param value the attribute value to wrap
  	* @return the value, wrapped when Trusted Types demand it
  	*/
  	const _applyTrustedTypesToAttribute = function _applyTrustedTypesToAttribute(lcTag, lcName, namespaceURI, value) {
  		if (trustedTypesPolicy && typeof trustedTypes === "object" && typeof trustedTypes.getAttributeType === "function" && !namespaceURI) switch (trustedTypes.getAttributeType(lcTag, lcName)) {
  			case "TrustedHTML": return _createTrustedHTML(value);
  			case "TrustedScriptURL": return _createTrustedScriptURL(value);
  		}
  		return value;
  	};
  	/**
  	* Writes a changed attribute value back. If the new value clobbers, the
  	* element is removed; if the write fails, the attribute is.
  	*
  	* @param currentNode the element carrying the attribute
  	* @param name the attribute name as present on the element
  	* @param namespaceURI the attribute's namespace, if any
  	* @param value the new attribute value
  	* @return true if the value was written without introducing clobbering
  	*/
  	const _setAttributeValue = function _setAttributeValue(currentNode, name, namespaceURI, value) {
  		try {
  			if (namespaceURI) currentNode.setAttributeNS(namespaceURI, name, value);
  			else currentNode.setAttribute(name, value);
  			if (_isClobbered(currentNode)) {
  				_forceRemove(currentNode);
  				return false;
  			}
  			return true;
  		} catch (_) {
  			_removeAttribute(name, currentNode);
  			return false;
  		}
  	};
  	/**
  	* Value checks that apply before a hook can force-keep an attribute. Also
  	* used by isValidAttribute(), so it never approves a value that sanitize()
  	* would strip.
  	*
  	* @param name the attribute name as found on the node (case preserved)
  	* @param value the attribute value
  	* @returns true if the attribute must be removed because of its value
  	*/
  	const _isUnsafeAttributeValue = function _isUnsafeAttributeValue(name, value) {
  		if (SAFE_FOR_XML && regExpTest(ATTR_VALUE_BREAKOUT, value)) return true;
  		return stringToLowerCase(name) === "attributename" && stringIndexOf(value, "href") !== -1;
  	};
  	/**
  	* _sanitizeAttributes
  	*
  	* @protect attributes
  	* @protect nodeName
  	* @protect removeAttribute
  	* @protect setAttribute
  	*
  	* @param currentNode to sanitize
  	* @param root the current walk root
  	*/
  	const _sanitizeAttributes = function _sanitizeAttributes(currentNode, root) {
  		_executeHooks(hooks.beforeSanitizeAttributes, currentNode, null);
  		if (_handleHookDetachedNode(currentNode, root)) return;
  		const attributes = _readAttributes(currentNode);
  		if (!attributes || _isClobbered(currentNode)) return;
  		ALLOWED_ATTR = _forkSharedAllowlist(hooks.uponSanitizeAttribute, ALLOWED_ATTR, DEFAULT_ALLOWED_ATTR, SET_CONFIG_ALLOWED_ATTR);
  		const hookEvent = {
  			attrName: "",
  			attrValue: "",
  			keepAttr: true,
  			allowedAttributes: ALLOWED_ATTR,
  			forceKeepAttr: void 0
  		};
  		let l = attributes.length;
  		const lcTag = transformCaseFunc(_readNodeName(currentNode));
  		while (l--) {
  			const attr = attributes[l];
  			if (!attr) continue;
  			const name = attr.name, namespaceURI = attr.namespaceURI, attrValue = attr.value;
  			const lcName = transformCaseFunc(name);
  			const initValue = attrValue;
  			let value = name === "value" ? initValue : stringTrim(initValue);
  			let recreatedNamedProp = false;
  			hookEvent.attrName = lcName;
  			hookEvent.attrValue = value;
  			hookEvent.keepAttr = true;
  			hookEvent.forceKeepAttr = void 0;
  			_executeHooks(hooks.uponSanitizeAttribute, currentNode, hookEvent);
  			value = hookEvent.attrValue;
  			if (SANITIZE_NAMED_PROPS && (lcName === "id" || lcName === "name") && stringIndexOf(value, SANITIZE_NAMED_PROPS_PREFIX) !== 0) {
  				_removeAttribute(name, currentNode, attr);
  				value = SANITIZE_NAMED_PROPS_PREFIX + value;
  				recreatedNamedProp = true;
  			}
  			if (_isUnsafeAttributeValue(name, value)) {
  				_removeAttribute(name, currentNode, attr);
  				continue;
  			}
  			if (hookEvent.forceKeepAttr) continue;
  			if (!hookEvent.keepAttr) {
  				_removeAttribute(name, currentNode, attr);
  				continue;
  			}
  			if (!ALLOW_SELF_CLOSE_IN_ATTR && regExpTest(SELF_CLOSING_TAG, value)) {
  				_removeAttribute(name, currentNode, attr);
  				continue;
  			}
  			if (SAFE_FOR_TEMPLATES) value = _stripTemplateExpressions(value);
  			if (!_isValidAttribute(lcTag, lcName, value)) {
  				_removeAttribute(name, currentNode, attr);
  				continue;
  			}
  			value = _applyTrustedTypesToAttribute(lcTag, lcName, namespaceURI, value);
  			if (value !== initValue) {
  				if (_setAttributeValue(currentNode, name, namespaceURI, value) && recreatedNamedProp) arrayPop(DOMPurify.removed);
  			}
  		}
  		_executeHooks(hooks.afterSanitizeAttributes, currentNode, null);
  		_handleHookDetachedNode(currentNode, root);
  	};
  	/**
  	* Sanitizes one node: the node itself, its attributes and, for a
  	* template, its content.
  	*
  	* @param node the node to sanitize
  	* @param root the current walk root
  	*/
  	const _sanitizeNode = function _sanitizeNode(node, root) {
  		_sanitizeElements(node, root);
  		_sanitizeAttributes(node, root);
  		if (_isDocumentFragment(node.content)) _sanitizeShadowDOM2(node.content);
  	};
  	/**
  	* _sanitizeShadowDOM
  	*
  	* @param fragment to iterate over recursively
  	*/
  	const _sanitizeShadowDOM2 = function _sanitizeShadowDOM(fragment) {
  		let shadowNode = null;
  		const shadowIterator = _createNodeIterator(fragment);
  		_executeHooks(hooks.beforeSanitizeShadowDOM, fragment, null);
  		while (shadowNode = shadowIterator.nextNode()) {
  			_executeHooks(hooks.uponSanitizeShadowNode, shadowNode, null);
  			_sanitizeNode(shadowNode, fragment);
  			if (_readNodeType(shadowNode) === NODE_TYPE.element) {
  				const innerSr = getShadowRoot(shadowNode);
  				if (_isDocumentFragment(innerSr)) {
  					_sanitizeAttachedShadowRoots(innerSr);
  					_sanitizeShadowDOM2(innerSr);
  				}
  			}
  		}
  		if (SAFE_FOR_TEMPLATES) _scrubOwnCharacterData(fragment);
  		_executeHooks(hooks.afterSanitizeShadowDOM, fragment, null);
  	};
  	/**
  	* Sanitizes every attached shadow root under `root`, since the node
  	* iterator does not enter shadow trees. Needed for IN_PLACE input and for
  	* DOM input whose clonable shadow roots were copied by importNode().
  	*
  	* @param root the subtree root to walk for attached shadow roots
  	*/
  	const _sanitizeAttachedShadowRoots = function _sanitizeAttachedShadowRoots(root) {
  		const stack = [{
  			node: root,
  			shadow: null
  		}];
  		while (stack.length > 0) {
  			const item = stack.pop();
  			if (item.shadow) {
  				_sanitizeShadowDOM2(item.shadow);
  				continue;
  			}
  			const node = item.node;
  			const isElement = _readNodeType(node) === NODE_TYPE.element;
  			const childNodes = getChildNodes(node);
  			if (childNodes) for (let i = childNodes.length - 1; i >= 0; --i) stack.push({
  				node: childNodes[i],
  				shadow: null
  			});
  			if (isElement) {
  				const rootName = getNodeName ? getNodeName(node) : null;
  				if (typeof rootName === "string" && transformCaseFunc(rootName) === "template") {
  					const content = node.content;
  					if (_isDocumentFragment(content)) stack.push({
  						node: content,
  						shadow: null
  					});
  				}
  			}
  			if (isElement) {
  				const sr = getShadowRoot(node);
  				if (_isDocumentFragment(sr)) stack.push({
  					node: null,
  					shadow: sr
  				}, {
  					node: sr,
  					shadow: null
  				});
  			}
  		}
  	};
  	const _sanitize = function _sanitize(dirty) {
  		let cfg = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {};
  		let body = null;
  		let importedNode = null;
  		let currentNode = null;
  		let returnNode = null;
  		IS_EMPTY_INPUT = !dirty;
  		if (IS_EMPTY_INPUT) dirty = "<!-->";
  		if (typeof dirty !== "string" && !_isNode(dirty)) {
  			dirty = stringifyValue(dirty);
  			if (typeof dirty !== "string") throw typeErrorCreate("dirty is not a string, aborting");
  		}
  		if (!DOMPurify.isSupported) return dirty;
  		if (SET_CONFIG) {
  			ALLOWED_TAGS = SET_CONFIG_ALLOWED_TAGS;
  			ALLOWED_ATTR = SET_CONFIG_ALLOWED_ATTR;
  		} else _parseConfig(cfg);
  		ACTIVE_CONFIG = CONFIG;
  		DOMPurify.removed = [];
  		const inPlace = IN_PLACE && typeof dirty !== "string" && _isNode(dirty);
  		let inPlaceNodes = [];
  		const outerVisited = IN_PLACE_VISITED;
  		const outerReturns = IN_PLACE_RETURNS;
  		if (inPlace) {
  			_neutralizePatchLinkage(dirty);
  			inPlaceNodes = _collectLiveNodes(dirty);
  			const nn = _readNodeName(dirty);
  			if (typeof nn === "string") {
  				const tagName = transformCaseFunc(nn);
  				if (!ALLOWED_TAGS[tagName] || FORBID_TAGS[tagName]) {
  					_failClosed(dirty, inPlaceNodes);
  					throw typeErrorCreate("root node is forbidden and cannot be sanitized in-place");
  				}
  			}
  			if (_isClobbered(dirty)) {
  				_failClosed(dirty, inPlaceNodes);
  				throw typeErrorCreate("root node is clobbered and cannot be sanitized in-place");
  			}
  			IN_PLACE_VISITED = setCreate();
  			IN_PLACE_RETURNS = mapCreate();
  		} else if (_isNode(dirty)) {
  			body = _initDocument("<!---->");
  			importedNode = body.ownerDocument.importNode(dirty, true);
  			if (importedNode.nodeType === NODE_TYPE.element && importedNode.nodeName === "BODY") body = importedNode;
  			else if (importedNode.nodeName === "HTML") body = importedNode;
  			else body.appendChild(importedNode);
  			_sanitizeAttachedShadowRoots(body);
  		} else {
  			if (!RETURN_DOM && !SAFE_FOR_TEMPLATES && !WHOLE_DOCUMENT && dirty.indexOf("<") === -1) return _signOutput(dirty);
  			body = _initDocument(dirty);
  			if (!body) return RETURN_DOM ? null : RETURN_TRUSTED_TYPE ? emptyHTML : "";
  		}
  		if (body && FORCE_BODY) _forceRemove(body.firstChild);
  		const walkRoot = inPlace ? dirty : body;
  		try {
  			if (inPlace) _sanitizeAttachedShadowRoots(dirty);
  			const nodeIterator = _createNodeIterator(walkRoot);
  			while (currentNode = nodeIterator.nextNode()) _sanitizeNode(currentNode, walkRoot);
  			if (inPlace) _sanitizeUnvisitedNodes(dirty, inPlaceNodes);
  		} catch (error) {
  			if (inPlace) _failClosed(dirty, inPlaceNodes);
  			throw error;
  		} finally {
  			IN_PLACE_VISITED = outerVisited;
  			IN_PLACE_RETURNS = outerReturns;
  		}
  		if (inPlace) {
  			if (_neutralizeDiscarded(dirty, inPlaceNodes)) throw typeErrorCreate("a node selected for removal could not be safely returned; refusing to sanitize in place");
  			if (SAFE_FOR_TEMPLATES) _scrubTemplateExpressions2(dirty);
  			return dirty;
  		}
  		if (RETURN_DOM) {
  			if (SAFE_FOR_TEMPLATES) _scrubTemplateExpressions2(body);
  			if (RETURN_DOM_FRAGMENT) {
  				returnNode = createDocumentFragment.call(body.ownerDocument);
  				while (body.firstChild) returnNode.appendChild(body.firstChild);
  			} else returnNode = body;
  			if (ALLOWED_ATTR.shadowroot || ALLOWED_ATTR.shadowrootmode) returnNode = importNode.call(originalDocument, returnNode, true);
  			return returnNode;
  		}
  		if (SAFE_FOR_TEMPLATES) _scrubOwnCharacterData(body);
  		let serializedHTML = WHOLE_DOCUMENT ? body.outerHTML : body.innerHTML;
  		if (WHOLE_DOCUMENT && ALLOWED_TAGS["!doctype"] && body.ownerDocument && body.ownerDocument.doctype && body.ownerDocument.doctype.name && regExpTest(DOCTYPE_NAME, body.ownerDocument.doctype.name)) serializedHTML = "<!DOCTYPE " + body.ownerDocument.doctype.name + ">\n" + serializedHTML;
  		return _signOutput(serializedHTML);
  	};
  	DOMPurify.sanitize = function(dirty) {
  		let cfg = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {};
  		const outerConfig = ACTIVE_CONFIG;
  		const outerTags = ALLOWED_TAGS;
  		const outerAttr = ALLOWED_ATTR;
  		const outerRemoved = DOMPurify.removed;
  		ACTIVE_CONFIG = null;
  		try {
  			return _sanitize(dirty, cfg);
  		} finally {
  			ACTIVE_CONFIG = outerConfig;
  			if (outerConfig) {
  				if (!SET_CONFIG) _parseConfig(outerConfig);
  				ALLOWED_TAGS = outerTags;
  				ALLOWED_ATTR = outerAttr;
  				DOMPurify.removed = outerRemoved;
  			}
  		}
  	};
  	DOMPurify.setConfig = function() {
  		let cfg = arguments.length > 0 && arguments[0] !== void 0 ? arguments[0] : {};
  		_parseConfig(cfg);
  		SET_CONFIG = true;
  		SET_CONFIG_ALLOWED_TAGS = ALLOWED_TAGS;
  		SET_CONFIG_ALLOWED_ATTR = ALLOWED_ATTR;
  	};
  	DOMPurify.clearConfig = function() {
  		CONFIG = null;
  		SET_CONFIG = false;
  		SET_CONFIG_ALLOWED_TAGS = null;
  		SET_CONFIG_ALLOWED_ATTR = null;
  		trustedTypesPolicy = defaultTrustedTypesPolicy;
  		emptyHTML = "";
  	};
  	DOMPurify.isValidAttribute = function(tag, attr, value) {
  		if (!CONFIG) _parseConfig({});
  		const lcTag = transformCaseFunc(tag);
  		const lcName = transformCaseFunc(attr);
  		if (typeof value === "string" && (_isUnsafeAttributeValue(attr, value) || !ALLOW_SELF_CLOSE_IN_ATTR && regExpTest(SELF_CLOSING_TAG, value))) return false;
  		return _isValidAttribute(lcTag, lcName, value);
  	};
  	DOMPurify.addHook = function(entryPoint, hookFunction) {
  		if (typeof hookFunction !== "function") return;
  		if (!objectHasOwnProperty(hooks, entryPoint)) return;
  		arrayPush(hooks[entryPoint], hookFunction);
  	};
  	DOMPurify.removeHook = function(entryPoint, hookFunction) {
  		if (!objectHasOwnProperty(hooks, entryPoint)) return;
  		if (hookFunction !== void 0) {
  			const index = arrayLastIndexOf(hooks[entryPoint], hookFunction);
  			return index === -1 ? void 0 : arraySplice(hooks[entryPoint], index, 1)[0];
  		}
  		return arrayPop(hooks[entryPoint]);
  	};
  	DOMPurify.removeHooks = function(entryPoint) {
  		if (!objectHasOwnProperty(hooks, entryPoint)) return;
  		hooks[entryPoint] = [];
  	};
  	DOMPurify.removeAllHooks = function() {
  		hooks = _createHooksMap();
  	};
  	return DOMPurify;
  }
  var purify_default = createDOMPurify();

  // Set on window so legacy non-module scripts can access DOMPurify as a bare global.
  // sp_min.js calls DOMPurify.sanitize() (resolves to window.DOMPurify) inside
  // spUtil.sanitizeHtml() — it cannot use ES module imports.
  // This runs once at core initialization when index.js imports this module,
  // guaranteeing DOMPurify is available before any SP Angular widget renders.
  if (!lit.isServer && typeof window !== 'undefined' && !window.DOMPurify) {
    window.DOMPurify = purify_default;
  }

  // Kept for backward-compat with tests that await this before asserting.
  Promise.resolve();

  /**
   * Thin wrapper around the shared sn-http-request singleton from
   * @servicenow/aiux-components-core.
   *
   * Spreads every method from the real client (get, post, put, delete,
   * patch, head, cancelRequests, etc.) and overrides only `request()` to
   * inject an X-Request-ID header — matching the original aiux-kit pattern.
   *
   * Uses lazy initialization via Proxy because getSnHttp() depends on
   * window.__CSRF_TOKEN__ which isn't available at module evaluation time
   * (SSR / early import). The wrapped object is cached after first access.
   *
   * @example
   * import { snHttp } from '@servicenow/aiux/aiux-utils';
   *
   * const response = await snHttp.request({
   *   url: '/api/now/table/incident',
   *   method: 'GET',
   *   data: { sysparm_limit: 10 }
   * });
   *
   * console.log(response.data.result);
   */

  /**
   * Generate a unique request ID using crypto.randomUUID() with fallback
   * @returns {string} UUID or random string
   */
  function generateRequestId() {
    if (typeof window !== 'undefined' && window.crypto?.randomUUID) {
      return window.crypto.randomUUID();
    }
    return generateRandomString(32);
  }

  /**
   * Generate a random string for request ID fallback
   * @param {number} length - Length of the random string
   * @returns {string} Random string
   */
  function generateRandomString(length) {
    const charset =
      'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~';
    if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
      const randomValues = new Uint8Array(length);
      window.crypto.getRandomValues(randomValues);
      return Array.from(randomValues)
        .map(v => charset[v % charset.length])
        .join('');
    }
    let result = '';
    for (let i = 0; i < length; i++) {
      result += charset[Math.floor(Math.random() * charset.length)];
    }
    return result;
  }

  // Cached wrapper — built once on first property access, then reused.
  let _snHttpWithRequestId;

  function getSnHttpWithRequestId() {
    if (_snHttpWithRequestId) return _snHttpWithRequestId;
    const baseSnHttp = aiuxComponentsCore.getSnHttp();
    _snHttpWithRequestId = {
      ...baseSnHttp,
      request: options =>
        baseSnHttp.request({
          ...options,
          headers: {
            ...options.headers,
            'X-Request-ID': generateRequestId()
          }
        })
    };
    return _snHttpWithRequestId;
  }

  new Proxy(Object.create(null), {
    get(_, prop) {
      return getSnHttpWithRequestId()[prop];
    }
  });

  globalThis.__captureReqCtx||=()=>null;globalThis.__restoreReqCtx||=()=>{};/**
   * Shared widget access gate — one cumulative denied-widget set and one
   * customElements.define patch, used by both loadWidget.js and router.js.
   */

  /**
   * Cumulative set of denied widget tags. Never cleared — once denied,
   * stays denied for the session.
   * Private so page script can't un-gate define(); `window.__DENIED_WIDGETS__` is a layout-only mirror.
   * @type {Set<string>}
   */
  const _deniedWidgets = new Set(
    typeof window !== 'undefined' && window.__DENIED_WIDGETS__ instanceof Set
      ? window.__DENIED_WIDGETS__
      : []
  );

  /**
   * Widgets the server already access-checked and allowed, keyed `scope:tag`
   * (empty scope = unknown; SSR seeds `window.__ALLOWED_WIDGETS__`, `/page`
   * adds more on soft nav). `checkWidgetsAccess` skips these instead of asking
   * again. Access identity is scope-qualified, so the same tag in another scope
   * is NOT covered. Held as tag -> scopes. Private for the same reason as
   * `_deniedWidgets`: page script editing the window mirror cannot forge an
   * allow. Denied always wins, in every scope.
   * @type {Map<string, Set<string>>}
   */
  const _allowedWidgets = new Map();

  const addAllowedKey = key => {
    if (typeof key !== 'string') return false;
    const i = key.indexOf(':');
    if (i < 0) return false;
    const scope = key.slice(0, i);
    const tag = key.slice(i + 1);
    if (!tag || _deniedWidgets.has(tag)) return false;
    if (!_allowedWidgets.has(tag)) _allowedWidgets.set(tag, new Set());
    _allowedWidgets.get(tag).add(scope);
    return true;
  };

  if (
    typeof window !== 'undefined' &&
    window.__ALLOWED_WIDGETS__ instanceof Set
  ) {
    for (const key of window.__ALLOWED_WIDGETS__) addAllowedKey(key);
  }

  /**
   * A tag-addressed item whose tag is already denied this session. The denied
   * set is cumulative and never cleared, and `define()` is already a no-op for
   * the tag in every scope, so the answer is known: no request needed.
   */
  const isKnownDenied = ({tag, sysId, dashboardItemSysId}) =>
    !!tag && !sysId && !dashboardItemSysId && _deniedWidgets.has(tag);

  /**
   * Whether the server already allowed this item: an exact scope + tag match.
   * An item that names no scope is never skipped — the server resolves an
   * unscoped tag with a scope-agnostic lookup that need not land on the scope
   * SSR allowed. Another scope, a sysId item and a dashboard item are asked.
   */
  const isServerAllowed = ({tag, scope, sysId, dashboardItemSysId}) => {
    if (!tag || !scope || sysId || dashboardItemSysId) return false;
    return !!_allowedWidgets.get(tag)?.has(scope);
  };

  // Patch customElements.define once: a denied tag's define() becomes a
  // no-op, so it never upgrades past a bare HTMLElement even if its bundle
  // still gets imported as a nested dependency.
  if (typeof window !== 'undefined') {
    const _originalDefine = customElements.define.bind(customElements);
    customElements.define = function (name, ctor, options) {
      if (_deniedWidgets.has(name)) return;
      return _originalDefine(name, ctor, options);
    };
  }

  /**
   * Add tag names to the cumulative denied-widget gate. Must be called before
   * any bundle that might define one of these tags is imported.
   * @param {string[]} [denied] - Array of denied widget tag names.
   */
  function blockDeniedWidgets(denied) {
    if (!denied?.length) return;
    for (const tag of denied) {
      _deniedWidgets.add(tag);
      _allowedWidgets.delete(tag);
    }
    if (typeof window === 'undefined') return;
    // Mirror for the region renderer, which hides these nodes on the next render.
    const mirror =
      window.__DENIED_WIDGETS__ instanceof Set
        ? window.__DENIED_WIDGETS__
        : (window.__DENIED_WIDGETS__ = new Set());
    for (const tag of denied) mirror.add(tag);
    if (window.__ALLOWED_WIDGETS__ instanceof Set) {
      for (const key of [...window.__ALLOWED_WIDGETS__]) {
        if (
          typeof key === 'string' &&
          denied.includes(key.slice(key.indexOf(':') + 1))
        ) {
          window.__ALLOWED_WIDGETS__.delete(key);
        }
      }
    }
  }

  /**
   * Record widgets the server already access-checked and allowed, so
   * `checkWidgetsAccess` does not POST for them again.
   * @param {string[]} [allowed] - `scope:tag` keys (empty scope = unknown).
   *   Keys for an already-denied tag are ignored: denied wins.
   */
  function allowWidgets(allowed) {
    if (!allowed?.length) return;
    const keys = allowed.filter(addAllowedKey);
    if (!keys.length || typeof window === 'undefined') return;
    // Read-only-by-convention mirror; the private map above is authoritative.
    const mirror =
      window.__ALLOWED_WIDGETS__ instanceof Set
        ? window.__ALLOWED_WIDGETS__
        : (window.__ALLOWED_WIDGETS__ = new Set());
    for (const key of keys) mirror.add(key);
  }

  /**
   * The server's answer for widgets it was still checking when the page's data
   * went out (DEF0973353): `window.__DELAYED_WIDGET_ACCESS__` is
   * `{keys, answer}`, `keys` the `scope:tag` of each such widget and `answer` a
   * promise that a script at the end of the document resolves with
   * `{allowed: string[], denied: string[]}`, or with null at DOMContentLoaded
   * when no answer came. An ask about one of `keys` waits for `answer` instead
   * of POSTing; whatever the answer leaves undecided is asked as usual.
   *
   * Read once: captured on first sight, and given up on once the document has
   * been parsed without it (the server seeds it in the page's data scripts, so
   * it can't arrive later). Page script setting or swapping the global after
   * that changes nothing, and an allow is taken only for one of `keys`.
   * @type {Promise<void>|null}
   */
  let _delayedAnswer = null;
  let _delayedKeys = null;
  let _delayedSettled = false;

  const delayedAnswerFor = items => {
    if (!_delayedSettled && typeof window !== 'undefined') {
      const d = window.__DELAYED_WIDGET_ACCESS__;
      if (Array.isArray(d?.keys) && typeof d.answer?.then === 'function') {
        const keys = new Set(d.keys);
        _delayedKeys = keys;
        _delayedAnswer = Promise.resolve(d.answer).then(
          result => {
            if (Array.isArray(result?.denied)) {
              blockDeniedWidgets(
                result.denied.filter(t => typeof t === 'string')
              );
            }
            if (Array.isArray(result?.allowed)) {
              allowWidgets(result.allowed.filter(k => keys.has(k)));
            }
          },
          () => {}
        );
      }
      if (_delayedKeys || document.readyState !== 'loading') {
        _delayedSettled = true;
      }
    }
    if (!_delayedKeys) return null;
    return items.some(
      i =>
        i.tag &&
        i.scope &&
        !i.sysId &&
        !i.dashboardItemSysId &&
        _delayedKeys.has(`${i.scope}:${i.tag}`)
    )
      ? _delayedAnswer
      : null;
  };

  // Matches the proxy's bare '/aiux' gateway basename (core/commons/proxy.js) —
  // the catch-all a widget hits when it has no app-shell basePath (outside
  // karuna). window.__BASE_PATH__ is always absolute (e.g. '/aiux/itsm'), so
  // this fallback must be too, or the fetch resolves relative to the current
  // page URL instead of the origin root.
  const DEFAULT_BASE_PATH = '/aiux';

  /**
   * Batch-check `aiux_widget` ACL/roles for widget refs (plus anything pulled
   * in transitively) via karuna's `/widget-acl-check` route. Each item is
   * addressed by `{tag, scope}`, `{sysId}`, or `{dashboardItemSysId}`.
   * Fail-closed: an unreachable endpoint, error, or non-JSON response denies
   * every item.
   *
   * Defaults out of ServiceNow's client-side request batching — every caller
   * uses this to gate a render decision (initial canvas, a widget define, a
   * soft nav) and none of them can afford to wait behind other queued/batched
   * requests.
   *
   * @param {Array<{tag: string, scope?: string} | {sysId: string} | {dashboardItemSysId: string}>} items
   * @param {string} [basePath] - App base path; defaults to `window.__BASE_PATH__`.
   * @param {Object} [options]
   * @param {boolean} [options.batch] - `true` to opt this call back into
   *   ServiceNow's client-side request batching.
   * @returns {Promise<string[]>} denied widget identities (direct + nested)
   */
  const checkWidgetsAccess = async (
    items,
    basePath,
    {batch = false} = {}
  ) => {
    let __ctxA__,__ctxV__;if (typeof window === 'undefined') return [];
    const candidates = (items || []).filter(
      i => i?.tag || i?.sysId || i?.dashboardItemSysId
    );
    // The server is still answering for some of these: wait, then filter.
    const delayed = delayedAnswerFor(candidates);
    if (delayed) (__ctxA__=globalThis.__captureReqCtx(),__ctxV__=await delayed,globalThis.__restoreReqCtx(__ctxA__));
    // Already denied: answered locally. Already allowed by the server: SSR put
    // any denied descendants into the denied set, so it needs no second answer.
    const knownDenied = candidates.filter(isKnownDenied).map(i => i.tag);
    const remaining = candidates.filter(
      i => !isKnownDenied(i) && !isServerAllowed(i)
    );
    const path = basePath ?? (window.__BASE_PATH__ || DEFAULT_BASE_PATH);
    // An item already being asked about rides that request: concurrent loads of
    // one widget (e.g. one per field) would otherwise each POST the same item.
    const pending = new Set();
    const fresh = [];
    for (const i of remaining) {
      const p = _inFlight.get(inFlightKey(i, path));
      if (p) pending.add(p);
      else fresh.push(i);
    }
    if (fresh.length) pending.add(askAndRecord(fresh, path, batch));
    const fromServer = ((__ctxA__=globalThis.__captureReqCtx(),__ctxV__=await Promise.all(pending),globalThis.__restoreReqCtx(__ctxA__),__ctxV__)).flat();
    return knownDenied.length || pending.size > 1
      ? [...new Set([...knownDenied, ...fromServer])]
      : fromServer;
  };

  /**
   * In-flight requests by item, so a concurrent ask for the same item shares
   * the request instead of sending its own. Its answer can carry denials for
   * the other items in that request; those are real denials, so returning
   * them is harmless.
   * @type {Map<string, Promise<string[]>>}
   */
  const _inFlight = new Map();

  const inFlightKey = (i, path) =>
    JSON.stringify([
      path,
      i.scope || null,
      i.tag || null,
      i.sysId || null,
      i.dashboardItemSysId || null
    ]);

  /**
   * POST `items`, and when the server answered and denied nothing, record their
   * scoped tags as allowed so the next ask for them is answered locally. All or
   * nothing because a nested denial in the answer cannot be traced to the item
   * that pulled it in; a fail-closed answer is never recorded. Recorded under
   * the scope the caller asked with — the same input the server would get
   * again, so the same answer.
   */
  const askAndRecord = (items, path, batch) => {
    const keys = items.map(i => inFlightKey(i, path));
    const request = askWidgetAccess(items, path, {batch})
      .then(({denied, answered}) => {
        if (answered && denied.length === 0) {
          allowWidgets(
            items
              .filter(i => i.tag && i.scope && !i.sysId && !i.dashboardItemSysId)
              .map(i => `${i.scope}:${i.tag}`)
          );
        }
        return denied;
      })
      .finally(() => {
        for (const k of keys) {
          if (_inFlight.get(k) === request) _inFlight.delete(k);
        }
      });
    for (const k of keys) _inFlight.set(k, request);
    return request;
  };

  /**
   * @returns {Promise<{denied: string[], answered: boolean}>} `answered` is
   *   false when the denial is the fail-closed fallback, not the server's answer.
   */
  const askWidgetAccess = async (valid, path, {batch}) => {
    let __ctxA__,__ctxV__;const allIdentities = valid.map(
      i => i.tag || i.sysId || i.dashboardItemSysId
    );
    const failClosed = {denied: allIdentities, answered: false};
    // The server also answers at `/widget-access-check`, but an older one
    // (vN-1 during failover, an old pod mid-rollout) doesn't, and a 404 here
    // denies every widget. Switch once every server in rotation serves it.
    const url = `${path}/widget-acl-check`;
    try {
      const requestOptions = {
        method: 'POST',
        // Same-origin unsafe fetch, so it must carry the CSRF token. Without it a
        // `session: true` deployment refuses this POST and the error path below
        // (`return allIdentities`) denies *every* widget on the fast path. This is
        // the idiom `components/core/src/aiux-fetch.js` already uses; the spread
        // is conditional so the header is never sent as the literal `undefined`.
        // Safe for Glide (`session: false`) too: there `window.__CSRF_TOKEN__` is
        // the instance `g_ck`, so `requireAuth`'s constant-time compare passes
        // instead of being skipped.
        headers: {
          'Content-Type': 'application/json',
          ...(window.__CSRF_TOKEN__ ? {'X-UserToken': window.__CSRF_TOKEN__} : {})
        },
        credentials: 'same-origin',
        batch,
        body: JSON.stringify({
          items: valid.map(i => ({
            tag: i.tag || null,
            scope: i.scope || null,
            sysId: i.sysId || null,
            dashboardItemSysId: i.dashboardItemSysId || null
          }))
        })
      };
      const response = (__ctxA__=globalThis.__captureReqCtx(),__ctxV__=await fetch(url, requestOptions),globalThis.__restoreReqCtx(__ctxA__),__ctxV__);
      if (!response.ok) {
        // Fail-closed: a non-ok response denies every requested widget. Keep the
        // fail-closed behavior (fail-open would leak denied widgets), but no
        // longer do it silently — an unreachable/unrouted endpoint (e.g. a 404
        // when the embedding host is not served under aiux) otherwise hides
        // every nested widget with nothing in the console (DEF0907606).
        console.warn(
          `[aiux] widget-acl-check failed (${response.status} ${response.statusText}) ` +
            `at ${url} — failing closed, denying ${allIdentities.length} widget(s):`,
          allIdentities
        );
        return failClosed;
      }
      let data;
      try {
        data = (__ctxA__=globalThis.__captureReqCtx(),__ctxV__=await response.json(),globalThis.__restoreReqCtx(__ctxA__),__ctxV__);
      } catch (parseErr) {
        // Fail-closed on a 2xx whose body isn't JSON. That is almost always an
        // unrouted endpoint answered by a catch-all — e.g. a local dev server
        // or SPA fallback returning its HTML app shell with a 200 — so name the
        // content-type instead of a bare JSON SyntaxError (DEF0906540).
        const contentType = response.headers?.get?.('content-type') || 'unknown';
        console.warn(
          `[aiux] widget-acl-check returned a non-JSON ${response.status} response ` +
            `(content-type: ${contentType}) at ${url} — the endpoint ` +
            `is likely not routed to the aiux service (${parseErr?.message || parseErr}). ` +
            `Failing closed, denying ${allIdentities.length} widget(s):`,
          allIdentities
        );
        return failClosed;
      }
      return Array.isArray(data?.deniedWidgets)
        ? {denied: data.deniedWidgets, answered: true}
        : failClosed;
    } catch (err) {
      // Fail-closed on a transport error, but surface it — otherwise a
      // network/CORS failure silently suppresses every nested widget.
      console.warn(
        `[aiux] widget-acl-check request errored at ${url} ` +
          `(${err?.message || err}) — failing closed, denying ${allIdentities.length} widget(s):`,
        allIdentities
      );
      return failClosed;
    }
  };

  globalThis.__captureReqCtx||=()=>null;globalThis.__restoreReqCtx||=()=>{};/**
   * Widget loading utilities
   * Provides dynamic widget loading compatible with aiux-kit patterns
   */

  const widgetsRequested = new Set();

  /**
   * Check a single widget's access (including its nested widgets, via
   * `checkWidgetsAccess`). Nested denials are pushed into the shared
   * `blockDeniedWidgets` gate immediately so they can't register even though
   * only `tagName` itself is being decided here.
   *
   * @param {string} tagName - Custom element tag name
   * @param {string} [scope] - Optional scope for scoped widgets
   * @returns {Promise<boolean>} true if allowed, false if denied or unknown
   */
  const checkWidgetAccess = async (tagName, scope) => {
    let __ctxA__,__ctxV__;const deniedWidgets = (__ctxA__=globalThis.__captureReqCtx(),__ctxV__=await checkWidgetsAccess([{tag: tagName, scope}]),globalThis.__restoreReqCtx(__ctxA__),__ctxV__);
    blockDeniedWidgets(deniedWidgets);
    return !deniedWidgets.includes(tagName);
  };

  /**
   * Checks if a widget is already loaded or requested
   * @param {string} tagName - The custom element tag name
   * @returns {boolean} True if widget should be skipped, false if it should be loaded
   */
  const shouldSkipWidget = tagName => {
    return customElements.get(tagName) || widgetsRequested.has(tagName);
  };

  /**
   * Marks widgets as requested to prevent duplicate loading
   * @param {string[]} tagNames - Array of custom element tag names
   */
  const markWidgetsAsRequested = tagNames => {
    tagNames.forEach(tagName => {
      if (tagName) {
        widgetsRequested.add(tagName);
      }
    });
  };

  const widgetModulePath = (tagName, scope) =>
    scope
      ? `/aiux/shared/widgets/${scope}/${tagName}.js`
      : `/aiux/shared/widgets/${tagName}.js`;

  /**
   * Default widget importer function
   * Override this with your own implementation for custom widget loading
   *
   * @param {string} tagName - The custom element tag name
   * @param {string} [scope] - Optional scope for scoped widget loading
   * @returns {Promise<any>} The imported widget module
   */
  const importWidget = async (tagName, scope) =>
    import(widgetModulePath(tagName, scope));

  /**
   * Start downloading a widget's module without running it. `modulepreload`
   * fetches and parses the file but executes nothing, so a widget the ACL check
   * then denies never registers its custom element; an allowed one is imported
   * straight from the preloaded copy.
   *
   * @param {string} tagName - Custom element tag name
   * @param {string} [scope] - Optional scope for scoped widgets
   */
  const preloadWidgetModule = (tagName, scope) => {
    if (typeof document === 'undefined') return;
    try {
      // import() resolves a root-relative path against this module's URL, a link
      // against the document, and they differ when the bundles are served from
      // a separate asset origin. Resolve the same way import() does so the
      // preload is the file the import then asks for.
      const href = new URL(widgetModulePath(tagName, scope), (_documentCurrentScript && _documentCurrentScript.tagName.toUpperCase() === 'SCRIPT' && _documentCurrentScript.src || new URL('application.js', document.baseURI).href))
        .href;
      const existing = [
        ...document.querySelectorAll('link[rel="modulepreload"]')
      ].some(l => l.href === href);
      if (existing) return;
      const link = document.createElement('link');
      link.rel = 'modulepreload';
      link.href = href;
      document.head.appendChild(link);
    } catch {
      // A preload is only an optimisation: never fail the widget load over it.
    }
  };

  // ─── Debounced translation batcher ──────────────────────────────────────
  // Collects tagNames within a short debounce window (BATCH_DEBOUNCE_MS)
  // and fires a single batched `aiux:load-widget-translations` event.
  // Every caller receives the same shared promise so `loadWidgetIfNotLoaded`
  // can `await` it and guarantee translations are in the i18n dict before
  // the widget's first render.
  //
  // A debounce (rather than a microtask flush) is used because concurrent
  // `loadWidgetIfNotLoaded` calls reach this point in separate event-loop
  // tasks (`loadWidget` still enqueues after its ACL check), so a microtask
  // flush would fire before sibling calls contribute. The debounce window
  // lets them join the same batch.

  const BATCH_DEBOUNCE_MS = 50;

  /** @type {{tags: Map<string, {tag: string, scope: string|undefined}>, promise: Promise<void>, resolve: () => void, timer: ReturnType<typeof setTimeout> | null} | null} */
  let pendingBatch = null;

  /**
   * Enqueue a widget tagName for batched translation loading. Returns a
   * promise that resolves once the batched fetch completes (or immediately
   * when no language is configured / running on the server).
   *
   * @param {string} tagName - Custom element tag name
   * @param {string} [scope] - Optional scope for scoped widget resolution
   * @returns {Promise<void>}
   */
  const enqueueTranslationFetch = (tagName, scope) => {
    if (typeof window === 'undefined') return Promise.resolve();

    const lang = window.NOW?.language;
    if (!lang) {
      return Promise.resolve();
    }
    if (!pendingBatch) {
      let resolve;
      const promise = new Promise(r => {
        resolve = r;
      });
      pendingBatch = {tags: new Map(), promise, resolve, timer: null};
    }

    // Composite key so the same tagName with different scopes gets separate batch entries.
    const key = scope ? `${scope}\0${tagName}` : tagName;
    pendingBatch.tags.set(key, {tag: tagName, scope: scope || undefined});

    // Reset the debounce timer — each new enqueue extends the collection
    // window so concurrent import completions land in the same batch.
    clearTimeout(pendingBatch.timer);
    pendingBatch.timer = setTimeout(() => {
      const batch = pendingBatch;
      pendingBatch = null;
      if (!batch || batch.tags.size === 0) {
        batch?.resolve();
        return;
      }

      const widgets = [...batch.tags.values()];

      const basePath = window.__BASE_PATH__ || '';
      const event = new CustomEvent('aiux:load-widget-translations', {
        detail: {
          widgets,
          lang,
          basePath,
          resolve: batch.resolve
        }
      });
      window.dispatchEvent(event);

      // dispatchEvent is synchronous — if the i18n listener was registered,
      // it has already scheduled resolve via done.then(resolve).
      // If no listener exists, resolve immediately so callers aren't blocked.
      if (!event.detail._handled) {
        batch.resolve();
      }
    }, BATCH_DEBOUNCE_MS);

    return pendingBatch.promise;
  };

  /**
   * Load a widget if it's not already loaded
   *
   * @param {string} tagName - The custom element tag name
   * @param {Object} [options] - Loading options
   * @param {string} [options.scope] - Optional scope for scoped widget loading
   * @param {Function} [options.importer] - Custom import function (default: the shared widget route). A custom importer disables the module preload, because its URL is unknown.
   * @returns {Promise<void>}
   *
   * @example
   * import { loadWidgetIfNotLoaded } from '@servicenow/aiux/aiux-utils';
   *
   * // Load widget without scope (scope-agnostic)
   * await loadWidgetIfNotLoaded('my-widget');
   *
   * // Load widget with scope
   * await loadWidgetIfNotLoaded('my-widget', { scope: 'global' });
   *
   * // Load widget with custom importer
   * const customImporter = async (tagName, scope) => {
   *   return import(`/widgets/${tagName}.js`);
   * };
   * await loadWidgetIfNotLoaded('my-widget', { importer: customImporter });
   */
  const loadWidgetIfNotLoaded = async (tagName, options = {}) => {
    const {scope, importer} = options;
    // A call that arrives while a load of the same widget runs gets that load,
    // so it resolves only once the import finishes (or sees the same failure).
    // Without this it would hit shouldSkipWidget below, since the tag is marked
    // requested before the import, and resolve before the element is defined.
    const key = scope ? `${scope}\0${tagName}` : tagName;
    const inFlight = inFlightLoads.get(key);
    if (inFlight) return inFlight;
    if (shouldSkipWidget(tagName)) return;
    const load = runWidgetLoad(tagName, scope, importer).finally(() => {
      if (inFlightLoads.get(key) === load) inFlightLoads.delete(key);
    });
    inFlightLoads.set(key, load);
    return load;
  };

  /**
   * Loads in progress, keyed by scope + tag (see loadWidgetIfNotLoaded).
   * @type {Map<string, Promise<void>>}
   */
  const inFlightLoads = new Map();

  const runWidgetLoad = async (tagName, scope, importer) => {
    // DEF0969453: the ACL POST, the translations and the module download are
    // independent round trips, so start the two that cannot run code now and let
    // the ACL answer decide whether the widget is used. Before this they ran one
    // after the other (about 0.77 s for the Inbox widget). Nothing executes until
    // the ACL allows it: translations are data, and the module is only preloaded.
    // The default importer is the only one whose URL is known here.
    let __ctxA__,__ctxV__;if (!importer) preloadWidgetModule(tagName, scope);
    const translations = enqueueTranslationFetch(tagName, scope);
    // Keeps a rejection from going unhandled if the ACL denies first; the
    // allowed path still awaits `translations` below and sees the rejection.
    translations.catch(() => {});

    const allowed = (__ctxA__=globalThis.__captureReqCtx(),__ctxV__=await checkWidgetAccess(tagName, scope),globalThis.__restoreReqCtx(__ctxA__),__ctxV__);
    if (!allowed) {
      console.warn(`Widget "${tagName}" not found`);
      return;
    }

    markWidgetsAsRequested([tagName]);

    // Translations BEFORE importing the bundle — widget modules may
    // call i18n.getMessage() at module scope, so translations must be in
    // the dict before any bundle code executes. The server-side translation
    // endpoint falls back to Glide's widget metadata API when the
    // widget_id_lookup cache is cold, so this works even on first load.
    //
    // The debounced batcher (BATCH_DEBOUNCE_MS) ensures that concurrent
    // loadWidgetIfNotLoaded calls coalesce into a single translation request.
    try {
      (__ctxA__=globalThis.__captureReqCtx(),__ctxV__=await translations,globalThis.__restoreReqCtx(__ctxA__),__ctxV__);
      (__ctxA__=globalThis.__captureReqCtx(),__ctxV__=await (importer ?? importWidget)(tagName, scope),globalThis.__restoreReqCtx(__ctxA__),__ctxV__);
    } catch (error) {
      // Unmark so a later call retries instead of resolving with no element.
      widgetsRequested.delete(tagName);
      throw error;
    }
  };

  // Expose the loader on a well-known global so components that can't import
  // `@servicenow/aiux-utils` (e.g. widgets loaded at runtime from
  // `/aiux/shared/widgets/`) can still pull in other widgets on demand. The
  // access check above still runs — this is a second entry point, not a bypass.
  // Browser-only: on the server `globalThis` is shared across requests.
  // Idempotent — the first copy to load wins, so HMR or a second bundled
  // copy doesn't replace it.
  if (globalThis.window && !globalThis.__aiuxLoadWidgetIfNotLoaded) {
    globalThis.__aiuxLoadWidgetIfNotLoaded = loadWidgetIfNotLoaded;
  }

  aiuxComponentsCore.getLogger('experience-properties');

  globalThis.__captureReqCtx||=()=>null;globalThis.__restoreReqCtx||=()=>{};

  globalThis.__captureReqCtx||=()=>null;globalThis.__restoreReqCtx||=()=>{};/**
   * @fileoverview ReactiveController that tracks user online/offline status
   * by polling the `/api/now/ui/presence` endpoint.
   *
   * This mirrors the classic Angular `snPresence` factory: the server returns a
   * `presenceArray` with each user's `last_on` timestamp (epoch millis). Status
   * is computed client-side by comparing `last_on` against the current time:
   *
   *   - last_on within 5 × interval → 'online'
   *   - otherwise                   → 'offline'
   *
   * The default poll interval is 60 s (matching the platform default for
   * `NOW.presence_interval`). Polling starts when `connect()` is called with
   * user sys_ids and stops on `hostDisconnected()`.
   *
   * Unlike the record-scoped PresenceAPI (which tracks who is viewing a
   * specific record), this service answers a broader question: is the user
   * logged in to the instance at all?
   */

  globalThis.__captureReqCtx||=()=>null;globalThis.__restoreReqCtx||=()=>{};

  const AppTheme = {
      primary_color: '#032D42',
      neutral_colors: {
          use_hex_value: true,
          hex_value: '#F8F7F4'
      },
      shape: {
          selector_radius: '0.75rem',
          field_radius: '0.5rem',
          boxes_radius: '1rem',
          border_width: '1px'
      }
  };

  var application = {
      appTheme: AppTheme,
      applicationLayout: 'aiux-nav-layout',
      setup (ctx) {
          const items = [
              {
                  icon: 'home',
                  title: i18n.getMessage('Home'),
                  action: {
                      type: 'navigate',
                      path: '/home'
                  }
              },
              {
                  icon: 'list',
                  title: i18n.getMessage('Incidents'),
                  action: {
                      type: 'navigate',
                      path: '/incidents'
                  }
              }
          ];
          const activeRoute = ctx.app?.routes?.find((r)=>r.active);
          const itemsWithActive = items.map((item)=>({
                  ...item,
                  ...item.action?.path === activeRoute?.route && {
                      active: true
                  }
              }));
          const current = aiuxComponentsNav.navLayoutContext.get();
          aiuxComponentsNav.navLayoutContext.set({
              ...current,
              appTitle: i18n.getMessage('lux-hello'),
              features: {
                  unifiedExperience: true
              },
              items: itemsWithActive,
              defaultLogoFull: 'servicenow',
              defaultLogoIcon: 'servicenow'
          });
      },
      teardown () {}
  };

  exports.default = application;

  Object.defineProperty(exports, '__esModule', { value: true });

  return exports;

})({}, globalThis.__moduleRegistry["@servicenow/aiux-components-nav"], ({AsyncLocalStorage:class{run(_,fn){return fn();}getStore(){return undefined;}enterWith(){}exit(){}disable(){}}}), ({performance:{now:()=>Date.now(),mark:()=>{},measure:()=>{}}}), globalThis.__lit, globalThis.__aiuxCore);

globalThis.__applicationModule = __isolateModuleExports;
