import network from "@ledgerhq/live-network";
import { getMultipleStatus } from "./getMultipleStatus";
import type { SwapStatus, SwapStatusRequest } from "../utils/types";

jest.mock("@ledgerhq/live-network", () => ({ __esModule: true, default: jest.fn() }));

const mockedNetwork = jest.mocked(network);

const baseUrl = "https://swap.example.com/v5";

const statusList: SwapStatusRequest[] = [
  {
    provider: "changelly",
    swapId: "swap-1",
    transactionId: "tx-1",
    operationId: "op-1",
    network: "ethereum",
  },
  { provider: "exodus", swapId: "swap-2" },
];

const statusResponse: SwapStatus[] = [
  {
    provider: "changelly",
    swapId: "swap-1",
    status: "finished",
    finalAmount: "1.5",
    txHash: "0xhash",
  },
  { provider: "exodus", swapId: "swap-2", status: "pending" },
];

describe("getMultipleStatus", () => {
  beforeEach(() => {
    mockedNetwork.mockReset();
    mockedNetwork.mockResolvedValue({ data: statusResponse } as Awaited<
      ReturnType<typeof network>
    >);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("posts the status list to /swap/status and returns the response data", async () => {
    const result = await getMultipleStatus({ baseUrl }, statusList);

    expect(mockedNetwork).toHaveBeenCalledWith({
      method: "POST",
      url: `${baseUrl}/swap/status`,
      data: statusList,
    });
    expect(result).toEqual(statusResponse);
  });

  it("sends the X-Forwarded-For header when the user IP is set", async () => {
    await getMultipleStatus({ baseUrl, userIP: "1.2.3.4" }, statusList);

    expect(mockedNetwork).toHaveBeenCalledWith(
      expect.objectContaining({ headers: { "X-Forwarded-For": "1.2.3.4" } }),
    );
  });

  it("sends no headers when the user IP is not set", async () => {
    await getMultipleStatus({ baseUrl }, statusList);

    expect(mockedNetwork.mock.calls[0][0]).not.toHaveProperty("headers");
  });

  it("returns finished mock statuses without a network call when mocks are on", async () => {
    jest.useFakeTimers();
    const resultPromise = getMultipleStatus({ baseUrl, useMocks: true }, statusList);
    await jest.runAllTimersAsync();
    const result = await resultPromise;

    expect(mockedNetwork).not.toHaveBeenCalled();
    expect(result).toEqual(
      statusList.map(status => ({ ...status, status: "finished", finalAmount: undefined })),
    );
  });

  it("rejects with the network error", async () => {
    const error = new Error("network down");
    mockedNetwork.mockRejectedValue(error);

    await expect(getMultipleStatus({ baseUrl }, statusList)).rejects.toBe(error);
  });
});
