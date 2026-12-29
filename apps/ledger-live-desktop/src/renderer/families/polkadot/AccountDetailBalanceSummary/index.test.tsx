import React from "react";
import { render, screen, within } from "tests/testSetup";
import AccountDetailBalanceSummary from ".";
import { DOT, polkadotAccount } from "../AccountDetailDelegations/polkadotAccount.fixture";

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

    expect(card("available").getByText("50 DOT")).toBeInTheDocument();
    expect(card("bonded").getByText("30 DOT")).toBeInTheDocument();
    expect(card("unbonding").getByText("6 DOT")).toBeInTheDocument();
    expect(card("unbonded").getByText("4 DOT")).toBeInTheDocument();
  });
});
