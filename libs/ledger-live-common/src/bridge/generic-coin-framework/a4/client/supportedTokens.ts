import type { AssetInfo } from "@ledgerhq/coin-module-framework/api/types";
import type { Operation } from "@ledgerhq/types-live";
import { logA4 } from "../log";
import { type FeesPayerRule, isFeePaidByAccount } from "../../utils";
import { isSignedInteger } from "./coinFrameworkOperations";
import type { A4CoinFrameworkOperation, A4OperationView } from "./types";
import { normalizeAccountKey } from "./utils";

function isWrappedAsset(segments: string[]): boolean {
  return segments[0] === "token" && segments.length > 2;
}

function standardOf(assetPath: string): string | undefined {
  const segments = assetPath.split(".");
  return isWrappedAsset(segments) ? segments[1] : segments[0];
}

const loggedIgnoredStandards = new Set<string>();

function logIgnoredStandard(chain: string, standard: string | undefined): void {
  const key = `${chain}:${standard}`;
  if (loggedIgnoredStandards.has(key)) {
    return;
  }
  loggedIgnoredStandards.add(key);
  logA4({
    level: "warn",
    message: `A4 asset of the token standard ${standard} is not supported on this chain, ignoring it`,
    decision: "asset_standard_unsupported",
    chain,
  });
}

export function parseA4Asset(
  assetPath: string,
  owner: string,
  supportedTokens: readonly string[],
): AssetInfo | undefined {
  if (assetPath === "native") {
    return { type: "native" };
  }

  const segments = assetPath.split(".");
  const standard = standardOf(assetPath);
  const isUnreferencedStandard =
    segments.length === 2 && segments[0] === "token" && supportedTokens.includes(segments[1]);
  if (isUnreferencedStandard) {
    throw new Error(`A4 asset not supported: ${assetPath}`);
  }
  if (standard === undefined || !supportedTokens.includes(standard)) {
    return undefined;
  }

  const expectedSegments = isWrappedAsset(segments) ? 3 : 2;
  if (segments.length !== expectedSegments || segments.includes("")) {
    throw new Error(`A4 asset not supported: ${assetPath}`);
  }
  return { type: standard, assetReference: segments[expectedSegments - 1], assetOwner: owner };
}

export function isSupportedAsset(
  assetPath: string,
  owner: string,
  supportedTokens: readonly string[],
  chain: string | undefined,
): boolean {
  const supported = parseA4Asset(assetPath, owner, supportedTokens) !== undefined;
  if (!supported && chain !== undefined) {
    logIgnoredStandard(chain, standardOf(assetPath));
  }
  return supported;
}

function isSupportedType(type: string, supportedTokens: readonly string[]): boolean {
  return type === "native" || supportedTokens.includes(type);
}

const FEES_ONLY_DETAIL_KEYS: ReadonlySet<string> = new Set([
  "familyExtra",
  "parentSenders",
  "parentRecipients",
]);

function asNativeFeesOnly(item: A4CoinFrameworkOperation): A4CoinFrameworkOperation {
  const details = Object.fromEntries(
    Object.entries(item.details ?? {}).filter(([key]) => FEES_ONLY_DETAIL_KEYS.has(key)),
  );
  return {
    ...item,
    type: "FEES",
    asset: { type: "native" },
    value: "0",
    recipients: [],
    details: { ...details, ledgerOpType: "FEES" },
  };
}

function hasNonZeroFee(item: A4CoinFrameworkOperation, a4Op: A4OperationView): boolean {
  const fees = item.fees ?? a4Op.fees;
  return isSignedInteger(fees) && BigInt(fees) !== 0n;
}

/**
 * Drops the items of an unsupported token standard. The transfer of such a token still costs the
 * account its fee, so the item stays as a native fees-only one when the account paid it. These
 * stay after the kept items, so a kept item carries the fee of the transaction first.
 */
export function keepSupportedItems(
  items: A4CoinFrameworkOperation[],
  a4Op: A4OperationView,
  address: string,
  chain: string,
  supportedTokens: readonly string[],
  feesPayerRule: FeesPayerRule | undefined,
): A4CoinFrameworkOperation[] {
  const kept: A4CoinFrameworkOperation[] = [];
  const feesOnly: A4CoinFrameworkOperation[] = [];
  for (const item of items) {
    if (isSupportedType(item.asset.type, supportedTokens)) {
      kept.push(item);
      continue;
    }
    logIgnoredStandard(chain, item.asset.type);
    const payer = item.feesPayer ?? a4Op.feePayer;
    const accountKey = normalizeAccountKey(address);
    const paidByAccount =
      payer === undefined
        ? isFeePaidByAccount(undefined, feesPayerRule) &&
          item.senders.some(sender => normalizeAccountKey(sender) === accountKey)
        : normalizeAccountKey(payer) === accountKey;
    const feesAssetSupported = isSupportedType(item.feesAsset?.type ?? "native", supportedTokens);
    if (paidByAccount && feesAssetSupported && hasNonZeroFee(item, a4Op)) {
      feesOnly.push(asNativeFeesOnly(item));
    }
  }
  return [...kept, ...feesOnly];
}

/**
 * A fee paid in an unsupported token is not charged by a FEES operation of that token. The
 * operation keeps `feeAsset`, which marks its native part as holding no fee.
 */
export function withSupportedFeeAsset(
  operation: Operation,
  chain: string,
  supportedTokens: readonly string[],
): Operation {
  const extra: Record<string, unknown> = Object.fromEntries(Object.entries(operation.extra ?? {}));
  const feeAsset = extra.feeAsset;
  const feeAssetType =
    typeof feeAsset === "object" && feeAsset !== null && "type" in feeAsset
      ? feeAsset.type
      : undefined;
  if (typeof feeAssetType !== "string" || supportedTokens.includes(feeAssetType)) {
    return operation;
  }
  logIgnoredStandard(chain, feeAssetType);
  delete extra.feeAmount;
  return { ...operation, extra };
}
