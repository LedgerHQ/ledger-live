import type { Logger } from "@ledgerhq/coin-module-framework/config";
import { InvalidTransactionError } from "@ledgerhq/coin-module-framework/errors";
import { promiseAllBatched, retry } from "@ledgerhq/coin-module-framework/promises";
import network, { getNetworkState } from "@ledgerhq/live-network";
import { hours, makeLRUCache } from "@ledgerhq/live-network/cache";
import BigNumber from "bignumber.js";
import compact from "lodash/compact";
import sumBy from "lodash/sumBy";
import take from "lodash/take";
import { TronWeb, providers } from "tronweb";
import { type TronCoinConfig } from "../config";
import type {
  FreezeTransactionData,
  LegacyUnfreezeTransactionData,
  NetworkInfo,
  SendTransactionData,
  SendTransactionDataSuccess,
  SmartContractTransactionData,
  SuperRepresentative,
  SuperRepresentativeData,
  TrongridTxInfo,
  TronResource,
  UnDelegateResourceTransactionData,
  UnFreezeTransactionData,
  Vote,
  WithdrawExpireUnfreezeTransactionData,
} from "../types";
import { TronTransactionExpired } from "../types/errors";
import {
  decode58Check,
  encode58Check,
  formatTrongridTrc20TxResponse,
  formatTrongridTxResponse,
} from "./format";
import {
  AccountInternalTransactionAPI,
  AccountTronAPI,
  Block,
  BlockTransactionAPI,
  BlockWithTransactionsAPI,
  ChainParameters,
  ChainParametersAPI,
  isTransactionTronAPI,
  MalformedTransactionTronAPI,
  TransactionInfoByBlockNumAPI,
  TransactionInfoTronAPI,
  TransactionResponseTronAPI,
  TransactionTronAPI,
  Trc20API,
  TriggerConstantContractParams,
  TriggerConstantContractResponse,
} from "./types";
import { readCallValues } from "./callValue";
import { abiEncodeTrc20Transfer, hexToAscii, trc20ContractAddressFromLogs } from "./utils";
import { isValueTransferNote } from "./internalTxNotes";

const getBaseApiUrl = (config: TronCoinConfig): string => config.explorer.url;

function isValidNativeTx(tx: TransactionTronAPI): boolean {
  // tx_id indicates a malformed/duplicated entry from TronGrid — these must be excluded.
  // Transactions with internal_transactions are valid and should be included. The value their
  // contracts move is read from the internal-transactions endpoint instead (`TxEndpoint`).
  return !tx.tx_id;
}

// TronGrid reports errors as a plain string or as an object
function formatTronError(error: unknown): string {
  return typeof error === "string" ? error : JSON.stringify(error);
}

function isSuccessfulTriggerSmartContract(tx: TrongridTxInfo): boolean {
  return tx.type === "TriggerSmartContract" && !tx.hasFailed;
}

const BROADCAST_ENDPOINTS_NEVER_RESENT = new Set([
  "/wallet/broadcasttransaction",
  "/wallet/broadcasthex",
]);

function isRetryablePostError(error: unknown): boolean {
  const status = (error as { status?: unknown } | null | undefined)?.status;
  const isTimeoutOrDroppedConnection = typeof status !== "number";
  if (isTimeoutOrDroppedConnection) {
    return true;
  }
  return status === 408 || status === 429 || status >= 500;
}

export async function post<T, U extends object = any>(
  logger: Logger,
  config: TronCoinConfig,
  endPoint: string,
  body: T,
): Promise<U> {
  const { getCallsTimeout, getCallsRetry } = getNetworkState();
  const { data } = await retry(
    () =>
      network<U, T>({
        method: "POST",
        url: `${getBaseApiUrl(config)}${endPoint}`,
        data: body,
        timeout: getCallsTimeout,
      }),
    {
      maxRetry: BROADCAST_ENDPOINTS_NEVER_RESENT.has(endPoint) ? 0 : getCallsRetry,
      retryCondition: isRetryablePostError,
    },
  );

  // Ugly but trongrid send a 200 status event if there are errors
  if ("Error" in data) {
    const message = formatTronError(data.Error);
    logger("tron-error", message, { endPoint, body });
    throw new Error(message);
  }

  return data;
}

async function fetch<T extends object = any>(
  logger: Logger,
  config: TronCoinConfig,
  endPoint: string,
): Promise<T> {
  return fetchWithBaseUrl<T>(logger, `${getBaseApiUrl(config)}${endPoint}`);
}

async function fetchWithBaseUrl<T extends object = any>(logger: Logger, url: string): Promise<T> {
  const { data } = await network<T>({ url });

  // Ugly but trongrid send a 200 status event if there are errors
  if ("Error" in data) {
    const message = formatTronError(data.Error);
    logger("tron-error", message, { url });
    throw new Error(message);
  }

  return data;
}

// The resource-staking builders below take plain addresses/amounts rather than a live-common
// `Account`/`Transaction` pair: `network/` may not import `@ledgerhq/types-live` (see the
// coin-modules restricted-import rule), and `logic/` calls these directly. Addresses are base58 in,
// and decoded here.
export const freezeTronTransaction = async (
  logger: Logger,
  config: TronCoinConfig,
  ownerAddress: string,
  amount: BigNumber,
  resource: TronResource | null | undefined,
): Promise<SendTransactionDataSuccess> => {
  const txData: FreezeTransactionData = {
    frozen_balance: amount.toNumber(),
    resource,
    owner_address: decode58Check(ownerAddress),
  };
  const url = `/wallet/freezebalancev2`;
  const result = await post(logger, config, url, txData);

  return result;
};

export const unfreezeTronTransaction = async (
  logger: Logger,
  config: TronCoinConfig,
  ownerAddress: string,
  amount: BigNumber,
  resource: TronResource | null | undefined,
): Promise<SendTransactionDataSuccess> => {
  const txData: UnFreezeTransactionData = {
    owner_address: decode58Check(ownerAddress),
    resource,
    unfreeze_balance: amount.toNumber(),
  };
  const url = `/wallet/unfreezebalancev2`;
  const result = await post(logger, config, url, txData);

  return result;
};

