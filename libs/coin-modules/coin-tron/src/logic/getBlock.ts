import type { Logger } from "@ledgerhq/coin-module-framework/config";
import type {
  AssetInfo,
  Block,
  BlockInfo,
  BlockOperation,
  BlockTransaction,
} from "@ledgerhq/coin-module-framework/api/index";
import BigNumber from "bignumber.js";
import type { TronCoinConfig } from "../config";
import {
  getBlock as networkGetBlock,
  getBlockWithTransactions,
  getTransactionInfoByBlockNum,
} from "../network";
import { encode58Check } from "../network/format";
import { hasUnresolvedTokenReference, inferAssetInfo } from "../network/trongrid/trongrid-adapters";
import type { BlockTransactionAPI, TransactionInfoByBlockNumAPI } from "../network/types";
import {
  abiDecodeTrc20Approve,
  decodeTrc20ApprovalLog,
  abiDecodeTrc20Transfer,
  decodeTrc20TransferLog,
} from "../network/utils";
import type { TrongridTxInfo, TrongridTxType } from "../types";
import { TronMissingBlockReceipts } from "../types/errors";
import { readCallValues } from "../network/callValue";
import { readInternalTransfers } from "./internalTransfers";

type BlockTxInfo = TrongridTxInfo;

export async function getBlockInfo(
  logger: Logger,
  config: TronCoinConfig,
  height: number,
): Promise<BlockInfo> {
  if (!Number.isSafeInteger(height) || height <= 0) {
    throw new Error(`Invalid block height: ${height}`);
  }

  const block = await networkGetBlock(logger, config, height);
  return {
    height: block.height,
    hash: block.hash,
    time: block.time ?? new Date(0),
  };
}

export async function getBlock(
  logger: Logger,
  config: TronCoinConfig,
  height: number,
): Promise<Block> {
  if (!Number.isSafeInteger(height) || height <= 0) {
    throw new Error(`Invalid block height: ${height}`);
  }

  const [data, txInfosOrError] = await Promise.all([
    getBlockWithTransactions(logger, config, height),
    getTransactionInfoByBlockNum(logger, config, height).catch((error: unknown) => ({ error })),
  ]);
  const header = data.block_header.raw_data;
  const blockTimestamp = header.timestamp ?? 0;

  const info: BlockInfo = {
    height: header.number ?? height,
    hash: data.blockID,
    time: blockTimestamp ? new Date(blockTimestamp) : new Date(0),
  };

  if (header.parentHash && info.height > 1) {
    info.parent = { height: info.height - 1, hash: header.parentHash };
  }

  const rawTxs = data.transactions ?? [];
  const txInfoById = readReceipts(logger, height, rawTxs, txInfosOrError);

  const transactions: BlockTransaction[] = rawTxs
    .map(tx => toBlockTransaction(logger, tx, blockTimestamp, info.height, txInfoById))
    .filter((tx): tx is BlockTransaction => tx !== null);

  return { info, transactions };
}

/**
 * Without its receipt, a successful contract call loses the TRC20 transfers, internal transfers and
 * creation endowment only the receipt holds, so its block must be retried rather than served
 * unbalanced. A node that lacks the block's receipts serves an empty or partial list, not an error.
 */
function readReceipts(
  logger: Logger,
  height: number,
  rawTxs: BlockTransactionAPI[],
  txInfosOrError: TransactionInfoByBlockNumAPI[] | { error: unknown },
): Map<string, TransactionInfoByBlockNumAPI> {
  const fetched = Array.isArray(txInfosOrError);
  const fetchError = fetched ? undefined : txInfosOrError.error;
  const txInfoById = buildTxInfoMap(fetched ? txInfosOrError : []);
  const hasCallWithoutReceipt = rawTxs.some(
    tx => isSuccessfulContractCall(tx) && !txInfoById.has(tx.txID),
  );
  if (hasCallWithoutReceipt) {
    throw new TronMissingBlockReceipts(
      `No receipts for the contract calls of block ${height}: retry required`,
      { height, cause: fetchError },
    );
  }
  if (!fetched) {
    logger("tron/getBlock", "Failed to fetch transaction info, falling back to ret fees", {
      height,
      error: fetchError,
    });
  }
  return txInfoById;
}

function isSuccessfulContractCall(tx: BlockTransactionAPI): boolean {
  const type = tx.raw_data.contract[0]?.type;
  const succeeded = (tx.ret?.[0]?.contractRet ?? "SUCCESS") === "SUCCESS";
  return succeeded && (type === "TriggerSmartContract" || type === "CreateSmartContract");
}

