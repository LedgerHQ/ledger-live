import { makeSuiConfig } from "../test/context";
import { createConfigFetcher, createFetcher, inferNetworkFromUrl } from "./fetcher";

const OPTIONS = { retries: 3, retryDelayMs: 10, timeoutMs: 1000 };

const response = (status = 200) => new Response("ok", { status });

describe("createFetcher", () => {
  const realFetch = global.fetch;
  let fetchMock: jest.Mock;

  beforeEach(() => {
    jest.useFakeTimers();
    fetchMock = jest.fn();
    global.fetch = fetchMock as unknown as typeof fetch;
  });

  afterEach(() => {
    jest.useRealTimers();
    global.fetch = realFetch;
  });

  const headersOf = (call: number): Headers => fetchMock.mock.calls[call][1].headers;

  it("sends the client version when one is given", async () => {
    fetchMock.mockResolvedValue(response());
    await createFetcher({ ...OPTIONS, clientVersion: "lld/1.2.3" })("https://node.example");
    expect(headersOf(0).get("X-Ledger-Client-Version")).toBe("lld/1.2.3");
  });

  it.each([{}, { clientVersion: "" }])(
    "leaves the client version header out for %j",
    async extra => {
      fetchMock.mockResolvedValue(response());
      await createFetcher({ ...OPTIONS, ...extra })("https://node.example");
      expect(headersOf(0).has("X-Ledger-Client-Version")).toBe(false);
    },
  );

  it("keeps the headers the caller passed as a Headers instance", async () => {
    fetchMock.mockResolvedValue(response());
    await createFetcher(OPTIONS)("https://node.example", {
      headers: new Headers({ "content-type": "application/grpc-web-text" }),
    });
    expect(headersOf(0).get("content-type")).toBe("application/grpc-web-text");
  });

  it("retries a failed attempt with a delay that grows by attempt, up to `retries` attempts", async () => {
    fetchMock
      .mockRejectedValueOnce(new Error("down"))
      .mockRejectedValueOnce(new Error("down"))
      .mockResolvedValueOnce(response());
    const pending = createFetcher(OPTIONS)("https://node.example");

    await jest.advanceTimersByTimeAsync(0);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await jest.advanceTimersByTimeAsync(9);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await jest.advanceTimersByTimeAsync(1);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    await jest.advanceTimersByTimeAsync(19);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    await jest.advanceTimersByTimeAsync(1);
    expect(fetchMock).toHaveBeenCalledTimes(3);
    await expect(pending).resolves.toBeInstanceOf(Response);
  });

  it("rejects with the last error once `retries` attempts failed", async () => {
    fetchMock.mockRejectedValue(new Error("down"));
    const pending = createFetcher({ ...OPTIONS, retries: 2 })("https://node.example");
    const settled = expect(pending).rejects.toThrow("down");
    await jest.runAllTimersAsync();
    await settled;
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it.each([1, 0, -1])("makes a single attempt when `retries` is %p", async retries => {
    fetchMock.mockRejectedValue(new Error("down"));
    await expect(createFetcher({ ...OPTIONS, retries })("https://node.example")).rejects.toThrow(
      "down",
    );
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("aborts an attempt after `timeoutMs`", async () => {
    fetchMock.mockImplementation(
      (_url, init: RequestInit) =>
        new Promise((_resolve, reject) => {
          init.signal?.addEventListener("abort", () => reject(new Error("aborted")));
        }),
    );
    const pending = createFetcher({ ...OPTIONS, retries: 1, timeoutMs: 500 })(
      "https://node.example",
    );
    const settled = expect(pending).rejects.toThrow("aborted");
    await jest.advanceTimersByTimeAsync(499);
    expect(fetchMock.mock.calls[0][1].signal.aborted).toBe(false);
    await jest.advanceTimersByTimeAsync(1);
    await settled;
    expect(fetchMock.mock.calls[0][1].signal.aborted).toBe(true);
  });
});

describe("createConfigFetcher", () => {
  const realFetch = global.fetch;

  afterEach(() => {
    global.fetch = realFetch;
  });

  it("takes the retry count and the client version from the coin config", async () => {
    const fetchMock = jest.fn().mockRejectedValue(new Error("down"));
    global.fetch = fetchMock as unknown as typeof fetch;
    const config = makeSuiConfig({
      ledgerClientVersion: "lld/4.5.6",
      node: {
        graphqlUrl: "https://g.example",
        grpcUrl: "https://r.example",
        retries: 2,
        retryDelayMs: 1,
      },
    });

    await expect(createConfigFetcher(config)("https://node.example")).rejects.toThrow("down");

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[0][1].headers.get("X-Ledger-Client-Version")).toBe("lld/4.5.6");
  });
});

describe("inferNetworkFromUrl", () => {
  it.each([
    ["https://fullnode.testnet.sui.io:443", "testnet"],
    ["https://fullnode.devnet.sui.io", "devnet"],
    ["http://127.0.0.1:9000", "localnet"],
    ["http://localhost:9000", "localnet"],
    ["https://sui.coin.ledger.com", "mainnet"],
  ])("%s is %s", (url, network) => {
    expect(inferNetworkFromUrl(url)).toBe(network);
  });
});
