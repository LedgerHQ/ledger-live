import React from "react";
import { Text } from "react-native";
import { genAccount, genTokenAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import {
  LegacyAccountEntrySchema,
  accountsSlice,
  legacyAccountsSynced,
} from "@domain/entity-account";
import { mockAccountEntry } from "@domain/entity-account/schema.mock";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { mockTokenCurrency } from "@domain/entity-currency-token/schema.mock";
import type { CoinUIAccountProps } from "@features/platform-coin-ui";
import { act, render, screen } from "@tests/test-renderer";
import type { State } from "~/reducers/types";
import AccountDetailDelegations from "./AccountDetailDelegations";

const entry = LegacyAccountEntrySchema.parse(mockAccountEntry());
const account = {
  ...genAccount("tron", { currency: getCryptoCurrencyById("tron") }),
  id: entry.legacyId,
};
const tokenAccount = genTokenAccount(0, account, mockTokenCurrency());

const Slot = ({ accountUUID }: CoinUIAccountProps) => <Text>{`delegations ${accountUUID}`}</Text>;

const renderDelegations = (children: React.ReactElement) => {
  return render(children, {
    coinUILoaders: { tron: () => Promise.resolve({ accountDetail: { Delegations: Slot } }) },
    overrideInitialState: (state: State): State => ({
      ...state,
      accountEntries: accountsSlice.reducer(undefined, legacyAccountsSynced([entry])),
    }),
  });
};

describe("Tron AccountDetailDelegations", () => {
  it("renders the coin UI delegations of a Tron account", async () => {
    renderDelegations(<AccountDetailDelegations account={account} />);

    expect(await screen.findByText(`delegations ${entry.accountUUID}`)).toBeVisible();
  });

  it("renders nothing for a token account", async () => {
    renderDelegations(<AccountDetailDelegations account={tokenAccount} parentAccount={account} />);
    await act(async () => undefined);

    expect(screen.queryByText(/delegations/)).toBeNull();
  });
});
