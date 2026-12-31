// MSW handler set that serves coin-cardano's Strica `/v1/*` API from a live Yaci devnet, translating
// each response via the pure reshapers in yaciAdapter.ts. Covers the send path (block, params,
// transaction list, delegation read, DRep list, submit) + a synthesized pool. Vote delegation runs on
// the devnet; pool delegate/undelegate stay on the in-memory mock (indexer.ts).
import {
  extractPaymentKeyFromAddress,
  extractStakeKeyFromAddress,
} from "@ledgerhq/coin-cardano/utils";
import { address as TyphonAddress, types as TyphonTypes } from "@stricahq/typhonjs";
import { Buffer } from "buffer";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { MOCK_API } from "./fixtures";
import { EPOCH_PARAMS, POOL_DETAIL, POOL_LIST_PAGE } from "./fixtures/ledgerPools";
import { sleep, storeGet, YACI_STORE_API } from "./yaci";
import {
  toApiDelegation,
  toApiDRep,
  toApiTransaction,
  toCertificates,
  toLatestBlock,
  toProtocolParams,
  type StakeHistory,
  type YaciAccount,
  type YaciBlock,
  type YaciDelegationVote,
  type YaciDRep,
  type YaciMetadatum,
  type YaciParams,
  type YaciStakeEvent,
  type YaciTxMeta,
  type YaciTxUtxos,
} from "./yaciAdapter";

const PAGE_LIMIT = 100;

// paymentKey hex → bech32 address, and stake-key hex → reward (stake) bech32 — the tester owns funding,
// so it registers each funded address and the adapter resolves Strica's key-hash queries to the
// bech32 forms Yaci queries by.
const addressByPaymentKey = new Map<string, string>();
const stakeAddressByStakeKey = new Map<string, { address: string; networkId: number }>();

const keyCredential = (keyHex: string) => ({
  hash: Buffer.from(keyHex, "hex"),
  type: TyphonTypes.HashType.ADDRESS as const,
});

/** Record a funded address so /v1/transaction (by paymentKey) and /v1/delegation (by stakeKey) resolve. */
export function registerAddress(address: string, networkId: number): void {
  addressByPaymentKey.set(extractPaymentKeyFromAddress(address), address);
  const stakeKey = extractStakeKeyFromAddress(address);
  if (stakeKey) {
    const reward = new TyphonAddress.RewardAddress(networkId, keyCredential(stakeKey));
    stakeAddressByStakeKey.set(stakeKey, { address: reward.getBech32(), networkId });
  }
}

export function resetRegisteredAddresses(): void {
  addressByPaymentKey.clear();
  stakeAddressByStakeKey.clear();
}

// The legacy sync queries every payment key it derives from the account xpub, change keys included.
// They all share the registered address's stake key, so a key the tester never funded resolves to
// that base address.
function addressesForPaymentKey(paymentKey: string): string[] {
  const known = addressByPaymentKey.get(paymentKey);
  if (known) return [known];
  return [...stakeAddressByStakeKey].map(([stakeKey, { networkId }]) =>
    new TyphonAddress.BaseAddress(
      networkId,
      keyCredential(paymentKey),
      keyCredential(stakeKey),
    ).getBech32(),
  );
}

async function yaciGet<T>(path: string): Promise<T | null> {
  // AbortSignal bounds every devnet read so a hung socket can't stall the run. A transient read failure
  // (timeout / network) is "not ready yet" → null, so callers' `?? fallback` + the sync retry keep
  // polling instead of hard-failing (matches pollUtxos). A response that arrives is parsed
  // as-is — a bad shape still surfaces.
  let res: Response;
  try {
    res = await fetch(`${YACI_STORE_API}${path}`, { signal: AbortSignal.timeout(2_000) });
  } catch {
    return null;
  }
  if (!res.ok) {
    await res.body?.cancel(); // release the socket — undici won't reuse a connection with an unread body
    return null;
  }
  return (await res.json()) as T;
}

const STORE_READ_ATTEMPTS = 5;
const STORE_RETRY_DELAY_MS = 1_000;

// The store can briefly fail to serve a read while a fresh devnet settles. A 502 from an endpoint
// reaches coin-cardano as LedgerAPI5xx (CI saw it fail prepareTransaction), so retry before giving
// up. storeGet bounds each read with a wall-clock deadline, body included: MSW's passthrough drops
// the AbortSignal that yaciGet relies on.
export async function retryStoreGet<T>(path: string): Promise<T | undefined> {
  for (let attempt = 1; ; attempt++) {
    const value = await storeGet<T>(path);
    if (value !== undefined) return value;
    if (attempt >= STORE_READ_ATTEMPTS) return undefined;
    await sleep(STORE_RETRY_DELAY_MS);
  }
}

