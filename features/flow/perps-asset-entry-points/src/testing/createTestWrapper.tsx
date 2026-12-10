import React, { type ReactNode } from "react";
import { configureStore } from "@reduxjs/toolkit";
import { Provider } from "react-redux";
import {
  FEATURE_FLAGS_DEFAULTS,
  FEATURE_FLAGS_INITIAL_STATE,
  featureFlagsReducer,
  type PartialFeatures,
} from "@shared/feature-flags";
import { I18nTestProvider } from "@shared/i18n/testing";

export const PERPS_ENABLED_FLAGS: PartialFeatures = {
  entryPointsServices: { enabled: true, params: { services: ["perps", "borrow"] } },
  ptxPerpsLiveApp: { enabled: true, params: { manifest_id: "perps-live-app" } },
  ptxPerpsLiveAppMobile: { enabled: true, params: { manifest_id: "perps-live-app" } },
};

export function createTestWrapper(flags: PartialFeatures) {
  const store = configureStore({
    reducer: { featureFlags: featureFlagsReducer },
    preloadedState: {
      featureFlags: {
        ...FEATURE_FLAGS_INITIAL_STATE,
        resolved: {
          ...FEATURE_FLAGS_DEFAULTS,
          ...flags,
        },
      },
    },
  });

  return function TestWrapper({ children }: Readonly<{ children: ReactNode }>) {
    return (
      <Provider store={store}>
        <I18nTestProvider>{children}</I18nTestProvider>
      </Provider>
    );
  };
}