export const withdrawExpireUnfreezeTronTransaction = async (
  logger: Logger,
  config: TronCoinConfig,
  ownerAddress: string,
): Promise<SendTransactionDataSuccess> => {
  const txData: WithdrawExpireUnfreezeTransactionData = {
    owner_address: decode58Check(ownerAddress),
  };
  const url = `/wallet/withdrawexpireunfreeze`;
  const result = await post(logger, config, url, txData);

  return result;
};

// Named parameters: owner and receiver are both base58 addresses, so a positional call site can
// swap them with no type error and silently undelegate from the wrong account.
export const unDelegateResourceTransaction = async (
  logger: Logger,
  config: TronCoinConfig,
  {
    ownerAddress,
    receiverAddress,
    amount,
    resource,
  }: {
    ownerAddress: string;
    receiverAddress: string;
    amount: BigNumber;
    resource: TronResource | null | undefined;
  },
): Promise<SendTransactionDataSuccess> => {
  const txData: UnDelegateResourceTransactionData = {
    balance: amount.toNumber(),
    resource,
    owner_address: decode58Check(ownerAddress),
    receiver_address: decode58Check(receiverAddress),
  };

  const url = `/wallet/undelegateresource`;
  const result = await post(logger, config, url, txData);

  return result;
};

// Named parameters for the same reason as `unDelegateResourceTransaction` above.
export const legacyUnfreezeTronTransaction = async (
  logger: Logger,
  config: TronCoinConfig,
  {
    ownerAddress,
    resource,
    receiverAddress,
  }: {
    ownerAddress: string;
    resource: TronResource | null | undefined;
    receiverAddress?: string;
  },
): Promise<SendTransactionDataSuccess> => {
  const txData: LegacyUnfreezeTransactionData = {
    resource,
    owner_address: decode58Check(ownerAddress),
    receiver_address: receiverAddress ? decode58Check(receiverAddress) : undefined,
  };
  const url = `/wallet/unfreezebalance`;
  const result = await post(logger, config, url, txData);
  return result;
};

export async function getDelegatedResource(
  logger: Logger,
  config: TronCoinConfig,
  ownerAddress: string,
  receiverAddress: string,
  resource: TronResource,
): Promise<BigNumber> {
  const url = `/wallet/getdelegatedresourcev2`;

  const {
    delegatedResource = [],
  }: {
    delegatedResource?: {
      frozen_balance_for_bandwidth: number;
      frozen_balance_for_energy: number;
    }[];
  } = await post(logger, config, url, {
    fromAddress: decode58Check(ownerAddress),
    toAddress: decode58Check(receiverAddress),
  });

  const { frozen_balance_for_bandwidth, frozen_balance_for_energy } = delegatedResource.reduce(
    (accum, cur) => {
      if (cur.frozen_balance_for_bandwidth) {
        accum.frozen_balance_for_bandwidth += cur.frozen_balance_for_bandwidth;
      }
      if (cur.frozen_balance_for_energy) {
        accum.frozen_balance_for_energy += cur.frozen_balance_for_energy;
      }
      return accum;
    },
    { frozen_balance_for_bandwidth: 0, frozen_balance_for_energy: 0 },
  );

  const amount =
    resource === "BANDWIDTH" ? frozen_balance_for_bandwidth : frozen_balance_for_energy;

  return new BigNumber(amount);
}

export const DEFAULT_TRC20_FEES_LIMIT = 50000000;

export async function triggerConstantContract(
  logger: Logger,
  config: TronCoinConfig,
  { ownerAddress, contractAddress, functionSelector, parameter }: TriggerConstantContractParams,
): Promise<TriggerConstantContractResponse> {
  return await post<unknown, TriggerConstantContractResponse>(
    logger,
    config,
    `/wallet/triggerconstantcontract`,
    {
      owner_address: ownerAddress,
      contract_address: contractAddress,
      function_selector: functionSelector,
      parameter,
    },
  );
}

const CHAIN_PARAMETER_KEYS = {
  energyFee: "getEnergyFee",
  transactionFee: "getTransactionFee",
  createAccountFee: "getCreateAccountFee",
  createNewAccountFeeInSystemContract: "getCreateNewAccountFeeInSystemContract",
  memoFee: "getMemoFee",
} as const;

const FALLBACK_CHAIN_PARAMETERS: ChainParameters = {
  energyFee: 100,
  transactionFee: 1000,
  createAccountFee: 100_000,
  createNewAccountFeeInSystemContract: 1_000_000,
  // A node that returns the other parameters but not `getMemoFee` predates TIP-387 and charges no
  // memo fee, so the correct fallback here is 0 — not a pessimistic 1 TRX, which would over-quote a
  // memo send on such a chain. The network-down path below quotes pessimistically instead.
  memoFee: 0,
};

const fetchChainParameters = async (
  logger: Logger,
  config: TronCoinConfig,
): Promise<ChainParameters> => {
  const data = await fetch<ChainParametersAPI>(logger, config, `/wallet/getchainparameters`);
  const byKey = new Map(data.chainParameter.map(entry => [entry.key, entry.value]));
  const resolved = {} as ChainParameters;
  let key: keyof ChainParameters;
  for (key in CHAIN_PARAMETER_KEYS) {
    const value = byKey.get(CHAIN_PARAMETER_KEYS[key]);
    if (typeof value === "number") {
      resolved[key] = value;
    } else {
      logger("tron/chainParameters", `missing ${CHAIN_PARAMETER_KEYS[key]}, using fallback`);
      resolved[key] = FALLBACK_CHAIN_PARAMETERS[key];
    }
  }
  return resolved;
};

export const getChainParameters = makeLRUCache(
  fetchChainParameters,
  (_logger: Logger, config: TronCoinConfig) => config.explorer.url,
  hours(1, 8),
);

