import { DeviceModelId } from "@ledgerhq/devices";
import * as logs from "@ledgerhq/logs";
import { sha256 } from "@noble/hashes/sha2.js";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { postSwapAccepted, postSwapCancelled } from "./postSwapState";

jest.mock("@noble/hashes/sha2.js", () => {
  const actual =
    jest.requireActual<typeof import("@noble/hashes/sha2.js")>("@noble/hashes/sha2.js");
  return { ...actual, sha256: jest.fn(actual.sha256) };
});

const mockedSha256 = jest.mocked(sha256);
const actualSha256 =
  jest.requireActual<typeof import("@noble/hashes/sha2.js")>("@noble/hashes/sha2.js").sha256;

const baseUrl = "https://swap.test/v5";
const context = { baseUrl };

const server = setupServer();
const endpoints = {
  accepted: jest.fn<Response, [{ request: Request }]>(),
  cancelled: jest.fn<Response, [{ request: Request }]>(),
};
const allEndpoints = Object.values(endpoints);

function sentRequest(): Request {
  const calls = allEndpoints.flatMap(endpoint => endpoint.mock.calls);
  expect(calls).toHaveLength(1);
  return calls[0][0].request;
}

async function sentBody(): Promise<Record<string, unknown>> {
  return sentRequest().json();
}

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

beforeEach(() => {
  jest.clearAllMocks();
  mockedSha256.mockImplementation(actualSha256);
  for (const endpoint of allEndpoints) {
    endpoint.mockReset().mockImplementation(() => new HttpResponse(null, { status: 200 }));
  }
  server.use(
    http.post(`${baseUrl}/swap/accepted`, endpoints.accepted),
    http.post(`${baseUrl}/swap/cancelled`, endpoints.cancelled),
  );
});

describe("postSwapState wallet40 header", () => {
  it("should add x-ledger-client-v4-ux=true when wallet40Ux flag is true", async () => {
    await postSwapAccepted(context, {
      provider: "changelly",
      swapId: "swap-id",
      transactionId: "tx-id",
      flags: { wallet40Ux: true },
    });

    expect(sentRequest().headers.get("x-ledger-client-v4-ux")).toBe("true");
  });

  it("should add x-ledger-client-v4-ux=true for cancelled call when wallet40Ux flag is true", async () => {
    await postSwapCancelled(context, {
      provider: "changelly",
      swapId: "swap-id",
      swapAppVersion: "4.0.0",
      flags: { wallet40Ux: true },
    });

    expect(sentRequest().headers.get("x-ledger-client-v4-ux")).toBe("true");
    expect(sentRequest().headers.get("x-swap-app-version")).toBe("4.0.0");
  });

  it("should not add x-ledger-client-v4-ux when wallet40Ux flag is missing", async () => {
    await postSwapAccepted(context, {
      provider: "changelly",
      swapId: "swap-id",
      transactionId: "tx-id",
    });

    expect(sentRequest().headers.has("x-ledger-client-v4-ux")).toBe(false);
  });

  it("should not add x-ledger-client-v4-ux when wallet40Ux flag is false", async () => {
    await postSwapAccepted(context, {
      provider: "changelly",
      swapId: "swap-id",
      transactionId: "tx-id",
      flags: { wallet40Ux: false },
    });

    expect(sentRequest().headers.has("x-ledger-client-v4-ux")).toBe(false);
  });
});

describe("postSwapState resilience when sha256 crashes", () => {
  beforeEach(() => {
    mockedSha256.mockImplementation(() => {
      throw new Error("crypto not available");
    });
  });

  it("should still post swap accepted without hashes", async () => {
    const result = await postSwapAccepted(context, {
      provider: "changelly",
      swapId: "swap-id",
      transactionId: "tx-id",
    });

    expect(result).toBeNull();
    expect(endpoints.accepted).toHaveBeenCalledTimes(1);
    expect(await sentBody()).toEqual({ provider: "changelly", swapId: "swap-id" });
  });

  it("should still post swap cancelled without hashes", async () => {
    const result = await postSwapCancelled(context, {
      provider: "changelly",
      swapId: "swap-id",
    });

    expect(result).toBeNull();
    expect(endpoints.cancelled).toHaveBeenCalledTimes(1);
    const body = await sentBody();
    expect(body).not.toHaveProperty("swapIntentWithProvider");
    expect(body).not.toHaveProperty("swapIntentWithoutProvider");
    expect(body.provider).toBe("changelly");
    expect(body.swapId).toBe("swap-id");
  });
});

