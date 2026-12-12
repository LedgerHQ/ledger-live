import React, { type ReactNode } from "react";
import { configureStore, type Middleware } from "@reduxjs/toolkit";
import { renderHook } from "@testing-library/react";
import { Provider } from "react-redux";
import keyRingReducer, { type KeyRingState } from "@domain/entity-key-ring";
import { mockKeyRingState } from "@domain/entity-key-ring/slice.mock";
import { walletSyncSlice } from "@domain/entity-wallet-sync";
import { keyRingRuntimeExtra } from "@features/platform-key-ring";
import { cloudSyncApi } from "@shared/api-services";
import { ledgerSyncBackendsExtra } from "../backends";
import { ledgerSyncApi } from "../internals/api";
import { LEDGER_SYNC_TEST_BACKENDS } from "./fixtures";

/**
 * Renders `hook` with a real store: the key ring and wallet sync slices, and the Ledger Sync api
 * with its middleware, as the apps register it.
 * `sequence` receives the type of every plain action dispatched, in order: of the Ledger Sync api
 * actions, only its tag invalidations, and none of the Cloud Sync api. The thunk `extraArgument`
 * holds the key ring runtime of the store and the test backends, unless the test passes its own.
 */
export function renderLedgerSyncHook<Result, Props>(
  hook: (props: Props) => Result,
  options: Readonly<{
    trustchain?: KeyRingState;
    sequence?: string[];
    /** Receives every action of the Ledger Sync api, whole, for a test of what they carry. */
    apiActions?: unknown[];
    initialProps?: Props;
    extraArgument?: unknown;
  }> = {},
) {
  const { trustchain = mockKeyRingState(), sequence = [], apiActions = [], initialProps } = options;
  const extraArgument =
    "extraArgument" in options
      ? options.extraArgument
      : {
          ...keyRingRuntimeExtra({
            getState: (): { trustchain: KeyRingState } => store.getState(),
          }),
          ...ledgerSyncBackendsExtra(LEDGER_SYNC_TEST_BACKENDS),
        };
  const recorder: Middleware = () => next => action => {
    if (typeof action === "object" && action !== null && "type" in action) {
      const type = String(action.type);
      if (type.startsWith(`${cloudSyncApi.reducerPath}/`)) return next(action);
      if (type.startsWith(`${ledgerSyncApi.reducerPath}/`)) apiActions.push(action);
      if (
        !type.startsWith(`${ledgerSyncApi.reducerPath}/`) ||
        ledgerSyncApi.util.invalidateTags.match(action)
      ) {
        sequence.push(type);
      }
    }
    return next(action);
  };
  const store = configureStore({
    reducer: {
      trustchain: keyRingReducer,
      walletSync: walletSyncSlice.reducer,
      [ledgerSyncApi.reducerPath]: ledgerSyncApi.reducer,
      [cloudSyncApi.reducerPath]: cloudSyncApi.reducer,
    },
    preloadedState: { trustchain },
    middleware: getDefaultMiddleware =>
      getDefaultMiddleware({
        thunk: { extraArgument },
        // As in both apps: the key ring client travels in the query args.
        serializableCheck: false,
        immutableCheck: false,
      }).concat(ledgerSyncApi.middleware, cloudSyncApi.middleware, recorder),
  });
  function Wrapper({ children }: Readonly<{ children: ReactNode }>) {
    return <Provider store={store}>{children}</Provider>;
  }
  const rendered = renderHook(hook, { wrapper: Wrapper, initialProps });
  return { ...rendered, store };
}
