import type {
  ListOperationsOptions,
  Operation,
  Page,
  PendingOperation,
} from "@ledgerhq/coin-module-framework/api/types";
import type { ZcashContext } from "../config";
import { fetchAddressTxs, type ExplorerTx } from "../network/explorer";

const distinct = (values: (string | null | undefined)[]): string[] => [
  ...new Set(values.filter((value): value is string => !!value)),
];

function sumByAddress(entries: { address?: string | null; value?: string | null }[]) {
  const totals: Record<string, bigint> = {};
  for (const { address, value } of entries) {
    if (!address || !value) continue;
    totals[address] = (totals[address] ?? 0n) + BigInt(value);
  }
  return totals;
}

/**
 * The operation a transaction makes on `address`, or `undefined` when it does not move its funds:
 * coin-bitcoin's per-address semantics (framework convention, an `OUT` value excludes the fee).
 * - `OUT`: the address sent funds to others; `value` = what left it minus the fee.
 * - `FEES`: what left the address does not exceed the fee; `value` = 0.
 * - `IN`: the address received more than it spent; `value` = the net amount received.
 *
 * Transparent movements only: what a transaction moves through a shielded pool is invisible to the
 * explorer, and belongs to the account layer (ADR-064).
 */
export function toPendingOperation(
  tx: ExplorerTx,
  address: string,
  fallbackDate: Date,
): PendingOperation | undefined {
  const fees = BigInt(tx.fees);
  const spent = sumByAddress(tx.inputs)[address] ?? 0n;
  const received = sumByAddress(tx.outputs)[address] ?? 0n;
  if (spent === 0n && received === 0n) return undefined;

  const debit = spent - received;
  const senders = distinct(tx.inputs.map(input => input.address));
  const onlySender = senders.length === 1 && senders[0] === address;
  let type: string;
  let value: bigint;
  let paidFees = fees;
  if (spent > 0n && debit > fees) {
    type = "OUT";
    value = debit - fees;
  } else if (spent > 0n && debit >= 0n) {
    type = "FEES";
    value = 0n;
    paidFees = debit;
  } else {
    type = "IN";
    value = -debit;
  }
  const recipients =
    type === "IN"
      ? [address]
      : distinct(tx.outputs.map(output => output.address)).filter(a => a !== address);
  const id = tx.id ?? tx.hash;
  return {
    id,
    type,
    senders,
    recipients,
    value,
    asset: { type: "native" },
    tx: {
      hash: id,
      fees: paidFees,
      ...(onlySender ? { feesPayer: address } : {}),
      date: tx.received_at ? new Date(tx.received_at) : fallbackDate,
    },
  };
}

/** The operation a confirmed transaction makes on `address`, see {@link toPendingOperation}. */
export function toOperation(tx: ExplorerTx, address: string): Operation | undefined {
  if (!tx.block) return undefined;
  const blockTime = new Date(tx.block.time);
  const operation = toPendingOperation(tx, address, blockTime);
  if (!operation) return undefined;
  return {
    ...operation,
    tx: {
      ...operation.tx,
      block: { height: tx.block.height, hash: tx.block.hash, time: blockTime },
      failed: false,
    },
  };
}

/**
 * One page of the confirmed transparent operations of one address, newest first unless `order`
 * is `asc`. The explorer's cursor is returned as `next` and passed back as `cursor`.
 */
export async function listOperations(
  context: ZcashContext,
  currencyId: string,
  address: string,
  options: ListOperationsOptions,
): Promise<Page<Operation>> {
  const config = await context.config(currencyId);
  const page = await fetchAddressTxs(config, currencyId, address, {
    minHeight: options.minHeight,
    order: options.order ?? "desc",
    ...(options.limit === undefined ? {} : { limit: options.limit }),
    ...(options.cursor ? { token: options.cursor } : {}),
  });
  const items = page.data
    .map(tx => toOperation(tx, address))
    .filter((operation): operation is Operation => operation !== undefined);
  return { items, next: page.token ?? undefined };
}
