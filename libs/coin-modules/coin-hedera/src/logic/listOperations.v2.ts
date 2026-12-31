import { promiseAllBatched } from "@ledgerhq/coin-module-framework/promises";
import { encodeAccountId } from "@ledgerhq/ledger-wallet-framework/account/accountId";
import type { Operation, OperationType, AccountId } from "@ledgerhq/types-live";
import BigNumber from "bignumber.js";
import {
  HARDCODED_BLOCK_HEIGHT,
  HEDERA_TRANSACTION_NAMES,
  MAP_TX_NAME_TO_CUSTOM_OPERATION_TYPE,
  STAKING_REWARD_ACCOUNT_ID,
} from "../constants";
import { apiClient } from "../network/api";
import { hgraphClient } from "../network/hgraph";
import { parseTransfers, enrichERC20Transfers, analyzeStakingOperation } from "../network/utils";
import type {
  HederaCoinConfig,
  EnrichedERC20Transfer,
  HederaMirrorToken,
  HederaMirrorTokenTransfer,
  HederaMirrorTransaction,
  HederaOperationExtra,
  MergedTransaction,
  StakingAnalysis,
} from "../types";
import {
  base64ToUrlSafeBase64,
  createStakingRewardOperationHash,
  extractFeesPayer,
  getMemoFromBase64,
  getSyntheticBlock,
  mergeTransactionsFromDifferentSources,
  toEntityId,
} from "./utils";

function getCommonMirrorOperationData(
  mergedTx: MergedTransaction,
  useEncodedHash: boolean,
  useSyntheticBlocks: boolean,
) {
  const rawTx = mergedTx.type === "mirror" ? mergedTx.data : mergedTx.data.mirrorTransaction;
  const date = new Date(Number.parseInt(rawTx.consensus_timestamp.split(".")[0], 10) * 1000);
  const hash = useEncodedHash
    ? base64ToUrlSafeBase64(rawTx.transaction_hash)
    : rawTx.transaction_hash;
  const fee = new BigNumber(rawTx.charged_tx_fee);
  const hasFailed = rawTx.result !== "SUCCESS";
  const syntheticBlock = getSyntheticBlock(rawTx.consensus_timestamp);
  const memo = getMemoFromBase64(rawTx.memo_base64);
  const feesPayer = extractFeesPayer(rawTx);
  const extra: HederaOperationExtra = {
    pagingToken: rawTx.consensus_timestamp,
    consensusTimestamp: rawTx.consensus_timestamp,
    transactionId: rawTx.transaction_id,
    feesPayer,
    ...(memo && { memo }),
    ...(mergedTx.type === "erc20" && {
      gasConsumed: mergedTx.data.contractCallResult.gas_consumed,
      gasLimit: mergedTx.data.contractCallResult.gas_limit,
      gasUsed: mergedTx.data.contractCallResult.gas_used,
    }),
  };

  return {
    date,
    hash,
    fee,
    hasFailed,
    blockHeight: useSyntheticBlocks ? syntheticBlock.blockHeight : HARDCODED_BLOCK_HEIGHT,
    blockHash: useSyntheticBlocks ? syntheticBlock.blockHash : null,
    extra,
  };
}

function calculateStakingReward(rawTx: HederaMirrorTransaction, address: string): BigNumber {
  return rawTx.staking_reward_transfers.reduce((acc, transfer) => {
    const transferAmount = new BigNumber(transfer.amount);
    return transfer.account === address ? acc.plus(transferAmount) : acc;
  }, new BigNumber(0));
}

function createStakingRewardOperation({
  stakingReward,
  address,
  ledgerAccountId,
  commonData,
}: {
  stakingReward: BigNumber;
  address: string;
  ledgerAccountId: AccountId;
  commonData: ReturnType<typeof getCommonMirrorOperationData>;
}): Operation<HederaOperationExtra> | null {
  if (stakingReward.lte(0)) {
    return null;
  }

  const { hash, date, blockHeight, blockHash } = commonData;
  const stakingRewardHash = createStakingRewardOperationHash(hash);
  const stakingRewardType: OperationType = "REWARD";
  // offset timestamp by +1ms so that, when operations are sorted newest-first, this reward appears just before the operation that triggered it
  const stakingRewardTimestamp = new Date(date.getTime() + 1);

  return {
    id: `${stakingRewardHash}:${stakingRewardType}`,
    accountId: ledgerAccountId,
    type: stakingRewardType,
    value: stakingReward,
    recipients: [address],
    senders: [STAKING_REWARD_ACCOUNT_ID],
    hash: stakingRewardHash,
    fee: new BigNumber(0),
    date: stakingRewardTimestamp,
    blockHeight,
    blockHash,
    extra: commonData.extra,
  };
}