export async function latestParams(): Promise<YaciParams | null> {
  return (await retryStoreGet<YaciParams>("/epochs/latest/parameters")) ?? null;
}

// A Yaci tx (Blockfrost-compatible /txs/{hash}) carries inputs/outputs + fees + block info in one call.
type YaciTx = YaciTxUtxos & { fees?: string; block_height: number; block_time?: number };

type YaciTxRead = { tx: YaciTx; meta: YaciTxMeta; metadata?: YaciMetadatum[] };

async function transactionsForAddress(address: string): Promise<YaciTxRead[]> {
  const metas = (await yaciGet<YaciTxMeta[]>(`/addresses/${address}/transactions`)) ?? [];
  const out: YaciTxRead[] = [];
  for (const meta of metas) {
    const tx = await yaciGet<YaciTx>(`/txs/${meta.tx_hash}`);
    if (!tx) continue;
    const metadata = (await yaciGet<YaciMetadatum[]>(`/txs/${meta.tx_hash}/metadata`)) ?? undefined;
    out.push({ tx, meta, metadata });
  }
  return out;
}

const HISTORY_PAGE_SIZE = 100;

/** Every page of a 1-based paged store list; undefined when a page stays unavailable. */
async function readAllPages<T>(path: string): Promise<T[] | undefined> {
  const entries: T[] = [];
  const separator = path.includes("?") ? "&" : "?";
  for (let page = 1; ; page++) {
    const rows = await retryStoreGet<T[]>(
      `${path}${separator}page=${page}&count=${HISTORY_PAGE_SIZE}`,
    );
    if (!rows) return undefined;
    entries.push(...rows);
    if (rows.length < HISTORY_PAGE_SIZE) return entries;
  }
}

/** Every stake registration, deregistration and vote delegation; undefined when unreadable. */
async function stakeHistory(): Promise<StakeHistory | undefined> {
  const [registrations, deregistrations, votes] = await Promise.all([
    readAllPages<YaciStakeEvent>("/stake/registrations"),
    readAllPages<YaciStakeEvent>("/stake/deregistrations"),
    readAllPages<YaciDelegationVote>("/governance/delegation-votes"),
  ]);
  if (!registrations || !deregistrations || !votes) return undefined;
  return { registrations, deregistrations, votes };
}

/**
 * The transactions of these payment keys, with their certificates; undefined when the stake history
 * is unreadable, since a vote without its certificates would sync as a plain payment. The history is
 * read after the transactions, so a block indexed between the two reads cannot add a transaction
 * whose certificates the history misses.
 */
export async function listTransactions(
  paymentKeys: string[],
): Promise<ReturnType<typeof toApiTransaction>[] | undefined> {
  const addresses = [...new Set(paymentKeys.flatMap(addressesForPaymentKey))];
  const reads = (await Promise.all(addresses.map(transactionsForAddress))).flat();
  const history = await stakeHistory();
  if (!history) return undefined;
  const byHash = new Map(
    reads.map(({ tx, meta, metadata }) => [
      tx.hash,
      toApiTransaction(
        tx,
        { ...meta, block_height: tx.block_height, block_time: tx.block_time ?? meta.block_time },
        tx.fees ?? "0",
        metadata,
        toCertificates(meta.tx_hash, history),
      ),
    ]),
  );
  return [...byHash.values()];
}