/** Sun burned per byte of bandwidth, read afresh; undefined when the node leaves it out. */
export async function getCurrentBandwidthPrice(
  logger: Logger,
  config: TronCoinConfig,
): Promise<number | undefined> {
  const data = await fetch<ChainParametersAPI>(logger, config, `/wallet/getchainparameters`);
  return data.chainParameter?.find(({ key }) => key === CHAIN_PARAMETER_KEYS.transactionFee)?.value;
}

export async function craftTrc20Transaction(
  logger: Logger,
  config: TronCoinConfig,
  tokenAddress: string,
  recipientAddress: string,
  senderAddress: string,
  amount: BigNumber,
  customFees?: number,
  expiration?: number,
): Promise<SendTransactionDataSuccess> {
  const txData: SmartContractTransactionData = {
    function_selector: "transfer(address,uint256)",
    fee_limit: customFees ?? DEFAULT_TRC20_FEES_LIMIT,
    call_value: 0,
    contract_address: decode58Check(tokenAddress),
    parameter: abiEncodeTrc20Transfer(recipientAddress, new BigNumber(amount.toString())),
    owner_address: senderAddress,
  };
  const url = `/wallet/triggersmartcontract`;
  const { transaction: preparedTransaction } = await post(logger, config, url, txData);
  return await extendExpiration(logger, config, preparedTransaction, expiration);
}

export async function craftStandardTransaction(
  logger: Logger,
  config: TronCoinConfig,
  params: {
    tokenAddress: string | undefined;
    recipientAddress: string;
    senderAddress: string;
    amount: BigNumber;
    isTransferAsset: boolean;
    memo?: string;
    expiration?: number;
  },
): Promise<SendTransactionDataSuccess> {
  const {
    tokenAddress,
    recipientAddress,
    senderAddress,
    amount,
    isTransferAsset,
    memo,
    expiration,
  } = params;
  const url = isTransferAsset ? `/wallet/transferasset` : `/wallet/createtransaction`;
  const txData: SendTransactionData = {
    to_address: recipientAddress,
    owner_address: senderAddress,
    amount: Number(amount),
    asset_name: tokenAddress && Buffer.from(tokenAddress).toString("hex"),
    extra_data: memo && Buffer.from(memo).toString("hex"),
  };
  const preparedTransaction = await post(logger, config, url, txData);
  return await extendExpiration(logger, config, preparedTransaction, expiration);
}

/** Default expiration of 10 minutes (in seconds) after crafting time. */
export const DEFAULT_EXPIRATION = 600;

function extendExpiration(
  logger: Logger,
  config: TronCoinConfig,
  preparedTransaction: any,
  expiration?: number,
): Promise<SendTransactionDataSuccess> {
  const extension = expiration ?? DEFAULT_EXPIRATION;
  const nodeExpiration: number = preparedTransaction.raw_data.expiration;
  const minFinalExpiration = Date.now() + 3000;

  // Tron nodes may not be properly synced, returning an expiration date in the past.
  // We throw an error that encourages users to drop their transaction and re-create a new one.
  // https://github.com/tronprotocol/tronweb/blob/9f8b559377d9215a4f5360e8526c6e7197bf5a5b/src/lib/TransactionBuilder/TransactionBuilder.ts#L2449-L2450
  if (nodeExpiration + extension * 1000 <= minFinalExpiration) {
    logger("tron/extendExpiration", "Invalid extension provided", {
      preparedTransaction,
      extensionInS: extension,
      extensionInMs: extension * 1000,
      minFinalExpiration,
    });

    throw new InvalidTransactionError();
  }

  const HttpProvider = providers.HttpProvider;
  const baseUrl = getBaseApiUrl(config);
  const fullNode = new HttpProvider(baseUrl);
  const solidityNode = new HttpProvider(baseUrl);
  const eventServer = new HttpProvider(baseUrl);
  const tronWeb = new TronWeb(fullNode, solidityNode, eventServer);

  return tronWeb.transactionBuilder.extendExpiration(preparedTransaction, extension);
}

type BroadcastSuccessResponseTronAPI = { result: true; txid: string };
type BroadcastErrorResponseTronAPI = {
  result?: boolean;
  txid: string;
  code: string;
  message: string;
};
type BroadcastResponseTronAPI = BroadcastSuccessResponseTronAPI | BroadcastErrorResponseTronAPI;
/**
 * @see https://github.com/tronprotocol/java-tron/blob/develop/framework/src/main/java/org/tron/core/services/http/BroadcastServlet.java
 * @param trxTransaction
 * @returns Transaction ID
 */
export const broadcastTron = async (
  logger: Logger,
  config: TronCoinConfig,
  trxTransaction: SendTransactionDataSuccess & { signature: string[] },
): Promise<string> => {
  const result: BroadcastResponseTronAPI = await post(
    logger,
    config,
    "/wallet/broadcasttransaction",
    trxTransaction,
  );

  if (result.result !== true) {
    if (result.code === "TRANSACTION_EXPIRATION_ERROR") {
      throw new TronTransactionExpired();
    } else {
      throw new Error(`${result.code}: ${result.message}`);
    }
  }

  return result.txid;
};

type TronGridBroadcastResponse = {
  result: boolean;
  code: string;
  txid: string;
  message: string;
  transaction: {
    raw_data: Record<string, unknown>;
    signature: string[];
  };
};
export const broadcastHexTron = async (
  logger: Logger,
  config: TronCoinConfig,
  rawTransaction: string,
): Promise<string> => {
  const result = await post<{ transaction: string }, TronGridBroadcastResponse>(
    logger,
    config,
    `/wallet/broadcasthex`,
    { transaction: rawTransaction },
  );

  if (!result.result) {
    throw Error(`Broadcast failed due to ${result.code}: ${result.message}`);
  }

  return result.txid;
};

/**
 * {@link https://github.com/tronprotocol/java-tron/blob/develop/framework/src/main/java/org/tron/core/services/http/GetAccountServlet.java | Tron Framework}
 */
export async function fetchTronAccountOrFail(
  logger: Logger,
  config: TronCoinConfig,
  addr: string,
): Promise<AccountTronAPI[]> {
  const data = await fetch(logger, config, `/v1/accounts/${addr}`);
  return data.data;
}

