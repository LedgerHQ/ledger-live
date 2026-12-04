// Exercises the account read/query helpers' branch + pagination logic. The candid codec is
// upstream-tested, so getAgent (the query transport) and the candid decode are mocked and we assert
// the function's own handling of replied/non-replied, absent values, and pagination.
const mockHost = "http://127.0.0.1:4943";
const mockQuery = jest.fn();
const mockDecode = jest.fn();

jest.mock("./agent", () => ({
  getAgent: async (host: string) => {
    // Every query goes to the node the caller names.
    if (host !== mockHost) throw new Error(`Queried ${host}`);
    return { query: mockQuery };
  },
}));
jest.mock("./candid", () => ({
  getCanisterIdlFunc: jest.fn(() => ({ argTypes: [], retTypes: [] })),
  encodeCanisterIdlFunc: jest.fn(() => new ArrayBuffer(0)),
  decodeCanisterIdlFunc: (...args: unknown[]) => mockDecode(...args),
  indexIdlFactory: {},
  ledgerIdlFactory: {},
  governanceIdlFactory: {},
  archiveEncodedBlocksFunc: {},
  fromOpt: jest.requireActual("./candid").fromOpt,
}));

import { Principal } from "@icp-sdk/core/principal";
import { noopLogger } from "../fixtures/config";
import { DEFAULT_MAX_TX_QUERY } from "../tuning";
import {
  fetchBalance,
  fetchBlockHeight,
  fetchEncodedBlock,
  fetchTxns,
  fetchTxnsPage,
  queryBalance,
} from "./api";

const HOST = mockHost;

const replied = () => ({ status: "replied", reply: { arg: new ArrayBuffer(0) } });

afterEach(() => jest.clearAllMocks());

describe("fetchBalance", () => {
  it("returns the balance when the query replies", async () => {
    mockQuery.mockResolvedValue(replied());
    mockDecode.mockReturnValue([500n]);
    expect((await fetchBalance(HOST, "addr", noopLogger)).toString()).toBe("500");
  });

  it("returns 0 and logs when the query is not replied", async () => {
    mockQuery.mockResolvedValue({ status: "rejected" });
    const logger = jest.fn();

    expect((await fetchBalance(HOST, "addr", logger)).toString()).toBe("0");
    expect(logger).toHaveBeenCalledWith("internet_computer", expect.stringContaining("rejected"));
  });

  it("returns 0 when the balance is absent", async () => {
    mockQuery.mockResolvedValue(replied());
    mockDecode.mockReturnValue([]);
    expect((await fetchBalance(HOST, "addr", noopLogger)).toString()).toBe("0");
  });
});

describe("fetchBlockHeight", () => {
  it("returns the ledger chain length", async () => {
    mockQuery.mockResolvedValue(replied());
    mockDecode.mockReturnValue([{ chain_length: 987n }]);
    expect((await fetchBlockHeight(HOST)).toString()).toBe("987");
  });

  it("throws when the query is not replied", async () => {
    mockQuery.mockResolvedValue({ status: "rejected" });
    await expect(fetchBlockHeight(HOST)).rejects.toThrow(/Query failed/);
  });
});

const MAX = DEFAULT_MAX_TX_QUERY;

describe("fetchTxns", () => {
  it("short-circuits without querying when start < stop", async () => {
    expect(await fetchTxns(HOST, "addr", 5n, MAX, 10n)).toEqual([]);
    expect(mockQuery).not.toHaveBeenCalled();
  });

  it("reads the newest page alone when start equals stop", async () => {
    mockQuery.mockResolvedValue(replied());
    mockDecode.mockReturnValueOnce([{ Ok: { transactions: [{ id: 9n }, { id: 4n }] } }]);
    expect(await fetchTxns(HOST, "addr", 10n, MAX, 10n)).toEqual([{ id: 9n }, { id: 4n }]);
    expect(mockQuery).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["at the stop", 4n],
    ["at block 0", 0n],
  ])("reads no further than a page that ends %s", async (_, oldest) => {
    mockQuery.mockResolvedValue(replied());
    mockDecode.mockReturnValueOnce([{ Ok: { transactions: [{ id: 9n }, { id: oldest }] } }]);
    expect(await fetchTxns(HOST, "addr", 10n, MAX, oldest)).toEqual([{ id: 9n }, { id: oldest }]);
    expect(mockQuery).toHaveBeenCalledTimes(1);
  });

  it("returns an empty list when the account has no transactions", async () => {
    mockQuery.mockResolvedValue(replied());
    mockDecode.mockReturnValue([{ Ok: { transactions: [] } }]);
    expect(await fetchTxns(HOST, "addr", 10n, MAX, 0n)).toEqual([]);
  });

  it("paginates across pages until an empty page", async () => {
    mockQuery.mockResolvedValue(replied());
    mockDecode
      .mockReturnValueOnce([{ Ok: { transactions: [{ id: 5n }, { id: 4n }] } }])
      .mockReturnValueOnce([{ Ok: { transactions: [] } }]);
    expect(await fetchTxns(HOST, "addr", 10n, MAX, 0n)).toEqual([{ id: 5n }, { id: 4n }]);
    expect(mockQuery).toHaveBeenCalledTimes(2);
  });

  it("throws when the transactions query is not replied", async () => {
    mockQuery.mockResolvedValue({ status: "rejected" });
    await expect(fetchTxns(HOST, "addr", 10n, MAX, 0n)).rejects.toThrow(/Query failed/);
  });
});

