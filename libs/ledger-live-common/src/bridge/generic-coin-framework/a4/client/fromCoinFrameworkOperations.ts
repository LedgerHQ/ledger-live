import {
  encodeSubOperationId,
  OPERATION_TYPE_IN_FAMILY,
  OPERATION_TYPE_OUT_FAMILY,
  OPERATION_TYPE_STAKE_FAMILY,
} from "@ledgerhq/ledger-wallet-framework/operation";
import type { Operation } from "@ledgerhq/types-live";
import type { Operation as CoreOperation } from "@ledgerhq/coin-module-framework/api/types";
import {
  adaptCoreOperationToLiveOperation,
  type FeesPayerRule,
  isIncomingCoreOp,
  isNftCoreOp,
} from "../../utils";
import type { AccountRawAssignHooks } from "../../types";
import { isSignedInteger } from "./coinFrameworkOperations";
import type { A4CoinFrameworkOperation, A4OperationView } from "./types";
import { normalizeAccountKey } from "./utils";

const FEE_CARRYING_NATIVE_TYPES: ReadonlySet<string> = new Set([
  "OUT",
  "FEES",
  "DELEGATE",
  "UNDELEGATE",
  "REDELEGATE",
  "CONTRACT_CALL",
  "UPDATE_ACCOUNT",
]);

function lazySet(build: () => readonly string[]): () => ReadonlySet<string> {
  let set: ReadonlySet<string> | undefined;
  return () => (set ??= new Set(build()));
}

const feeCarryingTypesOfSucceededTx = lazySet(() => [
  ...FEE_CARRYING_NATIVE_TYPES,
  ...OPERATION_TYPE_STAKE_FAMILY,
]);

const feeCarryingTypesOfFailedTx = lazySet(() => [
  ...OPERATION_TYPE_OUT_FAMILY,
  ...OPERATION_TYPE_STAKE_FAMILY,
]);

const incomingFamilyTypes = lazySet(() => OPERATION_TYPE_IN_FAMILY);

const FEE_ROW_TYPES: ReadonlySet<string> = new Set(["OUT", "FEES"]);

function carriesFees(operation: CoreOperation): boolean {
  const feesAssetType = operation.tx.feesAsset?.type ?? "native";
  return (
    operation.asset.type === "native" &&
    feesAssetType === "native" &&
    (operation.tx.failed ? feeCarryingTypesOfFailedTx() : feeCarryingTypesOfSucceededTx()).has(
      operation.type,
    )
  );
}

function isFailedIncomingFamilyOp(operation: CoreOperation): boolean {
  return operation.tx.failed === true && incomingFamilyTypes().has(operation.type);
}

function asFeesOnly(entry: { item: A4CoinFrameworkOperation; op: CoreOperation }): {
  item: A4CoinFrameworkOperation;
  op: CoreOperation;
} {
  return { item: entry.item, op: { ...entry.op, type: "FEES", value: 0n, recipients: [] } };
}

function givesTransactionFees(item: A4CoinFrameworkOperation, a4Op: A4OperationView): boolean {
  if (item.fees === undefined) return true;
  return isSignedInteger(a4Op.fees) && BigInt(item.fees) === BigInt(a4Op.fees);
}

function idGroup(operation: CoreOperation): string {
  if (operation.asset.type !== "native") {
    const { asset } = operation;
    const assetReference = "assetReference" in asset ? asset.assetReference : undefined;
    const assetOwner = "assetOwner" in asset ? asset.assetOwner : undefined;
    return `token:${assetReference ?? ""}:${assetOwner ?? ""}`.toLowerCase();
  }
  return operation.details?.internal === true ? "internal" : "native";
}

function payerKey(operation: CoreOperation): string {
  return normalizeAccountKey(operation.tx.feesPayer ?? "");
}

