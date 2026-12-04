import { promiseAllBatched } from "@ledgerhq/coin-module-framework/promises";
import { Cell, type Slice } from "@ton/core";
import chunk from "lodash/chunk";
import type { TonCoinConfig } from "../config";
import { JettonOpCode } from "../constants";
import { fetchTraces } from "../network";
import type { TonTrace, TonTraceNode, TonTraceTransaction, TonTransaction } from "../network/types";
import { toIndexerRaw } from "./address";
import { loadSnakeBytes } from "./forwardPayload";

const TRACES_PER_REQUEST = 20;
const TRACE_REQUESTS_IN_FLIGHT = 3;
const QUERY_ID_BITS = 64;
const BINARY_COMMENT_PREFIX = 0xff;

type TonMessage = TonTransaction["out_msgs"][number];

export type TransferOrder = { tx: TonTransaction; traceId: string | undefined };

export type RejectedJettonTransfer = {
  jettonWallet: string;
  amount: bigint;
  destination: string;
  comment: string;
  rejection: TonTraceTransaction;
};

export async function fetchTracesById(
  config: TonCoinConfig,
  traceIds: Iterable<string>,
): Promise<Map<string, TonTrace>> {
  const batches = chunk([...new Set(traceIds)], TRACES_PER_REQUEST);
  const traces = await promiseAllBatched(TRACE_REQUESTS_IN_FLIGHT, batches, batch =>
    fetchTraces(config, batch),
  );
  return new Map(traces.flat().map(trace => [trace.trace_id, trace]));
}

export function findParent(root: TonTraceNode, txHash: string): TonTraceNode | undefined {
  const stack = [root];
  for (let node = stack.pop(); node; node = stack.pop()) {
    for (const child of node.children ?? []) {
      if (child.tx_hash === txHash) return node;
      stack.push(child);
    }
  }
  return undefined;
}

function findNode(root: TonTraceNode, txHash: string): TonTraceNode | undefined {
  if (root.tx_hash === txHash) return root;
  return findParent(root, txHash)?.children?.find(child => child.tx_hash === txHash);
}

const hasOpcode = (
  message: Pick<TonMessage, "opcode"> | null | undefined,
  opcode: JettonOpCode,
): boolean => !!message?.opcode && Number(message.opcode) === opcode;

const settledOr = <T>(trace: TonTrace, settled: T): T | undefined =>
  trace.is_incomplete ? undefined : settled;

const isCommitted = (tx: TonTraceTransaction | undefined): tx is TonTraceTransaction =>
  tx?.mc_block_seqno !== undefined && tx.mc_block_seqno !== null;

/**
 * Whether the receiving jetton wallet rejected a listed transfer's `internal_transfer`, as
 * toncenter's own classifier reads a failed transfer. Read from committed transactions only, an
 * answer never changes; `undefined` until the delivery is committed.
 */
export function jettonDeliveryFailed(trace: TonTrace, transferTxHash: string): boolean | undefined {
  const deliveryNode = findNode(trace.trace, transferTxHash)?.children?.find(child =>
    hasOpcode(trace.transactions[child.tx_hash]?.in_msg, JettonOpCode.InternalTransfer),
  );
  if (!deliveryNode) return settledOr(trace, false);
  const delivery = trace.transactions[deliveryNode.tx_hash];
  if (!isCommitted(delivery)) return undefined;
  return delivery.description.aborted;
}

type DecodedTransfer = Pick<RejectedJettonTransfer, "amount" | "destination" | "comment">;

function soleJettonTransferOrder(
  tx: TonTransaction,
): { messageHash: string; jettonWallet: string; transfer: DecodedTransfer } | undefined {
  const orders = tx.out_msgs.filter(message => hasOpcode(message, JettonOpCode.Transfer));
  const [order] = orders;
  if (orders.length !== 1 || !order.destination || !order.message_content?.body) return undefined;
  const transfer = decodeJettonTransfer(order.message_content.body);
  return transfer && { messageHash: order.hash, jettonWallet: order.destination, transfer };
}

/** The transactions that ordered exactly one jetton transfer, with the trace that ran it once indexed. */
export const jettonTransferOrders = (transactions: TonTransaction[]): TransferOrder[] =>
  transactions.flatMap(tx =>
    soleJettonTransferOrder(tx) ? [{ tx, traceId: tx.trace_id || undefined }] : [],
  );

/**
 * The jetton transfer `tx` ordered and its own jetton wallet rejected (TEP-74: not enough jettons,
 * or not enough TON to forward): the indexer lists no transfer for it. `null` when there is none,
 * `undefined` until the jetton wallet's transaction is committed.
 */
export function rejectedJettonTransfer(
  tx: TonTransaction,
  trace: TonTrace,
): RejectedJettonTransfer | null | undefined {
  const order = soleJettonTransferOrder(tx);
  if (!order) return null;

  const execution = findNode(trace.trace, tx.hash)?.children?.find(
    child => child.in_msg_hash === order.messageHash,
  );
  const rejection = execution && trace.transactions[execution.tx_hash];
  if (!rejection) return settledOr(trace, null);
  if (!isCommitted(rejection)) return undefined;
  if (!rejection.description.aborted) return null;

  return { jettonWallet: order.jettonWallet, ...order.transfer, rejection };
}

// TEP-74 `transfer`: https://github.com/ton-blockchain/TEPs/blob/master/text/0074-jettons-standard.md
function decodeJettonTransfer(body: string): DecodedTransfer | undefined {
  try {
    const slice = Cell.fromBase64(body).beginParse();
    if (slice.loadUint(32) !== JettonOpCode.Transfer) return undefined;
    slice.skip(QUERY_ID_BITS);
    const amount = slice.loadCoins();
    const destination = toIndexerRaw(slice.loadAddress());
    slice.loadMaybeAddress();
    slice.loadMaybeRef();
    slice.loadCoins();
    const forwardPayload = slice.loadBit() ? slice.loadRef().beginParse() : slice;
    return { amount, destination, comment: commentOf(forwardPayload) };
  } catch {
    return undefined;
  }
}

function commentOf(payload: Slice): string {
  try {
    const isComment = payload.remainingBits >= 32 && payload.loadUint(32) === 0;
    if (!isComment) return "";
    const comment = loadSnakeBytes(payload);
    return comment[0] === BINARY_COMMENT_PREFIX ? "" : comment.toString("utf-8");
  } catch {
    return "";
  }
}