function getOperationTypeFromERC20Details({
  transferType,
  senderEvmAddress,
  evmAddress,
}: {
  transferType: string;
  senderEvmAddress: string;
  evmAddress: string;
}): OperationType {
  if (transferType === "mint") return "IN";
  if (transferType === "burn") return "OUT";

  return senderEvmAddress.toLowerCase() === evmAddress.toLowerCase() ? "OUT" : "IN";
}

async function processERC20TokenTransfer({
  enrichedERC20Transfer,
  evmAddress,
  ledgerAccountId,
  commonData,
}: {
  enrichedERC20Transfer: EnrichedERC20Transfer;
  evmAddress: string;
  ledgerAccountId: AccountId;
  commonData: ReturnType<typeof getCommonMirrorOperationData>;
}): Promise<{
  coinOperation: Operation<HederaOperationExtra> | undefined;
  tokenOperations: Operation<HederaOperationExtra>[];
}> {
  let coinOperation: Operation<HederaOperationExtra> | undefined;
  const tokenOperations: Operation<HederaOperationExtra>[] = [];

  for (const transfer of enrichedERC20Transfer.transfers) {
    const tokenEvmAddress = transfer.token_evm_address;
    const senderEvmAddress = transfer.sender_evm_address;
    const senderAddress = transfer.sender_account_id
      ? toEntityId({ num: transfer.sender_account_id })
      : transfer.sender_evm_address;
    const recipientAddress = transfer.receiver_account_id
      ? toEntityId({ num: transfer.receiver_account_id })
      : transfer.receiver_evm_address;

    // meaningful operation cannot be created without correct addresses, so we skip it
    if (!tokenEvmAddress || !senderEvmAddress || !senderAddress || !recipientAddress) continue;

    const commonFields = {
      ...commonData,
      type: getOperationTypeFromERC20Details({
        transferType: transfer.transfer_type,
        senderEvmAddress,
        evmAddress,
      }),
      contract: tokenEvmAddress,
      standard: "erc20",
      blockHeight: commonData.blockHeight,
      blockHash: commonData.blockHash,
      senders: [senderAddress],
      recipients: [recipientAddress],
      fee: new BigNumber(enrichedERC20Transfer.mirrorTransaction.charged_tx_fee),
      value: new BigNumber(transfer.amount),
    } satisfies Partial<Operation<HederaOperationExtra>>;

    const id = `${commonFields.hash}:${commonFields.type}:${tokenEvmAddress}`;
    const sameTokenOperation = tokenOperations.find(op => op.id === id);

    if (sameTokenOperation) {
      sameTokenOperation.value = sameTokenOperation.value.plus(commonFields.value);
      sameTokenOperation.senders = [...new Set([...sameTokenOperation.senders, senderAddress])];

      sameTokenOperation.recipients = [
        ...new Set([...sameTokenOperation.recipients, recipientAddress]),
      ];

      continue;
    }

    tokenOperations.push({
      ...commonFields,
      id,
      accountId: ledgerAccountId,
    } satisfies Operation<HederaOperationExtra>);
  }

  // create FEES operation for outgoing ERC20 transfer
  const outgoingTransfer = tokenOperations.find(transfer => transfer.type === "OUT");
  if (outgoingTransfer) {
    coinOperation = {
      ...commonData,
      id: `${commonData.hash}:FEES`,
      accountId: ledgerAccountId,
      type: "FEES",
      ...(outgoingTransfer.contract && { contract: outgoingTransfer.contract }),
      ...(outgoingTransfer.standard && { standard: outgoingTransfer.standard }),
      blockHeight: outgoingTransfer.blockHeight,
      blockHash: outgoingTransfer.blockHash,
      senders: outgoingTransfer.senders,
      recipients: outgoingTransfer.recipients,
      fee: outgoingTransfer.fee,
      value: outgoingTransfer.fee,
      extra: outgoingTransfer.extra,
    } satisfies Operation<HederaOperationExtra>;
  }

  return {
    coinOperation,
    tokenOperations,
  };
}

