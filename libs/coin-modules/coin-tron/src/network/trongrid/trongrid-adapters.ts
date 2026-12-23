import { AssetInfo, Operation } from "@ledgerhq/coin-module-framework/api/types";
import { fromBigNumberToBigInt } from "@ledgerhq/coin-module-framework/utils";
import type { TrongridTxInfo } from "../../types";
import { Block } from "../types";

function operationIdOf({ txID, internalIndex, idSuffix }: TrongridTxInfo): string {
  if (internalIndex !== undefined) return `${txID}-internal-${internalIndex}`;
  if (idSuffix) return `${txID}-${idSuffix}`;
  return txID;
}

export function fromTrongridTxInfoToOperation(
  trongridTxInfo: TrongridTxInfo,
  block: Block,
  userAddress: string,
): Operation {
  const type = inferOperationType(trongridTxInfo, userAddress);
  const value = fromBigNumberToBigInt(trongridTxInfo.value, BigInt(0));
  const asset = inferAssetInfo(trongridTxInfo, userAddress);

  const operation: Operation = {
    id: operationIdOf(trongridTxInfo),
    tx: {
      hash: trongridTxInfo.txID,
      block: {
        height: block.height,
        hash: block.hash,
        time: block.time || new Date(0),
      },
      fees: fromBigNumberToBigInt(trongridTxInfo.fee, BigInt(0)),
      feesAsset: { type: "native" },
      feesPayer: trongridTxInfo.feesPayer ?? trongridTxInfo.from,
      date: trongridTxInfo.date,
      failed: trongridTxInfo.hasFailed,
    },
    type,
    value,
    senders: trongridTxInfo.senders ?? [trongridTxInfo.from],
    recipients: trongridTxInfo.recipients ?? (trongridTxInfo.to ? [trongridTxInfo.to] : []),
    asset,
  };

  // The generic coin framework reads `ledgerOpType` from `details` to type the token
  // sub-account operation; the amount already comes from `value`.
  if (asset.type !== "native") {
    operation.details = { ledgerOpType: type };
  }

  // TRX moved by a contract during the transaction, like coin-evm's internal operations: it shares
  // the transaction's hash, but its fee is already paid by the transaction itself. Consumers attach
  // `internal` operations to the native account and add them to its balance whatever their asset,
  // so a TRC10 one is left a plain token operation of its sub-account.
  if (trongridTxInfo.internalIndex !== undefined && asset.type === "native") {
    operation.details = { ...operation.details, internal: true };
  }

  // `familyExtra` is the framework's family-agnostic passthrough onto `Operation.extra`: the staking
  // amounts and votes the Tron operation-details screens render (frozenAmount, unfreezeAmount, votes,
  // unDelegatedAmount, receiverAddress). Without it synced staking history shows 0.
  if (trongridTxInfo.extra) {
    operation.details = { ...operation.details, familyExtra: trongridTxInfo.extra };
  }

  // `memo` is a framework-reserved `details` key: the generic layer copies it onto `Operation.extra.memo`,
  // so the sender's note round-trips into synced history.
  if (trongridTxInfo.memo) {
    operation.details = { ...operation.details, memo: trongridTxInfo.memo };
  }

  return operation;
}

/**
 * The contract type is what distinguishes a staking operation from a transfer; the sender/recipient
 * heuristic alone types every one of them as a plain send, which would cost synced history its
 * Freeze / Unfreeze / Vote / Reward labels.
 */
export function inferOperationType(trongridTxInfo: TrongridTxInfo, userAddress: string): string {
  switch (trongridTxInfo.type) {
    case "VoteWitnessContract":
      return "VOTE";
    case "WithdrawBalanceContract":
      return "REWARD";
    case "FreezeBalanceContract":
    case "FreezeBalanceV2Contract":
      return "FREEZE";
    case "UnfreezeBalanceV2Contract":
      return "UNFREEZE";
    case "UnfreezeBalanceContract":
      return "LEGACY_UNFREEZE";
    case "WithdrawExpireUnfreezeContract":
      return "WITHDRAW_EXPIRE_UNFREEZE";
    case "UnDelegateResourceContract":
      return "UNDELEGATE_RESOURCE";
    case "ContractApproval":
      return "APPROVE";
    case "ExchangeTransactionContract":
      return "OUT";
    default:
      return inferTransferDirection(trongridTxInfo, userAddress);
  }
}

function inferTransferDirection(trongridTxInfo: TrongridTxInfo, userAddress: string): string {
  switch (true) {
    // Sending to yourself is legal on Tron and is typed `OUT` — the account is the sender, and
    // `UNKNOWN` would render the row without a direction.
    case trongridTxInfo.from === userAddress && trongridTxInfo.to !== undefined:
      return "OUT";
    case trongridTxInfo.to === userAddress && trongridTxInfo.from !== userAddress:
      return "IN";
    default:
      return "UNKNOWN";
  }
}

/**
 * A token operation is only usable downstream if the token itself can be named: consumers resolve
 * an asset from `type` + `assetReference`, and a `trc10`/`trc20` asset with no reference is a
 * fatal input for some of them. Callers must drop (or degrade) such an operation rather than emit
 * a half-populated asset — `inferAssetInfo` assumes this has been checked.
 */
export function hasUnresolvedTokenReference(trongridTxInfo: TrongridTxInfo): boolean {
  switch (trongridTxInfo.tokenType) {
    case "trc10":
      return !trongridTxInfo.tokenId;
    case "trc20":
      return !trongridTxInfo.tokenAddress;
    default:
      return false;
  }
}

export function inferAssetInfo(trongridTxInfo: TrongridTxInfo, userAddress?: string): AssetInfo {
  // `assetOwner` identifies the account holding the token sub-account. It is supplementary
  // context, never a stand-in for `assetReference` (which names the token itself): it is only
  // meaningful when listing operations for a specific address (account sync), and the
  // block-level operations path leaves it undefined.
  const owner = userAddress ? { assetOwner: userAddress } : {};
  switch (true) {
    case trongridTxInfo.tokenType === "trc10":
      return {
        type: "trc10",
        // if tokenType is trc10, tokenId is always defined
        assetReference: trongridTxInfo.tokenId as string,
        ...owner,
      };
    case trongridTxInfo.tokenType === "trc20":
      return {
        type: "trc20",
        // if tokenType is trc20, contractAddress is always defined
        assetReference: trongridTxInfo.tokenAddress as string,
        ...owner,
      };
    default:
      return { type: "native" };
  }
}