function buildTxInfoMap(
  txInfos: TransactionInfoByBlockNumAPI[],
): Map<string, TransactionInfoByBlockNumAPI> {
  return new Map(txInfos.map(tx => [tx.id, tx]));
}

function toBlockTransaction(
  logger: Logger,
  tx: BlockTransactionAPI,
  blockTimestamp: number,
  blockHeight: number,
  txInfoById: Map<string, TransactionInfoByBlockNumAPI>,
): BlockTransaction | null {
  const txDetail = txInfoById.get(tx.txID);
  const txInfo = formatBlockTransaction(logger, tx, blockTimestamp, blockHeight);
  if (!txInfo) return null;

  const fee = txDetail?.fee ?? tx.ret?.[0]?.fee ?? 0;
  const operations = toTransactionOperations(
    txInfo,
    tx.raw_data.contract[0]?.parameter.value.data,
    txDetail,
  );

  // TRX (or TRC10) a contract sends during the call — a DEX payout, an exchange withdrawal, a
  // refund — appears in neither `raw_data` nor the event logs, only in the receipt's internal
  // transactions. A failed transaction reverts all of them, so they are only read for a success.
  const internalOperations = txInfo.hasFailed ? [] : toInternalTransferOperations(logger, txDetail);
  // The value the sender attaches to the call, refunded as well when the transaction fails.
  const callValueOperations = txInfo.hasFailed
    ? []
    : toCallValueOperations(logger, tx, txInfo, txDetail);

  return {
    hash: txInfo.txID,
    failed: txInfo.hasFailed,
    fees: BigInt(fee),
    feesAsset: { type: "native" },
    feesPayer: txInfo.from,
    operations: [...callValueOperations, ...operations, ...internalOperations],
  };
}

function contractAddressOf(
  contract: BlockTransactionAPI["raw_data"]["contract"][number],
  txDetail: TransactionInfoByBlockNumAPI | undefined,
): string | undefined {
  if (contract.type === "CreateSmartContract") return txDetail?.contract_address;
  if (contract.type === "TriggerSmartContract") return contract.parameter.value.contract_address;
  return undefined;
}

/**
 * The debit/credit pair of every value the sender attached to a smart contract call (to the called
 * contract) or creation (to the created contract, which only the receipt names).
 */
function toCallValueOperations(
  logger: Logger,
  tx: BlockTransactionAPI,
  txInfo: BlockTxInfo,
  txDetail: TransactionInfoByBlockNumAPI | undefined,
): BlockOperation[] {
  const contract = tx.raw_data.contract[0];
  if (!contract) return [];
  const contractAddressHex = contractAddressOf(contract, txDetail);
  if (!contractAddressHex) return [];

  const contractAddress = encode58Check(contractAddressHex);
  return readCallValues(logger, tx.txID, contract.type, contract.parameter.value).flatMap(
    ({ amount, tokenId }) => {
      const asset: AssetInfo = tokenId
        ? { type: "trc10", assetReference: tokenId }
        : { type: "native" };
      return [
        {
          type: "transfer" as const,
          address: txInfo.from,
          peer: contractAddress,
          asset,
          amount: -amount,
        },
        { type: "transfer" as const, address: contractAddress, peer: txInfo.from, asset, amount },
      ];
    },
  );
}

/**
 * The debit/credit pair of every value a contract moved during the transaction. No fee is
 * attached: the transaction's fee payer already pays for the whole execution.
 */
function toInternalTransferOperations(
  logger: Logger,
  txDetail: TransactionInfoByBlockNumAPI | undefined,
): BlockOperation[] {
  return readInternalTransfers(logger, txDetail).flatMap(({ from, to, amount, tokenId }) => {
    // A `tokenId` names the TRC10 token moved; without one the value is TRX.
    const asset: AssetInfo = tokenId
      ? { type: "trc10", assetReference: tokenId }
      : { type: "native" };
    return [
      { type: "transfer" as const, address: from, peer: to, asset, amount: -amount },
      { type: "transfer" as const, address: to, peer: from, asset, amount },
    ];
  });
}

function toTransactionOperations(
  txInfo: BlockTxInfo,
  callData: string | undefined,
  txDetail: TransactionInfoByBlockNumAPI | undefined,
): BlockOperation[] {
  switch (txInfo.type) {
    case "CreateSmartContract": {
      // A contract deployment can mint TRC20 from its constructor. Those transfers are nowhere in
      // `raw_data` — `new_contract` holds no address and no call data — so they are read from the
      // receipt's events instead, which is the same evidence `listOperations` resolves them from.
      const mintOperations = toTransferLogOperations(txDetail);
      return mintOperations.length > 0 ? mintOperations : toBlockOperations(txInfo);
    }
    case "TriggerSmartContract":
      return toSmartContractCallOperations(txInfo, callData, txDetail);
    default:
      return toBlockOperations(txInfo);
  }
}

