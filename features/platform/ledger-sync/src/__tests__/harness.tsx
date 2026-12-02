import React, { type ReactNode } from "react";
import { configureStore, type Middleware } from "@reduxjs/toolkit";
import { renderHook } from "@testing-library/react";
import { Provider } from "react-redux";
import keyRingReducer, { type KeyRingState } from "@domain/entity-key-ring";
import { mockKeyRingState } from "@domain/entity-key-ring/slice.mock";
import { walletSyncSlice } from "@domain/entity-wallet-sync";
import { keyRingRuntimeExtra } from "@features/platform-key-ring";
import { ledgerSyncApi } from "@shared/api-services";

/**
 * Renders `hook` with a real store: the key ring and wallet sync slices, and the Ledger Sync api
 * with its middleware, as the apps register it.
 * `sequence` receives the type of every plain action dispatched, in order: of the Ledger Sync api
 * actions, only its tag invalidations. The thunk `extraArgument` holds the key ring runtime of the store, unless the test
 * passes its own.
 */
export function renderLedgerSyncHook<Result, Props>(
  hook: (props: Props) => Result,
  options: Readonly<{
    trustchain?: KeyRingState;
    sequence?: string[];
    initialProps?: Props;
    extraArgument?: unknown;
  }> = {},
) {
  const { trustchain = mockKeyRingState(), sequence = [], initialProps } = options;
  const extraArgument =
    "extraArgument" in options
      ? options.extraArgument
      : keyRingRuntimeExtra({ getState: (): { trustchain: KeyRingState } => store.getState() });
  const recorder: Middleware = () => next => action => {
    if (typeof action === "object" && action !== null && "type" in action) {
      const type = String(action.type);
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
    },
    preloadedState: { trustchain },
    middleware: getDefaultMiddleware =>
      getDefaultMiddleware({
        thunk: { extraArgument },
        // As in both apps: the key ring client travels in the query args.
        serializableCheck: false,
        immutableCheck: false,
      }).concat(ledgerSyncApi.middleware, recorder),
  });
  function Wrapper({ children }: Readonly<{ children: ReactNode }>) {
    return <Provider store={store}>{children}</Provider>;
  }
  const rendered = renderHook(hook, { wrapper: Wrapper, initialProps });
  return { ...rendered, store };
}