describe("postSwapCancelled app versions", () => {
  it("should send exchange and signing app versions when provided", async () => {
    await postSwapCancelled(context, {
      provider: "changelly",
      swapId: "swap-id",
      exchangeAppVersion: "3.5.0",
      signingAppName: "Ethereum",
      signingAppVersion: "1.12.4",
    });

    expect(await sentBody()).toMatchObject({
      exchangeAppVersion: "3.5.0",
      signingAppName: "Ethereum",
      signingAppVersion: "1.12.4",
    });
  });

  it("should omit exchange and signing app fields when unavailable", async () => {
    await postSwapCancelled(context, {
      provider: "changelly",
      swapId: "swap-id",
    });

    const body = await sentBody();
    expect(body).not.toHaveProperty("exchangeAppVersion");
    expect(body).not.toHaveProperty("signingAppName");
    expect(body).not.toHaveProperty("signingAppVersion");
  });
});

describe("postSwapCancelled NotEnoughGas diagnostics", () => {
  it("should send EVM NotEnoughGas fee diagnostics when provided", async () => {
    await postSwapCancelled(context, {
      provider: "changelly",
      swapId: "swap-id",
      nativeBalance: "1000000000000000000",
      nativeCurrency: "POL",
      totalFees: "210000000000000",
      gasLimit: "21000",
      maxFeePerGas: "10000000000",
      maxPriorityFeePerGas: "1000000000",
    });

    const body = await sentBody();
    expect(body).toMatchObject({
      nativeBalance: "1000000000000000000",
      nativeCurrency: "POL",
      totalFees: "210000000000000",
      gasLimit: "21000",
      maxFeePerGas: "10000000000",
      maxPriorityFeePerGas: "1000000000",
    });
    expect(body).not.toHaveProperty("gasPrice");
    expect(body).not.toHaveProperty("balance");
    expect(body).not.toHaveProperty("spendableBalance");
    expect(body).not.toHaveProperty("pendingOperationsCount");
  });

  it("should send balance diagnostics when a NotEnoughBalance cancel provides them", async () => {
    await postSwapCancelled(context, {
      provider: "changelly",
      swapId: "swap-id",
      balance: "5000000",
      spendableBalance: "2000000",
      pendingOperationsCount: "2",
    });

    const body = await sentBody();
    expect(body).toMatchObject({
      balance: "5000000",
      spendableBalance: "2000000",
      pendingOperationsCount: "2",
    });
    expect(body).not.toHaveProperty("nativeBalance");
    expect(body).not.toHaveProperty("totalFees");
  });
});