/**
 * A smart contract call moves TRC20 tokens whenever the token contract emits a `Transfer` event,
 * whatever function was called: a direct `transfer`, but also `transferFrom`, swaps, router or
 * contract payouts and airdrops, none of which carry the parties in their call data. So the
 * transfers are read from the receipt's events, like `listOperations` does — and only from there,
 * since a direct `transfer` call emits its own `Transfer` event too.
 *
 * A reverted call emits no event, and without a receipt there is no event to read: both keep the
 * transfer decoded from the call data of a direct `transfer`, so a failed transaction still shows
 * what was attempted.
 *
 * An `approve` call adds an `APPROVE` operation on the token it was sent to, see
 * {@link toApproveOperation}.
 */
function toSmartContractCallOperations(
  txInfo: BlockTxInfo,
  callData: string | undefined,
  txDetail: TransactionInfoByBlockNumAPI | undefined,
): BlockOperation[] {
  const transfers =
    txDetail && !txInfo.hasFailed
      ? toTransferLogOperations(txDetail)
      : toBlockOperations(txInfo).filter(op => op.type === "transfer");
  const approval = toApproveOperation(txInfo, callData, txInfo.hasFailed ? undefined : txDetail);
  const operations = approval ? [...transfers, approval] : transfers;

  return operations.length > 0
    ? operations
    : [{ type: "other", operationType: "NONE", contractType: txInfo.type }];
}

/**
 * The `APPROVE` operation of an `approve(spender, amount)` call: the owner (the transaction's
 * sender and fees payer) lets `spender` move up to `amount` of the token the call was sent to.
 *
 * TRC721 `approve(address,uint256)` has the same selector, so the call data alone cannot tell a
 * TRC20 approval from an NFT one. When the call succeeded and its receipt is known, the operation
 * is only reported if the called contract emitted a TRC20 `Approval` event, as `listOperations`
 * only reports approvals from TRC20 events. A reverted call emits no event, and without a receipt
 * there is no event to read: both fall back to the call data, like the transfers do.
 *
 * @param successfulReceipt the receipt of the call, only when the call succeeded
 */
function toApproveOperation(
  txInfo: BlockTxInfo,
  callData: string | undefined,
  successfulReceipt: TransactionInfoByBlockNumAPI | undefined,
): BlockOperation | null {
  if (!callData || !txInfo.tokenAddress) return null;
  const approve = abiDecodeTrc20Approve(callData);
  if (!approve) return null;
  if (successfulReceipt && !hasTrc20ApprovalFrom(successfulReceipt, txInfo.tokenAddress)) {
    return null;
  }

  return {
    type: "other",
    operationType: "APPROVE",
    contractType: txInfo.type,
    asset: { type: "trc20", assetReference: txInfo.tokenAddress },
    spender: encode58Check(approve.spender),
  };
}

/** Whether the receipt holds a TRC20 `Approval` event emitted by the given token contract. */
function hasTrc20ApprovalFrom(
  receipt: TransactionInfoByBlockNumAPI,
  tokenAddress: string,
): boolean {
  return (receipt.log ?? []).some(log => {
    const approval = decodeTrc20ApprovalLog(log);
    return !!approval && encode58Check(approval.contractAddress) === tokenAddress;
  });
}