function reviveDetails(
  details: Record<string, unknown> | undefined,
): Record<string, unknown> | undefined {
  const stake = details?.stake;
  if (!details || typeof stake !== "object" || stake === null || !("amount" in stake)) {
    return details;
  }
  const { amount } = stake;
  if (typeof amount === "string" && /^\d+$/.test(amount)) {
    return { ...details, stake: { ...stake, amount: BigInt(amount) } };
  }
  if (typeof amount === "number" && Number.isSafeInteger(amount) && amount >= 0) {
    return { ...details, stake: { ...stake, amount: BigInt(amount) } };
  }
  return details;
}

const NFT_ASSET_TYPES: ReadonlySet<string> = new Set(["erc721", "erc1155"]);

function isNftAsset(operation: CoreOperation): boolean {
  return NFT_ASSET_TYPES.has(operation.asset.type);
}

function withTokenLedgerOpType(
  op: A4CoinFrameworkOperation,
  details: Record<string, unknown> | undefined,
): Record<string, unknown> | undefined {
  if (op.asset.type === "native" || typeof details?.ledgerOpType === "string") return details;
  return { ...details, ledgerOpType: op.type };
}

function toCoreOperation(a4Op: A4OperationView, op: A4CoinFrameworkOperation): CoreOperation {
  const time = a4Op.block?.time ? new Date(a4Op.block.time) : new Date(0);
  return {
    id: a4Op.tx.hash,
    type: op.type,
    value: BigInt(op.value),
    asset: op.asset,
    senders: op.senders,
    recipients: op.recipients,
    details: withTokenLedgerOpType(op, reviveDetails(op.details)),
    tx: {
      hash: a4Op.tx.hash,
      block: { height: a4Op.block?.height ?? 0, hash: a4Op.block?.hash ?? "", time },
      fees: BigInt(op.fees ?? a4Op.fees),
      feesAsset: op.feesAsset,
      feesPayer: op.feesPayer ?? a4Op.feePayer,
      date: time,
      failed: op.failed ?? a4Op.failed,
    },
  };
}

function debitFeesOnce(
  entries: { item: A4CoinFrameworkOperation; op: CoreOperation }[],
  a4Op: A4OperationView,
): CoreOperation[] {
  const payersCharged = new Set<string>();
  return entries.flatMap(({ item, op }) => {
    if (!givesTransactionFees(item, a4Op) || !carriesFees(op)) return [op];
    const payer = payerKey(op);
    if (!payersCharged.has(payer)) {
      payersCharged.add(payer);
      return [op];
    }
    op.tx.fees = 0n;
    return (op.value === 0n || op.tx.failed) && FEE_ROW_TYPES.has(op.type) ? [] : [op];
  });
}

/** `operations` must come from `findCoinFrameworkOperations`, which validates `value` and `fees`. */
export function fromCoinFrameworkOperations(
  accountId: string,
  a4Op: A4OperationView,
  operations: A4CoinFrameworkOperation[],
  reviveFamilyExtra?: AccountRawAssignHooks["fromOperationExtraRaw"],
  feesPayerRule?: FeesPayerRule,
): Operation[] {
  const countByKey = new Map<string, number>();
  const retained = operations
    .map(item => ({ item, op: toCoreOperation(a4Op, item) }))
    .filter(
      ({ op }) => !isNftCoreOp(op) && !isNftAsset(op) && (!isIncomingCoreOp(op) || !op.tx.failed),
    )
    .map(entry => (isFailedIncomingFamilyOp(entry.op) ? asFeesOnly(entry) : entry));
  return debitFeesOnce(retained, a4Op).map(op => {
    const liveOperation = adaptCoreOperationToLiveOperation(
      accountId,
      op,
      reviveFamilyExtra,
      feesPayerRule,
    );
    const tokenLedgerOpType =
      typeof op.details?.ledgerOpType === "string" ? op.details.ledgerOpType : undefined;
    const idType =
      op.asset.type === "native" ? liveOperation.type : (tokenLedgerOpType ?? liveOperation.type);
    const countKey = `${idType}:${idGroup(op)}`;
    const count = countByKey.get(countKey) ?? 0;
    countByKey.set(countKey, count + 1);
    return count === 0
      ? liveOperation
      : {
          ...liveOperation,
          id: encodeSubOperationId(accountId, liveOperation.hash, liveOperation.type, count),
        };
  });
}
