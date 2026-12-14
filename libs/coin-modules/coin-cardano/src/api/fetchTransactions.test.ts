import network from "@ledgerhq/live-network/network";
import { cardanoCoinConfig as config } from "../fixtures/config";
import { getAllTransactionsByKeys } from "./fetchTransactions";

jest.mock("@ledgerhq/live-network/network");
const mockNetwork = jest.mocked(network);

function page(hashes: string[], limit: unknown, blockHeight = 0) {
  return {
    data: { transactions: hashes.map(hash => ({ hash })), limit, blockHeight },
  } as never;
}

function pageWithoutLimit(hashes: string[], blockHeight = 0) {
  return { data: { transactions: hashes.map(hash => ({ hash })), blockHeight } } as never;
}

describe("getAllTransactionsByKeys", () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it("forwards every payment key and the blockHeight floor, walks pages, returns the max blockHeight", async () => {
    mockNetwork
      .mockResolvedValueOnce(page(["a", "b"], 2, 10)) // full page -> keep going
      .mockResolvedValueOnce(page(["c"], 2, 12)); // short page -> stop

    const res = await getAllTransactionsByKeys(config, ["k1", "k2"], 5);

    expect(res.transactions.map(t => t.hash)).toEqual(["a", "b", "c"]);
    expect(res.blockHeight).toBe(12); // max across pages
    expect(mockNetwork.mock.calls[0][0]).toMatchObject({
      method: "POST",
      data: { paymentKeys: ["k1", "k2"], pageNo: 1, blockHeight: 5 },
    });
    expect(mockNetwork.mock.calls[1][0]).toMatchObject({ data: { pageNo: 2 } });
  });

  it("ends on an empty page that advertises a valid limit", async () => {
    mockNetwork.mockResolvedValueOnce(page(["a", "b"], 2, 1)).mockResolvedValueOnce(page([], 2, 2));

    const res = await getAllTransactionsByKeys(config, ["k"], 0);

    expect(res).toEqual({ transactions: [{ hash: "a" }, { hash: "b" }], blockHeight: 2 });
    expect(mockNetwork).toHaveBeenCalledTimes(2);
  });

  it("returns no transactions after one request when the first page is empty", async () => {
    mockNetwork.mockResolvedValueOnce(page([], 50, 3));

    const res = await getAllTransactionsByKeys(config, ["k"], 0);

    expect(res).toEqual({ transactions: [], blockHeight: 3 });
    expect(mockNetwork).toHaveBeenCalledTimes(1);
  });

  it.each([
    { label: "zero", limit: 0, shown: "0" },
    { label: "negative", limit: -1, shown: "-1" },
    { label: "fractional", limit: 1.5, shown: "1.5" },
    { label: "infinite", limit: Infinity, shown: "Infinity" },
    { label: "non-numeric string", limit: "NaN", shown: '"NaN"' },
    { label: "fractional string", limit: "1.5", shown: '"1.5"' },
    { label: "empty string", limit: "", shown: '""' },
    { label: "boolean", limit: true, shown: "true" },
    { label: "array", limit: [50], shown: "[50]" },
    { label: "null", limit: null, shown: "null" },
  ])("rejects a page whose limit is invalid ($label)", async ({ limit, shown }) => {
    mockNetwork.mockResolvedValueOnce(page(["a"], limit, 3));

    await expect(getAllTransactionsByKeys(config, ["k"], 0)).rejects.toThrow(
      `Cardano transaction page 1 has an invalid limit: ${shown}`,
    );
    expect(mockNetwork).toHaveBeenCalledTimes(1);
  });

  it.each([
    { label: "with transactions", hashes: ["a"] },
    { label: "empty", hashes: [] },
  ])("rejects a page that omits limit ($label)", async ({ hashes }) => {
    mockNetwork.mockResolvedValueOnce(pageWithoutLimit(hashes, 3));

    await expect(getAllTransactionsByKeys(config, ["k"], 0)).rejects.toThrow(
      "Cardano transaction page 1 has an invalid limit: undefined",
    );
  });

  it("rejects the walk, not a partial history, when a later page omits limit", async () => {
    mockNetwork
      .mockResolvedValueOnce(page(["a", "b"], 2, 1))
      .mockResolvedValueOnce(pageWithoutLimit([], 2));

    await expect(getAllTransactionsByKeys(config, ["k"], 0)).rejects.toThrow(
      "Cardano transaction page 2 has an invalid limit",
    );
    expect(mockNetwork).toHaveBeenCalledTimes(2);
  });

  it("coerces a numeric-string limit and keeps paginating until a short page", async () => {
    mockNetwork
      .mockResolvedValueOnce(page(["a", "b"], "2", 1)) // full page (length 2 == limit "2") -> continue
      .mockResolvedValueOnce(page(["c"], "2", 2)); // short page -> stop

    const res = await getAllTransactionsByKeys(config, ["k"], 0);

    expect(res.transactions.map(t => t.hash)).toEqual(["a", "b", "c"]);
    expect(mockNetwork).toHaveBeenCalledTimes(2);
  });
});