function formatBlockTransaction(
  logger: Logger,
  tx: BlockTransactionAPI,
  blockTimestamp: number,
  blockHeight: number,
): BlockTxInfo | null {
  try {
    const contract = tx.raw_data.contract[0];
    if (!contract) return null;

    const type = contract.type as TrongridTxType;
    const params = contract.parameter.value;
    const ownerAddress = params.owner_address;
    if (!ownerAddress) return null;

    const from = encode58Check(ownerAddress);
    const contractRet = tx.ret?.[0]?.contractRet ?? "SUCCESS";
    const hasFailed = contractRet !== "SUCCESS";

    const isTrc20 = type === "TriggerSmartContract" && params.contract_address;
    const isTrc10 = type === "TransferAssetContract";
    const tokenType = isTrc10 ? "trc10" : isTrc20 ? "trc20" : undefined;

    let to: string | undefined;
    let value: BigNumber;

    if (isTrc20 && params.data) {
      const decoded = abiDecodeTrc20Transfer(params.data);
      if (decoded) {
        to = encode58Check(decoded.to);
        value = decoded.amount;
      } else {
        value = new BigNumber(0);
      }
    } else {
      to = params.to_address ? encode58Check(params.to_address) : undefined;
      value = params.amount ? new BigNumber(params.amount) : new BigNumber(0);
    }

    const tokenAddress =
      isTrc20 && params.contract_address ? encode58Check(params.contract_address) : undefined;

    const tokenId = isTrc10 ? decodeHexAssetName(params.asset_name) : tokenAddress;

    return {
      txID: tx.txID,
      date: new Date(blockTimestamp),
      type,
      tokenId,
      tokenType,
      tokenAddress,
      from,
      to,
      value,
      blockHeight,
      hasFailed,
    };
  } catch (error) {
    logger("tron/getBlock", "formatBlockTransaction error", {
      txId: tx.txID,
      error,
    });
    return null;
  }
}

/**
 * Every `Transfer` event of a transaction's receipt, as the debit/credit pair a plain transfer
 * produces. All of them are reported, not just the first: a transfer that `listOperations` returns
 * to one of the parties must show up here too, whatever else the same transaction moved. The token
 * is the contract that emitted the event, so every pair names its token. Zero-amount events move
 * nothing and are skipped.
 */
function toTransferLogOperations(
  txDetail: TransactionInfoByBlockNumAPI | undefined,
): BlockOperation[] {
  return (txDetail?.log ?? [])
    .map(decodeTrc20TransferLog)
    .filter(transfer => transfer !== null)
    .flatMap(transfer => {
      if (transfer.amount.isZero() || !transfer.amount.isFinite()) return [];

      const asset = {
        type: "trc20",
        assetReference: encode58Check(transfer.contractAddress),
      };
      const from = encode58Check(transfer.from);
      const to = encode58Check(transfer.to);
      const amount = BigInt(transfer.amount.integerValue().toFixed(0));

      return [
        { type: "transfer" as const, address: from, peer: to, asset, amount: -amount },
        { type: "transfer" as const, address: to, peer: from, asset, amount },
      ];
    });
}

function toBlockOperations(txInfo: BlockTxInfo): BlockOperation[] {
  // An asset typed `trc10`/`trc20` with no reference names no token at all, so such a transfer is
  // reported as a plain contract operation rather than shipped with a half-populated asset.
  if (hasUnresolvedTokenReference(txInfo)) {
    return [{ type: "other", operationType: "NONE", contractType: txInfo.type }];
  }

  if (isTransfer(txInfo) && txInfo.to && txInfo.value && !txInfo.value.isZero()) {
    const asset = inferAssetInfo(txInfo);
    const value = txInfo.value;
    if (value.isNaN() || !value.isFinite()) {
      return [{ type: "other", operationType: "NONE", contractType: txInfo.type }];
    }
    const amount = BigInt(value.integerValue().toFixed(0));
    return [
      { type: "transfer", address: txInfo.from, peer: txInfo.to, asset, amount: -amount },
      { type: "transfer", address: txInfo.to, peer: txInfo.from, asset, amount },
    ];
  }

  const operationType = getOperationType(txInfo.type);
  return [{ type: "other", operationType: operationType, contractType: txInfo.type }];
}

function isTransfer(txInfo: TrongridTxInfo): boolean {
  return (
    txInfo.type === "TransferContract" ||
    txInfo.type === "TransferAssetContract" ||
    txInfo.tokenType === "trc20"
  );
}

function getOperationType(contractType: string): string {
  switch (contractType) {
    case "ContractApproval":
      return "APPROVE";
    case "ExchangeTransactionContract":
      return "OUT";
    case "VoteWitnessContract":
      return "VOTE";
    case "WithdrawBalanceContract":
      return "REWARD";
    case "FreezeBalanceContract":
    case "FreezeBalanceV2Contract":
      return "FREEZE";
    case "UnfreezeBalanceV2Contract":
      return "UNFREEZE";
    case "WithdrawExpireUnfreezeContract":
      return "WITHDRAW_EXPIRE_UNFREEZE";
    case "UnDelegateResourceContract":
      return "UNDELEGATE_RESOURCE";
    case "UnfreezeBalanceContract":
      return "LEGACY_UNFREEZE";
    default:
      return "NONE";
  }
}

function decodeHexAssetName(hexAssetName: string | undefined): string | undefined {
  if (!hexAssetName) return undefined;
  return Buffer.from(hexAssetName, "hex").toString("utf8");
}
