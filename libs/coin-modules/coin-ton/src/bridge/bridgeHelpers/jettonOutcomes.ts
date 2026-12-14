import { Address } from "@ton/core";
import type { TonCoinConfig, TonContext } from "../../config";
import {
  type RejectedJettonTransfer,
  type TransferOrder,
  fetchTracesById,
  jettonDeliveryFailed,
  jettonTransferOrders,
  rejectedJettonTransfer,
} from "../../logic/traces";
import { fetchJettonWallets } from "../../network";
import type { TonTrace } from "../../network/types";
import { getNodeUrl } from "../../tuning";
import type { TonJettonTransfer, TonTransaction } from "./api.types";
import type { JettonDeliveryFailed, RejectedJettonSend } from "./txn";

export type JettonOutcomes = {
  deliveryFailed: JettonDeliveryFailed;
  rejectedSends: RejectedJettonSend[];
};

type Rejected = { tx: TonTransaction; transfer: RejectedJettonTransfer };

export type ReadOutcomes = (
  owner: string,
  transactions: TonTransaction[],
  transfers: TonJettonTransfer[],
) => Promise<JettonOutcomes>;

const rawKey = (address: string): string => Address.parse(address).toRawString();

/**
 * Reads the outcomes of the owner's jetton transfers from their traces, each outcome once per
 * reader and indexer as it never changes. A trace that cannot be read, or has yet to commit the
 * deciding transaction, leaves its transfers successful until a later sync reads it.
 */
export function jettonOutcomeReader(
  logger: TonContext["logger"],
): (config: TonCoinConfig) => ReadOutcomes {
  const readers = new Map<string, ReadOutcomes>();
  return config => {
    const url = getNodeUrl(config);
    let read = readers.get(url);
    if (!read) {
      read = indexerOutcomeReader(config, logger);
      readers.set(url, read);
    }
    return read;
  };
}

function indexerOutcomeReader(config: TonCoinConfig, logger: TonContext["logger"]): ReadOutcomes {
  const settledDeliveries = new Map<string, boolean>();
  const settledRejections = new Map<string, RejectedJettonTransfer | null>();
  const mastersOfOwnedWallets = new Map<string, string>();

  function readDeliveries(transfers: TonJettonTransfer[], traces: Map<string, TonTrace>) {
    for (const row of transfers) {
      const trace = traces.get(row.trace_id);
      const failed = trace && jettonDeliveryFailed(trace, row.transaction_hash);
      if (failed !== undefined) settledDeliveries.set(row.transaction_hash, failed);
    }
  }

  function readRejections(orders: TransferOrder[], traces: Map<string, TonTrace>) {
    for (const { tx, traceId } of orders) {
      const trace = traceId ? traces.get(traceId) : undefined;
      const transfer = trace && rejectedJettonTransfer(tx, trace);
      if (transfer !== undefined) settledRejections.set(tx.hash, transfer);
    }
  }

  async function withMasters(owner: string, rejected: Rejected[]): Promise<RejectedJettonSend[]> {
    const ownedKey = (wallet: string) => `${rawKey(owner)}/${rawKey(wallet)}`;
    const unpaired = rejected.some(
      ({ transfer }) => !mastersOfOwnedWallets.has(ownedKey(transfer.jettonWallet)),
    );
    if (unpaired) {
      try {
        const owned = await fetchJettonWallets(config, owner);
        for (const wallet of owned)
          mastersOfOwnedWallets.set(ownedKey(wallet.address), wallet.jetton);
      } catch (error) {
        logger("ton", `jetton wallets unavailable: ${String(error)}`);
      }
    }
    return rejected.flatMap(({ tx, transfer }) => {
      const master = mastersOfOwnedWallets.get(ownedKey(transfer.jettonWallet));
      return master ? [{ tx, master, transfer }] : [];
    });
  }

  return async (owner, transactions, transfers) => {
    const unreadTransfers = transfers.filter(row => !settledDeliveries.has(row.transaction_hash));
    const orders = jettonTransferOrders(transactions);
    const unreadOrders = orders.filter(({ tx }) => !settledRejections.has(tx.hash));
    const traces = await readTraces(config, logger, [
      ...unreadTransfers.map(row => row.trace_id),
      ...unreadOrders.flatMap(({ traceId }) => (traceId ? [traceId] : [])),
    ]);
    readDeliveries(unreadTransfers, traces);
    readRejections(unreadOrders, traces);

    const rejected = orders.flatMap(({ tx }) => {
      const transfer = settledRejections.get(tx.hash);
      return transfer ? [{ tx, transfer }] : [];
    });
    return {
      deliveryFailed: transferTxHash => settledDeliveries.get(transferTxHash) ?? false,
      rejectedSends: await withMasters(owner, rejected),
    };
  };
}

async function readTraces(
  config: TonCoinConfig,
  logger: TonContext["logger"],
  traceIds: string[],
): Promise<Map<string, TonTrace>> {
  if (traceIds.length === 0) return new Map();
  try {
    return await fetchTracesById(config, traceIds);
  } catch (error) {
    logger("ton", `jetton transfer traces unavailable: ${String(error)}`);
    return new Map();
  }
}
