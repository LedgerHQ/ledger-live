import React, { type ReactElement } from "react";
import { render } from "@testing-library/react-native";
import { Provider } from "react-redux";
import { createAvatarTestStore } from "@features/platform-avatar/testing";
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

export function makePaySuccessStore({ isAvatarEnabled = true } = {}) {
  return createAvatarTestStore({ isEnabled: isAvatarEnabled });
}

export function renderPaySuccess(ui: ReactElement, store = makePaySuccessStore()) {
  return render(
    <Provider store={store}>
      <I18nTestProvider resources={PAY_SUCCESS_RESOURCES}>{ui}</I18nTestProvider>
    </Provider>,
  );
}
