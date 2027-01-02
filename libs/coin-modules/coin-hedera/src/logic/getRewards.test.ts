import network from "@ledgerhq/live-network";
import { getMockedConfig } from "../test/fixtures/config.fixture";
import { getMockResponse } from "../test/fixtures/network.fixture";
import { getRewards } from "./getRewards";

jest.mock("@ledgerhq/live-network");

const mockedNetwork = jest.mocked(network);

describe("getRewards", () => {
  const configOrCurrencyId = getMockedConfig();
  const address = "0.0.123456";
  const cursor = "1704067210.123456789";

  function readRewards(pagingCursor?: string) {
    return getRewards({ configOrCurrencyId, address, cursor: pagingCursor });
  }

  beforeEach(() => {
    mockedNetwork.mockReset();
  });

  it("should return an advancing cursor after one request when a history window is empty", async () => {
    mockedNetwork.mockResolvedValueOnce(
      getMockResponse({
        transactions: [],
        links: { next: `/api/v1/transactions?timestamp=lt:${cursor}` },
      }),
    );

    await expect(readRewards()).resolves.toEqual({ items: [], next: cursor });
    expect(mockedNetwork).toHaveBeenCalledTimes(1);
    const url = new URL(mockedNetwork.mock.calls[0][0].url);
    expect(url.pathname).toBe("/api/v1/transactions");
    expect(url.searchParams.get("account.id")).toBe(address);
    expect(url.searchParams.get("limit")).toBe("100");
    expect(url.searchParams.get("order")).toBe("desc");
    expect(url.searchParams.has("timestamp")).toBe(false);
  });

  it("should resume an existing timestamp cursor and return the account's rewards", async () => {
    const timestamp = "1704067200.000000001";
    mockedNetwork.mockResolvedValueOnce(
      getMockResponse({
        transactions: [
          {
            transaction_hash: "mock-hash",
            consensus_timestamp: timestamp,
            staking_reward_transfers: [{ account: address, amount: 5000000 }],
          },
          {
            staking_reward_transfers: [{ account: "0.0.42", amount: 1000 }],
          },
          { staking_reward_transfers: [] },
        ],
        links: { next: `/api/v1/transactions?timestamp=lt%3A${timestamp}` },
      }),
    );

    await expect(readRewards(cursor)).resolves.toEqual({
      items: [
        {
          stake: address,
          asset: { type: "native" },
          amount: 5000000n,
          receivedAt: new Date(1704067200000),
          transactionHash: "mock-hash",
        },
      ],
      next: timestamp,
    });
    expect(mockedNetwork).toHaveBeenCalledTimes(1);
    const url = new URL(mockedNetwork.mock.calls[0][0].url);
    expect(url.searchParams.get("timestamp")).toBe(`lt:${cursor}`);
  });

  it("should omit the cursor when the mirror history is exhausted", async () => {
    mockedNetwork.mockResolvedValueOnce(
      getMockResponse({ transactions: [], links: { next: null } }),
    );

    await expect(readRewards(cursor)).resolves.toEqual({ items: [] });
  });

  it("should reject a non-advancing continuation instead of returning a looping cursor", async () => {
    mockedNetwork.mockResolvedValueOnce(
      getMockResponse({
        transactions: [],
        links: { next: `/api/v1/transactions?timestamp=lt:${cursor}` },
      }),
    );

    await expect(readRewards(cursor)).rejects.toThrow("non-advancing rewards continuation");
    expect(mockedNetwork).toHaveBeenCalledTimes(1);
  });

  it("should not turn a mirror network error into empty rewards", async () => {
    const error = new Error("provider error");
    mockedNetwork.mockRejectedValueOnce(error);

    await expect(readRewards()).rejects.toBe(error);
  });
});