export async function fetchTronAccountOrEmpty(
  logger: Logger,
  config: TronCoinConfig,
  addr: string,
): Promise<AccountTronAPI[]> {
  // TronGrid answers 200 with an empty `data` array for an address that has never been activated, so
  // an empty result already means "no such account". Transport failures must therefore propagate:
  // swallowing them here would make a TronGrid blip indistinguishable from an inactive account, and
  // callers read that as a zero balance, absent staking resources, or a recipient that cannot
  // receive TRC-20.
  const accounts = await fetchTronAccountOrFail(logger, config, addr);
  return accounts ?? [];
}

export async function fetchTronAccount(
  logger: Logger,
  config: TronCoinConfig,
  addr: string,
): Promise<AccountTronAPI[]> {
  return fetchTronAccountOrEmpty(logger, config, addr);
}

/** `finalized` state can't be reverted; it trails `head` by about 19 blocks. */
export type ChainState = "head" | "finalized";

const NODE_API: Record<ChainState, string> = { head: "/wallet", finalized: "/walletsolidity" };

/** `asOf` tells how recent a balance is, in chain time; undefined when the reply doesn't say. */
export type DatedBalance = { balance: BigNumber; asOf: number | undefined };

/** Liquid TRX in sun. `asOf` is the time of the block before the account's last transaction. */
export async function getDatedTrxBalance(
  logger: Logger,
  config: TronCoinConfig,
  address: string,
): Promise<DatedBalance> {
  const account = await post<unknown, { balance?: number; latest_opration_time?: number }>(
    logger,
    config,
    `/wallet/getaccount`,
    { address: decode58Check(address) },
  );
  return { balance: new BigNumber(account.balance ?? 0), asOf: account.latest_opration_time };
}

/** java-tron dates a transaction it builds from its head block, and lets it live this long. */
const NODE_TRANSACTION_LIFETIME_MS = 60_000;

/** TRC-20 balance in base units. `asOf` is the time of the head block it was read at. */
export async function getDatedTrc20Balance(
  logger: Logger,
  config: TronCoinConfig,
  address: string,
  tokenAddress: string,
): Promise<DatedBalance> {
  const owner = decode58Check(address);
  const { constant_result, transaction } = await triggerConstantContract(logger, config, {
    ownerAddress: owner,
    contractAddress: decode58Check(tokenAddress),
    functionSelector: "balanceOf(address)",
    parameter: owner.slice(2).padStart(64, "0"),
  });
  const balanceHex = constant_result?.[0];
  if (!balanceHex) throw new Error(`Unreadable balance of token ${tokenAddress}`);
  const expiration = transaction?.raw_data?.expiration;
  return {
    balance: new BigNumber(balanceHex, 16),
    asOf: expiration === undefined ? undefined : expiration - NODE_TRANSACTION_LIFETIME_MS,
  };
}

export async function getLastBlock(
  logger: Logger,
  config: TronCoinConfig,
  state: ChainState = "head",
): Promise<Block> {
  const data = await fetch(logger, config, `${NODE_API[state]}/getnowblock`);
  return toBlock(data);
}

export async function findBlock(
  logger: Logger,
  config: TronCoinConfig,
  blockNumber: number,
): Promise<Block | null> {
  const data = await post<unknown, BlockWithTransactionsAPI | { block_header?: undefined }>(
    logger,
    config,
    `/wallet/getblock`,
    { id_or_num: String(blockNumber), detail: false },
  );
  const blockNotProducedYet = !data.block_header;
  return blockNotProducedYet ? null : toBlock(data);
}

export async function getBlock(
  logger: Logger,
  config: TronCoinConfig,
  blockNumber: number,
): Promise<Block> {
  const block = await findBlock(logger, config, blockNumber);
  if (!block) {
    throw new Error(`Block ${blockNumber} not found`);
  }
  return block;
}

export async function getBlockWithTransactions(
  logger: Logger,
  config: TronCoinConfig,
  blockNumber: number,
): Promise<BlockWithTransactionsAPI> {
  return post(logger, config, `/wallet/getblock`, { id_or_num: String(blockNumber), detail: true });
}

function toBlock(data: BlockWithTransactionsAPI): Block {
  const timestamp = data.block_header.raw_data.timestamp;
  const ret: Block = {
    height: data.block_header.raw_data.number,
    hash: data.blockID,
  };
  if (timestamp) {
    ret.time = new Date(timestamp);
  }
  return ret;
}

export async function getTransactionInfoByBlockNum(
  logger: Logger,
  config: TronCoinConfig,
  blockNum: number,
): Promise<TransactionInfoByBlockNumAPI[]> {
  return post<{ num: number }, TransactionInfoByBlockNumAPI[]>(
    logger,
    config,
    `/wallet/gettransactioninfobyblocknum`,
    { num: blockNum },
  );
}

/**
 * Transaction receipt: the event logs and the created/called contract address, neither of which
 * the account transaction endpoints return.
 */
export async function getTransactionInfoById(
  logger: Logger,
  config: TronCoinConfig,
  txId: string,
  state: ChainState = "head",
): Promise<TransactionInfoTronAPI | undefined> {
  const info = await post<{ value: string }, TransactionInfoTronAPI>(
    logger,
    config,
    `${NODE_API[state]}/gettransactioninfobyid`,
    { value: txId },
  );
  // TronGrid answers `{}` for a transaction it does not know (yet).
  return info?.id ? info : undefined;
}

export async function getTransactionById(
  logger: Logger,
  config: TronCoinConfig,
  txId: string,
  state: ChainState = "head",
): Promise<BlockTransactionAPI | undefined> {
  const tx = await post<{ value: string }, Partial<BlockTransactionAPI>>(
    logger,
    config,
    `${NODE_API[state]}/gettransactionbyid`,
    { value: txId },
  );
  return tx?.txID ? (tx as BlockTransactionAPI) : undefined;
}

