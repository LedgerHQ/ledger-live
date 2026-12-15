import { ListOperationsOptions, Operation, Page } from "@ledgerhq/coin-module-framework/api/index";
import BigNumber from "bignumber.js";
import type { CosmosCoinConfig } from "../../config";
import { CosmosAPI } from "../../network/Cosmos";
import { toOperationExtraRaw } from "../../serialization";
import { feesPayerOf } from "./feesPayer";
import { CosmosParsedOperation, parseCosmosOperations } from "./txToOps";
import { CosmosTx } from "../../types";

// Default page size when the caller gives no limit — bounds the fetch instead of the full history.
const PAGE_SIZE = 100;

// The generic framework re-adds the fee to value for these outgoing native types, but the parser
// already folds it into op.value — so emit value excluding fee to avoid double-counting.
const FEE_READDED_BY_FRAMEWORK = new Set(["OUT", "DELEGATE", "UNDELEGATE", "REDELEGATE"]);

type MessageOwners = { from_address?: string; delegator_address?: string; sender?: string };
type TxMessage = MessageOwners & { msg?: MessageOwners };

function isSentBy(tx: CosmosTx, address: string): boolean {
  return tx.tx.body.messages.some((message: TxMessage) => {
    const { from_address, delegator_address, sender } = message.msg ?? message;
    return [from_address, delegator_address, sender].includes(address);
  });
}

function isCreditedTo(tx: CosmosTx, address: string): boolean {
  return tx.events.some(
    event =>
      event.type === "transfer" &&
      event.attributes.some(attr => attr.key === "recipient" && attr.value === address),
  );
}

function toOperation(op: CosmosParsedOperation, feesPayer: string | undefined): Operation {
  const details = toOperationExtraRaw(op.extra) as Record<string, unknown>;
  const value = op.hasFailed
    ? new BigNumber(0)
    : FEE_READDED_BY_FRAMEWORK.has(op.type)
      ? op.value.minus(op.fee)
      : op.value;
  const { familyExtra } = op.extra;
  if (familyExtra) {
    const rawFamilyExtra: Record<string, unknown> = {};
    if (familyExtra.validators && familyExtra.validators.length > 0) {
      rawFamilyExtra.validators = familyExtra.validators.map(v => ({
        address: v.address,
        amount: v.amount.toString(),
      }));
      const primary = familyExtra.validators[0];
      details.stake = {
        address: primary.address,
        amount: BigInt(primary.amount.integerValue().toFixed()),
      };
    }
    if (familyExtra.sourceValidator) {
      rawFamilyExtra.sourceValidator = familyExtra.sourceValidator;
    }
    if (Object.keys(rawFamilyExtra).length > 0) {
      details.familyExtra = rawFamilyExtra;
    }
  }
  return {
    id: op.hash,
    type: op.type,
    senders: op.senders,
    recipients: op.recipients,
    value: BigInt(value.integerValue().toFixed()),
    // Single-asset module — every op reported native (IBC/token denoms not surfaced).
    asset: { type: "native" },
    ...(Object.keys(details).length > 0 ? { details } : {}),
    tx: {
      hash: op.hash,
      block: {
        height: op.blockHeight,
        hash: "", // block hash is not returned by the tx-list endpoint
        time: op.date,
      },
      fees: BigInt(op.fee.integerValue().toFixed()),
      feesAsset: { type: "native" },
      ...(feesPayer ? { feesPayer } : {}),
      date: op.date,
      failed: op.hasFailed,
    },
  };
}

/**
 * Paginated operation history. The cursor is a transaction-space offset, not op-space: `txToOps`
 * drops unknown message types, so an op-space offset would outrun the ops and skip txs.
 */
export async function listOperations(
  config: CosmosCoinConfig,
  api: CosmosAPI,
  address: string,
  options: ListOperationsOptions,
): Promise<Page<Operation>> {
  // Backend pages newest-first with a forward-only cursor, so asc can't be honored across pages.
  if (options.order === "asc") {
    throw new Error("ascending order is not supported");
  }

  const unitCode = config.denom;

  const offset = options.cursor ? Math.max(0, Number.parseInt(options.cursor, 10) || 0) : 0;
  const limit = options.limit ?? PAGE_SIZE;
  // offset+limit per stream: the merged top-N is a subset of each stream's top-N, so it's the exact page.
  const count = offset + limit;

  const { streams } = await api.getTransactionsPage(address, count);

  // sender + recipient + fee payer streams overlap, so dedupe on tx hash.
  const deduped = new Map<string, CosmosTx>();
  for (const tx of streams.flatMap(stream => stream.txs)) {
    if (!deduped.has(tx.txhash)) {
      deduped.set(tx.txhash, tx);
    }
  }
  const uniqueTxs = [...deduped.values()];

  // A stream is done once it has no more results or its window already reaches below minHeight:
  // everything older it could still return is below the floor. One stream past the floor says
  // nothing about the others.
  const hasOlderToFetch = streams.some(
    stream => stream.hasMore && !stream.txs.some(tx => Number(tx.height) < options.minHeight),
  );

  const sortedTxs = uniqueTxs
    .filter(tx => Number(tx.height) >= options.minHeight)
    .sort((a, b) => {
      const diff = Number(a.height) - Number(b.height);
      if (diff !== 0) return -diff; // newest first
      // Tie-break equal heights by hash so the order is deterministic across re-fetches.
      if (a.txhash < b.txhash) return -1;
      if (a.txhash > b.txhash) return 1;
      return 0;
    });

  // Slice in tx-space, then parse and filter — a drop shortens a page but never skips.
  const pageTxs = sortedTxs.slice(offset, offset + limit);
  const sentHashes = new Set(pageTxs.filter(tx => isSentBy(tx, address)).map(tx => tx.txhash));
  const creditedHashes = new Set(
    pageTxs.filter(tx => isCreditedTo(tx, address)).map(tx => tx.txhash),
  );
  // The fee payer stream also returns txs other accounts sent and we only sponsored: keep those only
  // when they credit the address (incoming transfer, or a reward paid to its withdraw address).
  const feesPayerByHash = new Map(
    pageTxs.map(tx => [tx.txhash, feesPayerOf(tx.tx.auth_info?.fee, tx.tx.body?.messages?.[0])]),
  );
  const items = parseCosmosOperations({ address, unitCode }, pageTxs)
    .filter(op => {
      if (sentHashes.has(op.hash)) return true;
      if (op.hasFailed) return false;
      return op.type === "IN" || (op.type === "REWARD" && creditedHashes.has(op.hash));
    })
    .map(op => toOperation(op, feesPayerByHash.get(op.hash)));
  // Key `next` on the floor, not page fullness, so a short page from parse-drops still advances.
  const next =
    offset + limit < sortedTxs.length || hasOlderToFetch ? String(offset + limit) : undefined;

  return { items, next };
}
