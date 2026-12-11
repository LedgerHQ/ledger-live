import React from "react";
import { TrackScreen } from "@shared/analytics-react";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { render } from "@tests/test-renderer";
import AddAccountSuccess from ".";
import {
  type AddAccountFlowKind,
  LEGACY_ADD_ACCOUNT_FLOW,
  NEW_ADD_ACCOUNT_FLOW,
} from "~/analytics/addAccountFlow";

let mockAddAccountFlow: AddAccountFlowKind = LEGACY_ADD_ACCOUNT_FLOW;

jest.mock("./useAddAccountSuccessViewModel", () => ({
  __esModule: true,
  default: () => ({
    space: Array.from({ length: 16 }, (_, index) => index * 4),
    currency: jest.requireActual("@domain/entity-currency-crypto").getCryptoCurrencyById("bitcoin"),
    accountsToAdd: [],
    statusColor: "#000000",
    goToAccounts: () => () => undefined,
    keyExtractor: (item: { id: string }) => item.id,
    onCloseNavigation: jest.fn(),
    addAccountFlow: mockAddAccountFlow,
  }),
}));
jest.mock("../../components/AddFundsButton", () => ({ __esModule: true, default: () => null }));
jest.mock("LLM/components/CloseWithConfirmation", () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock("../../components/VerticalGradientBackground", () => ({
  __esModule: true,
  default: () => null,
}));

describe("AddAccountSuccess", () => {
  it.each([
    ["legacy", LEGACY_ADD_ACCOUNT_FLOW],
    ["new", NEW_ADD_ACCOUNT_FLOW],
  ] as const)("tracks the success page as the %s flow", (_, addAccountFlow) => {
    mockAddAccountFlow = addAccountFlow;

    render(<AddAccountSuccess {...({} as React.ComponentProps<typeof AddAccountSuccess>)} />);

    expect(jest.mocked(TrackScreen).mock.lastCall?.[0]).toMatchObject({
      category: "AddAccounts",
      name: "Success",
      currency: getCryptoCurrencyById("bitcoin").name,
      addAccountFlow,
    });
  });
});
