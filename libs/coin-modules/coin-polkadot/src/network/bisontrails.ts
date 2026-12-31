import { encodeOperationId } from "@ledgerhq/ledger-wallet-framework/operation";
import network from "@ledgerhq/live-network/network";
import type { Logger } from "@ledgerhq/coin-module-framework/config";
import { CryptoCurrency } from "@ledgerhq/ledger-wallet-framework/types";
import type { OperationType, AccountId } from "@ledgerhq/types-live";
import { encodeAddress } from "@polkadot/util-crypto";
import BigNumber from "bignumber.js";
import { isValidAddress } from "../common";
import { type PolkadotCoinConfig } from "../config";
import { DEFAULT_MAX_TX_QUERY } from "../constants";
import type {
  ExplorerExtrinsic,
  PalletMethod,
  PalletMethodName,
  PolkadotOperation,
  PolkadotOperationExtra,
} from "../types";

const getMaxTxQuery = (config: PolkadotCoinConfig): number => {
  return config.indexer.maxTxQuery ?? DEFAULT_MAX_TX_QUERY;
};

/**
 * Return the url of the indexer
 *
 * @returns {string}
 */
const getBaseApiUrl = (config: PolkadotCoinConfig): string => config.indexer.url;

/**
 * Fetch operation lists from indexer
 *
 * @param {string} addr
 * @param {number} offset
 * @param {number} startAt
 * @param {number} limit
 *
 * @returns {string}
 */
const getAccountOperationUrl = (
  config: PolkadotCoinConfig,
  addr: string,
  offset: number,
  startAt: number,
  limit: number,
): string =>
  `${getBaseApiUrl(config)}/accounts/${addr}/operations?${new URLSearchParams({
    limit: String(limit),
    offset: String(offset),
    startAt: String(startAt),
  })}`;

const getWithdrawUnbondedAmount = (extrinsic: any) => {
  return (
    extrinsic?.staking?.eventStaking.reduce((acc: any, curr: any) => {
      return curr.method === "Withdrawn" ? new BigNumber(acc).plus(curr.value) : new BigNumber(0);
    }, new BigNumber(0)) || new BigNumber(0)
  );
};

/**
 * Returns the operation type by using his palletMethod
 * the method case depends from which indexer you are using
 *
 * @param {*} pallet
 * @param {*} palletMethod
 *
 * @returns {string} - OperationType
 */
const getOperationType = (
  logger: Logger,
  pallet: string,
  palletMethod: PalletMethodName | unknown,
): OperationType => {
  switch (palletMethod) {
    case "transfer":
    case "transferAllowDeath":
    case "transferKeepAlive":
    case "transferAll":
      return "OUT";

    case "bond":
    case "bondExtra":
    case "rebond":
      return "BOND";

    case "unbond":
      return "UNBOND";

    case "nominate":
      return "NOMINATE";

    case "chill":
      return "CHILL";

    case "withdrawUnbonded":
      return "WITHDRAW_UNBONDED";

    case "setController":
      return "SET_CONTROLLER";

    case "payoutStakers":
      return "FEES";

    default:
      logger("polkadot/api", `Unknown operation type ${pallet}.${palletMethod} - fallback to FEES`);
      return "FEES";
  }
};

/**
 * add Extra info for operation details
 *
 * @param {OperationType} type
 * @param {*} extrinsic
 *
 * @returns {Object}
 */
const getExtra = (type: OperationType, extrinsic: ExplorerExtrinsic): PolkadotOperationExtra => {
  const extra: PolkadotOperationExtra = {
    palletMethod: `${extrinsic.section}.${extrinsic.method}` as PalletMethod,
    index: extrinsic.index,
  };

  switch (type) {
    case "IN":
    case "OUT":
      if (extrinsic.amount || extrinsic.amount === 0) {
        extra.transferAmount = new BigNumber(extrinsic.amount);
      }
      break;

    case "BOND":
      if (extrinsic.amount || extrinsic.amount === 0) {
        extra.bondedAmount = new BigNumber(extrinsic.amount);
      }
      break;

    case "UNBOND":
      if (extrinsic.amount || extrinsic.amount === 0) {
        extra.unbondedAmount = new BigNumber(extrinsic.amount);
      }
      break;

    case "WITHDRAW_UNBONDED":
      extra.withdrawUnbondedAmount = getWithdrawUnbondedAmount(extrinsic);
      break;

    case "REWARD_PAYOUT":
    case "SLASH":
      extra.validatorStash = extrinsic.validatorStash;
      break;

    case "NOMINATE":
      extra.validators =
        extrinsic.staking?.validators?.reduce((acc, current) => {
          return [...acc, current.address];
        }, [] as string[]) ?? [];
      break;
  }

  return extra;
};

/**
 * Returns the operation value (amount if relevant + fees) depending on type
 *
 * @param {*} extrinsic
 * @param {OperationType} type
 *
 * @returns {BigNumber}
 */
const getValue = (extrinsic: any, type: OperationType): BigNumber => {
  // The indexer omits `partialFee` on extrinsics that pay no fee, such as `staking.pruneEraStep`.
  const fee = new BigNumber(extrinsic.partialFee || 0);

  if (!extrinsic.isSuccess) {
    return type === "IN" ? new BigNumber(0) : fee;
  }

  switch (type) {
    case "OUT":
      return extrinsic.signer !== extrinsic.affectedAddress1
        ? new BigNumber(extrinsic.amount).plus(fee)
        : fee;

    case "IN":
    case "SLASH":
      return new BigNumber(extrinsic.amount);

    default:
      return fee;
  }
};