/**
 * A TRC20 transfer minted inside a contract's constructor reaches us with no token address at all:
 * TronGrid has no `token_info` for a contract created in that very transaction, and a
 * `CreateSmartContract` carries a `new_contract` parameter rather than the `contract_address` the
 * formatter reads. The transaction's own receipt still holds it — the `Transfer` event is emitted
 * by the token contract — so recover it from there instead of shipping a token operation whose
 * `assetReference` is empty.
 *
 * The event logs are the only source consulted, which is the same rule `logic/getBlock` applies to
 * the very same transactions: the receipt's `contract_address` names the contract the transaction
 * created or called, which is not necessarily the token that moved, and a deployment transferring
 * some *other* token would be labelled with the wrong one. The log has to be an event of the
 * record's own kind between the record's own parties, so that approving token A while
 * transferring token B cannot label the transfer with A. A transaction whose logs do not name one
 * token unambiguously therefore keeps no token address, and the operation is dropped downstream
 * rather than mislabelled.
 */
function resolveMissingTokenAddresses(
  logger: Logger,
  config: TronCoinConfig,
  txs: TrongridTxInfo[],
): Promise<TrongridTxInfo[]> {
  if (!txs.some(isMissingTokenAddress)) return Promise.resolve(txs);

  return promiseAllBatched(3, txs, tx =>
    isMissingTokenAddress(tx)
      ? withTokenAddressFromReceipt(logger, config, tx)
      : Promise.resolve(tx),
  );
}

function isMissingTokenAddress(tx: TrongridTxInfo): boolean {
  return tx.tokenType === "trc20" && !tx.tokenAddress;
}

async function withTokenAddressFromReceipt(
  logger: Logger,
  config: TronCoinConfig,
  tx: TrongridTxInfo,
): Promise<TrongridTxInfo> {
  const info = await getTransactionInfoById(logger, config, tx.txID).catch(error => {
    logger("tron-error", `could not fetch transaction info for ${tx.txID}`, { error });
    return undefined;
  });
  if (!info) return tx;

  const contractAddressHex = trc20ContractAddressFromLogs(info.log, {
    // The record's own event: an `Approval`'s owner/spender do not identify a transferred token,
    // so a transfer is only ever resolved from a `Transfer` event, and vice versa.
    kind: tx.type === "ContractApproval" ? "Approval" : "Transfer",
    from: tx.from ? decode58Check(tx.from) : undefined,
    to: tx.to ? decode58Check(tx.to) : undefined,
  });
  if (!contractAddressHex) return tx;

  const tokenAddress = encode58Check(contractAddressHex);
  return {
    ...tx,
    tokenAddress,
    // `tokenId` mirrors `tokenAddress` for a TRC20 transfer, and stays unset for an approval.
    tokenId: tx.type === "TriggerSmartContract" ? tokenAddress : tx.tokenId,
  };
}

async function getAllTransactions<T>(
  logger: Logger,
  config: TronCoinConfig,
  initialUrl: string,
  shouldFetchMoreTxs: (txs: T[]) => boolean,
  getTxs: (
    logger: Logger,
    config: TronCoinConfig,
    url: string,
  ) => Promise<{
    results: Array<T>;
    nextUrl?: string;
  }>,
) {
  let all: Array<T> = [];
  let url: string | undefined = initialUrl;
  while (url && shouldFetchMoreTxs(all)) {
    const { nextUrl, results } = await getTxs(logger, config, url);
    url = nextUrl;
    all = all.concat(results);
  }

  return all;
}

const TRONGRID_ORIGIN = /^https:\/\/api(\.[a-z]+)?\.trongrid\.io(:\d+)?(?=[/?]|$)/;

/** TronGrid's next-page link, on the configured explorer host. */
function toConfiguredHost(config: TronCoinConfig, url: string | undefined): string | undefined {
  return url?.replace(TRONGRID_ORIGIN, getBaseApiUrl(config));
}

const getTransactions = async (
  logger: Logger,
  config: TronCoinConfig,
  url: string,
): Promise<{
  results: Array<TransactionTronAPI | MalformedTransactionTronAPI>;
  nextUrl?: string;
}> => {
  const transactions = await fetchWithBaseUrl<
    TransactionResponseTronAPI<TransactionTronAPI | MalformedTransactionTronAPI>
  >(logger, url);
  const nextUrl = toConfiguredHost(config, transactions.meta.links?.next);
  const results = transactions.data ?? [];
  return {
    results,
    nextUrl,
  };
};

const getTrc20 = async (
  logger: Logger,
  config: TronCoinConfig,
  url: string,
): Promise<{
  results: Array<Trc20API>;
  nextUrl?: string;
}> => {
  const transactions = await fetchWithBaseUrl<TransactionResponseTronAPI<Trc20API>>(logger, url);

  return {
    results: transactions.data,
    nextUrl: toConfiguredHost(config, transactions.meta.links?.next),
  };
};

const getInternalTransactions = async (
  logger: Logger,
  config: TronCoinConfig,
  url: string,
): Promise<{
  results: Array<AccountInternalTransactionAPI>;
  nextUrl?: string;
}> => {
  const transactions = await fetchWithBaseUrl<
    TransactionResponseTronAPI<AccountInternalTransactionAPI>
  >(logger, url);

  return {
    results: transactions.data ?? [],
    nextUrl: toConfiguredHost(config, transactions.meta.links?.next),
  };
};

export type FetchTxsStopPredicate = (
  txs: Array<TransactionTronAPI | Trc20API | MalformedTransactionTronAPI>,
) => boolean;

export type FetchParams = {
  /** The maximum number of transactions to fetch per call. */
  limitPerCall: number;
  /** Hint about the number of transactions to be fetched in total (hint to optimize `limitPerCall`) */
  hintGlobalLimit?: number;
  minTimestamp: number;
  order: "asc" | "desc";
};

export const defaultFetchParams: FetchParams = {
  limitPerCall: 100,
  minTimestamp: 0,
  order: "desc",
} as const;

