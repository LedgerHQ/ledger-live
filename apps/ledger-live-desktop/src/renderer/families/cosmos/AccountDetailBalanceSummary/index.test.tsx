import React from "react";
import BigNumber from "bignumber.js";
import { render, screen, within } from "tests/testSetup";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { CosmosAccount } from "@ledgerhq/live-common/families/cosmos/types";
import type { TokenAccount } from "@ledgerhq/types-live";
import AccountDetailBalanceSummary from ".";

const mockGetUsdcRewards = jest.fn();
jest.mock("@ledgerhq/live-common/families/cosmos/network", () => ({
  CosmosAPI: jest.fn(() => ({ getUsdcRewards: mockGetUsdcRewards })),
}));

const ATOM = (value: number) => new BigNumber(value).times(1e6);

const accountWith = (unbonding = 0, currencyId = "cosmos") =>
  ({
    type: "Account",
    id: "cosmos-account",
    currency: getCryptoCurrencyById(currencyId),
    freshAddress: "address",
    spendableBalance: ATOM(5),
    stakingResources: { delegatedBalance: ATOM(2), unbondingBalance: ATOM(unbonding) },
  }) as unknown as CosmosAccount;

const card = (id: string) =>
  within(screen.getByTestId(`account-detail-cosmos-balance-summary-${id}`));

describe("Cosmos AccountDetailBalanceSummary", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetUsdcRewards.mockResolvedValue(ATOM(3));
  });

  it("shows the available and delegated balances", () => {
    render(<AccountDetailBalanceSummary account={accountWith()} />);

    expect(card("available").getByText("5 ATOM")).toBeInTheDocument();
    expect(card("delegated").getByText("2 ATOM")).toBeInTheDocument();
    expect(screen.queryByTestId("account-detail-cosmos-balance-summary-undelegating")).toBeNull();
    expect(mockGetUsdcRewards).not.toHaveBeenCalled();
  });

  it("shows the balance being undelegated", () => {
    render(<AccountDetailBalanceSummary account={accountWith(1)} />);

    expect(card("undelegating").getByText("1 ATOM")).toBeInTheDocument();
  });

  it("shows the claimable USDC rewards of a dYdX account", async () => {
    render(<AccountDetailBalanceSummary account={accountWith(0, "dydx")} />);

    expect(await screen.findByText("3 USDC")).toBeInTheDocument();
  });

  it("renders nothing for a token account", () => {
    const { container } = render(
      <AccountDetailBalanceSummary account={{ type: "TokenAccount" } as TokenAccount} />,
    );

    expect(container).toBeEmptyDOMElement();
  });
});
