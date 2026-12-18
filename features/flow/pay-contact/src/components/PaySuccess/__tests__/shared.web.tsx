import React, { type ReactElement } from "react";
import { configureStore } from "@reduxjs/toolkit";
import { Provider } from "react-redux";
import { render } from "@testing-library/react";
import { StyleProvider } from "@features/platform-style/web";
import { avatarReducers, makeAvatarPreloadedState } from "../../../__tests__/avatarState";
import { I18nTestProvider, type I18nTestProviderProps } from "@shared/i18n/testing";

export const PAY_SUCCESS_RESOURCES: I18nTestProviderProps["resources"] = {
  en: {
    translation: {
      payTab: {
        contacts: {
          paySuccess: {
            title: "You paid {{recipient}}",
            amount: "Amount",
            estimatedTime: "Est. time",
            from: "From",
            viewTransaction: "View transaction",
            close: "Close",
          },
        },
      },
    },
  },
};

export function makeAvatarStore(avatar: Parameters<typeof makeAvatarPreloadedState>[0] = {}) {
  return configureStore({
    reducer: avatarReducers,
    preloadedState: makeAvatarPreloadedState(avatar),
  });
}

export function renderPaySuccess(ui: ReactElement, store = makeAvatarStore()) {
  return render(
    <Provider store={store}>
      <I18nTestProvider resources={PAY_SUCCESS_RESOURCES}>
        <StyleProvider colorScheme="dark">{ui}</StyleProvider>
      </I18nTestProvider>
    </Provider>,
  );
}
