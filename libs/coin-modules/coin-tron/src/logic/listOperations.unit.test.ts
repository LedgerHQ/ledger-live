import type { Logger } from "@ledgerhq/coin-module-framework/config";
import BigNumber from "bignumber.js";
import type { TronCoinConfig } from "../config";
import {
  fetchTronAccountTxsEndpointFirstPage,
  fetchTronAccountTxsEndpointPage,
  fetchTronAccountTxsPage,
  FetchTxsPageParams,
  getBlock,
  getTransactionInfoById,
  TxEndpoint,
  TxEndpointPage,
} from "../network";
import { fromTrongridTxInfoToOperation } from "../network/trongrid/trongrid-adapters";
import { TrongridTxInfo } from "../types";
import { TronEmptyPage, TronPageServedTwice } from "../types/errors";
import { listOperations, ListOperationsOptions } from "./listOperations";

jest.mock("../network", () => ({
  fetchTronAccountTxsPage: jest.fn(),
  fetchTronAccountTxsEndpointPage: jest.fn(),
  fetchTronAccountTxsEndpointFirstPage: jest.fn(),
  getBlock: jest.fn(),
  getTransactionInfoById: jest.fn(),
}));

// Every receipt pays the account 1 sun.
jest.mock("./internalTransfers", () => ({
  readInternalTransfers: jest.fn(() => [
    { index: 0, from: "TContract", to: "tronExampleAddress", amount: 1n },
  ]),
}));

jest.mock("../network/trongrid/trongrid-adapters", () => ({
  ...jest.requireActual("../network/trongrid/trongrid-adapters"),
  fromTrongridTxInfoToOperation: jest.fn(),
}));

const TRC20_CONTRACT = "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t";
const address = "tronExampleAddress";
const config = {} as TronCoinConfig;
const logger: Logger = (..._args: unknown[]) => {};

type FakeRecord = {
  id: string;
  ts: number;
  endpoint: TxEndpoint;
  filteredOut?: boolean;
};

type FakeQuery = FetchTxsPageParams & { endpoint: TxEndpoint; offset: number };

function toTxInfo(record: FakeRecord): TrongridTxInfo {
  return {
    txID: record.id,
    date: new Date(record.ts),
    blockHeight: record.ts,
    type: record.endpoint === "trc20" ? "TriggerSmartContract" : "TransferContract",
    from: address,
    to: "TRecipient",
    value: new BigNumber(1),
    hasFailed: false,
    ...(record.endpoint === "trc20" && { tokenType: "trc20", tokenAddress: TRC20_CONTRACT }),
  };
}

const isFullPageEvenIfNothingFollows = (slice: FakeRecord[], query: FakeQuery) =>
  slice.length === query.limit;

function fakeTronGrid(records: FakeRecord[]) {
  const pageOf = (query: FakeQuery): TxEndpointPage => {
    const sign = query.order === "asc" ? 1 : -1;
    const matching = records
      .filter(r => r.endpoint === query.endpoint)
      .filter(r => r.ts >= query.minTimestamp)
      .filter(r => query.maxTimestamp === undefined || r.ts <= query.maxTimestamp)
      .sort((a, b) => sign * (a.ts - b.ts));
    const slice = matching.slice(query.offset, query.offset + query.limit);
    const isInternal = query.endpoint === "internal";
    return {
      rawTimestamps: slice.map(r => r.ts),
      txs: isInternal ? [] : slice.filter(r => !r.filteredOut).map(toTxInfo),
      ...(isInternal && {
        internalTransferTxs: slice.map(r => ({ txID: r.id, date: new Date(r.ts) })),
      }),
      next: isFullPageEvenIfNothingFollows(slice, query)
        ? JSON.stringify({ ...query, offset: query.offset + query.limit })
        : undefined,
    };
  };

  (fetchTronAccountTxsPage as jest.Mock).mockImplementation(
    async (_logger, _config, _address, params: FetchTxsPageParams) => ({
      native: pageOf({ ...params, endpoint: "native", offset: 0 }),
      trc20: pageOf({ ...params, endpoint: "trc20", offset: 0 }),
      internal: pageOf({ ...params, endpoint: "internal", offset: 0 }),
    }),
  );
  (fetchTronAccountTxsEndpointFirstPage as jest.Mock).mockImplementation(
    async (_logger, _config, _address, endpoint: TxEndpoint, params: FetchTxsPageParams) =>
      pageOf({ ...params, endpoint, offset: 0 }),
  );
  (fetchTronAccountTxsEndpointPage as jest.Mock).mockImplementation(
    async (_logger, _config, endpoint: TxEndpoint, url: string) => {
      const query: FakeQuery = JSON.parse(url);
      expect(query.endpoint).toBe(endpoint);
      return pageOf(query);
    },
  );
}

