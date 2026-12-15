import React from "react";
import { render, screen } from "@tests/test-renderer";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { createFixtureAccount } from "@ledgerhq/live-common/mock/fixtures/cryptoCurrencies";
import { TokenCurrencyIdSchema, type TokenCurrency } from "@domain/entity-currency-token";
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
const account = createFixtureAccount("01", algorandCurrency);

const asaToken: TokenCurrency = {
  type: "TokenCurrency",
  id: TokenCurrencyIdSchema.parse("algorand/asa/31566704"),
  name: "USDC",
  ticker: "USDC",
  units: [{ name: "USDC", code: "USDC", magnitude: 6 }],
  contractAddress: "2UEQTE5QDNXPI7M3TU44G6SYKLFWLPQO7EBZM7K7MHMQQMFI4QJPLHQFHM",
  parentCurrencyId: algorandCurrency.id,
  tokenType: "asa",
};

const mockNavigate = jest.fn();
const mockNavigation = { navigate: mockNavigate } as unknown as Props["navigation"];
const mockRoute = {
  key: "test",
  name: ScreenName.AlgorandOptInSelectToken,
  params: { accountId: account.id },
} as unknown as Props["route"];

describe("Algorand OptInFlow - select token", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(useTokensData).mockReturnValue({
      data: { tokens: [asaToken], pagination: { nextCursor: "" } },
      loadNext: jest.fn(),
    } as unknown as ReturnType<typeof useTokensData>);
  });

  it("sends an opt-in for the chosen ASA, owned by and sent to the account itself", async () => {
    const { user } = render(<SelectToken navigation={mockNavigation} route={mockRoute} />, {
      overrideInitialState: (state: State): State => ({
        ...state,
        accounts: { ...state.accounts, active: [account] },
      }),
    });

    await user.press(screen.getByText("USDC"));

    expect(mockNavigate).toHaveBeenCalledTimes(1);
    expect(mockNavigate).toHaveBeenCalledWith(ScreenName.AlgorandOptInSelectDevice, {
      accountId: account.id,
      transaction: expect.objectContaining({
        mode: "optIn",
        assetId: asaToken.id,
        assetReference: "31566704",
        assetOwner: account.freshAddress,
        recipient: account.freshAddress,
      }),
    });
  });
});
