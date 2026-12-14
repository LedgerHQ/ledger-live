import React from "react";
import { TrackScreen } from "@shared/analytics-react";
import { render } from "@tests/test-renderer";
import AddAccountWarning from ".";
import { LEGACY_ADD_ACCOUNT_FLOW } from "~/analytics/addAccountFlow";

jest.mock("./useAddAccountWarningViewModel", () => ({
  __esModule: true,
  default: () => ({
    space: Array.from({ length: 16 }, (_, index) => index * 4),
    statusColor: "#000000",
    emptyAccount: { id: "account-1" },
    emptyAccountName: "Bitcoin 1",
    currency: jest.requireActual("@domain/entity-currency-crypto").getCryptoCurrencyById("bitcoin"),
    goToAccounts: () => () => undefined,
    handleOnCloseWarningScreen: jest.fn(),
  }),
}));
jest.mock("../../components/AddFundsButton", () => ({ __esModule: true, default: () => null }));
jest.mock("../../components/AccountsListView/components/AnimatedAccountItem", () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock("LLM/components/CloseWithConfirmation", () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock("../../components/VerticalGradientBackground", () => ({
  __esModule: true,
  default: () => null,
}));

describe("AddAccountWarning", () => {
  it("tracks the cannot add page as the legacy flow", () => {
    render(<AddAccountWarning {...({} as React.ComponentProps<typeof AddAccountWarning>)} />);

    expect(jest.mocked(TrackScreen).mock.calls[0]?.[0]).toMatchObject({
      category: "Cant add a new account",
      addAccountFlow: LEGACY_ADD_ACCOUNT_FLOW,
    });
  });
});
