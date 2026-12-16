import { combineReducers, configureStore } from "@reduxjs/toolkit";
import featureFlagsReducer, { createFeatureFlagsMiddleware } from "@shared/feature-flags";
import { withCopyStoreHydration } from "@devtools/protocols/copyStore";
import { sleepingListener } from "./sleepingListener";
import { calService, cvsService, defineApiServices } from "@shared/api-services";
import { getEnv } from "@shared/env";
import keyRingReducer from "@domain/entity-key-ring";

const services = defineApiServices([
  calService(() => ({ calServiceUrl: getEnv("CAL_SERVICE_URL") })),
  cvsService(() => ({ getCountervaluesServiceUrl: () => getEnv("LEDGER_COUNTERVALUES_API") })),
]);

const rootReducer = combineReducers({
  featureFlags: featureFlagsReducer,
  // Also reduces the v1 `TRUSTCHAIN_STORE_*` actions the DevTools relay carries.
  trustchain: keyRingReducer,
  ...services.reducers,
});

/** Builds the web tools store; the client version is a parameter so a test supplies its own. */
export function createWebToolsStore(ledgerClientVersion: string) {
  return configureStore({
    reducer: withCopyStoreHydration(rootReducer),
    middleware: getDefaultMiddleware =>
      getDefaultMiddleware({
        thunk: { extraArgument: services.createExtra({ ledgerClientVersion }) },
      })
        .prepend(sleepingListener.middleware)
        .concat(createFeatureFlagsMiddleware({ resolutionConfig: {} }), ...services.middlewares),
  });
}
