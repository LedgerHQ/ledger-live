import { addPrefixToken, extractTokenId } from "@ledgerhq/coin-algorand/tokens";
import type { AssetInfo } from "@ledgerhq/coin-module-framework/api/types";
import type {
  BridgeApi,
  OptimisticOperationDescriptor,
} from "@ledgerhq/ledger-wallet-framework/api/types";
import { getCryptoAssetsStore } from "@ledgerhq/ledger-wallet-framework/cryptoAssetsStore";
import { encodeOperationId } from "@ledgerhq/ledger-wallet-framework/operation";
import type { TokenCurrency } from "@domain/entity-currency-token";
import type { Operation } from "@ledgerhq/types-live";
import BigNumber from "bignumber.js";
import groupBy from "lodash/groupBy";
import omit from "lodash/omit";

const OPT_TYPES = new Set(["OPT_IN", "OPT_OUT"]);
const INCOMING_TYPES = new Set(["IN", "REWARD"]);
const FEE_INCLUSIVE_TYPES = new Set(["OUT", ...OPT_TYPES]);

export function getTokenFromAsset(asset: AssetInfo): Promise<TokenCurrency | undefined> {
  const assetReference = "assetReference" in asset ? asset.assetReference : undefined;
  if (asset.type === "native" || !assetReference) return Promise.resolve(undefined);

  return getCryptoAssetsStore().findTokenById(addPrefixToken(assetReference));
}

export function getAssetFromToken(token: TokenCurrency, owner: string): AssetInfo {
  return {
    type: "asa",
    assetOwner: owner,
    assetReference: extractTokenId(token.id),
  };
}

export function computeIntentType(transaction: Record<string, unknown>): string {
  const { mode } = transaction;

  switch (mode) {
    case "send":
    case undefined:
      return "send";
    case "optIn":
      return "optIn";
    default:
      throw new Error(`Unsupported Algorand transaction mode: ${String(mode)}`);
  }
}

export function describeOptimisticOperation(
  mode: string,
): OptimisticOperationDescriptor | undefined {
  return mode === "optIn" ? { type: "OPT_IN" } : undefined;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function getOperationExtra(operation: Operation): Record<string, unknown> {
  return isRecord(operation.extra) ? operation.extra : {};
}

function isNativeOperation(operation: Operation): boolean {
  return !getOperationExtra(operation).assetReference;
}

function isFeePaidBy(address: string, operation: Operation): boolean {
  return getOperationExtra(operation).feePayer === address;
}

// coin-algorand gives an opt-in or opt-out an asset operation and a FEES operation. Like legacy,
// the account shows one native operation worth the fee, sent to the receiver and close-to address.
function mergeOptFees(address: string, operations: Operation[]): Operation[] {
  const optOperations = operations.filter(op => OPT_TYPES.has(op.type));
  const optHashes = new Set(optOperations.map(op => op.hash));

  return operations.flatMap(operation => {
    if (!optHashes.has(operation.hash)) return [operation];
    if (operation.type === "FEES") return [];
    if (!OPT_TYPES.has(operation.type)) return [operation];

    const extra = getOperationExtra(operation);
    const value = isFeePaidBy(address, operation) ? operation.fee : new BigNumber(0);

    const nativeExtra = {
      ...omit(extra, ["assetReference", "assetOwner"]),
      assetId: extra.assetReference,
    };

    return [{ ...operation, value, extra: nativeExtra }];
  });
}

function isEmptyPayment(address: string, operation: Operation): boolean {
  const isNativeOut = operation.type === "OUT" && isNativeOperation(operation);
  const isFree = operation.value.isZero() && !isFeePaidBy(address, operation);

  return isNativeOut && isFree;
}

// The framework ids an operation by hash and type, so it would keep one leg of a transaction (a
// close-to, several inner payments) and drop the others: legs that share an id are summed instead.
function mergeRepeatedNativeOperations(address: string, operations: Operation[]): Operation[] {
  const nativeById = groupBy(operations.filter(isNativeOperation), op => op.id);

  return operations.flatMap(operation => {
    if (!isNativeOperation(operation)) return [operation];

    const [first, ...legs] = nativeById[operation.id];
    if (operation !== first) return [];

    return [legs.reduce((merged, leg) => addLeg(address, merged, leg), operation)];
  });
}

function addLeg(address: string, merged: Operation, leg: Operation): Operation {
  const hasFeeInValue = FEE_INCLUSIVE_TYPES.has(leg.type) && isFeePaidBy(address, leg);
  const legValue = hasFeeInValue ? leg.value.minus(leg.fee) : leg.value;

  return {
    ...merged,
    value: merged.value.plus(legValue),
    senders: [...new Set([...merged.senders, ...leg.senders])],
    recipients: [...new Set([...merged.recipients, ...leg.recipients])],
  };
}

// coin-algorand gives the fee payer no FEES operation when the transaction has a native operation:
// an app call that pays the account back would only show what the account received.
function addIncomingFees(address: string, operations: Operation[]): Operation[] {
  const nativeByHash = groupBy(operations.filter(isNativeOperation), op => op.hash);

  return operations.flatMap(operation => {
    const nativeOperations = nativeByHash[operation.hash] ?? [];
    if (operation !== nativeOperations[0] || operation.fee.isZero()) return [operation];

    const isIncomingOnly = nativeOperations.every(op => INCOMING_TYPES.has(op.type));
    const isPaidByAccount = nativeOperations.every(op => isFeePaidBy(address, op));
    if (!isIncomingOnly || !isPaidByAccount) return [operation];

    const fees: Operation = {
      ...operation,
      id: encodeOperationId(operation.accountId, operation.hash, "FEES"),
      type: "FEES",
      value: operation.fee,
      senders: [address],
      recipients: [],
    };

    return [fees, operation];
  });
}

export function adaptOperations(address: string, operations: Operation[]): Operation[] {
  const withOptFees = mergeOptFees(address, operations);
  const filtered = withOptFees.filter(op => !isEmptyPayment(address, op));
  const merged = mergeRepeatedNativeOperations(address, filtered);

  return addIncomingFees(address, merged);
}

export default {
  getTokenFromAsset,
  getAssetFromToken,
  computeIntentType,
  describeOptimisticOperation,
  adaptOperations,
  excludesFeesPaidByOthers: true,
  balanceListsEveryToken: true,
  // The balance lists every opted-in ASA, at 0 too: a missing ASA was opted out
  dropsMissingTokens: true,
} satisfies BridgeApi;
