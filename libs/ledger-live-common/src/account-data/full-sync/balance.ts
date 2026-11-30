import BigNumber from "bignumber.js";
import type { Account, AccountBalance } from "@ledgerhq/types-live";
import {
  AccountAssetBalanceSchema,
  type AccountAssetBalance,
} from "@domain/entity-account-balance";

export const toAmount = (value: BigNumber) => BigNumber.max(0, value).toFixed(0);

const hasExplicitPools = (rows?: AccountBalance[]): rows is AccountBalance[] =>
  rows !== undefined &&
  rows.length > 0 &&
  (rows.length > 1 || rows.some(row => row.pool !== undefined || row.private !== undefined));

const toPools = (rows?: AccountBalance[]) => {
  if (!hasExplicitPools(rows)) return undefined;
  return rows.map(({ value, locked, pool, private: isPrivate }) => ({
    value: toAmount(value),
    ...(locked !== undefined ? { locked: toAmount(locked) } : {}),
    ...(pool !== undefined ? { pool } : {}),
    ...(isPrivate !== undefined ? { private: isPrivate } : {}),
  }));
};

const toRow = (
  assetId: string,
  {
    balance,
    spendableBalance,
    balances,
  }: Pick<Account, "balance" | "spendableBalance" | "balances">,
): AccountAssetBalance => {
  const pools = toPools(balances);
  return AccountAssetBalanceSchema.parse({
    assetId,
    balance: toAmount(balance),
    spendableBalance: toAmount(spendableBalance),
    ...(pools ? { pools } : {}),
  });
};

/** The `balance` kind of a synced account: its native coin first, then each of its token accounts. */
export function toAccountBalances(account: Account): AccountAssetBalance[] {
  return [
    toRow(account.currency.id, account),
    ...(account.subAccounts ?? []).map(token => toRow(token.token.id, token)),
  ];
}
