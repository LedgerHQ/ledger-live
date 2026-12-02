/**
 * Parity, transparent read path: the per-address CoinModuleApi reads and the
 * primitives ADR-064's UTXO account module asks of a coin module, against what
 * the bridge does today (wallet-btc derivation, the bridge's UTXO bound, its
 * transaction mapping).
 */
import BigNumber from "bignumber.js";
import cryptoFactory from "@ledgerhq/wallet-btc/crypto/factory";
import { createApi } from "../index";
import { boundTransparentUtxos } from "../../bridge/statusHelpers";
import { mapTxToOperations } from "../../bridge/sync";
import { spentOutpoints } from "../../logic/utils/transparentTx";
import type { ExplorerTx } from "../../network/explorer";
import { testContext } from "../../test/coinConfig";
import type { BitcoinOutput } from "../../types/bridge";

jest.mock("@ledgerhq/live-network/network");
const mockNetwork: jest.Mock = jest.requireMock("@ledgerhq/live-network/network").default;

const XPUB =
  "xpub68Gmy5EdvgibQVfPdqkBBCHxA5htiqg55crXYuXoQRKfDBFA1WEjWgP6LHhwBZeNK1VTsfTFUHCdrfp1bgwQ9xv5ski8PX9rL2dZXvgGDnw";
const api = createApi("zcash");
const zec = cryptoFactory("zcash" as never);

beforeEach(() => jest.clearAllMocks());

describe("deriveAddress", () => {
  it("derives the addresses wallet-btc derives, on both chains", async () => {
    for (const chain of [0, 1]) {
      for (const index of [0, 1, 2, 7, 19, 20, 150]) {
        const legacy = await zec.getAddress("", XPUB, chain, index);
        const viaApi = await api.deriveAddress(testContext, {
          key: XPUB,
          derivationMode: "",
          chain,
          index,
        });
        expect({ chain, index, address: viaApi }).toEqual({ chain, index, address: legacy });
      }
    }
  });

  it("encodes testnet addresses with the testnet prefix", async () => {
    const address = await createApi("zcash_testnet").deriveAddress(testContext, {
      key: XPUB,
      derivationMode: "",
      chain: 0,
      index: 0,
    });
    expect(address.startsWith("tm")).toBe(true);
  });

  it("refuses a derivation mode Zcash does not have", async () => {
    await expect(
      api.deriveAddress(testContext, {
        key: XPUB,
        derivationMode: "native_segwit",
        chain: 0,
        index: 0,
      }),
    ).rejects.toThrow("Zcash has no derivation mode native_segwit");
  });
});

describe("selectInputs", () => {
  it.each([3, 32, 45])("picks what the bridge spends, %i candidates", async count => {
    const values = Array.from({ length: count }, (_, i) => 1_000 + ((i * 7919) % 5_000));
    const utxos = values.map((value, i): BitcoinOutput => ({
      hash: i.toString(16).padStart(64, "0"),
      outputIndex: i % 3,
      address: "t1b1Rbw2shhJkP6MCnCyxCPuyFedHrwKty8",
      value: new BigNumber(value),
      blockHeight: 1,
      rbf: false,
      isChange: false,
    }));
    const legacy = boundTransparentUtxos(utxos).map(u => ({ txid: u.hash, vout: u.outputIndex }));
    const selected = await api.selectInputs(testContext, {
      candidates: utxos.map(u => ({
        txid: u.hash,
        vout: u.outputIndex,
        value: u.value.toFixed(0),
        address: u.address as string,
        height: 1,
        replaceable: false,
      })),
    });
    expect(selected).toEqual(legacy);
  });
});

const A = "t1b1Rbw2shhJkP6MCnCyxCPuyFedHrwKty8";
const X = "t1XVXWCvpMgBvUaed4XDqWtgQgJSu1Ghz7F";
const block = { hash: "bb".repeat(32), height: 3_600_000, time: "2026-11-01T00:00:00Z" };
const tx = (
  id: string,
  inputs: [string, number][],
  outputs: [string, number][],
  fees: number,
): ExplorerTx => ({
  id,
  hash: id,
  received_at: "2026-11-01T00:00:00Z",
  fees: String(fees),
  block,
  inputs: inputs.map(([address, value], i) => ({
    output_hash: "cd".repeat(32),
    output_index: i,
    value: String(value),
    address,
  })),
  outputs: outputs.map(([address, value], i) => ({
    output_index: i,
    value: String(value),
    address,
  })),
});

