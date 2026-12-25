import React from "react";
import { TrackScreen } from "@shared/analytics-react";
import { render, screen } from "@tests/test-renderer";
import AddAccountWarning from ".";
import {
  type AddAccountFlowKind,
  LEGACY_ADD_ACCOUNT_FLOW,
  NEW_ADD_ACCOUNT_FLOW,
} from "~/analytics/addAccountFlow";

let mockAddAccountFlow: AddAccountFlowKind = LEGACY_ADD_ACCOUNT_FLOW;
let mockEmptyAccount: { id: string } | undefined = { id: "account-1" };
let mockCannotAddMessage: string | undefined;
let mockCannotAddReason: string | undefined;

jest.mock("./useAddAccountWarningViewModel", () => ({
  __esModule: true,
  default: () => ({
    space: Array.from({ length: 16 }, (_, index) => index * 4),
    statusColor: "#000000",
    emptyAccount: mockEmptyAccount,
    cannotAddMessage: mockCannotAddMessage,
    cannotAddReason: mockCannotAddReason,
    emptyAccountName: "Bitcoin 1",
    currency: jest.requireActual("@domain/entity-currency-crypto").getCryptoCurrencyById("bitcoin"),
    goToAccounts: () => () => undefined,
    handleOnCloseWarningScreen: jest.fn(),
    addAccountFlow: mockAddAccountFlow,
  }),
}));
jest.mock("../../components/AddFundsButton", () => ({
  __esModule: true,
  default: () =>
    jest.requireActual("react").createElement("AddFundsButton", { testID: "add-funds" }),
}));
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
  it.each([
    ["legacy", LEGACY_ADD_ACCOUNT_FLOW],
    ["new", NEW_ADD_ACCOUNT_FLOW],
  ] as const)("tracks the cannot add page as the %s flow", (_, addAccountFlow) => {
    mockAddAccountFlow = addAccountFlow;

    render(<AddAccountWarning {...({} as React.ComponentProps<typeof AddAccountWarning>)} />);

    expect(jest.mocked(TrackScreen).mock.lastCall?.[0]).toMatchObject({
      category: "Cant add a new account",
      addAccountFlow,
    });
  });

  it("offers to fund the account the wallet already holds empty", () => {
    mockEmptyAccount = { id: "account-1" };

    render(<AddAccountWarning {...({} as React.ComponentProps<typeof AddAccountWarning>)} />);

    expect(screen.getByTestId("add-funds")).toBeVisible();
  });

  it("says why no account could be added, without an account to fund", () => {
    mockEmptyAccount = undefined;
    mockCannotAddMessage = "The scan could not finish";

    render(<AddAccountWarning {...({} as React.ComponentProps<typeof AddAccountWarning>)} />);

    expect(screen.getByText("We couldn’t add a new Bitcoin account")).toBeVisible();
    expect(screen.getByText("The scan could not finish")).toBeVisible();
    expect(screen.queryByTestId("add-funds")).toBeNull();
  });

  it.each([
    ["tracks why a scan found nothing to add", "NO_ASSOCIATED_ACCOUNTS", 1],
    ["sends no page event for a failed scan", undefined, 0],
  ])("%s", (_, reason, events) => {
    mockEmptyAccount = undefined;
    mockCannotAddReason = reason;
    jest.mocked(TrackScreen).mockClear();

    render(<AddAccountWarning {...({} as React.ComponentProps<typeof AddAccountWarning>)} />);

    expect(TrackScreen).toHaveBeenCalledTimes(events);
    if (reason) {
      expect(jest.mocked(TrackScreen).mock.lastCall?.[0]).toMatchObject({ reason });
    }
  });
});
