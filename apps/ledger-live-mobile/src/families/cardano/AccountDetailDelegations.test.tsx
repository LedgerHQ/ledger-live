import React from "react";
import { render, screen, withFlagOverrides } from "@tests/test-renderer";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { CardanoAccount } from "@ledgerhq/live-common/families/cardano/types";
import type { AccountLike } from "@ledgerhq/types-live";
import AccountDetailDelegations from "./AccountDetailDelegations";

// The drawer suspends on its first render, which unmounts the synchronous test renderer.
jest.mock("./Delegations/DRepDelegationSelfTransactionInfoDrawer", () => () => null);

const cardanoAccount = (delegation?: Record<string, unknown>): CardanoAccount =>
  ({
    ...genAccount("cardano-delegations", {
      currency: getCryptoCurrencyById("cardano"),
      operationsSize: 0,
    }),
    cardanoResources: { delegation },
  }) as unknown as CardanoAccount;

const renderDelegations = (account: AccountLike, enabled = true) =>
  render(<AccountDetailDelegations account={account} />, {
    overrideInitialState: withFlagOverrides({ cardanoVoteDelegation: { enabled } }),
  });

describe("Cardano AccountDetailDelegations", () => {
  it("should show the pool and vote delegations when the flag is on", () => {
    renderDelegations(cardanoAccount({ dRepHex: "3" }));

    expect(screen.getByTestId("account-detail-cardano-delegations")).toBeVisible();
    expect(screen.getByTestId("account-detail-cardano-vote-delegation")).toBeVisible();
    expect(screen.getByText("Always No Confidence")).toBeVisible();
  });

  it("should show the vote delegation empty state with its start action when there is none", () => {
    renderDelegations(cardanoAccount(undefined));

    expect(screen.getByTestId("account-detail-cardano-vote-delegation-empty")).toBeVisible();
    expect(screen.getByText("Start vote delegation")).toBeVisible();
    expect(screen.getByText("How vote delegation works")).toBeVisible();
  });

  it("should explain the current target in full when its row is pressed", async () => {
    const { user } = renderDelegations(cardanoAccount({ dRepHex: "2" }));

    await user.press(screen.getByTestId("delegation-row-abstain"));

    expect(screen.getByText(/counted as abstaining on every governance action/)).toBeVisible();
  });

  it("should hide the vote delegation when the flag is off", () => {
    renderDelegations(cardanoAccount({ dRepHex: "3" }), false);

    expect(screen.getByTestId("account-detail-cardano-delegations")).toBeVisible();
    expect(screen.queryByTestId("account-detail-cardano-vote-delegation")).toBeNull();
  });

  it("should render nothing for a token account", () => {
    renderDelegations({ type: "TokenAccount" } as AccountLike);

    expect(screen.queryByTestId("account-detail-cardano-delegations")).toBeNull();
    expect(screen.queryByTestId("account-detail-cardano-vote-delegation")).toBeNull();
  });
});
