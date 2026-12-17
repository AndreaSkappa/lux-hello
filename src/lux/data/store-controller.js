import {consoleStore} from './store.js';

/**
 * Reactive controller that re-renders its host whenever the console store
 * changes. Subscribes on connect and unsubscribes on disconnect, so detail
 * panels that are opened and closed never leak listeners.
 */
export class StoreController {
  constructor(host) {
    this.host = host;
    this.store = consoleStore;
    host.addController(this);
  }

  hostConnected() {
    this._unsubscribe = this.store.subscribe(() => this.host.requestUpdate());
  }

  hostDisconnected() {
    this._unsubscribe?.();
    this._unsubscribe = undefined;
  }
}