describe("postSwapState request with the real sha256 on a fixed date", () => {
  const swapIntentWithProvider = "405c2a9c4512dbb1231e9ddcda6bf7c8850312756bf3c7382d0a4199fad0b5df";
  const swapIntentWithoutProvider =
    "1db4449f55141b58c335838fb0ec0bac873c763d81d2c551a3e10f7a35247db7";
  const swapAddresses = {
    fromAccountAddress: "0xfrom",
    toAccountAddress: "bc1to",
    fromAmount: "1.5",
  };

  beforeEach(() => {
    jest.useFakeTimers({
      now: new Date("2026-03-15T10:00:00.000Z"),
      doNotFake: [
        "nextTick",
        "setImmediate",
        "clearImmediate",
        "setTimeout",
        "clearTimeout",
        "setInterval",
        "clearInterval",
        "queueMicrotask",
      ],
    });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("should post the full body to the accepted URL", async () => {
    const result = await postSwapAccepted(context, {
      provider: "changelly",
      swapId: "swap-id",
      transactionId: "tx-id",
      swapStep: "SIGN",
      ...swapAddresses,
    });

    expect(result).toBeNull();
    expect(endpoints.accepted).toHaveBeenCalledTimes(1);
    expect(sentRequest().url).toBe(`${baseUrl}/swap/accepted`);
    expect(await sentBody()).toEqual({
      provider: "changelly",
      swapId: "swap-id",
      swapIntentWithProvider,
      swapIntentWithoutProvider,
      swapStep: "SIGN",
    });
  });

  it("should post the full body to the cancelled URL", async () => {
    const result = await postSwapCancelled(context, {
      provider: "changelly",
      swapId: "swap-id",
      ...swapAddresses,
      refundAddress: "0xfrom",
      payoutAddress: "bc1to",
      seedIdFrom: "seed-1",
      seedIdTo: "seed-1",
      data: "0xdata",
      statusCode: "DeviceRejected",
      nativeCurrency: "ETH",
      gasPrice: "",
    });

    expect(result).toBeNull();
    expect(endpoints.cancelled).toHaveBeenCalledTimes(1);
    expect(sentRequest().url).toBe(`${baseUrl}/swap/cancelled`);
    expect(await sentBody()).toEqual({
      provider: "changelly",
      swapId: "swap-id",
      swapIntentWithProvider,
      swapIntentWithoutProvider,
      payloadAddressMatchAccountAddress: true,
      fromAmount: "1.5",
      fromAccountAddress: "0xfrom",
      maybeSeedMatch: true,
      data: "0xdata",
      nativeCurrency: "ETH",
      statusCode: "DeviceRejected",
    });
  });

  it("should keep the seed identifiers and the payout addresses out of the accepted body", async () => {
    await postSwapAccepted(context, {
      provider: "changelly",
      swapId: "swap-id",
      transactionId: "tx-id",
      seedIdFrom: "seed-from-secret",
      seedIdTo: "seed-to-secret",
      refundAddress: "0xrefund-secret",
      payoutAddress: "bc1payout-secret",
      sourceCurrencyId: "ethereum",
      targetCurrencyId: "bitcoin",
      hardwareWalletType: DeviceModelId.nanoX,
      swapType: "fixed",
      ...swapAddresses,
    });

    const body = await sentBody();
    expect(body).toEqual({
      provider: "changelly",
      swapId: "swap-id",
      swapIntentWithProvider,
      swapIntentWithoutProvider,
      sourceCurrencyId: "ethereum",
      targetCurrencyId: "bitcoin",
      hardwareWalletType: "nanoX",
      swapType: "fixed",
    });
    expect(JSON.stringify(body)).not.toMatch(/secret/);
  });

  it("should keep the unapproved fields out of the cancelled body", async () => {
    await postSwapCancelled(context, {
      provider: "changelly",
      swapId: "swap-id",
      seedIdFrom: "seed-from-secret",
      seedIdTo: "seed-to-secret",
      sponsored: true,
      swapStep: "SIGN",
      ...swapAddresses,
    });

    const body = await sentBody();
    expect(body).toMatchObject({ swapStep: "SIGN" });
    expect(body).not.toHaveProperty("sponsored");
    expect(JSON.stringify(body)).not.toMatch(/secret/);
  });

  it("should report an address mismatch when only the payout address differs", async () => {
    await postSwapCancelled(context, {
      provider: "changelly",
      swapId: "swap-id",
      ...swapAddresses,
      refundAddress: swapAddresses.fromAccountAddress,
      payoutAddress: "bc1other",
      seedIdFrom: "seed-1",
      seedIdTo: "seed-1",
    });

    expect(await sentBody()).toMatchObject({
      payloadAddressMatchAccountAddress: false,
      maybeSeedMatch: true,
    });
  });

  it("should report address and seed mismatches on swap cancelled", async () => {
    await postSwapCancelled(context, {
      provider: "changelly",
      swapId: "swap-id",
      ...swapAddresses,
      refundAddress: "0xother",
      payoutAddress: "bc1to",
      seedIdFrom: "seed-1",
      seedIdTo: "seed-2",
    });

    expect(await sentBody()).toMatchObject({
      payloadAddressMatchAccountAddress: false,
      maybeSeedMatch: false,
    });
  });
});

describe.each([
  ["postSwapAccepted", postSwapAccepted],
  ["postSwapCancelled", postSwapCancelled],
] as const)("%s request rules", (_name, postSwapState) => {
  const request = { provider: "changelly", swapId: "swap-id", transactionId: "tx-id" };

  it("should send X-Forwarded-For when the context has a user IP", async () => {
    await postSwapState({ ...context, userIP: "1.2.3.4" }, request);

    expect(sentRequest().headers.get("X-Forwarded-For")).toBe("1.2.3.4");
    expect(sentRequest().headers.has("x-swap-app-version")).toBe(false);
    expect(sentRequest().headers.has("x-ledger-client-v4-ux")).toBe(false);
  });

  it("should send none of the swap headers when no header applies", async () => {
    await postSwapState(context, request);

    expect(sentRequest().headers.has("X-Forwarded-For")).toBe(false);
    expect(sentRequest().headers.has("x-swap-app-version")).toBe(false);
    expect(sentRequest().headers.has("x-ledger-client-v4-ux")).toBe(false);
  });

  it("should not send a request when swapId is empty", async () => {
    const result = await postSwapState(context, { ...request, swapId: "" });

    expect(result).toBeNull();
    for (const endpoint of allEndpoints) expect(endpoint).not.toHaveBeenCalled();
  });
});

describe.each([
  ["postSwapAccepted", postSwapAccepted, endpoints.accepted, "failed to post swap accepted"],
  ["postSwapCancelled", postSwapCancelled, endpoints.cancelled, "failed to post swap cancelled"],
] as const)("%s error log", (name, postSwapState, endpoint, logMessage) => {
  let logSpy: jest.SpiedFunction<typeof logs.log>;

  beforeEach(() => {
    logSpy = jest.spyOn(logs, "log").mockImplementation(() => {});
  });

  afterEach(() => {
    logSpy.mockRestore();
  });

  it("should resolve null and log the failure when the server answers an HTTP error", async () => {
    endpoint.mockImplementation(() =>
      HttpResponse.json({ message: "server down" }, { status: 500 }),
    );

    const result = await postSwapState(context, {
      provider: "changelly",
      swapId: "swap-id",
      transactionId: "tx-id",
    });

    expect(result).toBeNull();
    expect(endpoint).toHaveBeenCalledTimes(1);
    expect(logSpy).toHaveBeenCalledWith("error", `[${name}] ${logMessage}`, {
      error: { name: "LedgerAPI5xx", message: "server down", status: 500 },
    });
  });

  it("should log only the error name, message and status when the request gets no response", async () => {
    endpoint.mockImplementation(() => HttpResponse.error());

    const result = await postSwapState(context, {
      provider: "changelly",
      swapId: "swap-id",
      transactionId: "tx-id",
      fromAccountAddress: "secret-address",
      fromAmount: "secret-amount",
      balance: "secret-balance",
    });

    expect(result).toBeNull();
    expect(endpoint).toHaveBeenCalledTimes(1);
    expect(logSpy).toHaveBeenCalledWith("error", `[${name}] ${logMessage}`, {
      error: { name: "TypeError", message: "Network error", status: undefined },
    });
    expect(JSON.stringify(logSpy.mock.calls)).not.toMatch(/secret/);
  });
});

describe("postSwapState mock shortcut", () => {
  const mockContext = { ...context, useMocks: true };

  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("should return the swap accepted mock without a request", async () => {
    const resultPromise = postSwapAccepted(mockContext, {
      provider: "changelly",
      swapId: "swap-id",
      transactionId: "tx-id",
      swapAppVersion: "4.0.0",
      swapStep: "SIGN",
    });
    await jest.runAllTimersAsync();
    const result = await resultPromise;

    expect(result).toBeNull();
    expect(endpoints.accepted).not.toHaveBeenCalled();
  });

  it("should return the swap cancelled mock without a request", async () => {
    const resultPromise = postSwapCancelled(mockContext, {
      provider: "changelly",
      swapId: "swap-id",
      swapAppVersion: "4.0.0",
      swapStep: "SIGN",
    });
    await jest.runAllTimersAsync();
    const result = await resultPromise;

    expect(result).toBeNull();
    expect(endpoints.cancelled).not.toHaveBeenCalled();
  });
});
