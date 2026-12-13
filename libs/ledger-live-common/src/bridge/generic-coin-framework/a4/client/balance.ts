import type { Balance } from "@ledgerhq/coin-module-framework/api/types";
import { withDcRoamRetry } from "./operations";
import { isSupportedAsset, parseA4Asset } from "./supportedTokens";
import type { A4BalanceView } from "./types";
import type { A4Client } from "./index";

const DIGITS = /^\d+$/;

function toBigInt(value: unknown, assetPath: string): bigint {
  if (typeof value !== "string" || !DIGITS.test(value)) {
    throw new Error(`A4 balance value not readable for ${assetPath}: ${String(value)}`);
  }
  return BigInt(value);
}

function nativeLocked(view: A4BalanceView): bigint | undefined {
  if (!view.locked?.length) {
    return undefined;
  }
  return view.locked.reduce((sum, entry) => {
    if (entry.asset !== "native" || entry.stakeUid !== undefined) {
      throw new Error(`A4 locked entry not supported: ${entry.asset}`);
    }
    return sum + toBigInt(entry.amount, "locked");
  }, 0n);
}

function fromA4BalanceView(
  view: A4BalanceView,
  address: string,
  chain: string,
  supportedTokens: readonly string[],
): Balance[] {
  if (view.stake?.length) {
    throw new Error("A4 balance with stake not supported");
  }
  const { native, ...tokens } = view.assets;
  if (native === undefined) {
    throw new Error("A4 balance has no native entry");
  }

  const locked = nativeLocked(view);
  const nativeBalance: Balance = {
    asset: { type: "native" },
    value: toBigInt(native, "native"),
    ...(locked !== undefined ? { locked } : {}),
  };

  const tokenBalances = Object.entries(tokens).flatMap(([assetPath, value]) => {
    const asset = isSupportedAsset(assetPath, address, supportedTokens, chain)
      ? parseA4Asset(assetPath, address, supportedTokens)
      : undefined;
    return asset ? [{ asset, value: toBigInt(value, assetPath) }] : [];
  });

  return [nativeBalance, ...tokenBalances];
}

export interface FetchA4BalancesOptions {
  address: string;
  chain: string;
  maxDcRoamRetries: number;
  supportedTokens: readonly string[];
}

export async function fetchA4Balances(
  client: A4Client,
  a4AccountId: string,
  { address, chain, maxDcRoamRetries, supportedTokens }: FetchA4BalancesOptions,
): Promise<Balance[]> {
  const { data } = await withDcRoamRetry(
    client,
    a4AccountId,
    address,
    chain,
    () => client.getBalance(a4AccountId),
    maxDcRoamRetries,
  );
  return fromA4BalanceView(data, address, chain, supportedTokens);
}
