import React from "react";
import { render, screen } from "@tests/test-renderer";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import {
  createFixtureAccount,
  createFixtureTokenAccount,
} from "@ledgerhq/live-common/mock/fixtures/cryptoCurrencies";
import { ASA_ID, asaToken } from "@ledgerhq/live-common/families/algorand/__mocks__/asa.mock";
import type { AlgorandAccount } from "@ledgerhq/live-common/families/algorand/types";
import { useTokensData } from "@features/platform-currencies";
import { ScreenName } from "~/const";
import type { State } from "~/reducers/types";
import SelectToken from "./01-SelectToken";

jest.mock("@features/platform-currencies");
jest.mock("@ledgerhq/live-common/bridge/useAccountBridge", () => {
  return {
    useAccountBridge: () => {
      return {
        createTransaction: () => ({ family: "algorand", mode: "send", recipient: "" }),
        updateTransaction: (transaction: object, patch: object) => ({ ...transaction, ...patch }),
      };
    },
  };
});
jest.mock("@ledgerhq/live-common/bridge/useBridgeTransaction", () => {
  const { useState } = jest.requireActual("react");

  return {
    __esModule: true,
    default: function useBridgeTransaction(_bridge: unknown, init: () => object) {
      return useState(init)[0];
    },
  };
});

type Props = React.ComponentProps<typeof SelectToken>;

const algorandCurrency = getCryptoCurrencyById("algorand");
const account: AlgorandAccount = createFixtureAccount("01", algorandCurrency);

const mockNavigate = jest.fn();
const mockNavigation = { navigate: mockNavigate } as unknown as Props["navigation"];
const mockRoute = {
  key: "test",
  name: ScreenName.AlgorandOptInSelectToken,
  params: { accountId: account.id },
} as unknown as Props["route"];

function renderScreen(activeAccount: AlgorandAccount) {
  return render(<SelectToken navigation={mockNavigation} route={mockRoute} />, {
    overrideInitialState: (state: State): State => ({
      ...state,
      accounts: { ...state.accounts, active: [activeAccount] },
    }),
  });
}

describe("Algorand OptInFlow - select token", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(useTokensData).mockReturnValue({
      data: { tokens: [asaToken], pagination: { nextCursor: "" } },
      loadNext: jest.fn(),
    } as unknown as ReturnType<typeof useTokensData>);
  });

  it("sends an opt-in for the chosen ASA, owned by and sent to the account itself", async () => {
    const { user } = renderScreen(account);

    await user.press(screen.getByText("USDC"));

    expect(mockNavigate).toHaveBeenCalledTimes(1);
    expect(mockNavigate).toHaveBeenCalledWith(ScreenName.AlgorandOptInSelectDevice, {
      accountId: account.id,
      transaction: expect.objectContaining({
        mode: "optIn",
        assetId: asaToken.id,
        assetReference: ASA_ID,
        assetOwner: account.freshAddress,
        recipient: account.freshAddress,
      }),
    });
  });

  it("warns instead of opting in when the account already holds the ASA", async () => {
    const { user } = renderScreen({
      ...account,
      subAccounts: [createFixtureTokenAccount("01", asaToken)],
    });

    await user.press(screen.getByText("USDC"));
    const warning = await screen.findByText("Asset already added");

    expect(mockNavigate).not.toHaveBeenCalled();
    expect(warning).toBeVisible();
  });
});
