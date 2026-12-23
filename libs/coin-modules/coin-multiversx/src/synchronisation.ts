import { encodeAccountId } from "@ledgerhq/ledger-wallet-framework/account/index";
import type { GetAccountShape } from "@ledgerhq/ledger-wallet-framework/bridge/jsHelpers";
import { makeSync, mergeOps } from "@ledgerhq/ledger-wallet-framework/bridge/jsHelpers";
import { inferSubOperations } from "@ledgerhq/ledger-wallet-framework/serialization/index";
import { TokenAccount } from "@ledgerhq/types-live";
import { getAccount, getAccountDelegations, getEGLDOperations, hasESDTTokens } from "./network";
import MultiversXBuildESDTTokenAccounts from "./buildSubAccounts";
import { SYNC_HASH } from "./constants";
import { computeDelegationBalance } from "./logic";
import { reconciliateSubAccounts } from "./reconciliation";
import { MultiversXAccount } from "./types";

export const getAccountShape: GetAccountShape<MultiversXAccount> = async (info, syncConfig) => {
  const { address, initialAccount, currency, derivationMode } = info;
  const accountId = encodeAccountId({
    type: "js",
    version: "2",
    currencyId: currency.id,
    xpubOrAddress: address,
    derivationMode,
  });
  const syncedByGenericBridge = !!initialAccount?.syncHash && initialAccount.syncHash !== SYNC_HASH;
  const oldOperations = syncedByGenericBridge ? [] : initialAccount?.operations || [];
  // Needed for incremental synchronisation
  const startAt = oldOperations.length ? Math.floor(oldOperations[0].date.valueOf() / 1000) : 0;

  const account = await getAccount(address);

  const delegations = await getAccountDelegations(address);

  let subAccounts: TokenAccount[] = [];
  const hasTokens = await hasESDTTokens(address);
  if (hasTokens) {
    const tokenAccounts = await MultiversXBuildESDTTokenAccounts({
      currency,
      accountId: accountId,
      accountAddress: address,
      existingAccount: initialAccount,
      syncConfig,
    });

    if (tokenAccounts) {
      subAccounts = reconciliateSubAccounts(tokenAccounts, initialAccount);
    }
  }

  const delegationBalance = computeDelegationBalance(delegations);

  // Merge new operations with the previously synced ones
  const newOperations = await getEGLDOperations(accountId, address, startAt, subAccounts);
  const operations = mergeOps(oldOperations, newOperations);

  return {
    id: accountId,
    balance: account.balance.plus(delegationBalance),
    spendableBalance: account.balance,
    operationsCount: operations.length,
    blockHeight: account.blockHeight,
    multiversxResources: {
      nonce: account.nonce,
      delegations,
      isGuarded: account.isGuarded,
    },
    subAccounts,
    syncHash: SYNC_HASH,
    operations: operations.map(op => {
      const subOperations = inferSubOperations(op.hash, subAccounts);

      return {
        ...op,
        subOperations,
      };
    }),
  };
};

// getAccountShape already merges with the stored operations. A second merge would keep the stored
// parent operations, and their stale subOperations, whenever the parent itself did not change.
export const sync = makeSync({ getAccountShape, shouldMergeOps: false });