/**
 * TronGrid's account endpoints: transactions, TRC20 transfers, and internal transactions — the TRX
 * or TRC10 a contract moved to or from the account during a transaction, which the other two never
 * list, even when the transaction does not otherwise involve the account (a contract's
 * SELFDESTRUCT naming it as beneficiary, a DEX payout to a router's caller).
 */
export type TxEndpoint = "native" | "trc20" | "internal";

/** A transaction that moved value to or from the account through its contracts. */
export type InternalTransferTx = { txID: string; date: Date };

export type TxEndpointPage = {
  rawTimestamps: number[];
  txs: TrongridTxInfo[];
  /** The internal-transactions endpoint's records: what they moved is read from the receipts. */
  internalTransferTxs?: InternalTransferTx[];
  next?: string;
};

export type FetchTxsPageParams = {
  limit: number;
  minTimestamp: number;
  maxTimestamp?: number;
  order: "asc" | "desc";
};

export type FetchTxsPageResult = Record<TxEndpoint, TxEndpointPage>;

async function toNativePage(
  logger: Logger,
  config: TronCoinConfig,
  results: Array<TransactionTronAPI | MalformedTransactionTronAPI>,
  next: string | undefined,
): Promise<TxEndpointPage> {
  const formatted = await Promise.all(
    results
      .filter(isTransactionTronAPI)
      .filter(isValidNativeTx)
      .map(async tx => {
        const info = await formatTrongridTxResponse(logger, tx, addr =>
          accountNamesCache(logger, config, addr),
        );
        return info && isSuccessfulTriggerSmartContract(info)
          ? toCallValueTxs(logger, tx, info)
          : [info];
      }),
  );
  return {
    rawTimestamps: results.map(tx => tx.block_timestamp),
    txs: compact(formatted.flat()),
    next,
  };
}

/**
 * A successful smart contract call's own record, as the value its sender attached to it: TRX
 * (`call_value`, possibly 0, with the transaction's fee) and TRC10, if any (without the fee). The
 * formatter reads the record as a TRC20 transfer from its call data, which only the TRC20 endpoint
 * reports reliably, so that reading is replaced.
 */
function toCallValueTxs(
  logger: Logger,
  tx: TransactionTronAPI,
  info: TrongridTxInfo,
): TrongridTxInfo[] {
  const { parameter, type } = tx.raw_data.contract[0];
  const contractAddress = parameter.value.contract_address;
  const call: TrongridTxInfo = {
    ...info,
    to: contractAddress ? encode58Check(contractAddress) : undefined,
    value: new BigNumber(0),
    tokenType: undefined,
    tokenId: undefined,
    tokenAddress: undefined,
    isCallValue: true,
  };

  const values = readCallValues(logger, tx.txID, type, parameter.value);
  const trx = values.find(value => value.tokenId === undefined);
  const trc10 = values.filter(value => value.tokenId !== undefined);
  return [
    { ...call, value: new BigNumber((trx?.amount ?? 0n).toString()) },
    ...trc10.map(({ amount, tokenId }) => ({
      ...call,
      value: new BigNumber(amount.toString()),
      fee: new BigNumber(0),
      tokenType: "trc10" as const,
      tokenId,
      idSuffix: "call-token-value",
    })),
  ];
}

async function toTrc20Page(
  logger: Logger,
  config: TronCoinConfig,
  results: Trc20API[],
  next: string | undefined,
): Promise<TxEndpointPage> {
  return {
    rawTimestamps: results.map(tx => tx.block_timestamp),
    txs: await resolveMissingTokenAddresses(
      logger,
      config,
      compact(results.map(tx => formatTrongridTrc20TxResponse(logger, tx))),
    ),
    next,
  };
}

function movesValue(callValue: Record<string, number> | undefined): boolean {
  return Object.values(callValue ?? {}).some(amount => amount > 0);
}

function toInternalPage(
  results: AccountInternalTransactionAPI[],
  next: string | undefined,
): TxEndpointPage {
  return {
    rawTimestamps: results.map(tx => tx.block_timestamp),
    txs: [],
    // An entry that sends no value gives no operation: its receipt would cost a request for nothing.
    internalTransferTxs: results
      .filter(
        tx =>
          !tx.data?.rejected &&
          isValueTransferNote(tx.data?.note) &&
          movesValue(tx.data?.call_value),
      )
      .map(tx => ({ txID: tx.tx_id, date: new Date(tx.block_timestamp) })),
    next,
  };
}

function txsPageQuery(params: FetchTxsPageParams): string {
  const maxTimestampParam =
    params.maxTimestamp !== undefined ? `&max_timestamp=${params.maxTimestamp}` : "";
  return `limit=${params.limit}&min_timestamp=${params.minTimestamp}${maxTimestampParam}&order_by=block_timestamp,${params.order}`;
}

export function fetchTronAccountNativeTxsPage(
  logger: Logger,
  config: TronCoinConfig,
  addr: string,
  params: FetchTxsPageParams,
): Promise<TxEndpointPage> {
  return fetchTronAccountTxsEndpointPage(
    logger,
    config,
    "native",
    `${getBaseApiUrl(config)}/v1/accounts/${addr}/transactions?${txsPageQuery(params)}`,
  );
}

export async function fetchTronAccountTxsPage(
  logger: Logger,
  config: TronCoinConfig,
  addr: string,
  params: FetchTxsPageParams,
): Promise<FetchTxsPageResult> {
  const queryParams = txsPageQuery(params);

  const accountUrl = `${getBaseApiUrl(config)}/v1/accounts/${addr}`;

  const [native, trc20, internal] = await Promise.all([
    fetchTronAccountNativeTxsPage(logger, config, addr, params),
    fetchTronAccountTxsEndpointPage(
      logger,
      config,
      "trc20",
      `${accountUrl}/transactions/trc20?${queryParams}&get_detail=true`,
    ),
    fetchTronAccountTxsEndpointPage(
      logger,
      config,
      "internal",
      `${accountUrl}/internal-transactions?${queryParams}`,
    ),
  ]);
  return { native, trc20, internal };
}