describe("queryBalance", () => {
  it("returns the balance when the query replies", async () => {
    mockQuery.mockResolvedValue(replied());
    mockDecode.mockReturnValue([500n]);
    expect(await queryBalance(HOST, "addr", noopLogger)).toBe(500n);
  });

  it("returns undefined and logs the status when the query is not replied", async () => {
    mockQuery.mockResolvedValue({ status: "rejected" });
    const logger = jest.fn();

    expect(await queryBalance(HOST, "addr", logger)).toBeUndefined();
    expect(logger).toHaveBeenCalledWith("internet_computer", expect.stringContaining("rejected"));
  });
});

const queriedStart = () => {
  const { encodeCanisterIdlFunc } = jest.requireMock("./candid");
  return encodeCanisterIdlFunc.mock.calls[0][1][0].start;
};

describe("fetchTxnsPage", () => {
  it("queries from the newest transaction without a start", async () => {
    mockQuery.mockResolvedValue(replied());
    mockDecode.mockReturnValue([{ Ok: { transactions: [{ id: 5n }], oldest_tx_id: [1n] } }]);

    expect(await fetchTxnsPage(HOST, "addr", undefined, MAX)).toEqual({
      transactions: [{ id: 5n }],
      oldestTxId: 1n,
    });
    expect(queriedStart()).toEqual([]);
  });

  it("passes the start through and reports no oldest id for an empty account", async () => {
    mockQuery.mockResolvedValue(replied());
    mockDecode.mockReturnValue([{ Ok: { transactions: [], oldest_tx_id: [] } }]);

    expect(await fetchTxnsPage(HOST, "addr", 7n, 10)).toEqual({
      transactions: [],
      oldestTxId: undefined,
    });
    expect(queriedStart()).toEqual([7n]);
  });

  it("throws the index's refusal", async () => {
    mockQuery.mockResolvedValue(replied());
    mockDecode.mockReturnValue([{ Err: { message: "bad account" } }]);

    await expect(fetchTxnsPage(HOST, "addr", undefined, MAX)).rejects.toThrow(/bad account/);
  });
});

describe("fetchEncodedBlock", () => {
  const ARCHIVE = Principal.fromText("q3fc5-haaaa-aaaaa-aaahq-cai");
  const block = new Uint8Array([1, 2, 3]);

  it("returns a block the ledger still holds", async () => {
    mockQuery.mockResolvedValue(replied());
    mockDecode.mockReturnValue([{ blocks: [block], archived_blocks: [] }]);

    expect(await fetchEncodedBlock(HOST, 9n)).toBe(block);
    expect(mockQuery).toHaveBeenCalledTimes(1);
  });

  it("follows the archive callback for an older block", async () => {
    mockQuery.mockResolvedValue(replied());
    mockDecode
      .mockReturnValueOnce([
        {
          blocks: [],
          archived_blocks: [
            { start: 0n, length: 5n, callback: [Principal.anonymous(), "unused"] },
            { start: 5n, length: 5n, callback: [ARCHIVE, "get_encoded_blocks"] },
          ],
        },
      ])
      .mockReturnValueOnce([{ Ok: [block] }]);

    expect(await fetchEncodedBlock(HOST, 7n)).toBe(block);
    expect(mockQuery).toHaveBeenLastCalledWith(
      ARCHIVE,
      expect.objectContaining({
        methodName: "get_encoded_blocks",
      }),
    );
  });

  it("returns undefined above the chain tip", async () => {
    mockQuery.mockResolvedValue(replied());
    mockDecode.mockReturnValue([{ blocks: [], archived_blocks: [] }]);

    expect(await fetchEncodedBlock(HOST, 99n)).toBeUndefined();
  });

  it("throws when the archive refuses", async () => {
    mockQuery.mockResolvedValue(replied());
    mockDecode
      .mockReturnValueOnce([
        { blocks: [], archived_blocks: [{ start: 0n, length: 9n, callback: [ARCHIVE, "m"] }] },
      ])
      .mockReturnValueOnce([{ Err: { Other: {} } }]);

    await expect(fetchEncodedBlock(HOST, 3n)).rejects.toThrow(/Archive refused/);
  });
});
