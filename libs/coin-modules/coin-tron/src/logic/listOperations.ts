import type { Operation, Page } from "@ledgerhq/coin-module-framework/api/index";
import { promiseAllBatched } from "@ledgerhq/coin-module-framework/promises";
import type { Logger } from "@ledgerhq/coin-module-framework/config";
import BigNumber from "bignumber.js";
import type { TronCoinConfig } from "../config";
import {
  fetchTronAccountTxsEndpointFirstPage,
  fetchTronAccountTxsEndpointPage,
  fetchTronAccountTxsPage,
  getBlock,
  getTransactionInfoById,
} from "../network";
import type {
  FetchTxsPageParams,
  InternalTransferTx,
  TxEndpoint,
  TxEndpointPage,
} from "../network";
import {
  fromTrongridTxInfoToOperation,
  hasUnresolvedTokenReference,
} from "../network/trongrid/trongrid-adapters";
import type { Block } from "../network/types";
import type { TrongridTxInfo } from "../types";
import { compareTxsByTimestamp, pageBoundary, parseCursor, stepPast, walksBefore } from "./cursor";
import type { Order } from "./cursor";
import { TronEmptyPage, TronMissingReceipt, TronPageServedTwice } from "../types/errors";
import { aggregateTrc20Transfers } from "./aggregateTrc20Transfers";
import { readInternalTransfers } from "./internalTransfers";
import type { InternalTransfer } from "./internalTransfers";

// A page is cut only between block timestamps, so a transaction is never split across pages.

const TX_ENDPOINTS: readonly TxEndpoint[] = ["native", "trc20", "internal"];
const ACCOUNT_TX_ENDPOINTS: readonly TxEndpoint[] = ["native", "trc20"];

const RECEIPT_GRACE_PERIOD_MS = 10 * 60 * 1000;

export type ListOperationsOptions = {
  limit: number;
  minTimestamp: number;
  order: Order;
  cursor?: string;
};

export async function listOperations(
  logger: Logger,
  config: TronCoinConfig,
  address: string,
  options: ListOperationsOptions,
): Promise<Page<Operation>> {
  const { limit, order, cursor } = options;
  const start = parseCursor(cursor);

  const params: FetchTxsPageParams = {
    limit,
    minTimestamp: order === "asc" ? (start ?? options.minTimestamp) : options.minTimestamp,
    maxTimestamp: order === "asc" ? undefined : (start ?? undefined),
    order,
  };
  const firstPages = await fetchTronAccountTxsPage(logger, config, address, params);
  const fetchedPages = await mapEndpoints(endpoint =>
    skipEmptyLinkedPages(logger, config, endpoint, firstPages[endpoint], new Set()),
  );
  const pages =
    start === null
      ? fetchedPages
      : await checkCursorPages(logger, config, address, params, fetchedPages, cursor);

  const { txs, internalTransferTxs, next } = await cutPage(logger, config, address, order, pages);
  const summedTxs = aggregateTrc20Transfers(txs, address);
  const internalTxs = await readInternalTransfersOf(
    logger,
    config,
    address,
    internalTransferTxs,
    txs,
  );
  // A stable sort: a transaction's internal transfers follow the operations of its timestamp.
  const pageTxs = [...summedTxs, ...internalTxs].sort(compareTxsByTimestamp(order));
  return { items: await toOperations(logger, config, address, pageTxs), next };
}

/**
 * TronGrid sometimes answers an empty page by mistake. Under a cursor, empty native and TRC20 pages
 * are read once more when internal records remain: still empty, the stretch is internal-only.
 */
