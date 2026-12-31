import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { getMultipleStatus } from "./getMultipleStatus";
import type { SwapStatus, SwapStatusRequest } from "../utils/types";

const baseUrl = "https://swap.test/v5";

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

const server = setupServer();
const endpoints = { status: jest.fn<Response, [{ request: Request }]>() };

function statusRequest(): Request {
  return endpoints.status.mock.calls[0][0].request;
}

describe("getMultipleStatus", () => {
  beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
  afterEach(() => server.resetHandlers());
  afterAll(() => server.close());

  beforeEach(() => {
    endpoints.status.mockReset().mockImplementation(() => HttpResponse.json(statusResponse));
    server.use(http.post(`${baseUrl}/swap/status`, endpoints.status));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("should post the status list to /swap/status and return the response data", async () => {
    const result = await getMultipleStatus({ baseUrl }, statusList);

    expect(endpoints.status).toHaveBeenCalledTimes(1);
    expect(new URL(statusRequest().url).pathname).toBe("/v5/swap/status");
    expect(await statusRequest().json()).toEqual(statusList);
    expect(result).toEqual(statusResponse);
  });

  it("should keep the payin hash of a pending withdrawal and the payout hash of a finished swap", async () => {
    const pendingWithdrawal: SwapStatus = {
      provider: "swapkit_hyperliquid",
      swapId: "swap-3",
      status: "pending",
      payinTxHash: "0xpayin",
    };
    const finishedSwap: SwapStatus = {
      provider: "changelly",
      swapId: "swap-4",
      status: "finished",
      finalAmount: "2",
      txHash: "0xpayout",
    };
    endpoints.status.mockImplementation(() => HttpResponse.json([pendingWithdrawal, finishedSwap]));

    const result = await getMultipleStatus({ baseUrl }, [
      { provider: "swapkit_hyperliquid", swapId: "swap-3" },
      { provider: "changelly", swapId: "swap-4" },
    ]);

    expect(endpoints.status).toHaveBeenCalledTimes(1);
    expect(result).toEqual([pendingWithdrawal, finishedSwap]);
    expect(result[0].payinTxHash).toBe("0xpayin");
    expect(result[0].txHash).toBeUndefined();
    expect(result[1].txHash).toBe("0xpayout");
  });

  it("should send the X-Forwarded-For header when the user IP is set", async () => {
    await getMultipleStatus({ baseUrl, userIP: "1.2.3.4" }, statusList);

    expect(statusRequest().headers.get("X-Forwarded-For")).toBe("1.2.3.4");
  });

  it("should not send the X-Forwarded-For header when the user IP is not set", async () => {
    await getMultipleStatus({ baseUrl }, statusList);

    expect(statusRequest().headers.has("X-Forwarded-For")).toBe(false);
  });

  it("should return finished mock statuses without a request when mocks are on", async () => {
    jest.useFakeTimers();
    const resultPromise = getMultipleStatus({ baseUrl, useMocks: true }, statusList);
    await jest.runAllTimersAsync();
    const result = await resultPromise;

    expect(endpoints.status).not.toHaveBeenCalled();
    expect(result).toEqual(
      statusList.map(status => ({ ...status, status: "finished", finalAmount: undefined })),
    );
  });

  it("should reject with the API error when the server answers an HTTP error", async () => {
    endpoints.status.mockImplementation(() =>
      HttpResponse.json({ message: "server down" }, { status: 500 }),
    );

    await expect(getMultipleStatus({ baseUrl }, statusList)).rejects.toMatchObject({
      name: "LedgerAPI5xx",
      message: "server down",
    });
  });
});
