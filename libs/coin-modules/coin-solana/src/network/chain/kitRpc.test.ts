import {
  address,
  createSolanaRpcSubscriptions,
  isSolanaError,
  SOLANA_ERROR__JSON_RPC__METHOD_NOT_FOUND,
  SOLANA_ERROR__JSON_RPC__SERVER_ERROR_SEND_TRANSACTION_PREFLIGHT_FAILURE,
  SOLANA_ERROR__RPC__TRANSPORT_HTTP_ERROR,
} from "@solana/kit";
import ky from "ky";
import { HttpResponse, delay, http } from "msw";
import { setupServer } from "msw/node";
import { createKitRpc, createKitRpcSubscriptions } from "./kitRpc";

jest.mock("@solana/kit", () => ({
  ...jest.requireActual("@solana/kit"),
  createSolanaRpcSubscriptions: jest.fn(),
}));

const httpClient = ky.create({
  timeout: false,
  retry: {
    limit: 3,
    statusCodes: [408, 413, 429, 500, 502, 503, 504],
    methods: ["get", "post", "put", "head", "delete", "options", "trace"],
  },
});

const jsonText = (body: string) =>
  new HttpResponse(body, { headers: { "content-type": "application/json" } });

const balanceResponse = (value: number | string, id: number | string | null = 1) =>
  jsonText(
    `{"jsonrpc":"2.0","result":{"context":{"slot":1},"value":${value}},"id":${JSON.stringify(id)}}`,
  );

const server = setupServer();

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe("createKitRpc", () => {
  it("posts a JSON-RPC request with JSON headers", async () => {
    const requests: Array<{ headers: Headers; body: unknown }> = [];
    server.use(
      http.post("https://kit-rpc.example.com", async ({ request }) => {
        requests.push({ headers: request.headers, body: await request.json() });
        return balanceResponse(42);
      }),
    );

    await createKitRpc({ endpoint: "https://kit-rpc.example.com", httpClient })
      .getBalance(address("3Wga6r7yBhshmEnNwTScK1GsAyE5ZkoV6TiheQAhEs6D"))
      .send();

    expect(requests).toHaveLength(1);
    expect(requests[0].body).toEqual(
      expect.objectContaining({
        jsonrpc: "2.0",
        method: "getBalance",
        params: ["3Wga6r7yBhshmEnNwTScK1GsAyE5ZkoV6TiheQAhEs6D", { commitment: "confirmed" }],
      }),
    );
    expect(requests[0].headers.get("content-type")).toEqual("application/json; charset=utf-8");
    expect(requests[0].headers.get("accept")).toEqual("application/json");
  });

  it("reads an amount above Number.MAX_SAFE_INTEGER as a bigint", async () => {
    server.use(
      http.post("https://kit-rpc.example.com", () => balanceResponse("18446744073709551615")),
    );

    const { value } = await createKitRpc({ endpoint: "https://kit-rpc.example.com", httpClient })
      .getBalance(address("3Wga6r7yBhshmEnNwTScK1GsAyE5ZkoV6TiheQAhEs6D"))
      .send();

    expect(value).toEqual(18446744073709551615n);
  });

  it("reads a small amount as a bigint", async () => {
    server.use(http.post("https://kit-rpc.example.com", () => balanceResponse(1234)));

    const { value } = await createKitRpc({ endpoint: "https://kit-rpc.example.com", httpClient })
      .getBalance(address("3Wga6r7yBhshmEnNwTScK1GsAyE5ZkoV6TiheQAhEs6D"))
      .send();

    expect(value).toEqual(1234n);
  });

  it.each([
    ["a string id", "abc"],
    ["a null id", null],
    ["an unrelated numeric id", 987654],
  ])("ignores the response id when it is %s", async (_label, id) => {
    server.use(http.post("https://kit-rpc.example.com", () => balanceResponse(7, id)));

    const { value } = await createKitRpc({ endpoint: "https://kit-rpc.example.com", httpClient })
      .getBalance(address("3Wga6r7yBhshmEnNwTScK1GsAyE5ZkoV6TiheQAhEs6D"))
      .send();

    expect(value).toEqual(7n);
  });

  it("retries a 503 and returns the next successful response", async () => {
    let calls = 0;
    server.use(
      http.post("https://kit-rpc.example.com", () => {
        calls += 1;
        return calls === 1 ? new HttpResponse(null, { status: 503 }) : balanceResponse(5);
      }),
    );

    const { value } = await createKitRpc({ endpoint: "https://kit-rpc.example.com", httpClient })
      .getBalance(address("3Wga6r7yBhshmEnNwTScK1GsAyE5ZkoV6TiheQAhEs6D"))
      .send();

    expect({ value, calls }).toEqual({ value: 5n, calls: 2 });
  });

  it("gives up with an HTTP transport error once the retries are exhausted", async () => {
    let calls = 0;
    server.use(
      http.post("https://kit-rpc.example.com", () => {
        calls += 1;
        return new HttpResponse(null, { status: 503, statusText: "Service Unavailable" });
      }),
    );

    const error = await createKitRpc({ endpoint: "https://kit-rpc.example.com", httpClient })
      .getBalance(address("3Wga6r7yBhshmEnNwTScK1GsAyE5ZkoV6TiheQAhEs6D"))
      .send()
      .catch((e: unknown) => e);

    expect(isSolanaError(error, SOLANA_ERROR__RPC__TRANSPORT_HTTP_ERROR)).toEqual(true);
    expect(error).toEqual(
      expect.objectContaining({
        context: expect.objectContaining({ statusCode: 503 }),
      }),
    );
    expect(calls).toEqual(4);
  }, 20_000);

  it("does not retry a 400 and maps it to an HTTP transport error", async () => {
    let calls = 0;
    server.use(
      http.post("https://kit-rpc.example.com", () => {
        calls += 1;
        return new HttpResponse(null, { status: 400 });
      }),
    );

    const error = await createKitRpc({ endpoint: "https://kit-rpc.example.com", httpClient })
      .getBalance(address("3Wga6r7yBhshmEnNwTScK1GsAyE5ZkoV6TiheQAhEs6D"))
      .send()
      .catch((e: unknown) => e);

    expect(isSolanaError(error, SOLANA_ERROR__RPC__TRANSPORT_HTTP_ERROR)).toEqual(true);
    expect(calls).toEqual(1);
  });

  it("turns a JSON-RPC error answered with HTTP 200 into a Solana error", async () => {
    server.use(
      http.post("https://kit-rpc.example.com", () =>
        jsonText('{"jsonrpc":"2.0","error":{"code":-32601,"message":"Method not found"},"id":1}'),
      ),
    );

    const error = await createKitRpc({ endpoint: "https://kit-rpc.example.com", httpClient })
      .getBalance(address("3Wga6r7yBhshmEnNwTScK1GsAyE5ZkoV6TiheQAhEs6D"))
      .send()
      .catch((e: unknown) => e);

    expect(isSolanaError(error, SOLANA_ERROR__JSON_RPC__METHOD_NOT_FOUND)).toEqual(true);
  });

  it("calls the logger once per request with the url and the request options", async () => {
    server.use(http.post("https://kit-rpc.example.com", () => balanceResponse(1)));
    const logger = jest.fn();

    await createKitRpc({ endpoint: "https://kit-rpc.example.com", httpClient, logger })
      .getBalance(address("3Wga6r7yBhshmEnNwTScK1GsAyE5ZkoV6TiheQAhEs6D"))
      .send();

    expect(logger).toHaveBeenCalledTimes(1);
    expect(logger).toHaveBeenCalledWith(
      "https://kit-rpc.example.com",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({ "content-type": "application/json; charset=utf-8" }),
        body: expect.stringContaining('"method":"getBalance"'),
      }),
    );
  });

  it("rejects as soon as the abort signal fires while the request is in flight", async () => {
    server.use(
      http.post("https://kit-rpc.example.com", async () => {
        await delay(1000);
        return balanceResponse(1);
      }),
    );
    const abortController = new AbortController();
    const startedAt = Date.now();

    const result = createKitRpc({ endpoint: "https://kit-rpc.example.com", httpClient })
      .getBalance(address("3Wga6r7yBhshmEnNwTScK1GsAyE5ZkoV6TiheQAhEs6D"))
      .send({ abortSignal: abortController.signal });
    setTimeout(() => abortController.abort(), 50);

    await expect(result).rejects.toThrow("This operation was aborted");
    expect(Date.now() - startedAt).toBeLessThan(900);
  });
});