const native = (id: string, ts: number, kept = true): FakeRecord => ({
  id,
  ts,
  endpoint: "native",
  filteredOut: !kept,
});
const trc20 = (id: string, ts: number): FakeRecord => ({ id, ts, endpoint: "trc20" });
// A record of the internal-transactions endpoint: its transaction's receipt pays the account.
const internal = (id: string, ts: number): FakeRecord => ({ id, ts, endpoint: "internal" });
const emptyPage: TxEndpointPage = { rawTimestamps: [], txs: [] };

async function walkLikePaginateOperations(
  options: Partial<ListOperationsOptions>,
): Promise<string[]> {
  const ids: string[] = [];
  const seen = new Set<string>();
  let cursor: string | undefined;
  for (let page = 0; page < 100; page++) {
    const result = await listOperations(logger, config, address, {
      limit: 3,
      minTimestamp: 0,
      order: "desc",
      ...options,
      cursor,
    });
    ids.push(...result.items.map(op => op.id));
    if (!result.next) return ids;
    expect(seen.has(result.next)).toBe(false);
    seen.add(result.next);
    cursor = result.next;
  }
  throw new Error("walk did not end");
}

describe("listOperations", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (getBlock as jest.Mock).mockImplementation(async (_logger, _config, height: number) => ({
      height,
      hash: `block-${height}`,
      time: new Date(height),
    }));
    (fromTrongridTxInfoToOperation as jest.Mock).mockImplementation((tx: TrongridTxInfo) => ({
      id:
        tx.internalIndex !== undefined
          ? `${tx.txID}:internal`
          : tx.tokenType === "trc20"
            ? `${tx.txID}:trc20`
            : tx.txID,
    }));
    (getTransactionInfoById as jest.Mock).mockImplementation(async (_logger, _config, txID) => ({
      id: txID,
      blockNumber: 1,
    }));
  });

  describe("walks the whole history across both endpoints", () => {
    it("returns native operations older than the oldest TRC20 transfer", async () => {
      fakeTronGrid([
        native("n9", 9000),
        native("n7", 7000),
        native("n5", 5000),
        native("n4", 4000),
        native("n3", 3000),
        native("n2", 2000),
        native("n1", 1000),
        trc20("t8", 8000),
        trc20("t6", 6000),
      ]);

      expect(await walkLikePaginateOperations({ order: "desc" })).toEqual([
        "n9",
        "t8:trc20",
        "n7",
        "t6:trc20",
        "n5",
        "n4",
        "n3",
        "n2",
        "n1",
      ]);
    });

    it("returns TRC20 transfers older than the oldest native operation", async () => {
      fakeTronGrid([
        trc20("t9", 9000),
        trc20("t7", 7000),
        trc20("t5", 5000),
        trc20("t4", 4000),
        trc20("t3", 3000),
        trc20("t2", 2000),
        native("n8", 8000),
        native("n6", 6000),
      ]);

      expect(await walkLikePaginateOperations({ order: "desc" })).toEqual([
        "t9:trc20",
        "n8",
        "t7:trc20",
        "n6",
        "t5:trc20",
        "t4:trc20",
        "t3:trc20",
        "t2:trc20",
      ]);
    });

    it("walks the same history in ascending order", async () => {
      fakeTronGrid([
        native("n1", 1000),
        native("n2", 2000),
        native("n3", 3000),
        native("n4", 4000),
        native("n7", 7000),
        native("n9", 9000),
        trc20("t5", 5000),
        trc20("t6", 6000),
      ]);

      expect(await walkLikePaginateOperations({ order: "asc" })).toEqual([
        "n1",
        "n2",
        "n3",
        "n4",
        "t5:trc20",
        "t6:trc20",
        "n7",
        "n9",
      ]);
    });

    it("stops at minTimestamp", async () => {
      fakeTronGrid([native("n3", 3000), native("n2", 2000), native("n1", 1000)]);

      expect(
        await walkLikePaginateOperations({ order: "desc", limit: 1, minTimestamp: 2000 }),
      ).toEqual(["n3", "n2"]);
    });

    it("ends without error when a full last page links to an empty one", async () => {
      fakeTronGrid([native("n3", 3000), native("n2", 2000), native("n1", 1000)]);

      expect(await walkLikePaginateOperations({ order: "desc", limit: 3 })).toEqual([
        "n3",
        "n2",
        "n1",
      ]);
      expect(await walkLikePaginateOperations({ order: "desc", limit: 1 })).toEqual([
        "n3",
        "n2",
        "n1",
      ]);
    });
  });

  describe("cuts pages on raw records, not on filtered ones", () => {
    it("continues when the last native records of a page are filtered out", async () => {
      fakeTronGrid([
        native("n6", 6000),
        native("n5", 5000, false),
        native("n4", 4000, false),
        native("n3", 3000),
        native("n2", 2000, false),
        native("n1", 1000),
        trc20("t7", 7000),
        trc20("t4", 4500),
      ]);

      expect(await walkLikePaginateOperations({ order: "desc", limit: 2 })).toEqual([
        "t7:trc20",
        "n6",
        "t4:trc20",
        "n3",
        "n1",
      ]);
    });

    it("returns an empty page with a cursor, instead of throwing, when every record is filtered out", async () => {
      fakeTronGrid([
        native("n6", 6000, false),
        native("n5", 5000, false),
        native("n4", 4000, false),
        native("n3", 3000),
        native("n2", 2000),
      ]);

      const first = await listOperations(logger, config, address, {
        limit: 3,
        minTimestamp: 0,
        order: "desc",
      });

      expect(first.items).toEqual([]);
      expect(first.next).toBe("4000");
      expect(await walkLikePaginateOperations({ order: "desc" })).toEqual(["n3", "n2"]);
    });
  });

  describe("internal transfers", () => {
    it("lists each one once, on the page of its transaction, whatever the page cuts", async () => {
      fakeTronGrid([
        native("n9", 9000),
        internal("i8", 8000),
        native("n7", 7000),
        internal("i6", 6000),
        trc20("t5", 5000),
        internal("i4", 4000),
        native("n3", 3000),
      ]);
      const expected = ["n9", "i8:internal", "n7", "i6:internal", "t5:trc20", "i4:internal", "n3"];

      expect(await walkLikePaginateOperations({ order: "desc" })).toEqual(expected);
      expect(await walkLikePaginateOperations({ order: "asc" })).toEqual([...expected].reverse());
      expect(await walkLikePaginateOperations({ order: "desc", limit: 1 })).toEqual(expected);
    });

    it("lists the internal transfers of a timestamp group spanning several pages", async () => {
      fakeTronGrid([
        native("n9", 9000),
        native("a", 5000),
        native("b", 5000),
        native("c", 5000),
        internal("d", 5000),
        native("n1", 1000),
      ]);

      expect(await walkLikePaginateOperations({ order: "desc" })).toEqual([
        "n9",
        "a",
        "b",
        "c",
        "d:internal",
        "n1",
      ]);
    });

    it("cuts a page at the internal-transactions endpoint's records too", async () => {
      fakeTronGrid([
        internal("i9", 9000),
        internal("i8", 8000),
        internal("i7", 7000),
        internal("i6", 6000),
        native("n1", 1000),
      ]);

      const first = await listOperations(logger, config, address, {
        limit: 3,
        minTimestamp: 0,
        order: "desc",
      });

      expect(first.items.map(op => op.id)).toEqual(["i9:internal", "i8:internal"]);
      expect(first.next).toBe("7000");
    });

    it("reads each transaction once, however many of its records the endpoint lists", async () => {
      fakeTronGrid([internal("a", 3000), internal("a", 3000), internal("b", 2000)]);

      const ids = await walkLikePaginateOperations({ order: "desc", limit: 1 });

      expect(ids).toEqual(["a:internal", "b:internal"]);
      expect((getTransactionInfoById as jest.Mock).mock.calls.map(call => call[2])).toEqual([
        "a",
        "b",
      ]);
    });
  });

  describe("never splits a group of records sharing one timestamp", () => {
    it("returns every record of a group larger than a page", async () => {
      const group = ["a", "b", "c", "d", "e", "f", "g"].map(id => native(id, 5000));
      fakeTronGrid([native("n9", 9000), ...group, native("n1", 1000)]);

      expect(await walkLikePaginateOperations({ order: "desc" })).toEqual([
        "n9",
        "a",
        "b",
        "c",
        "d",
        "e",
        "f",
        "g",
        "n1",
      ]);
      expect(await walkLikePaginateOperations({ order: "asc" })).toEqual([
        "n1",
        "a",
        "b",
        "c",
        "d",
        "e",
        "f",
        "g",
        "n9",
      ]);
    });

    it("returns a group larger than a page on both endpoints at once", async () => {
      fakeTronGrid([
        native("n9", 9000),
        ...["a", "b", "c", "d"].map(id => native(id, 5000)),
        ...["w", "x", "y", "z"].map(id => trc20(id, 5000)),
        trc20("t1", 1000),
      ]);

      const ids = await walkLikePaginateOperations({ order: "desc" });

      expect(ids).toHaveLength(10);
      expect(new Set(ids)).toEqual(
        new Set(["n9", "a", "b", "c", "d", "w:trc20", "x:trc20", "y:trc20", "z:trc20", "t1:trc20"]),
      );
      expect(ids[0]).toBe("n9");
      expect(ids[9]).toBe("t1:trc20");
    });

    it("emits one operation for the TRC20 records of one transaction, on one page", async () => {
      fakeTronGrid([
        trc20("t9", 9000),
        trc20("multi", 5000),
        trc20("multi", 5000),
        trc20("multi", 5000),
        trc20("t1", 1000),
      ]);

      const pages: string[][] = [];
      let cursor: string | undefined;
      do {
        const result = await listOperations(logger, config, address, {
          limit: 2,
          minTimestamp: 0,
          order: "desc",
          cursor,
        });
        pages.push(result.items.map(op => op.id));
        cursor = result.next;
      } while (cursor);

      const multiPages = pages.filter(page => page.includes("multi:trc20"));
      expect(multiPages).toEqual([["multi:trc20"]]);
    });
  });

  describe("a transaction returned by both endpoints", () => {
    it("gives one operation, built from its TRC20 record", async () => {
      fakeTronGrid([native("n9", 9000), native("x", 5000), trc20("x", 5000), native("n1", 1000)]);

      expect(await walkLikePaginateOperations({ order: "desc" })).toEqual(["n9", "x:trc20", "n1"]);
    });

    it("gives one operation when its two records sit at the end of different pages", async () => {
      fakeTronGrid([
        native("n9", 9000),
        native("x", 5000),
        trc20("t8", 8000),
        trc20("t7", 7000),
        trc20("t6", 6000),
        trc20("x", 5000),
      ]);

      expect(await walkLikePaginateOperations({ order: "desc", limit: 2 })).toEqual([
        "n9",
        "t8:trc20",
        "t7:trc20",
        "t6:trc20",
        "x:trc20",
      ]);
    });
  });

  it("throws TronEmptyPage when TronGrid returns no record at all for a cursor", async () => {
    fakeTronGrid([]);

    await expect(
      listOperations(logger, config, address, {
        limit: 3,
        minTimestamp: 0,
        order: "desc",
        cursor: "5000",
      }),
    ).rejects.toThrow(TronEmptyPage);
  });

  it("reads the native and TRC20 endpoints once more when only internal records come back for a cursor", async () => {
    (fetchTronAccountTxsPage as jest.Mock).mockResolvedValue({
      native: emptyPage,
      trc20: emptyPage,
      internal: {
        rawTimestamps: [4000],
        txs: [],
        internalTransferTxs: [{ txID: "i4", date: new Date(4000) }],
      },
    });
    (fetchTronAccountTxsEndpointFirstPage as jest.Mock).mockImplementation(
      async (_logger, _config, _address, endpoint: TxEndpoint) =>
        endpoint === "native"
          ? { rawTimestamps: [4500], txs: [toTxInfo(native("n45", 4500))] }
          : emptyPage,
    );

    const result = await listOperations(logger, config, address, {
      limit: 3,
      minTimestamp: 0,
      order: "desc",
      cursor: "5000",
    });

    expect(result.items.map(op => op.id)).toEqual(["n45", "i4:internal"]);
    expect(
      (fetchTronAccountTxsEndpointFirstPage as jest.Mock).mock.calls.map(
        ([, , , endpoint]) => endpoint,
      ),
    ).toEqual(["native", "trc20"]);
  });

  it("walks a stretch only the internal-transactions endpoint lists, reading native and TRC20 twice per page there", async () => {
    fakeTronGrid([
      native("n9", 9000),
      native("n8", 8000),
      internal("i7", 7000),
      internal("i6", 6000),
      internal("i5", 5000),
      internal("i4", 4000),
    ]);
    const cursors: string[] = [];
    const ids: string[] = [];
    let cursor: string | undefined;
    do {
      const result = await listOperations(logger, config, address, {
        limit: 2,
        minTimestamp: 0,
        order: "desc",
        cursor,
      });
      ids.push(...result.items.map(op => op.id));
      cursor = result.next;
      if (cursor) cursors.push(cursor);
    } while (cursor);

    expect(ids).toEqual(["n9", "n8", "i7:internal", "i6:internal", "i5:internal", "i4:internal"]);
    expect(cursors).toEqual(["8000", "6000", "5000", "4000"]);
    const internalOnlyPages = 3;
    expect(fetchTronAccountTxsEndpointFirstPage).toHaveBeenCalledTimes(2 * internalOnlyPages);
  });

  it("throws TronPageServedTwice when a next link leads back to an already read page", async () => {
    const loop: TxEndpointPage = { rawTimestamps: [5000], txs: [], next: "page-2" };
    (fetchTronAccountTxsPage as jest.Mock).mockResolvedValue({
      internal: emptyPage,
      native: loop,
      trc20: { rawTimestamps: [], txs: [] },
    });
    (fetchTronAccountTxsEndpointPage as jest.Mock).mockResolvedValue(loop);

    await expect(
      listOperations(logger, config, address, { limit: 1, minTimestamp: 0, order: "desc" }),
    ).rejects.toThrow(TronPageServedTwice);
  });

  it("follows an empty page that still links to more records", async () => {
    const pages: Record<string, TxEndpointPage> = {
      "native-2": { rawTimestamps: [2000], txs: [toTxInfo(native("n2", 2000))] },
    };
    (fetchTronAccountTxsPage as jest.Mock).mockResolvedValue({
      internal: emptyPage,
      native: { rawTimestamps: [], txs: [], next: "native-2" },
      trc20: { rawTimestamps: [3000], txs: [toTxInfo(trc20("t3", 3000))] },
    });
    (fetchTronAccountTxsEndpointPage as jest.Mock).mockImplementation(
      async (_logger, _config, _endpoint, url: string) => pages[url],
    );

    const result = await listOperations(logger, config, address, {
      limit: 1,
      minTimestamp: 0,
      order: "desc",
    });

    expect(result.items.map(op => op.id)).toEqual(["t3:trc20", "n2"]);
    expect(result.next).toBeUndefined();
  });

  it("reads a timestamp group across an empty page in the middle of it", async () => {
    const pages: Record<string, TxEndpointPage> = {
      "native-2": { rawTimestamps: [], txs: [], next: "native-3" },
      "native-3": {
        rawTimestamps: [5000, 1000],
        txs: [toTxInfo(native("b", 5000)), toTxInfo(native("n1", 1000))],
      },
    };
    (fetchTronAccountTxsPage as jest.Mock).mockResolvedValue({
      internal: emptyPage,
      native: { rawTimestamps: [5000], txs: [toTxInfo(native("a", 5000))], next: "native-2" },
      trc20: { rawTimestamps: [], txs: [] },
    });
    (fetchTronAccountTxsEndpointPage as jest.Mock).mockImplementation(
      async (_logger, _config, _endpoint, url: string) => pages[url],
    );

    const result = await listOperations(logger, config, address, {
      limit: 1,
      minTimestamp: 0,
      order: "desc",
    });

    expect(result.items.map(op => op.id)).toEqual(["a", "b"]);
    expect(result.next).toBe("4999");
  });

  it("throws on an invalid cursor", async () => {
    await expect(
      listOperations(logger, config, address, {
        limit: 3,
        minTimestamp: 0,
        order: "desc",
        cursor: "invalid",
      }),
    ).rejects.toThrow("Invalid cursor format");
  });

  it("queries below the cursor in desc order and above it in asc order", async () => {
    fakeTronGrid([native("n1", 1000)]);

    await listOperations(logger, config, address, {
      limit: 3,
      minTimestamp: 500,
      order: "desc",
      cursor: "4000",
    });
    expect(fetchTronAccountTxsPage).toHaveBeenLastCalledWith(logger, config, address, {
      limit: 3,
      minTimestamp: 500,
      maxTimestamp: 4000,
      order: "desc",
    });

    await listOperations(logger, config, address, {
      limit: 3,
      minTimestamp: 500,
      order: "asc",
      cursor: "800",
    });
    expect(fetchTronAccountTxsPage).toHaveBeenLastCalledWith(logger, config, address, {
      limit: 3,
      minTimestamp: 800,
      maxTimestamp: undefined,
      order: "asc",
    });
  });

  it("drops a token operation whose asset reference could not be resolved", async () => {
    const tx = (txID: string, ts: number, extra: Partial<TrongridTxInfo>): TrongridTxInfo => ({
      ...toTxInfo(trc20(txID, ts)),
      ...extra,
    });
    const txs = [
      tx("tx-resolved", 3000, {}),
      tx("tx-unresolved", 2000, { tokenAddress: undefined }),
      tx("tx-unresolved-trc10", 1000, { tokenType: "trc10", tokenAddress: undefined }),
    ];
    (fetchTronAccountTxsPage as jest.Mock).mockResolvedValue({
      internal: emptyPage,
      native: { rawTimestamps: [], txs: [] },
      trc20: { rawTimestamps: txs.map(t => t.date.getTime()), txs },
    });
    (fromTrongridTxInfoToOperation as jest.Mock).mockImplementation(t => ({ id: t.txID }));

    const result = await listOperations(logger, config, address, {
      limit: 3,
      minTimestamp: 0,
      order: "desc",
    });

    expect(result.items.map(op => op.id)).toEqual(["tx-resolved"]);
  });

  it("fetches no block for a page of only unresolvable token operations", async () => {
    const unresolved = { ...toTxInfo(trc20("tx-unresolved", 1000)), tokenAddress: undefined };
    (fetchTronAccountTxsPage as jest.Mock).mockResolvedValue({
      internal: emptyPage,
      native: { rawTimestamps: [], txs: [] },
      trc20: { rawTimestamps: [1000], txs: [unresolved] },
    });

    const result = await listOperations(logger, config, address, {
      limit: 3,
      minTimestamp: 0,
      order: "desc",
    });

    expect(result.items).toEqual([]);
    expect(getBlock).not.toHaveBeenCalled();
  });

  describe("several TRC20 transfers in one transaction", () => {
    const USDT = TRC20_CONTRACT;
    const WTRX = "TNUC9Qb1rRpS5CbWLmNMxXBjyFoydXjWFR";
    const POOL = "TPool";

    const transfer = (overrides: Partial<TrongridTxInfo>): TrongridTxInfo => ({
      txID: "swap",
      date: new Date(5000),
      blockHeight: 5000,
      type: "TriggerSmartContract",
      tokenType: "trc20",
      tokenAddress: USDT,
      from: POOL,
      to: address,
      value: new BigNumber(1),
      hasFailed: false,
      ...overrides,
    });

    const onePage = (nativeTxs: TrongridTxInfo[], trc20Txs: TrongridTxInfo[]) => {
      const pageOf = (txs: TrongridTxInfo[]): TxEndpointPage => ({
        rawTimestamps: txs.map(tx => tx.date.getTime()),
        txs,
        next: undefined,
      });
      (fetchTronAccountTxsPage as jest.Mock).mockResolvedValue({
        internal: emptyPage,
        native: pageOf(nativeTxs),
        trc20: pageOf(trc20Txs),
      });
    };

    const summary = (op: { id: string; token?: string; value?: string }) =>
      `${op.id}:${op.token}:${op.value}`;

    beforeEach(() => {
      (fromTrongridTxInfoToOperation as jest.Mock).mockImplementation((tx: TrongridTxInfo) => ({
        id: tx.txID,
        token: tx.tokenAddress,
        value: tx.value?.toString(),
      }));
    });

    const list = async () =>
      (
        await listOperations(logger, config, address, {
          limit: 200,
          minTimestamp: 0,
          order: "desc",
        })
      ).items as unknown as { id: string; token?: string; value?: string }[];

    it("gives one operation per token when a transaction moves two tokens", async () => {
      onePage(
        [],
        [
          transfer({ tokenAddress: USDT, from: address, to: POOL, value: new BigNumber(10) }),
          transfer({ tokenAddress: WTRX, from: POOL, to: address, value: new BigNumber(7) }),
        ],
      );

      expect((await list()).map(summary)).toEqual([`swap:${USDT}:10`, `swap:${WTRX}:7`]);
    });

    it("sums transfers of one token in one direction, identically on every sync", async () => {
      onePage(
        [],
        [
          transfer({ from: POOL, value: new BigNumber(10) }),
          transfer({ from: "TOtherPool", value: new BigNumber(5) }),
        ],
      );

      const firstSync = await list();
      const secondSync = await list();

      expect(firstSync.map(summary)).toEqual([`swap:${USDT}:15`]);
      expect(secondSync).toEqual(firstSync);
    });

    it("gives one operation for a native record also returned by the TRC20 endpoint", async () => {
      onePage(
        [transfer({ type: "TriggerSmartContract", tokenType: undefined, tokenAddress: undefined })],
        [transfer({ value: new BigNumber(10) })],
      );

      expect((await list()).map(summary)).toEqual([`swap:${USDT}:10`]);
    });

    it("emits a transaction whose records straddle a page boundary once, whole", async () => {
      fakeTronGrid([
        trc20("t9", 9000),
        trc20("multi", 5000),
        trc20("multi", 5000),
        trc20("multi", 5000),
        trc20("t1", 1000),
      ]);

      const ops: { id: string; value?: string }[] = [];
      let cursor: string | undefined;
      do {
        const result = await listOperations(logger, config, address, {
          limit: 2,
          minTimestamp: 0,
          order: "desc",
          cursor,
        });
        ops.push(...(result.items as unknown as { id: string; value?: string }[]));
        cursor = result.next;
      } while (cursor);

      expect(ops.map(op => `${op.id}:${op.value}`)).toEqual(["t9:1", "multi:3", "t1:1"]);
    });
  });

  it("propagates a network error", async () => {
    (fetchTronAccountTxsPage as jest.Mock).mockRejectedValue(new Error("Network error!"));

    await expect(
      listOperations(logger, config, address, { limit: 3, minTimestamp: 0, order: "desc" }),
    ).rejects.toThrow("Network error!");
  });
});