/**
 * Map extrinsic into the live operation type
 *
 * @param {string} addr
 * @param {string} accountId
 * @param {*} extrinsic
 *
 * @returns {PolkadotOperation | null}
 */
const extrinsicToOperation = (
  logger: Logger,
  addr: string,
  accountId: AccountId,
  extrinsic: ExplorerExtrinsic,
): PolkadotOperation | null => {
  let type = getOperationType(logger, extrinsic.section, extrinsic.method);

  if (
    (type === "OUT" && extrinsic.affectedAddress1 === addr && extrinsic.signer !== addr) ||
    (extrinsic.method === "transferAll" && extrinsic.signer !== addr)
  ) {
    type = "IN";
  }

  if (type !== "IN" && extrinsic.signer !== addr) {
    return null;
  }

  return {
    id: encodeOperationId(accountId, extrinsic.hash, type),
    accountId,
    fee: new BigNumber(extrinsic.partialFee || 0),
    value: getValue(extrinsic, type),
    type,
    hash: extrinsic.hash,
    blockHeight: extrinsic.blockNumber,
    blockHash: null,
    date: new Date(extrinsic.timestamp),
    extra: getExtra(type, extrinsic),
    senders: [extrinsic.signer],
    recipients: [extrinsic.affectedAddress1, extrinsic.affectedAddress2]
      .filter(addr => addr !== undefined)
      .filter(isValidAddress),
    transactionSequenceNumber:
      extrinsic.signer === addr ? new BigNumber(extrinsic.nonce) : undefined,
    hasFailed: !extrinsic.isSuccess,
  };
};

/**
 * Map reward to live operation type
 *
 * @param {string} accountId
 * @param {*} reward
 *
 * @returns {PolkadotOperation}
 */
const rewardToOperation = (accountId: AccountId, reward: any): PolkadotOperation => {
  const hash = reward.extrinsicHash;
  const type = "REWARD_PAYOUT";
  return {
    id: encodeOperationId(accountId, `${hash}+${reward.index}`, type),
    accountId,
    fee: new BigNumber(0),
    value: new BigNumber(reward.value),
    type,
    hash,
    blockHeight: reward.blockNumber,
    blockHash: null,
    date: new Date(reward.timestamp),
    extra: getExtra(type, reward),
    senders: [reward.validatorStash].filter(Boolean),
    recipients: [reward.accountId].filter(Boolean),
  };
};

/**
 * Map slash to live operation type
 *
 * @param {string} accountId
 * @param {*} slash
 *
 * @returns {PolkadotOperation}
 */
const slashToOperation = (accountId: AccountId, slash: any): PolkadotOperation => {
  const hash = `${slash.blockNumber}`;
  const type = "SLASH";
  return {
    id: encodeOperationId(accountId, `${hash}+${slash.index}`, type),
    accountId,
    fee: new BigNumber(0),
    value: new BigNumber(slash.value),
    type,
    hash: hash,
    blockHeight: slash.blockNumber,
    blockHash: null,
    senders: [slash.validatorStash].filter(Boolean),
    recipients: [slash.accountId].filter(Boolean),
    date: new Date(slash.timestamp),
    extra: getExtra(type, slash),
  };
};

/**
 * Fetch loop with multiple operations per page / offsite / start
 *
 * @param {string} accountId
 * @param {string} addr
 * @param {number} startAt
 * @param {number} offset
 * @param {PolkadotOperation[]} prevOperations
 */
const fetchOperationList = async (
  logger: Logger,
  config: PolkadotCoinConfig,
  accountId: AccountId,
  addr: string,
  startAt: number,
  limit = getMaxTxQuery(config),
  offset = 0,
  prevOperations: PolkadotOperation[] = [],
): Promise<PolkadotOperation[]> => {
  const { data } = await network({
    method: "GET",
    url: getAccountOperationUrl(config, addr, offset, startAt, limit),
  });
  const maxTxQuery = getMaxTxQuery(config);
  const operations = data.extrinsics.map((extrinsic: any) =>
    extrinsicToOperation(logger, addr, accountId, extrinsic),
  );
  const rewards = data.rewards.map((reward: any) => rewardToOperation(accountId, reward));
  const slashes = data.slashes.map((slash: any) => slashToOperation(accountId, slash));
  const mergedOp = [...prevOperations, ...operations, ...rewards, ...slashes];

  if (
    operations.length < maxTxQuery &&
    rewards.length < maxTxQuery &&
    slashes.length < maxTxQuery
  ) {
    return mergedOp.filter(Boolean).sort((a, b) => b.date - a.date);
  }

  return await fetchOperationList(
    logger,
    config,
    accountId,
    addr,
    startAt,
    limit,
    offset + maxTxQuery,
    mergedOp,
  );
};

/**
 * Fetch all operations for a single account from indexer
 *
 * @param {string} accountId
 * @param {string} addr
 * @param {number} startAt - blockHeight after which you fetch this op (included)
 *
 * @return {PolkadotOperation[]}
 */
export const getOperations = async (
  logger: Logger,
  config: PolkadotCoinConfig,
  accountId: AccountId,
  addr: string,
  currency?: CryptoCurrency,
  startAt = 0,
  limit = getMaxTxQuery(config),
) => {
  if (currency && ["westend", "assethub_westend"].includes(currency.id)) {
    const encodeAddr = encodeAddress(addr, 42);
    return await fetchOperationList(logger, config, accountId, encodeAddr, startAt, limit, 0, []);
  } else {
    return await fetchOperationList(logger, config, accountId, addr, startAt, limit, 0, []);
  }
};