export async function fetchTronAccountTxsEndpointPage(
  logger: Logger,
  config: TronCoinConfig,
  endpoint: TxEndpoint,
  url: string,
): Promise<TxEndpointPage> {
  if (endpoint === "native") {
    const { results, nextUrl } = await getTransactions(logger, config, url);
    return toNativePage(logger, config, results, nextUrl);
  }
  if (endpoint === "internal") {
    const { results, nextUrl } = await getInternalTransactions(logger, config, url);
    return toInternalPage(results, nextUrl);
  }
  const { results, nextUrl } = await getTrc20(logger, config, url);
  return toTrc20Page(logger, config, results, nextUrl);
}

export async function fetchTronAccountTxs(
  logger: Logger,
  config: TronCoinConfig,
  addr: string,
  shouldFetchMoreTxs: FetchTxsStopPredicate,
  params: FetchParams,
): Promise<TrongridTxInfo[]> {
  const adjustedLimitPerCall = params.hintGlobalLimit
    ? Math.min(params.limitPerCall, params.hintGlobalLimit)
    : params.limitPerCall;
  const queryParams = `limit=${adjustedLimitPerCall}&min_timestamp=${params.minTimestamp}&order_by=block_timestamp,${params.order}`;
  const nativeTxs = await Promise.all(
    (
      await getAllTransactions<TransactionTronAPI | MalformedTransactionTronAPI>(
        logger,
        config,
        `${getBaseApiUrl(config)}/v1/accounts/${addr}/transactions?${queryParams}`,
        shouldFetchMoreTxs,
        getTransactions,
      )
    )
      .filter(isTransactionTronAPI)
      .filter(isValidNativeTx)
      .map(tx =>
        formatTrongridTxResponse(logger, tx, address => accountNamesCache(logger, config, address)),
      ),
  );

  // we need to fetch and filter trc20 transactions from another endpoint
  // doc https://developers.tron.network/reference/get-trc20-transaction-info-by-account-address

  const callTrc20Endpoint = async () =>
    await getAllTransactions<Trc20API>(
      logger,
      config,
      `${getBaseApiUrl(config)}/v1/accounts/${addr}/transactions/trc20?${queryParams}&get_detail=true`,
      shouldFetchMoreTxs,
      getTrc20,
    );

  type Acc = {
    txs: Trc20API[];
    invalids: number[];
  };

  function isValid(tx: Trc20API): boolean {
    const ret = tx?.detail?.ret;
    return Array.isArray(ret) && ret.length > 0;
  }

  function getInvalidTxIndexes(txs: Trc20API[]): number[] {
    const invalids: number[] = [];
    for (let i = 0; i < txs.length; i++) {
      if (!isValid(txs[i])) {
        invalids.push(i);
      }
    }
    txs.filter(tx => !isValid(tx)).map((_tx, index) => index);
    return invalids;
  }

  function assert(predicate: boolean, message: string) {
    if (!predicate) {
      throw new Error(message);
    }
  }

  // Merge the two results
  function mergeAccs(acc1: Acc, acc2: Acc): Acc {
    assert(acc1.txs.length === acc2.txs.length, "accs should have the same length");
    const accRet: Acc = { txs: acc1.txs, invalids: [] };
    acc1.invalids.forEach(invalidIndex => {
      acc2.invalids.includes(invalidIndex)
        ? accRet.invalids.push(invalidIndex)
        : (accRet.txs[invalidIndex] = acc2.txs[invalidIndex]);
    });
    return accRet;
  }

  // see LIVE-18992 for an explanation to why we need this
  async function getTrc20TxsWithRetry(acc: Acc | null, times: number): Promise<Trc20API[]> {
    assert(
      times > 0,
      "getTrc20TxsWithRetry: couldn't fetch trc20 transactions after several attempts",
    );
    const ret = await callTrc20Endpoint();
    const thisAcc: Acc = {
      txs: ret,
      invalids: getInvalidTxIndexes(ret),
    };
    const newAcc = acc ? mergeAccs(acc, thisAcc) : thisAcc;
    if (newAcc.invalids.length === 0) {
      return newAcc.txs;
    } else {
      logger(
        "coin-tron",
        `getTrc20TxsWithRetry: got ${newAcc.invalids.length} invalid trc20 transactions, retrying...`,
      );
      return await getTrc20TxsWithRetry(newAcc, times - 1);
    }
  }

  const trc20Txs = await resolveMissingTokenAddresses(
    logger,
    config,
    compact(
      (await getTrc20TxsWithRetry(null, 3)).map(tx => formatTrongridTrc20TxResponse(logger, tx)),
    ),
  );
  const trc20TxIds = new Set(trc20Txs.map(t => t.txID));
  const nativeDeduped = compact(nativeTxs)
    .filter(tx => !trc20TxIds.has(tx.txID))
    .filter(tx => !isSuccessfulTriggerSmartContract(tx));

  const txInfos: TrongridTxInfo[] = nativeDeduped
    .concat(trc20Txs)
    .sort((a, b) => b.date.getTime() - a.date.getTime());
  return txInfos;
}

export const getContractUserEnergyRatioConsumption = async (
  logger: Logger,
  config: TronCoinConfig,
  address: string,
): Promise<number> => {
  const result = await fetchTronContract(logger, config, address);
  if (result) {
    const { consume_user_resource_percent } = result;
    return consume_user_resource_percent;
  }
  return 0;
};

export const fetchTronContract = async (
  logger: Logger,
  config: TronCoinConfig,
  addr: string,
): Promise<Record<string, any> | undefined> => {
  // An address that holds no contract comes back as an empty object, which is the `undefined` case
  // below. A transport failure is not evidence about the address, so it propagates rather than
  // being reported as "not a contract" — validation would otherwise reject a legitimate TRC-20 send.
  const data = await post(logger, config, `/wallet/getcontract`, {
    value: decode58Check(addr),
  });
  return Object.keys(data).length !== 0 ? data : undefined;
};

