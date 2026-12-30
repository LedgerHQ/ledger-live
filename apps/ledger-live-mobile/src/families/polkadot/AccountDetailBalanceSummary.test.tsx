import React from "react";
import { render, screen, within } from "@tests/test-renderer";
import AccountDetailBalanceSummary from "./AccountDetailBalanceSummary";
import { DOT, polkadotAccount } from "./polkadotAccount.fixture";

jest.mock("@ledgerhq/live-common/families/polkadot/react", () => ({
  usePolkadotMinimumBondBalance: () => new (jest.requireActual("bignumber.js").default)(0),
}));

const card = (id: string) =>
  within(screen.getByTestId(`account-detail-polkadot-balance-summary-${id}`));

describe("Polkadot AccountDetailBalanceSummary", () => {
  it("splits the bonded balance into bonded, unbonding and unbonded", () => {
    const account = polkadotAccount({
      lockedBalance: DOT(40),
      unlockingBalance: DOT(10),
      unlockedBalance: DOT(4),
    });

    render(<AccountDetailBalanceSummary account={account} />);

    expect(card("available").getByText(/50\sDOT/)).toBeVisible();
    expect(card("bonded").getByText(/30\sDOT/)).toBeVisible();
    expect(card("unbonding").getByText(/6\sDOT/)).toBeVisible();
    expect(card("unbonded").getByText(/4\sDOT/)).toBeVisible();
  });
});