describe("listOperations against the bridge's mapping, on a one-address account", () => {
  const cases: [string, ExplorerTx][] = [
    [
      "a receipt",
      tx(
        "01".repeat(32),
        [[X, 60_000]],
        [
          [A, 50_000],
          [X, 8_000],
        ],
        2_000,
      ),
    ],
    ["a payment with change elsewhere", tx("02".repeat(32), [[A, 60_000]], [[X, 50_000]], 10_000)],
    [
      "a payment from two senders",
      tx(
        "03".repeat(32),
        [
          [A, 30_000],
          [X, 30_000],
        ],
        [[X, 58_000]],
        2_000,
      ),
    ],
  ];

  it.each(cases)("%s", async (_label, explorerTx) => {
    mockNetwork.mockResolvedValue({ data: { data: [explorerTx], token: null } });
    const { items } = await api.listOperations(testContext, A, { minHeight: 0 });
    const legacy = mapTxToOperations(explorerTx as never, "acc", new Set([A]), new Set());

    // The bridge's OUT value includes the fee; the framework's excludes it (the consumer adds `tx.fees`).
    expect(
      items.map(op => ({
        type: op.type,
        value: (op.type === "OUT" ? op.value + op.tx.fees : op.value).toString(),
        hash: op.tx.hash,
      })),
    ).toEqual(legacy.map(op => ({ type: op.type, value: op.value.toFixed(0), hash: op.hash })));
  });

  it("nets a payment whose change comes back to the same address, where the bridge lists two rows", async () => {
    const selfChange = tx(
      "04".repeat(32),
      [[A, 60_000]],
      [
        [X, 20_000],
        [A, 38_000],
      ],
      2_000,
    );
    mockNetwork.mockResolvedValue({ data: { data: [selfChange], token: null } });
    const { items } = await api.listOperations(testContext, A, { minHeight: 0 });
    const legacy = mapTxToOperations(selfChange as never, "acc", new Set([A]), new Set());

    expect(legacy.map(op => [op.type, op.value.toFixed(0)])).toEqual([
      ["OUT", "60000"],
      ["IN", "38000"],
    ]);
    expect(items.map(op => [op.type, (op.value + op.tx.fees).toString()])).toEqual([
      ["OUT", "22000"],
    ]);
  });

  it("passes the explorer's cursor through, as `next` and back as `cursor`", async () => {
    mockNetwork.mockResolvedValue({ data: { data: [], token: "page-2" } });
    const first = await api.listOperations(testContext, A, { minHeight: 0 });
    await api.listOperations(testContext, A, { minHeight: 0, cursor: first.next });
    expect(first.next).toBe("page-2");
    expect(mockNetwork.mock.calls[1][0].params.token).toBe("page-2");
  });
});

describe("listAddressTransactions", () => {
  const confirmed = tx("05".repeat(32), [[X, 60_000]], [[A, 50_000]], 2_000);
  const pending = { ...tx("06".repeat(32), [[A, 50_000]], [[X, 48_000]], 2_000), block: null };

  it("carries the mempool on the first page only, and the outpoints the bridge reads", async () => {
    mockNetwork.mockImplementation(async ({ url }: { url: string }) =>
      url.endsWith("/txs/pending")
        ? { data: [pending, confirmed] }
        : { data: { data: [confirmed], token: "next" } },
    );
    const first = await api.listAddressTransactions(testContext, A, { minHeight: 0 });
    const second = await api.listAddressTransactions(testContext, A, {
      minHeight: 0,
      cursor: "next",
    });

    expect(first.items.map(t => t.id)).toEqual([pending.id, confirmed.id]);
    expect(first.items[0].block).toBeNull();
    expect(second.items.map(t => t.id)).toEqual([confirmed.id]);
    expect(first.items[1].inputs.map(i => `${i.txid}-${i.vout}`)).toEqual(
      spentOutpoints(confirmed as never),
    );
    expect(first.items[1].outputs).toEqual([{ index: 0, address: A, value: "50000" }]);
  });
});
