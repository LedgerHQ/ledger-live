import type { Account } from "@ledgerhq/types-live";
import { fromLegacyAccount } from "@ledgerhq/live-common/account/accountDescriptor";
import { toAccountStatus } from "@ledgerhq/live-common/account-data/full-sync/accountStatus";
import { toAccountBalances } from "@ledgerhq/live-common/account-data/full-sync/balance";
import { toAccountOperations } from "@ledgerhq/live-common/account-data/full-sync/operations";
import { toAccountReceive } from "@ledgerhq/live-common/account-data/full-sync/receive";
import {
  AccountIdSchema,
  accountsSlice,
  legacyAccountsSynced,
  type AccountUUID,
} from "@domain/entity-account";
import { computeAccountUUID } from "@domain/entity-account/schema.mock";
import {
  AccountDataSourceIdSchema,
  accountDataQueryKey,
  accountDataReceived,
  accountDataSlice,
  type AccountDataKind,
  type AccountDataResult,
} from "@domain/entity-account-data";
import { accountBalancesSlice } from "@domain/entity-account-balance";
import {
  accountOperationsSlice,
  type AccountOperationsQuery,
} from "@domain/entity-account-operation";
import { accountReceivesSlice } from "@domain/entity-account-receive";
import { accountStatusSlice } from "@domain/entity-account-status";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { currencySettingsDefaults } from "~/renderer/reducers/settings";

type Options = Readonly<{ operationsQuery?: AccountOperationsQuery; confirmationsNb?: number }>;

const sourceId = AccountDataSourceIdSchema.parse("full-sync");

const defaultConfirmationsNb = ({ currency }: Account) =>
  currencySettingsDefaults(currency).confirmationsNb?.def ?? 0;

export function accountTarget(account: Account) {
  return {
    accountUUID: computeAccountUUID(fromLegacyAccount(account)),
    currency: getCryptoCurrencyById(account.currency.id),
  };
}

function entriesOf(accounts: readonly Account[]) {
  return accounts.map(account => {
    const descriptor = fromLegacyAccount(account);
    return {
      accountUUID: computeAccountUUID(descriptor),
      descriptor,
      legacyId: AccountIdSchema.parse(account.id),
    };
  });
}

export function accountEntriesState(accounts: readonly Account[]) {
  return {
    accountEntries: accountsSlice.reducer(undefined, legacyAccountsSynced(entriesOf(accounts))),
  };
}

const received = <K extends AccountDataKind>(
  kind: K,
  accountUUID: AccountUUID,
  data: AccountDataResult<K>,
  query?: unknown,
) =>
  accountDataReceived({
    kind,
    accountUUID,
    queryKey: accountDataQueryKey(query),
    requestId: "test",
    data,
    sourceId,
    append: false,
    readAt: Date.now(),
    revision: 1,
  });

export async function accountModelState(accounts: readonly Account[], options: Options = {}) {
  const entries = entriesOf(accounts);
  const state = {
    ...accountEntriesState(accounts),
    accountData: accountDataSlice.reducer(undefined, { type: "init" }),
    accountBalances: accountBalancesSlice.reducer(undefined, { type: "init" }),
    accountOperations: accountOperationsSlice.reducer(undefined, { type: "init" }),
    accountReceives: accountReceivesSlice.reducer(undefined, { type: "init" }),
    accountStatus: accountStatusSlice.reducer(undefined, { type: "init" }),
  };

  for (const [index, account] of accounts.entries()) {
    const { accountUUID } = entries[index]!;
    const balance = received("balance", accountUUID, toAccountBalances(account));
    const operations = received(
      "operations",
      accountUUID,
      toAccountOperations(
        account,
        options.operationsQuery,
        options.confirmationsNb ?? defaultConfirmationsNb(account),
      ),
      options.operationsQuery,
    );
    const addressReceive = received("receive", accountUUID, await toAccountReceive(account));
    const status = received("accountStatus", accountUUID, await toAccountStatus(account));
    for (const action of [balance, operations, addressReceive, status]) {
      state.accountData = accountDataSlice.reducer(state.accountData, action);
    }
    state.accountBalances = accountBalancesSlice.reducer(state.accountBalances, balance);
    state.accountOperations = accountOperationsSlice.reducer(state.accountOperations, operations);
    state.accountReceives = accountReceivesSlice.reducer(state.accountReceives, addressReceive);
    state.accountStatus = accountStatusSlice.reducer(state.accountStatus, status);
  }
  return state;
}
