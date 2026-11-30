import { AccountDataNotServedError } from "@domain/api-account-data";
import {
  AccountAssetBalanceSchema,
  type AccountAssetBalance,
} from "@domain/entity-account-balance";
import type { Balance } from "@ledgerhq/coin-module-framework/api/types";
import type { CoinModuleBalanceApi } from "../host";

const clampNonNegative = (value: bigint) => (value > 0n ? value : 0n).toString();

const toPoolRows = (entries: readonly Balance[], totalValue: bigint) => {
  const hasPools = entries.some(
    entry => entry.stake === undefined && (entry.pool !== undefined || entry.private !== undefined),
  );
  if (!hasPools) return undefined;

  let stakedValue = 0n;
  let stakedLocked = 0n;
  const liquid: Balance[] = [];
  for (const entry of entries) {
    if (entry.stake !== undefined) {
      stakedValue += entry.value;
      stakedLocked += entry.locked ?? 0n;
    } else {
      liquid.push(entry);
    }
  }

  const publicIndex = liquid.findIndex(entry => !entry.private);
  const rows = liquid.map((entry, index) => {
    const foldStake = index === publicIndex && stakedValue > 0n;
    const value = entry.value + (foldStake ? stakedValue : 0n);
    const locked = (entry.locked ?? 0n) + (foldStake ? stakedLocked : 0n);
    return {
      value: clampNonNegative(value),
      ...(locked > 0n ? { locked: clampNonNegative(locked) } : {}),
      ...(entry.pool !== undefined ? { pool: entry.pool } : {}),
      ...(entry.private !== undefined ? { private: entry.private } : {}),
    };
  });

  const poolSum = rows.reduce((sum, r) => sum + BigInt(r.value), 0n);
  return poolSum === totalValue ? rows : undefined;
};

const row = (
  assetId: string,
  value: bigint,
  locked = 0n,
  pools?: ReturnType<typeof toPoolRows>,
): AccountAssetBalance =>
  AccountAssetBalanceSchema.parse({
    assetId,
    balance: clampNonNegative(value),
    spendableBalance: (value > locked ? value - locked : 0n).toString(),
    ...(pools ? { pools } : {}),
  });

const isNative = ({ asset }: Balance) => asset.type === "native";

function nativeBalance(natives: Balance[], partitioned: boolean) {
  const entries = partitioned ? natives : natives.slice(0, 1);
  const value = entries.reduce((sum, { value: v }) => sum + v, 0n);
  const locked = entries.reduce((sum, { locked: l = 0n }) => sum + l, 0n);
  return {
    value,
    locked,
    pools: toPoolRows(entries, value),
  };
}

/** The `balance` kind of an address: its native coin first, then each token the host lists and does not blacklist. */
export async function toAccountBalances(
  currencyId: string,
  balances: Balance[],
  { getTokenId, partitionsNativeBalance = false }: CoinModuleBalanceApi,
  blacklistedTokenIds: ReadonlySet<string>,
): Promise<AccountAssetBalance[]> {
  if (!getTokenId && !balances.every(isNative)) {
    throw new AccountDataNotServedError(`No token resolver for the ${currencyId} coin module`);
  }
  const native = nativeBalance(balances.filter(isNative), partitionsNativeBalance);
  const tokens = await Promise.all(
    balances
      .filter(balance => !isNative(balance))
      .map(async balance => ({ id: await getTokenId?.(balance.asset), balance })),
  );

  const groupedTokens = new Map<string, Balance[]>();
  for (const { id, balance } of tokens) {
    if (id === undefined || blacklistedTokenIds.has(id)) continue;
    const list = groupedTokens.get(id) ?? [];
    list.push(balance);
    groupedTokens.set(id, list);
  }

  return [
    row(currencyId, native.value, native.locked, native.pools),
    ...[...groupedTokens.entries()].map(([id, entries]) => {
      const value = entries.reduce((sum, { value: v }) => sum + v, 0n);
      const locked = entries.reduce((sum, { locked: l = 0n }) => sum + l, 0n);
      return row(id, value, locked, toPoolRows(entries, value));
    }),
  ];
}
