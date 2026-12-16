import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { mockGetStatus, mockPostSwapAccepted, mockPostSwapCancelled } from "./mock";

describe("swap api mocks", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("returns a finished status for each request", async () => {
    const statuses = mockGetStatus([{ provider: "changelly", swapId: "swap-1" }]);
    await jest.runAllTimersAsync();

    await expect(statuses).resolves.toEqual([
      { provider: "changelly", swapId: "swap-1", status: "finished", finalAmount: undefined },
    ]);
  });

  it.each([
    [
      "mockPostSwapAccepted",
      () =>
        mockPostSwapAccepted({ provider: "changelly", swapId: "swap-1", transactionId: "tx-1" }),
    ],
    [
      "mockPostSwapCancelled",
      () => mockPostSwapCancelled({ provider: "changelly", swapId: "swap-1" }),
    ],
  ])("%s returns null", async (_name, call) => {
    const result = call();
    await jest.runAllTimersAsync();

    await expect(result).resolves.toBeNull();
  });
});
