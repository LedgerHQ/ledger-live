import { addPrefixToken, extractTokenId } from "@ledgerhq/coin-algorand/tokens";
import type { AssetInfo } from "@ledgerhq/coin-module-framework/api/types";
import type {
  BridgeApi,
  OptimisticOperationDescriptor,
} from "@ledgerhq/ledger-wallet-framework/api/types";
import { getCryptoAssetsStore } from "@ledgerhq/ledger-wallet-framework/cryptoAssetsStore";
import { encodeOperationId } from "@ledgerhq/ledger-wallet-framework/operation";
import type { TokenCurrency } from "@domain/entity-currency-token";
import type { Account, Operation } from "@ledgerhq/types-live";
import groupBy from "lodash/groupBy";
import omit from "lodash/omit";

const OPT_TYPES = new Set(["OPT_IN", "OPT_OUT"]);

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

// The pending row keeps its 0 value: pending rows lock `fee + value`, so a row worth the fee would
// lock the fee twice until the next sync.
export function describeOptimisticOperation(
  mode: string,
  _account: Account,
  transaction: Record<string, unknown>,
): OptimisticOperationDescriptor | undefined {
  if (mode !== "optIn") return undefined;

  return { type: "OPT_IN", extra: { assetId: transaction.assetReference } };
}

function getOperationExtra(operation: Operation): Record<string, unknown> {
  const { extra } = operation;
  return extra && typeof extra === "object" ? { ...extra } : {};
}

function getAssetReference(operation: Operation): string | undefined {
  const { assetReference } = getOperationExtra(operation);
  return typeof assetReference === "string" && assetReference ? assetReference : undefined;
}

// coin-algorand charges the fee of a transaction with no other native row to its REWARD, whose value
// is the rewards alone: the framework would show only that REWARD row.
function isFeeOnlyOnReward(address: string, transactionOperations: Operation[]): boolean {
  const nativeOperations = transactionOperations.filter(op => !getAssetReference(op));
  const isRewardOnly =
    nativeOperations.length > 0 && nativeOperations.every(op => op.type === "REWARD");
  const isFeePaidByAccount = nativeOperations.every(
    op => getOperationExtra(op).feePayer === address,
  );

  return isRewardOnly && isFeePaidByAccount;
}

function addFeeRow(
  address: string,
  operation: Operation,
  transactionOperations: Operation[],
): Operation[] {
  const opt = transactionOperations.find(op => OPT_TYPES.has(op.type));
  if (opt) {
    if (operation !== opt) return [operation];
    const extra = omit(getOperationExtra(opt), ["assetReference", "assetOwner"]);

    return [
      {
        ...opt,
        value: opt.fee,
        extra: { ...extra, assetId: getAssetReference(opt) },
      },
    ];
  }

  const reward = transactionOperations.find(op => op.type === "REWARD");
  if (operation !== reward || reward.fee.isZero()) return [operation];
  const fees: Operation = {
    ...reward,
    id: encodeOperationId(reward.accountId, reward.hash, "FEES"),
    type: "FEES",
    value: reward.fee,
    senders: [address],
    recipients: [],
  };

  return [fees, reward];
}

// coin-algorand gives an opt-in a FEES row beside its OPT row: the legacy bridge shows one OPT row.
// Inner transactions share their root's hash, so a native row of several assets gets no Asset ID.
export function adaptOperations(address: string, operations: Operation[]): Operation[] {
  const assetIdsByHash = new Map<string, Set<string>>();
  const optHashes = new Set<string>();
  for (const operation of operations) {
    const { hash, type } = operation;
    const assetReference = getAssetReference(operation);
    const assetIds = assetIdsByHash.get(hash) ?? new Set<string>();
    if (assetReference) assetIdsByHash.set(hash, assetIds.add(assetReference));
    if (OPT_TYPES.has(type)) optHashes.add(hash);
  }
  const operationsByHash = groupBy(operations, op => op.hash);

  return operations
    .filter(operation => operation.type !== "FEES" || !optHashes.has(operation.hash))
    .flatMap(operation => {
      const transactionOperations = operationsByHash[operation.hash];
      if (!isFeeOnlyOnReward(address, transactionOperations)) return [operation];
      return addFeeRow(address, operation, transactionOperations);
    })
    .map(operation => {
      const [assetIdOfHash, ...otherAssetIds] = assetIdsByHash.get(operation.hash) ?? [];
      const assetIdOfNativeRow = otherAssetIds.length === 0 ? assetIdOfHash : undefined;
      const assetId = getAssetReference(operation) ?? assetIdOfNativeRow;
      if (!assetId) return operation;

      return { ...operation, extra: { ...getOperationExtra(operation), assetId } };
    });
}

export default {
  getTokenFromAsset,
  getAssetFromToken,
  computeIntentType,
  describeOptimisticOperation,
  adaptOperations,
  dropsMissingTokens: true,
  tokenOptParentRow: true,
} satisfies BridgeApi;