export function initYaciIndexer(): () => void {
  const server = setupServer(
    http.get(`${MOCK_API}/v1/block/latest`, async () => {
      const block = (await yaciGet<YaciBlock>("/blocks/latest")) ?? { height: 0 };
      return HttpResponse.json(toLatestBlock(block));
    }),

    http.get(`${MOCK_API}/v1/network/info`, async () => {
      const params = await latestParams();
      if (!params) return HttpResponse.json({ error: "no params" }, { status: 502 });
      return HttpResponse.json({ protocolParams: toProtocolParams(params) });
    }),

    http.post(`${MOCK_API}/v1/transaction`, async ({ request }) => {
      const body = (await request.json()) as { paymentKeys: string[]; pageNo: number };
      const blockHeight = (await yaciGet<YaciBlock>("/blocks/latest"))?.height ?? 0;
      if (body.pageNo > 1) {
        return HttpResponse.json({ transactions: [], limit: PAGE_LIMIT, blockHeight });
      }
      const transactions = await listTransactions(body.paymentKeys);
      if (!transactions)
        return HttpResponse.json({ error: "stake history unavailable" }, { status: 502 });
      return HttpResponse.json({ transactions, limit: PAGE_LIMIT, blockHeight });
    }),

    http.get(`${MOCK_API}/v1/delegation`, async ({ request }) => {
      const stakeKey = new URL(request.url).searchParams.get("stakeKey") ?? "";
      const stake = stakeAddressByStakeKey.get(stakeKey);
      if (!stake) return HttpResponse.json({ delegation: null });
      const [account, params, history] = await Promise.all([
        retryStoreGet<YaciAccount>(`/accounts/${stake.address}`),
        latestParams(),
        stakeHistory(),
      ]);
      // A failed read must not pass for an unregistered key: the next vote would register it twice.
      // The store answers /accounts for an unregistered stake address too, so a missing account is a
      // failed read.
      if (!account || !history)
        return HttpResponse.json({ error: "stake state unavailable" }, { status: 502 });
      const keyDeposit = params ? String(params.key_deposit) : "2000000";
      return HttpResponse.json({
        delegation: toApiDelegation(account, stake.address, stakeKey, keyDeposit, history),
      });
    }),

    // Only the canonical DRep ID or its hex narrows the list, as the sync's retirement lookup sends it.
    http.get(`${MOCK_API}/v1/drep/list`, async ({ request }) => {
      const params = new URL(request.url).searchParams;
      const search = params.get("search") ?? "";
      const pageNo = Number(params.get("pageNo") ?? "1");
      const limit = Number(params.get("limit") ?? "50");
      const dReps = await readAllPages<YaciDRep>("/governance-state/dreps");
      if (!dReps) return HttpResponse.json({ error: "DRep list unavailable" }, { status: 502 });
      const matches = dReps
        .map(dRep => ({ id: dRep.drep_id, entry: toApiDRep(dRep) }))
        .filter(({ id, entry }) => !search || search === id || search === entry.hex)
        .map(({ entry }) => entry);
      return HttpResponse.json({
        count: matches.length,
        pageNo,
        limit,
        dRepList: matches.slice((pageNo - 1) * limit, pageNo * limit),
      });
    }),

    http.post(`${MOCK_API}/v1/transaction/submit`, async ({ request }) => {
      const { transaction } = (await request.json()) as { transaction: string };
      const res = await fetch(`${YACI_STORE_API}/tx/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/cbor" },
        body: Buffer.from(transaction, "hex"),
        // Bound the submit too — a hung socket here would stall the run (a write, so a looser ceiling).
        signal: AbortSignal.timeout(10_000),
      });
      if (!res.ok) {
        return HttpResponse.json({ error: await res.text() }, { status: res.status });
      }
      // Blockfrost /tx/submit returns the tx hash as a (possibly quoted) string.
      const hash = (await res.text()).trim().replace(/^"|"$/g, "");
      return HttpResponse.json({ transaction: { hash } });
    }),

    // getValidators path: Yaci has no pool-list endpoint, so serve captured Ledger-proxy fixtures
    // (hermetic, real-shaped). Page 1 has the pools; later pages are empty so getValidators terminates.
    http.get(`${MOCK_API}/v1/pool/list`, ({ request }) => {
      const pageNo = Number(new URL(request.url).searchParams.get("pageNo") ?? "1");
      return HttpResponse.json(
        pageNo === 1 ? POOL_LIST_PAGE : { ...POOL_LIST_PAGE, pageNo, pools: [] },
      );
    }),
    http.get(`${MOCK_API}/v1/pool/detail`, () => HttpResponse.json(POOL_DETAIL)),
    // Epoch params for getValidators' APY (MOCK_ENDPOINTS points the coin config's epochParams here).
    http.get(`${MOCK_API}/epoch-params`, () => HttpResponse.json(EPOCH_PARAMS)),
  );

  // Let the adapter's own fetches to the Yaci devnet (8080) and admin API (10000) through; anything
  // else unhandled is a real gap we want to see, not silently pass.
  server.listen({
    onUnhandledRequest: request => {
      const { hostname, port } = new URL(request.url);
      if (hostname === "localhost" && (port === "8080" || port === "10000")) return;
      throw new Error(`Unhandled request: ${request.method} ${request.url}`);
    },
  });
  // coin-cardano reports any 5xx as a bare LedgerAPI5xx; name the endpoint and cause here. A handler
  // that throws reaches the client as a 500. Jest prints console output when the suite ends, so each
  // line carries its own time.
  server.events.on("unhandledException", ({ request, error }) =>
    console.warn(
      `${new Date().toISOString()} Yaci indexer ${request.method} ${request.url} threw: ${error.stack ?? error}`,
    ),
  );
  server.events.on("response:mocked", ({ request, response }) => {
    if (response.status >= 500) {
      console.warn(
        `${new Date().toISOString()} Yaci indexer ${request.method} ${request.url} answered ${response.status}`,
      );
    }
  });
  return () => server.close();
}
