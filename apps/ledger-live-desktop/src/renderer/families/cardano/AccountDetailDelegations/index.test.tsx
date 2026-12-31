import React from "react";
import BigNumber from "bignumber.js";
import { render, screen, withFlagOverrides } from "tests/testSetup";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { CardanoAccount } from "@ledgerhq/live-common/families/cardano/types";
import type { TokenAccount } from "@ledgerhq/types-live";
import AccountDetailDelegations from ".";

const cardanoAccount = (delegation?: Record<string, unknown>): CardanoAccount =>
  ({
    ...genAccount("cardano-delegations", {
      currency: getCryptoCurrencyById("cardano"),
      operationsSize: 0,
    }),
    cardanoResources: {
      delegation: delegation && { rewards: new BigNumber(0), ...delegation },
    },
  }) as unknown as CardanoAccount;

const renderDelegations = (account: CardanoAccount | TokenAccount, enabled = true) =>
  render(<AccountDetailDelegations account={account} />, {
    initialState: withFlagOverrides({ cardanoVoteDelegation: { enabled } }),
  });

describe("Cardano AccountDetailDelegations", () => {
  it("should show the vote delegation after the pool delegation when the flag is on", () => {
    renderDelegations(cardanoAccount({ dRepHex: "2" }));

    const pool = screen.getByTestId("account-detail-cardano-delegations");
    const vote = screen.getByTestId("account-detail-cardano-vote-delegation");
    expect(pool).toBeVisible();
    expect(vote).toBeVisible();
    expect(pool.compareDocumentPosition(vote) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByText("Always Abstain")).toBeVisible();
  });

  it("should show the vote delegation empty state with its action when there is none", () => {
    renderDelegations(cardanoAccount(undefined));

    expect(screen.getByTestId("account-detail-cardano-vote-delegation-empty")).toBeVisible();
    expect(screen.getByRole("button", { name: "Start vote delegation" })).toBeVisible();
    expect(screen.getByRole("button", { name: "How vote delegation works" })).toBeVisible();
  });

  it("should hide the vote delegation when the flag is off", () => {
    renderDelegations(cardanoAccount({ dRepHex: "2" }), false);

    expect(screen.getByTestId("account-detail-cardano-delegations")).toBeVisible();
    expect(screen.queryByTestId("account-detail-cardano-vote-delegation")).toBeNull();
  });

  it("should render nothing for a token account", () => {
    const { container } = renderDelegations({ type: "TokenAccount" } as TokenAccount);

    expect(container).toBeEmptyDOMElement();
  });
});