async function checkCursorPages(
  logger: Logger,
  config: TronCoinConfig,
  address: string,
  params: FetchTxsPageParams,
  pages: Record<TxEndpoint, TxEndpointPage>,
  cursor: string | undefined,
): Promise<Record<TxEndpoint, TxEndpointPage>> {
  const isEmpty = (endpoint: TxEndpoint) => pages[endpoint].rawTimestamps.length === 0;
  if (!ACCOUNT_TX_ENDPOINTS.every(isEmpty)) return pages;
  if (isEmpty("internal")) {
    throw new TronEmptyPage(
      `TronGrid returned empty page for cursor ${cursor} — transient failure, retry required`,
    );
  }
  const [native, trc20] = await Promise.all(
    ACCOUNT_TX_ENDPOINTS.map(async endpoint => {
      const page = await fetchTronAccountTxsEndpointFirstPage(
        logger,
        config,
        address,
        endpoint,
        params,
      );
      return skipEmptyLinkedPages(logger, config, endpoint, page, new Set());
    }),
  );
  return { ...pages, native, trc20 };
}

async function mapEndpoints<T>(
  read: (endpoint: TxEndpoint) => Promise<T>,
): Promise<Record<TxEndpoint, T>> {
  const [native, trc20, internal] = await Promise.all(TX_ENDPOINTS.map(read));
  return { native, trc20, internal };
}

type PageContent = { txs: TrongridTxInfo[]; internalTransferTxs: InternalTransferTx[] };

const keepAll = () => true;

/**
 * The page's records whose timestamp passes `keep`. The internal-transactions endpoint is cut by
 * the same rule as the others, so an internal transfer is listed on the page of the transaction
 * that made it, and only there.
 */
function pageContent(page: TxEndpointPage, keep: (timestamp: number) => boolean): PageContent {
  return {
    txs: page.txs.filter(tx => keep(tx.date.getTime())),
    internalTransferTxs: (page.internalTransferTxs ?? []).filter(tx => keep(tx.date.getTime())),
  };
}

/**
 * The TRX (or TRC10) contracts moved to or from the account, read from the receipts of the
 * transactions the internal-transactions endpoint lists: its records have no block number. Each
 * value moved gives an operation of its own, under the transaction's hash, with no fee — the
 * transaction's sender already paid for its execution.
 *
 * One receipt per transaction is the only request made: the receipt says whether the transaction
 * succeeded, and the sender comes from the transaction when the page lists it too.
 */
async function readInternalTransfersOf(
  logger: Logger,
  config: TronCoinConfig,
  address: string,
  internalTransferTxs: InternalTransferTx[],
  listedTxs: TrongridTxInfo[],
): Promise<TrongridTxInfo[]> {
  const txsById = new Map(internalTransferTxs.map(tx => [tx.txID, tx]));
  const listedById = new Map(listedTxs.map(tx => [tx.txID, tx]));
  const perTx = await promiseAllBatched(3, [...txsById.values()], async ({ txID, date }) => {
    const receipt = await getTransactionInfoById(logger, config, txID);
    if (receipt?.blockNumber === undefined) {
      const mayStillBeIndexed = Date.now() - date.getTime() < RECEIPT_GRACE_PERIOD_MS;
      if (mayStillBeIndexed) {
        throw new TronMissingReceipt(`No receipt yet for transaction ${txID}, retry required`);
      }
      logger("tron-error", "skipping internal transfers of a transaction without receipt", {
        txID,
      });
      return [];
    }
    // A failed transaction's revert undoes every value its contracts moved.
    if (receipt.receipt?.result !== undefined && receipt.receipt.result !== "SUCCESS") return [];

    const listed = listedById.get(txID);
    const sender = listed?.feesPayer ?? listed?.from;
    const parent: InternalTransferParent = {
      txID,
      date,
      blockHeight: receipt.blockNumber,
      type: listed?.type === "CreateSmartContract" ? "CreateSmartContract" : "TriggerSmartContract",
      ...(sender ? { feesPayer: sender } : {}),
    };
    const accountTransfers = readInternalTransfers(logger, receipt).filter(
      ({ from, to }) => from === address || to === address,
    );
    if (accountTransfers.length === 0) {
      logger("tron-error", "receipt has no internal transfer of the account TronGrid listed", {
        txID,
      });
    }
    return accountTransfers
      .filter(({ from, to }) => from !== to)
      .map(transfer => toInternalTxInfo(parent, transfer));
  });
  return perTx.flat();
}

