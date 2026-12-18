import React, { type ReactNode } from "react";
import { renderHook } from "@testing-library/react";
import { Provider } from "react-redux";
import { I18nTestProvider } from "@shared/i18n/testing";
import { CHOSEN_AVATAR_URL } from "../../../__tests__/avatarState";
import { usePaySuccessViewModel } from "../usePaySuccessViewModel";
import type { PaySuccessProps } from "../PaySuccess.types";
import { PAY_SUCCESS_RESOURCES, makeAvatarStore } from "./shared";

const props: PaySuccessProps = {
  recipientLabel: "Ada",
  amountFormatted: "100 USDC",
  fromAccountName: "Ethereum 1",
  onViewTransaction: jest.fn(),
  onClose: jest.fn(),
};

function renderViewModel(store: ReturnType<typeof makeAvatarStore>) {
  return renderHook(() => usePaySuccessViewModel(props), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <Provider store={store}>
        <I18nTestProvider resources={PAY_SUCCESS_RESOURCES}>{children}</I18nTestProvider>
      </Provider>
    ),
  }).result.current;
}

describe("usePaySuccessViewModel", () => {
  it("returns the chosen avatar url when the avatar flag is on", () => {
    const viewModel = renderViewModel(makeAvatarStore({ isEnabled: true }));

    expect(viewModel.meAvatarUrl).toBe(CHOSEN_AVATAR_URL);
  });

  it("returns the default avatar url when the avatar flag is off", () => {
    const viewModel = renderViewModel(makeAvatarStore({ isEnabled: false }));

    expect(viewModel.meAvatarUrl).not.toBe(CHOSEN_AVATAR_URL);
  });

  it("builds the summary rows from the summary props", () => {
    const viewModel = renderViewModel(makeAvatarStore());

    expect(viewModel.rows.map(row => row.id)).toEqual(["amount", "from"]);
  });
});