async function processHTSTokenTransfers({
  rawTx,
  address,
  ledgerAccountId,
  commonData,
}: {
  rawTx: HederaMirrorTransaction;
  address: string;
  ledgerAccountId: AccountId;
  commonData: ReturnType<typeof getCommonMirrorOperationData>;
}): Promise<{
  coinOperation: Operation<HederaOperationExtra> | undefined;
  tokenOperations: Operation<HederaOperationExtra>[];
} | null> {
  const tokenTransfers = rawTx.token_transfers ?? [];
  if (tokenTransfers.length === 0) return null;

  const { hash, fee, date, blockHeight, blockHash, hasFailed } = commonData;
  const extra = { ...commonData.extra };

  const transfersByTokenId = new Map<string, HederaMirrorTokenTransfer[]>();
  for (const transfer of tokenTransfers) {
    transfersByTokenId.set(transfer.token_id, [
      ...(transfersByTokenId.get(transfer.token_id) ?? []),
      transfer,
    ]);
  }

  const tokenOperations = [...transfersByTokenId].map(([tokenId, transfers]) => {
    const { type, value, senders, recipients } = parseTransfers(transfers, address);

    return {
      id: `${hash}:${type}:${tokenId}`,
      accountId: ledgerAccountId,
      contract: tokenId,
      standard: "hts",
      type,
      value,
      recipients,
      senders,
      hash,
      fee,
      date,
      blockHeight,
      blockHash,
      hasFailed,
      extra,
    } satisfies Operation<HederaOperationExtra>;
  });

  let coinOperation: Operation<HederaOperationExtra> | undefined;
  const outgoingTransfer = tokenOperations.find(op => op.type === "OUT");

  // Add main FEES coin operation for parent tx representing a token transfer (nonce > 0 means child transaction like TOKENWIPE)
  if (outgoingTransfer && rawTx.nonce === 0) {
    coinOperation = {
      id: `${hash}:FEES`,
      accountId: ledgerAccountId,
      type: "FEES",
      value: fee,
      recipients: outgoingTransfer.recipients,
      senders: outgoingTransfer.senders,
      hash,
      fee,
      date,
      blockHeight,
      blockHash,
      hasFailed,
      extra,
    } satisfies Operation<HederaOperationExtra>;
  }

  return {
    coinOperation,
    tokenOperations,
  };
}

function hasHbarTransfer({
  rawTx,
  address,
  fee,
  feesPayer,
  stakingReward,
  hasERC20Fees,
}: {
  rawTx: HederaMirrorTransaction;
  address: string;
  fee: BigNumber;
  feesPayer?: string | undefined;
  stakingReward: BigNumber;
  hasERC20Fees: boolean;
}): boolean {
  const isOwnFee = feesPayer === address;
  const isTransfer = rawTx.name === HEDERA_TRANSACTION_NAMES.CryptoTransfer;
  const isContractCall = rawTx.name === HEDERA_TRANSACTION_NAMES.ContractCall;
  if (!isTransfer && !isContractCall) return false;

  const { type, value } = parseTransfers(rawTx.transfers ?? [], address, stakingReward);
  // A relayed ERC20 sender pays the gas, and its FEES operation already records it
  const isRelayedERC20 = hasERC20Fees && !isOwnFee;
  if (isRelayedERC20 && type === "OUT") return false;

  const change = type === "OUT" ? value.negated() : value;
  const ownFee = isOwnFee ? fee : new BigNumber(0);

  return !change.plus(ownFee).isZero();
}