export const getTronAccountNetwork = async (
  logger: Logger,
  config: TronCoinConfig,
  address: string,
): Promise<NetworkInfo> => {
  const result = await fetch(
    logger,
    config,
    `/wallet/getaccountresource?address=${encodeURIComponent(decode58Check(address))}`,
  );
  const {
    freeNetUsed = 0,
    freeNetLimit = 0,
    NetUsed = 0,
    NetLimit = 0,
    EnergyUsed = 0,
    EnergyLimit = 0,
  } = result;
  return {
    family: "tron",
    freeNetUsed: new BigNumber(freeNetUsed),
    freeNetLimit: new BigNumber(freeNetLimit),
    netUsed: new BigNumber(NetUsed),
    netLimit: new BigNumber(NetLimit),
    energyUsed: new BigNumber(EnergyUsed),
    energyLimit: new BigNumber(EnergyLimit),
  };
};

const accountNameKey = (config: TronCoinConfig, addr: string): string =>
  `${config.explorer.url}:${addr}`;

/** The network-wide figures that turn staked TRX into energy; `address` may be any account. */
export const getEnergyStakeTotals = async (
  logger: Logger,
  config: TronCoinConfig,
  address: string,
): Promise<{ limit: BigNumber; weight: BigNumber } | undefined> => {
  const { TotalEnergyLimit, TotalEnergyWeight } = await fetch(
    logger,
    config,
    `/wallet/getaccountresource?address=${encodeURIComponent(decode58Check(address))}`,
  );
  const limit = new BigNumber(TotalEnergyLimit);
  const weight = new BigNumber(TotalEnergyWeight);
  return limit.isGreaterThan(0) && weight.isGreaterThan(0) ? { limit, weight } : undefined;
};

// cache for account names (name is unchanged over time)
export const accountNamesCache = makeLRUCache(
  async (
    logger: Logger,
    config: TronCoinConfig,
    addr: string,
  ): Promise<string | null | undefined> => getAccountName(logger, config, addr),
  (_logger: Logger, config: TronCoinConfig, addr: string) => accountNameKey(config, addr),
  hours(3, 300),
);

export const getAccountName = async (
  logger: Logger,
  config: TronCoinConfig,
  addr: string,
): Promise<string | null | undefined> => {
  const tronAcc = await fetchTronAccount(logger, config, addr);
  const acc = tronAcc[0];
  const accountName: string | null | undefined =
    acc && acc.account_name ? hexToAscii(acc.account_name) : undefined;
  accountNamesCache.hydrate(accountNameKey(config, addr), accountName); // put it in cache

  return accountName;
};

const superRepresentativesCache = makeLRUCache(
  async (logger: Logger, config: TronCoinConfig): Promise<SuperRepresentative[]> => {
    const superRepresentatives = await fetchSuperRepresentatives(logger, config);
    logger(
      "tron/superRepresentatives",
      "loaded " + superRepresentatives.length + " super representatives",
    );
    return superRepresentatives;
  },
  (_logger: Logger, config: TronCoinConfig) => config.explorer.url,
  hours(1, 300),
);

export const getTronSuperRepresentatives = async (
  logger: Logger,
  config: TronCoinConfig,
): Promise<SuperRepresentative[]> => {
  return await superRepresentativesCache(logger, config);
};

export const hydrateSuperRepresentatives = (
  logger: Logger,
  config: TronCoinConfig,
  list: SuperRepresentative[],
) => {
  logger("tron/superRepresentatives", "hydrate " + list.length + " super representatives");
  superRepresentativesCache.hydrate(config.explorer.url, list);
};

const fetchSuperRepresentatives = async (
  logger: Logger,
  config: TronCoinConfig,
): Promise<SuperRepresentative[]> => {
  const result = await fetch<{ witnesses: SuperRepresentative[] }>(
    logger,
    config,
    `/wallet/listwitnesses`,
  );
  const sorted = result.witnesses.sort((a, b) => b.voteCount - a.voteCount);
  const superRepresentatives = sorted.map(w => ({
    ...w,
    address: encode58Check(w.address),
    voteCount: w.voteCount || 0,
    isJobs: w.isJobs || false,
  }));
  hydrateSuperRepresentatives(logger, config, superRepresentatives); // put it in cache

  return superRepresentatives;
};

export const getNextVotingDate = async (logger: Logger, config: TronCoinConfig): Promise<Date> => {
  const { num } = await fetch(logger, config, `/wallet/getnextmaintenancetime`);
  return new Date(num);
};

export const getTronSuperRepresentativeData = async (
  logger: Logger,
  config: TronCoinConfig,
  max: number | null | undefined,
): Promise<SuperRepresentativeData> => {
  const list = await getTronSuperRepresentatives(logger, config);
  const nextVotingDate = await getNextVotingDate(logger, config);
  return {
    list: max ? take(list, max) : list,
    totalVotes: sumBy(list, "voteCount"),
    nextVotingDate,
  };
};

export const voteTronSuperRepresentatives = async (
  logger: Logger,
  config: TronCoinConfig,
  ownerAddress: string,
  votes: Vote[],
): Promise<SendTransactionDataSuccess> => {
  const payload = {
    owner_address: decode58Check(ownerAddress),
    votes: votes.map(v => ({
      vote_address: decode58Check(v.address),
      vote_count: v.voteCount,
    })),
  };
  return await post(logger, config, `/wallet/votewitnessaccount`, payload);
};

export const getUnwithdrawnReward = async (
  logger: Logger,
  config: TronCoinConfig,
  addr: string,
): Promise<BigNumber> => {
  try {
    const { reward = 0 } = await fetch(
      logger,
      config,
      `/wallet/getReward?address=${encodeURIComponent(decode58Check(addr))}`,
    );
    return new BigNumber(reward);
  } catch {
    return Promise.resolve(new BigNumber(0));
  }
};

export const claimRewardTronTransaction = async (
  logger: Logger,
  config: TronCoinConfig,
  ownerAddress: string,
): Promise<SendTransactionDataSuccess> => {
  const url = `/wallet/withdrawbalance`;
  const data = {
    owner_address: decode58Check(ownerAddress),
  };
  const result = await post(logger, config, url, data);
  return result;
};
