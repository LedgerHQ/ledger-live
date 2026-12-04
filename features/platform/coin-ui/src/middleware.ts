import { createAction, type Middleware } from "@reduxjs/toolkit";
import type { CoinUIHost, CoinUILoaders } from "./contract";
import { forgetFailedCoinUI, getCoinUIHost, resolveCoinUI } from "./internals";
import { createCoinUIRegistry } from "./registry";

/** Starts loading the coin UI of a family before a screen needs it; failures are left to the screen. */
export const preloadCoinUI = createAction<string>("coinUI/preload");

/** What only the app knows, given to {@link createCoinUIMiddleware} at store creation. */
export interface CoinUIMiddlewareConfig {
  /** One lazy import per family that has a coin UI. */
  readonly loaders: CoinUILoaders;
  /** One lazy import of what only the app can do, read by the slots through `useCoinUIHost()`; it loads with the first family request, so the store module never imports the host. */
  readonly loadHost: () => Promise<CoinUIHost>;
}

/** Creates the middleware that answers `useCoinUI` and `useCoinUIHost` from `dispatch` and starts loads on {@link preloadCoinUI}. */
export function createCoinUIMiddleware({ loaders, loadHost }: CoinUIMiddlewareConfig): Middleware {
  const registry = createCoinUIRegistry(loaders, loadHost);

  return () => next => action => {
    if (resolveCoinUI.match(action)) return registry.load(action.payload);
    if (getCoinUIHost.match(action)) return registry.loadHost();
    if (preloadCoinUI.match(action)) {
      registry.preload(action.payload);
      return undefined;
    }
    if (forgetFailedCoinUI.match(action)) {
      registry.forgetFailed();
      return undefined;
    }
    return next(action);
  };
}
