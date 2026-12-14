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

const ENGLISH_RESOURCES = {
  en: {
    translation: {
      portfolio: {
        borrowEntry: {
          title: "Crypto Loan",
          cardTitle: "Crypto Loan",
          cardDescription: "Borrow at competitive rates",
          cta: "Explore",
        },
      },
      borrowAssetCta: {
        collateralTitle: "Borrow stablecoins",
        loanTitle: "Borrow {{ticker}}",
      },
    },
  },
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
        <I18nTestProvider resources={ENGLISH_RESOURCES}>{children}</I18nTestProvider>
      </Provider>
    );
  };
}
