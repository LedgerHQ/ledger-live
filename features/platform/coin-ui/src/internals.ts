import { createAction } from "@reduxjs/toolkit";
import type { CoinUI, CoinUIHost } from "./contract";

const emptyCoinUI: CoinUI = Object.freeze({});

// Already fulfilled and annotated, so React use() reads it without suspending.
export const emptyCoinUIPromise: Promise<CoinUI> = Object.assign(Promise.resolve(emptyCoinUI), {
  status: "fulfilled",
  value: emptyCoinUI,
});

/** Asks the middleware for the promise of a family's coin UI; it never reaches the reducers. */
export const resolveCoinUI = createAction<string>("coinUI/resolve");

/** Asks the middleware to forget the families that failed to load, so the next request loads them again. */
export const forgetFailedCoinUI = createAction("coinUI/forgetFailed");

/** Asks the middleware for the promise of the app's host; it never reaches the reducers. */
export const getCoinUIHost = createAction("coinUI/getHost");

/** What `dispatch` returns for a request when no coin UI middleware answered it: the action itself. */
export const isCoinUIPromise = (value: unknown): value is Promise<CoinUI> =>
  value instanceof Promise;

export const isCoinUIHostPromise = (value: unknown): value is Promise<CoinUIHost> =>
  value instanceof Promise;
