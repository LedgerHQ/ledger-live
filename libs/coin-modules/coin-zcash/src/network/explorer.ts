import network from "@ledgerhq/live-network/network";
import type { ZcashCoinConfig } from "../config";

/**
 * The two Ledger explorer reads the api needs, over the same URLs wallet-btc's
 * `BitcoinLikeExplorer` uses (`blockchainBaseURL`), without depending on it.
 */
const baseUrl = (config: ZcashCoinConfig, currencyId: string) =>
  `${config.explorer.url}/blockchain/v4/${config.explorerId ?? currencyId}`;

export type ExplorerBlock = { height: number; hash: string; time: string };

export async function fetchCurrentBlock(
  config: ZcashCoinConfig,
  currencyId: string,
): Promise<ExplorerBlock | null> {
  const { data } = await network<ExplorerBlock | null>({
    method: "GET",
    url: `${baseUrl(config, currencyId)}/block/current`,
  });
  return data ? { height: data.height, hash: data.hash, time: data.time } : null;
}

export type ExplorerUtxoTx = {
  outputs: { output_index: number; spent_at_height?: number | null }[];
};

export async function fetchUtxoTx(
  config: ZcashCoinConfig,
  currencyId: string,
  hash: string,
): Promise<ExplorerUtxoTx> {
  const { data } = await network<ExplorerUtxoTx>({
    method: "GET",
    url: `${baseUrl(config, currencyId)}/tx/${hash}`,
    params: { verbosity: "Minimal" },
  });
  return data;
}

/** An explorer transaction, as `/address/{a}/txs`, `/address/{a}/txs/pending` and `/tx/{id}` return it. */
export type ExplorerTx = {
  id: string;
  hash?: string;
  received_at: string;
  fees: string;
  block: { hash: string; height: number; time: string } | null;
  rbf?: boolean | null;
  inputs: {
    output_hash?: string | null;
    output_index: number;
    value: string;
    address?: string | null;
    sequence?: number;
  }[];
  outputs: { output_index: number; value: string; address?: string | null }[];
};

const DEFAULT_BATCH_SIZE = 1000;

/** Confirmed balance of an address (mempool funds are not counted). */
export async function fetchAddressBalance(
  config: ZcashCoinConfig,
  currencyId: string,
  address: string,
): Promise<bigint> {
  const { data } = await network<{ balance: string }>({
    method: "GET",
    url: `${baseUrl(config, currencyId)}/address/${address}/balance`,
  });
  return BigInt(data.balance);
}

/** One page of the confirmed transactions of an address; `token` is the next page's cursor. */
export async function fetchAddressTxs(
  config: ZcashCoinConfig,
  currencyId: string,
  address: string,
  options: { minHeight: number; order: "asc" | "desc"; limit?: number; token?: string },
): Promise<{ data: ExplorerTx[]; token: string | null }> {
  const { data } = await network<{ data?: ExplorerTx[]; token?: string | null }>({
    method: "GET",
    url: `${baseUrl(config, currencyId)}/address/${address}/txs`,
    params: {
      order: options.order === "asc" ? "ascending" : "descending",
      batch_size: options.limit ?? DEFAULT_BATCH_SIZE,
      ...(options.minHeight > 0 ? { from_height: options.minHeight } : {}),
      ...(options.token ? { token: options.token } : {}),
    },
  });
  return { data: data.data ?? [], token: data.token ?? null };
}

/** The mempool transactions of an address. */
export async function fetchAddressPendingTxs(
  config: ZcashCoinConfig,
  currencyId: string,
  address: string,
): Promise<ExplorerTx[]> {
  const { data } = await network<ExplorerTx[]>({
    method: "GET",
    url: `${baseUrl(config, currencyId)}/address/${address}/txs/pending`,
  });
  return data ?? [];
}

/** A transaction by id, confirmed or not; some explorer versions answer a one-element array. */
export async function fetchTx(
  config: ZcashCoinConfig,
  currencyId: string,
  txid: string,
): Promise<ExplorerTx> {
  const { data } = await network<ExplorerTx | ExplorerTx[]>({
    method: "GET",
    url: `${baseUrl(config, currencyId)}/tx/${txid}`,
  });
  const tx = Array.isArray(data) ? data[0] : data;
  if (!tx) throw new Error(`transaction ${txid} not found`);
  return tx;
}
