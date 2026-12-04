import React from "react";
import { Text } from "react-native";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import {
  LegacyAccountEntrySchema,
  accountsSlice,
  legacyAccountsSynced,
} from "@domain/entity-account";
import { mockAccountEntry } from "@domain/entity-account/schema.mock";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { CoinUIAccountProps } from "@features/platform-coin-ui";
import { render, screen } from "@tests/test-renderer";
import type { State } from "~/reducers/types";
import AccountDetailBalanceSummary from "./AccountDetailBalanceSummary";

const entry = LegacyAccountEntrySchema.parse(mockAccountEntry());
const account = {
  ...genAccount("tron", { currency: getCryptoCurrencyById("tron") }),
  id: entry.legacyId,
};

const Slot = ({ accountUUID, discreetMode }: CoinUIAccountProps & { discreetMode: boolean }) => (
  <Text>{`${accountUUID} discreet=${discreetMode}`}</Text>
);

const renderSummary = (discreetMode: boolean) => {
  return render(<AccountDetailBalanceSummary account={account} />, {
    coinUILoaders: { tron: () => Promise.resolve({ accountDetail: { BalanceSummary: Slot } }) },
    overrideInitialState: (state: State): State => ({
      ...state,
      accountEntries: accountsSlice.reducer(undefined, legacyAccountsSynced([entry])),
      settings: { ...state.settings, discreetMode },
    }),
  });
};

describe("Tron AccountDetailBalanceSummary", () => {
  it("renders the coin UI balance summary of the account", async () => {
    renderSummary(false);

    expect(await screen.findByText(`${entry.accountUUID} discreet=false`)).toBeVisible();
  });

  it("hands the discreet mode setting to the coin UI balance summary", async () => {
    renderSummary(true);

    expect(await screen.findByText(`${entry.accountUUID} discreet=true`)).toBeVisible();
  });
});