type InternalTransferParent = Pick<
  TrongridTxInfo,
  "txID" | "date" | "blockHeight" | "type" | "feesPayer"
>;

function toInternalTxInfo(
  parent: InternalTransferParent,
  { index, from, to, amount, tokenId }: InternalTransfer,
): TrongridTxInfo {
  return {
    ...parent,
    from,
    to,
    value: new BigNumber(amount.toString()),
    fee: new BigNumber(0),
    hasFailed: false,
    internalIndex: index,
    ...(tokenId ? { tokenType: "trc10", tokenId } : {}),
  };
}

async function cutPage(
  logger: Logger,
  config: TronCoinConfig,
  address: string,
  order: Order,
  pages: Record<TxEndpoint, TxEndpointPage>,
): Promise<PageContent & { next: string | undefined }> {
  const merge = (contents: Record<TxEndpoint, PageContent>): PageContent => ({
    txs: mergeEndpoints(order, address, contents.native.txs, contents.trc20.txs),
    internalTransferTxs: contents.internal.internalTransferTxs,
  });
  const cut = (keep: (timestamp: number) => boolean) =>
    merge({
      native: pageContent(pages.native, keep),
      trc20: pageContent(pages.trc20, keep),
      internal: pageContent(pages.internal, keep),
    });

  const boundary = pageBoundary(
    order,
    TX_ENDPOINTS.map(endpoint => pages[endpoint]),
  );
  if (boundary === undefined) {
    return { ...cut(keepAll), next: undefined };
  }

  const isBeforeBoundary = (ts: number) => walksBefore(order, ts, boundary);
  if (TX_ENDPOINTS.some(endpoint => pages[endpoint].rawTimestamps.some(isBeforeBoundary))) {
    return { ...cut(isBeforeBoundary), next: String(boundary) };
  }

  const groups = await mapEndpoints(endpoint =>
    readWholeTimestampGroup(logger, config, endpoint, pages[endpoint], boundary),
  );
  const hasMore = TX_ENDPOINTS.some(endpoint => groups[endpoint].hasMore);
  return {
    ...merge(groups),
    next: hasMore ? String(stepPast(order, boundary)) : undefined,
  };
}

async function readWholeTimestampGroup(
  logger: Logger,
  config: TronCoinConfig,
  endpoint: TxEndpoint,
  firstPage: TxEndpointPage,
  timestamp: number,
  followed: Set<string> = new Set(),
): Promise<PageContent & { hasMore: boolean }> {
  const group = pageContent(firstPage, ts => ts === timestamp);
  if (firstPage.rawTimestamps.some(ts => ts !== timestamp)) return { ...group, hasMore: true };
  if (firstPage.next === undefined) return { ...group, hasMore: false };

  const nextPage = await followNext(logger, config, endpoint, firstPage.next, followed);
  const rest = await readWholeTimestampGroup(
    logger,
    config,
    endpoint,
    nextPage,
    timestamp,
    followed,
  );
  return {
    txs: [...group.txs, ...rest.txs],
    internalTransferTxs: [...group.internalTransferTxs, ...rest.internalTransferTxs],
    hasMore: rest.hasMore,
  };
}

async function skipEmptyLinkedPages(
  logger: Logger,
  config: TronCoinConfig,
  endpoint: TxEndpoint,
  page: TxEndpointPage,
  followed: Set<string>,
): Promise<TxEndpointPage> {
  if (page.rawTimestamps.length > 0 || page.next === undefined) return page;
  const nextPage = await followNext(logger, config, endpoint, page.next, followed);
  return skipEmptyLinkedPages(logger, config, endpoint, nextPage, followed);
}

