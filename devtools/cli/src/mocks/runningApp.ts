import { once } from "node:events";
import type { AddressInfo } from "node:net";
import { combineReducers, configureStore, createListenerMiddleware } from "@reduxjs/toolkit";
import {
  createCopyStoreProtocol,
  replaceStoreAction,
  withCopyStoreHydration,
} from "@devtools/protocols/copyStore";
import { createRelayHub } from "@devtools/relay";
import { createTransport, identityUrl } from "@devtools/transport";
import { settingsLanguageSlice } from "@features/platform-settings-language";
import { settingsThemeSlice } from "@features/platform-settings-theme";
import { createFeatureFlagsMiddleware, featureFlagsReducer } from "@shared/feature-flags";
import { connectToApp } from "../connection/appConnection.ts";
import { pickOnlyApp, waitForApps, type WaitMode } from "../connection/apps.ts";

const CONNECTED_APP: WaitMode = { timeoutMs: 5_000, appsAreReconnecting: false };
const silentLogger = {
  log: () => {},
  warn: () => {},
  trace: () => {},
  write: () => {},
  close: () => {},
};

function startHost(hubUrl: string) {
  const listener = createListenerMiddleware();
  const store = configureStore({
    reducer: withCopyStoreHydration(
      combineReducers({
        featureFlags: featureFlagsReducer,
        settingsTheme: settingsThemeSlice.reducer,
        settingsLanguage: settingsLanguageSlice.reducer,
      }),
    ),
    middleware: getDefault =>
      getDefault()
        .prepend(listener.middleware)
        .concat(
          createFeatureFlagsMiddleware({
            resolutionConfig: { platform: "desktop", appVersion: "2.0.0" },
          }),
        ),
  });
  const transport = createTransport(
    {
      url: identityUrl(hubUrl, { role: "host", id: "lld", platform: "desktop", version: "2.0.0" }),
      origin: "lld",
      reconnection: { enabled: false },
    },
    createCopyStoreProtocol({
      role: "host",
      dispatch: action => store.dispatch(action as Parameters<typeof store.dispatch>[0]),
      setStoreState: snapshot => store.dispatch(replaceStoreAction(snapshot)),
      getSnapshot: store.getState,
      listener,
    }),
  );
  transport.connect();
  return { store, stop: () => transport.disconnect() };
}

/** A desktop app connected to its own relay, and the connection of the CLI to it. */
export async function startRunningApp() {
  const hub = createRelayHub({
    port: 0,
    host: "127.0.0.1",
    logger: silentLogger,
    getLanIp: () => null,
  });
  await once(hub.ws, "listening");
  const hubUrl = `ws://127.0.0.1:${(hub.ws.address() as AddressInfo).port}`;
  const host = startHost(hubUrl);
  const app = await connectToApp(
    hubUrl,
    pickOnlyApp(await waitForApps(hubUrl, "lld", CONNECTED_APP)),
  );

  return {
    app,
    hubUrl,
    store: host.store,
    async stop() {
      app.close();
      host.stop();
      await hub.close();
    },
  };
}

export type RunningApp = Awaited<ReturnType<typeof startRunningApp>>;
