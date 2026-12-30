import React from "react";
import BigNumber from "bignumber.js";
import { render, screen, within } from "@tests/test-renderer";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { CosmosAccount } from "@ledgerhq/live-common/families/cosmos/types";
import type { AccountLike } from "@ledgerhq/types-live";
import AccountDetailBalanceSummary from "./AccountDetailBalanceSummary";

const mockGetUsdcRewards = jest.fn();
jest.mock("@ledgerhq/live-common/families/cosmos/network", () => ({
  CosmosAPI: jest.fn(() => ({ getUsdcRewards: mockGetUsdcRewards })),
}));

const NBSP = " ";
const SUMMARY = "account-detail-cosmos-balance-summary";

const ATOM = (value: number) => new BigNumber(value).times(1e6);

const accountWith = ({ delegated = 2, unbonding = 0, currencyId = "cosmos" } = {}) =>
  ({
    type: "Account",
    id: "cosmos-account",
    currency: getCryptoCurrencyById(currencyId),
    freshAddress: "address",
    balance: ATOM(8),
    spendableBalance: ATOM(5),
    stakingResources: { delegatedBalance: ATOM(delegated), unbondingBalance: ATOM(unbonding) },
  }) as unknown as CosmosAccount;

const card = (id: string) => within(screen.getByTestId(`${SUMMARY}-${id}`));

describe("Cosmos AccountDetailBalanceSummary", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetUsdcRewards.mockResolvedValue(ATOM(3));
  });

  it("shows the available and delegated balances", () => {
    render(<AccountDetailBalanceSummary account={accountWith()} />);

    expect(card("available").getByText(`5${NBSP}ATOM`)).toBeVisible();
    expect(card("delegated").getByText(`2${NBSP}ATOM`)).toBeVisible();
    expect(screen.queryByTestId(`${SUMMARY}-undelegating`)).toBeNull();
  });

  it("rounds an amount with many decimals so it fits its card", () => {
    const account = accountWith();
    account.spendableBalance = new BigNumber(1_234_567_891);

    render(<AccountDetailBalanceSummary account={account} />);

    expect(card("available").getByText(`1,234.56${NBSP}ATOM`)).toBeVisible();
  });

  it("shows the balance being undelegated", () => {
    render(<AccountDetailBalanceSummary account={accountWith({ unbonding: 1 })} />);

    expect(card("undelegating").getByText(`1${NBSP}ATOM`)).toBeVisible();
  });

  it("shows the claimable USDC rewards of a dYdX account", async () => {
    render(<AccountDetailBalanceSummary account={accountWith({ currencyId: "dydx" })} />);

    expect(await screen.findByText(`3${NBSP}USDC`)).toBeVisible();
  });

  it("renders nothing without anything delegated or undelegating", () => {
    render(<AccountDetailBalanceSummary account={accountWith({ delegated: 0 })} />);

    expect(screen.queryByTestId(SUMMARY)).toBeNull();
  });

  it("renders nothing for an account without staking resources", () => {
    render(<AccountDetailBalanceSummary account={{ type: "Account" } as AccountLike} />);

    expect(screen.queryByTestId(SUMMARY)).toBeNull();
  });
});