function processCoinTransfers({
  rawTx,
  address,
  ledgerAccountId,
  commonData,
  mirrorTokens,
  stakingReward,
  stakingAnalysis,
}: {
  rawTx: HederaMirrorTransaction;
  address: string;
  ledgerAccountId: AccountId;
  commonData: ReturnType<typeof getCommonMirrorOperationData>;
  mirrorTokens: HederaMirrorToken[];
  stakingReward: BigNumber;
  stakingAnalysis: StakingAnalysis | null;
}): Operation<HederaOperationExtra>[] {
  const coinOperations: Operation<HederaOperationExtra>[] = [];
  const transfers = rawTx.transfers ?? [];

  if (transfers.length === 0) {
    return [];
  }

  const { type, value, senders, recipients } = parseTransfers(transfers, address, stakingReward);

  const { hash, fee, date, blockHeight, blockHash, hasFailed } = commonData;
  const extra = { ...commonData.extra };
  let operationType = MAP_TX_NAME_TO_CUSTOM_OPERATION_TYPE[rawTx.name] ?? type;

  // update operation type and extra fields if staking analysis is available
  if (stakingAnalysis) {
    operationType = stakingAnalysis.operationType;
    extra.previousStakingNodeId = stakingAnalysis.previousStakingNodeId;
    extra.targetStakingNodeId = stakingAnalysis.targetStakingNodeId;
    extra.stakedAmount = new BigNumber(stakingAnalysis.stakedAmount.toString());
  }

  // if recipients array is empty, add the node where the transaction was submitted as recipient
  if (recipients.length === 0 && rawTx.node) {
    recipients.push(rawTx.node);
  }

  // try to enrich ASSOCIATE_TOKEN operation with extra.associatedTokenId
  // this value is used by custom OperationDetails components in Hedera family
  // accounts or contracts must first associate with an HTS token before they can receive or send that token; without association, token transfers fail
  if (operationType === "ASSOCIATE_TOKEN") {
    const relatedMirrorToken = mirrorTokens.find(t => {
      return t.created_timestamp === rawTx.consensus_timestamp;
    });

    if (relatedMirrorToken) {
      extra.associatedTokenId = relatedMirrorToken.token_id;
    }
  }

  coinOperations.push({
    id: `${hash}:${operationType}`,
    accountId: ledgerAccountId,
    type: operationType,
    value,
    recipients,
    senders,
    hash,
    fee,
    date,
    blockHeight,
    blockHash,
    hasFailed,
    extra,
  });

  return coinOperations;
}

async function processTransactionItem(
  config: HederaCoinConfig,
  {
    mergedTx,
    address,
    evmAddress,
    ledgerAccountId,
    mirrorTokens,
    useEncodedHash,
    useSyntheticBlocks,
  }: {
    mergedTx: MergedTransaction;
    address: string;
    evmAddress: string;
    ledgerAccountId: AccountId;
    mirrorTokens: HederaMirrorToken[];
    useEncodedHash: boolean;
    useSyntheticBlocks: boolean;
  },
): Promise<{
  newCoinOperations: Operation<HederaOperationExtra>[];
  newTokenOperations: Operation<HederaOperationExtra>[];
}> {
  const newCoinOperations: Operation<HederaOperationExtra>[] = [];
  const newTokenOperations: Operation<HederaOperationExtra>[] = [];

  const mirrorTx = mergedTx.type === "mirror" ? mergedTx.data : mergedTx.data.mirrorTransaction;
  const commonData = getCommonMirrorOperationData(mergedTx, useEncodedHash, useSyntheticBlocks);

  const stakingReward = calculateStakingReward(mirrorTx, address);
  const rewardOp = createStakingRewardOperation({
    stakingReward,
    address,
    ledgerAccountId,
    commonData,
  });
  if (rewardOp) newCoinOperations.push(rewardOp);

  const stakingAnalysis =
    mirrorTx.name === HEDERA_TRANSACTION_NAMES.UpdateAccount
      ? await analyzeStakingOperation({
          configOrCurrencyId: config,
          address,
          mirrorTx,
        })
      : null;

  const tokenResult =
    mergedTx.type === "mirror"
      ? await processHTSTokenTransfers({
          rawTx: mirrorTx,
          address,
          ledgerAccountId,
          commonData,
        })
      : await processERC20TokenTransfer({
          enrichedERC20Transfer: mergedTx.data,
          evmAddress,
          ledgerAccountId,
          commonData,
        });

  if (tokenResult) newTokenOperations.push(...tokenResult.tokenOperations);

  const hasHbar =
    !tokenResult ||
    hasHbarTransfer({
      address,
      stakingReward,
      rawTx: mirrorTx,
      fee: commonData.fee,
      feesPayer: commonData.extra.feesPayer,
      hasERC20Fees: mergedTx.type !== "mirror" && Boolean(tokenResult.coinOperation),
    });

  const hasOwnFee = commonData.extra.feesPayer === address && !commonData.fee.isZero();
  // NONE token operations are dropped, so a payer that moves no token would lose its fee
  const hasTokenMove = tokenResult?.tokenOperations.some(op => op.type !== "NONE") ?? false;
  const isFeeMissing = hasOwnFee && !hasTokenMove;

  if (hasHbar || isFeeMissing) {
    newCoinOperations.push(
      ...processCoinTransfers({
        rawTx: mirrorTx,
        address,
        ledgerAccountId,
        commonData,
        mirrorTokens,
        stakingReward,
        stakingAnalysis,
      }),
    );
  } else if (tokenResult.coinOperation) {
    newCoinOperations.push(tokenResult.coinOperation);
  }

  return { newCoinOperations, newTokenOperations };
}