function followNext(
  logger: Logger,
  config: TronCoinConfig,
  endpoint: TxEndpoint,
  next: string,
  followed: Set<string>,
): Promise<TxEndpointPage> {
  if (followed.has(next)) {
    throw new TronPageServedTwice(`TronGrid served the ${endpoint} page ${next} twice`);
  }
  followed.add(next);
  return fetchTronAccountTxsEndpointPage(logger, config, endpoint, next);
}

function mergeEndpoints(
  order: Order,
  address: string,
  nativeTxs: TrongridTxInfo[],
  trc20Txs: TrongridTxInfo[],
): TrongridTxInfo[] {
  const trc20TxIds = new Set(trc20Txs.map(tx => tx.txID));
  const txIdsWithTokenCallValue = new Set(
    nativeTxs.filter(tx => tx.isCallValue && tx.idSuffix !== undefined).map(tx => tx.txID),
  );
  const nativeTxsToList = nativeTxs.flatMap(tx => {
    if (tx.isCallValue) {
      return toListedCallValue(
        tx,
        address,
        trc20TxIds.has(tx.txID),
        txIdsWithTokenCallValue.has(tx.txID),
      );
    }
    return trc20TxIds.has(tx.txID) ? [] : [tx];
  });
  // Consumers charge a transaction's fee through its native operation when it has one, as for
  // coin-evm, and otherwise through its first token operation: the TRX call value takes the fee
  // off the call's TRC20 records.
  const txIdsWithNativeFee = new Set(
    nativeTxsToList.filter(tx => tx.idSuffix === CALL_VALUE_SUFFIX).map(tx => tx.txID),
  );
  const trc20TxsToList = trc20Txs.map(tx =>
    txIdsWithNativeFee.has(tx.txID) ? { ...tx, fee: new BigNumber(0) } : tx,
  );
  return [...nativeTxsToList, ...trc20TxsToList].sort(compareTxsByTimestamp(order));
}

const CALL_VALUE_SUFFIX = "call-value";

/**
 * A call's value, listed for its sender or its contract only. A call the TRC20 endpoint lists too
 * keeps the transaction id on its TRC20 record: the TRX attached becomes an operation of its own,
 * which carries the fee. With no TRX attached, that operation is only kept to carry the fee away
 * from a TRC10 call value, whose operation has none.
 */
function toListedCallValue(
  tx: TrongridTxInfo,
  address: string,
  hasTrc20Record: boolean,
  hasTokenCallValue: boolean,
): TrongridTxInfo[] {
  if (tx.from !== address && tx.to !== address) return [];
  if (tx.idSuffix !== undefined || !hasTrc20Record) return [tx];
  if ((!tx.value || tx.value.isZero()) && !hasTokenCallValue) return [];
  return [{ ...tx, idSuffix: CALL_VALUE_SUFFIX }];
}

async function toOperations(
  logger: Logger,
  config: TronCoinConfig,
  address: string,
  txs: TrongridTxInfo[],
): Promise<Operation[]> {
  const emittableTxs = txs.filter(tx => {
    if (!hasUnresolvedTokenReference(tx)) return true;
    logger("tron-error", `dropping ${tx.tokenType} operation without asset reference`, {
      txID: tx.txID,
    });
    return false;
  });

  const blocksByHeight = new Map<number, Block>();
  const uniqueHeights = Array.from(
    new Set(
      emittableTxs.map(tx => tx.blockHeight).filter((h): h is number => typeof h === "number"),
    ),
  );

  await promiseAllBatched(5, uniqueHeights, async height => {
    const fetchedBlock = await getBlock(logger, config, height);
    blocksByHeight.set(height, fetchedBlock);
  });

  return emittableTxs.map(tx => {
    const height = tx.blockHeight;
    if (typeof height !== "number") {
      throw new Error(`Transaction ${tx.txID} has no block height`);
    }
    const txBlock = blocksByHeight.get(height);
    if (!txBlock) {
      throw new Error(`Block ${height} not found for transaction ${tx.txID}`);
    }
    return fromTrongridTxInfoToOperation(tx, txBlock, address);
  });
}
