import React, { type ComponentProps } from "react";
import { render, screen } from "@tests/test-renderer";
import { server, http, HttpResponse } from "@tests/server";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { TokenCurrencyIdSchema, type TokenCurrency } from "@domain/entity-currency-token";
import { useTokensData } from "@features/platform-currencies";
import { getAccountBridge } from "@ledgerhq/live-common/bridge/index";
import {
  createFixtureAccount,
  createFixtureTokenAccount,
} from "@ledgerhq/live-common/mock/fixtures/cryptoCurrencies";
import type { AlgorandAccount } from "@ledgerhq/live-common/families/algorand/types";
import { ScreenName } from "~/const";
import type { State } from "~/reducers/types";
import SelectToken from "../OptInFlow/01-SelectToken";

jest.mock("@features/platform-currencies");

type Props = ComponentProps<typeof SelectToken>;

const algorand = getCryptoCurrencyById("algorand");

const mockNavigate = jest.fn();
const navigation = { navigate: mockNavigate } as unknown as Props["navigation"];

const heldToken = makeToken("31566704", "USDC");
const otherToken = makeToken("312769", "Tether");

const account: AlgorandAccount = {
  ...createFixtureAccount("01", algorand),
  subAccounts: [createFixtureTokenAccount("01", heldToken)],
};

const route = {
  key: "test",
  name: ScreenName.AlgorandOptInSelectToken,
  params: { accountId: account.id },
} as unknown as Props["route"];

function makeToken(assetId: string, name: string): TokenCurrency {
  return {
    name,
    type: "TokenCurrency",
    id: TokenCurrencyIdSchema.parse(`algorand/asa/${assetId}`),
    ticker: name,
    units: [{ name, code: name, magnitude: 6 }],
    contractAddress: assetId,
    parentCurrencyId: algorand.id,
    tokenType: "asa",
  };
}

function renderScreen() {
  return render(<SelectToken navigation={navigation} route={route} />, {
    overrideInitialState: (state: State): State => {
      return { ...state, accounts: { ...state.accounts, active: [account] } };
    },
  });
}

describe("algorand opt-in SelectToken", () => {
  beforeAll(async () => {
    await getAccountBridge(account);
  });

  beforeEach(() => {
    jest.clearAllMocks();

    server.use(
      http.get("*/transactions/params", () => {
        return HttpResponse.json({
          fee: 0,
          "min-fee": 1000,
          "last-round": 1,
          "genesis-id": "mainnet-v1.0",
          "genesis-hash": "wGHE2Pwdvd7S12BL5FaOP20EGYesN73ktiC1qzkkit8=",
        });
      }),
    );

    jest.mocked(useTokensData).mockReturnValue({
      data: { tokens: [heldToken, otherToken], pagination: { nextCursor: "" } },
      loadNext: jest.fn(),
    } as unknown as ReturnType<typeof useTokensData>);
  });

  it("renders for an account without family resources", () => {
    renderScreen();

    expect(screen.getByText("USDC")).toBeVisible();
    expect(screen.getByText("Tether")).toBeVisible();
  });

  it("warns instead of opting in when the token is already held", async () => {
    const { user } = renderScreen();

    await user.press(screen.getByText("USDC"));
    const warning = await screen.findByText("Asset already added");

    expect(mockNavigate).not.toHaveBeenCalled();
    expect(warning).toBeVisible();
  });

  it("opts in to a token that is not held", async () => {
    const { user } = renderScreen();

    await user.press(screen.getByText("Tether"));

    expect(mockNavigate).toHaveBeenCalledTimes(1);

    expect(mockNavigate).toHaveBeenCalledWith(
      ScreenName.AlgorandOptInSelectDevice,
      expect.objectContaining({
        transaction: expect.objectContaining({
          mode: "optIn",
          assetReference: otherToken.contractAddress,
        }),
      }),
    );
  });
});