const sendTransaction = (error: Record<string, unknown>) => {
  server.use(
    http.post("https://kit-rpc.example.com", () =>
      jsonText(JSON.stringify({ jsonrpc: "2.0", id: 1, error })),
    ),
  );
  return createKitRpc({ endpoint: "https://kit-rpc.example.com", httpClient })
    .sendTransaction("AAAA" as never, { encoding: "base64" })
    .send()
    .catch((e: unknown) => e);
};

describe("a preflight failure", () => {
  it("keeps the message of the node, which Kit does not read for this code", async () => {
    const error = await sendTransaction({
      code: -32002,
      message: "Transaction simulation failed: insufficient lamports",
      data: {
        accounts: null,
        logs: ["log"],
        unitsConsumed: 0,
        returnData: null,
        err: "AccountInUse",
      },
    });

    expect(
      isSolanaError(error, SOLANA_ERROR__JSON_RPC__SERVER_ERROR_SEND_TRANSACTION_PREFLIGHT_FAILURE),
    ).toBe(true);
    expect(error).toMatchObject({
      context: {
        __serverMessage: "Transaction simulation failed: insufficient lamports",
        logs: ["log"],
      },
    });
  });

  it("keeps the message of the node when it gives no data", async () => {
    const error = await sendTransaction({ code: -32002, message: "Transaction simulation failed" });

    expect(error).toMatchObject({ context: { __serverMessage: "Transaction simulation failed" } });
  });

  it("leaves the other JSON-RPC errors as Kit reads them", async () => {
    const error = await sendTransaction({
      code: -32601,
      message: "Method not found",
      data: { extra: 1 },
    });

    expect(error).toMatchObject({ context: { __serverMessage: "Method not found" } });
    expect(error).not.toMatchObject({ context: { extra: 1 } });
  });
});

describe("createKitRpcSubscriptions", () => {
  it.each([
    ["https://solana.coin.ledger.com", "wss://solana.coin.ledger.com/"],
    ["http://node.example.com", "ws://node.example.com/"],
    ["https://node.example.com/path?key=1", "wss://node.example.com/path?key=1"],
    ["http://localhost:8899", "ws://localhost:8900/"],
    ["https://node.example.com:8443", "wss://node.example.com:8444/"],
  ])("derives the websocket url of %s, as web3.js did", (endpoint, expected) => {
    createKitRpcSubscriptions(endpoint);

    expect(createSolanaRpcSubscriptions).toHaveBeenLastCalledWith(expected);
  });
});