export async function listOperationsV2(
  config: HederaCoinConfig,
  {
    currencyId,
    address,
    evmAddress,
    mirrorTokens,
    tokenEvmAddresses,
    cursor,
    limit = 100,
    order = "desc",
    fetchAllPages,
    skipFeesForTokenOperations,
    useEncodedHash,
    useSyntheticBlocks,
    minTimestamp,
  }: {
    currencyId: string;
    address: string;
    evmAddress: string;
    mirrorTokens: HederaMirrorToken[];
    tokenEvmAddresses: string[];
    cursor?: string;
    limit?: number;
    order?: "asc" | "desc";
    // options for compatibility with old bridge
    fetchAllPages: boolean;
    skipFeesForTokenOperations: boolean;
    useEncodedHash: boolean;
    useSyntheticBlocks: boolean;
    minTimestamp?: string;
  },
): Promise<{
  coinOperations: Operation<HederaOperationExtra>[];
  tokenOperations: Operation<HederaOperationExtra>[];
  nextCursor: string | null;
}> {
  const coinOperations: Operation<HederaOperationExtra>[] = [];
  const tokenOperations: Operation<HederaOperationExtra>[] = [];

  const ledgerAccountId = encodeAccountId({
    type: "js",
    version: "2",
    currencyId: currencyId,
    xpubOrAddress: address,
    derivationMode: "hederaBip44",
  });

  const [mirrorTransactions, latestHgraphIndexedTimestampNs] = await Promise.all([
    apiClient.getAccountTransactions({
      configOrCurrencyId: config,
      address,
      order,
      limit,
      fetchAllPages,
      pagingToken: cursor ?? null,
      ...(minTimestamp && { minTimestamp }),
    }),
    hgraphClient.getLatestIndexedConsensusTimestamp({ configOrCurrencyId: config }),
  ]);

  const pageFloor =
    !fetchAllPages && order === "desc"
      ? mirrorTransactions.transactions.at(-1)?.consensus_timestamp
      : undefined;
  const erc20Floor = pageFloor ?? minTimestamp;

  const enrichedERC20Transfers = await hgraphClient
    .getERC20Transfers({
      configOrCurrencyId: config,
      address,
      order,
      limit,
      fetchAllPages,
      tokenEvmAddresses,
      ...(cursor && { timestamp: cursor }),
      ...(erc20Floor && { minTimestamp: erc20Floor }),
    })
    .then(erc20Transfers => enrichERC20Transfers({ configOrCurrencyId: config, erc20Transfers }));

  // merge transactions, ensuring no duplicates, correct ordering and pagination handling
  const mergeResult = mergeTransactionsFromDifferentSources({
    mirrorTransactions: mirrorTransactions.transactions,
    enrichedERC20Transfers,
    order,
    limit,
    latestHgraphIndexedTimestampNs,
    fetchAllPages,
  });

  const results = await promiseAllBatched(4, mergeResult.merged, mergedTx =>
    processTransactionItem(config, {
      mergedTx,
      address,
      evmAddress,
      ledgerAccountId,
      mirrorTokens,
      useEncodedHash,
      useSyntheticBlocks,
    }),
  );

  for (const result of results) {
    coinOperations.push(...result.newCoinOperations);
    tokenOperations.push(...result.newTokenOperations);
  }

  // Drop `NONE` operations (account is neither sender nor recipient; value 0) to stay consistent with getBlock,
  // which only emits real transfer participants. Fees are represented separately, so this never discards a fee.
  // See BACK-11641.
  const removeNone = (ops: Operation<HederaOperationExtra>[]) =>
    ops.filter(op => op.type !== "NONE");

  return {
    tokenOperations: removeNone(tokenOperations),
    coinOperations: skipFeesForTokenOperations
      ? removeNone(coinOperations).filter(op => op.type !== "FEES")
      : removeNone(coinOperations),
    nextCursor: mergeResult.nextCursor,
  };
}
