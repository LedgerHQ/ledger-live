import network from "@ledgerhq/live-network";
import { log } from "@ledgerhq/logs";
import { sha256 } from "@noble/hashes/sha2";
import { mockPostSwapAccepted, mockPostSwapCancelled } from "../utils/mock";
import { postSwapAccepted, postSwapCancelled } from "./postSwapState";

jest.mock("@ledgerhq/live-network", () => ({
  __esModule: true,
  default: jest.fn().mockResolvedValue({}),
}));

jest.mock("@ledgerhq/logs", () => ({
  log: jest.fn(),
}));

jest.mock("@noble/hashes/sha2", () => ({
  sha256: jest.fn(),
}));

jest.mock("../utils/mock", () => ({
  mockPostSwapAccepted: jest.fn().mockResolvedValue(null),
  mockPostSwapCancelled: jest.fn().mockResolvedValue(null),
}));

const mockedNetwork = jest.mocked(network);
const mockedLog = jest.mocked(log);
const mockedSha256 = jest.mocked(sha256);
const actualSha256 =
  jest.requireActual<typeof import("@noble/hashes/sha2")>("@noble/hashes/sha2").sha256;

const baseUrl = "https://swap.test/v5";
const context = { baseUrl };

type NetworkRequest = {
  url: string;
  data: Record<string, unknown>;
  headers?: Record<string, string>;
};

const getRequest = () => mockedNetwork.mock.calls[0][0] as NetworkRequest;

describe("postSwapState wallet40 header", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedSha256.mockReturnValue(Buffer.from("fakehash"));
  });

  it("adds x-ledger-client-v4-ux=true when wallet40Ux flag is true", async () => {
    await postSwapAccepted(context, {
      provider: "changelly",
      swapId: "swap-id",
      transactionId: "tx-id",
      flags: { wallet40Ux: true },
    });

    const request = mockedNetwork.mock.calls[0][0] as { headers?: Record<string, string> };
    expect(request.headers?.["x-ledger-client-v4-ux"]).toBe("true");
  });

  it("adds x-ledger-client-v4-ux=true for cancelled call when wallet40Ux flag is true", async () => {
    await postSwapCancelled(context, {
      provider: "changelly",
      swapId: "swap-id",
      swapAppVersion: "4.0.0",
      flags: { wallet40Ux: true },
    });

    const request = mockedNetwork.mock.calls[0][0] as { headers?: Record<string, string> };
    expect(request.headers?.["x-ledger-client-v4-ux"]).toBe("true");
    expect(request.headers?.["x-swap-app-version"]).toBe("4.0.0");
  });

  it("does not add x-ledger-client-v4-ux when wallet40Ux flag is missing", async () => {
    await postSwapAccepted(context, {
      provider: "changelly",
      swapId: "swap-id",
      transactionId: "tx-id",
    });

    const request = mockedNetwork.mock.calls[0][0] as { headers?: Record<string, string> };
    expect(request.headers?.["x-ledger-client-v4-ux"]).toBeUndefined();
  });

  it("does not add x-ledger-client-v4-ux when wallet40Ux flag is false", async () => {
    await postSwapAccepted(context, {
      provider: "changelly",
      swapId: "swap-id",
      transactionId: "tx-id",
      flags: { wallet40Ux: false },
    });

    const request = mockedNetwork.mock.calls[0][0] as { headers?: Record<string, string> };
    expect(request.headers?.["x-ledger-client-v4-ux"]).toBeUndefined();
  });
});

describe("postSwapState resilience when sha256 crashes", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedSha256.mockImplementation(() => {
      throw new Error("crypto not available");
    });
  });

  it("postSwapAccepted still calls the BE with undefined hashes", async () => {
    const result = await postSwapAccepted(context, {
      provider: "changelly",
      swapId: "swap-id",
      transactionId: "tx-id",
    });

    expect(mockedNetwork).toHaveBeenCalledTimes(1);
    const request = mockedNetwork.mock.calls[0][0] as {
      url: string;
      data: Record<string, unknown>;
    };
    expect(request.url).toContain("/swap/accepted");
    expect(request.data.swapIntentWithProvider).toBeUndefined();
    expect(request.data.swapIntentWithoutProvider).toBeUndefined();
    expect(request.data.provider).toBe("changelly");
    expect(request.data.swapId).toBe("swap-id");
    expect(result).toBeNull();
  });

  it("postSwapCancelled still calls the BE with undefined hashes", async () => {
    const result = await postSwapCancelled(context, {
      provider: "changelly",
      swapId: "swap-id",
    });

    expect(mockedNetwork).toHaveBeenCalledTimes(1);
    const request = mockedNetwork.mock.calls[0][0] as {
      url: string;
      data: Record<string, unknown>;
    };
    expect(request.url).toContain("/swap/cancelled");
    expect(request.data.swapIntentWithProvider).toBeUndefined();
    expect(request.data.swapIntentWithoutProvider).toBeUndefined();
    expect(request.data.provider).toBe("changelly");
    expect(request.data.swapId).toBe("swap-id");
    expect(result).toBeNull();
  });
});

describe("postSwapState sends computed hashes when sha256 works", () => {
  const fakeHash = Buffer.from("a]1b2c3d4", "utf-8");
  const expectedHex = fakeHash.toString("hex");

  beforeEach(() => {
    jest.clearAllMocks();
    mockedSha256.mockReturnValue(fakeHash);
  });

  it("postSwapAccepted sends hex hashes in the payload", async () => {
    await postSwapAccepted(context, {
      provider: "changelly",
      swapId: "swap-id",
      transactionId: "tx-id",
    });

    expect(mockedNetwork).toHaveBeenCalledTimes(1);
    const request = mockedNetwork.mock.calls[0][0] as {
      data: Record<string, unknown>;
    };
    expect(request.data.swapIntentWithProvider).toBe(expectedHex);
    expect(request.data.swapIntentWithoutProvider).toBe(expectedHex);
  });

  it("postSwapCancelled sends hex hashes in the payload", async () => {
    await postSwapCancelled(context, {
      provider: "changelly",
      swapId: "swap-id",
    });

    expect(mockedNetwork).toHaveBeenCalledTimes(1);
    const request = mockedNetwork.mock.calls[0][0] as {
      data: Record<string, unknown>;
    };
    expect(request.data.swapIntentWithProvider).toBe(expectedHex);
    expect(request.data.swapIntentWithoutProvider).toBe(expectedHex);
  });
});

describe("postSwapCancelled app versions", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedSha256.mockReturnValue(Buffer.from("fakehash"));
  });

  it("sends exchange and signing app versions when provided", async () => {
    await postSwapCancelled(context, {
      provider: "changelly",
      swapId: "swap-id",
      exchangeAppVersion: "3.5.0",
      signingAppName: "Ethereum",
      signingAppVersion: "1.12.4",
    });

    const request = mockedNetwork.mock.calls[0][0] as {
      data: Record<string, unknown>;
    };
    expect(request.data.exchangeAppVersion).toBe("3.5.0");
    expect(request.data.signingAppName).toBe("Ethereum");
    expect(request.data.signingAppVersion).toBe("1.12.4");
  });

  it("omits exchange and signing app fields when unavailable", async () => {
    await postSwapCancelled(context, {
      provider: "changelly",
      swapId: "swap-id",
    });

    const request = mockedNetwork.mock.calls[0][0] as {
      data: Record<string, unknown>;
    };
    expect(request.data).not.toHaveProperty("exchangeAppVersion");
    expect(request.data).not.toHaveProperty("signingAppName");
    expect(request.data).not.toHaveProperty("signingAppVersion");
  });
});

describe("postSwapCancelled NotEnoughGas diagnostics", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedSha256.mockReturnValue(Buffer.from("fakehash"));
  });

  it("sends EVM NotEnoughGas fee diagnostics when provided", async () => {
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

    const request = mockedNetwork.mock.calls[0][0] as {
      data: Record<string, unknown>;
    };
    expect(request.data.nativeBalance).toBe("1000000000000000000");
    expect(request.data.nativeCurrency).toBe("POL");
    expect(request.data.totalFees).toBe("210000000000000");
    expect(request.data.gasLimit).toBe("21000");
    expect(request.data.gasPrice).toBeUndefined();
    expect(request.data.maxFeePerGas).toBe("10000000000");
    expect(request.data.maxPriorityFeePerGas).toBe("1000000000");
    expect(request.data.balance).toBeUndefined();
    expect(request.data.spendableBalance).toBeUndefined();
    expect(request.data.pendingOperationsCount).toBeUndefined();
  });

  it("sends balance diagnostics when a NotEnoughBalance cancel provides them", async () => {
    await postSwapCancelled(context, {
      provider: "changelly",
      swapId: "swap-id",
      balance: "5000000",
      spendableBalance: "2000000",
      pendingOperationsCount: "2",
    });

    const request = mockedNetwork.mock.calls[0][0] as {
      data: Record<string, unknown>;
    };
    expect(request.data.balance).toBe("5000000");
    expect(request.data.spendableBalance).toBe("2000000");
    expect(request.data.pendingOperationsCount).toBe("2");
    expect(request.data.nativeBalance).toBeUndefined();
    expect(request.data.totalFees).toBeUndefined();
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
    jest.clearAllMocks();
    jest.useFakeTimers({ now: new Date("2026-03-15T10:00:00.000Z") });
    mockedSha256.mockImplementation(actualSha256);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("postSwapAccepted posts the full body to the accepted URL", async () => {
    const result = await postSwapAccepted(context, {
      provider: "changelly",
      swapId: "swap-id",
      transactionId: "tx-id",
      swapStep: "SIGN",
      ...swapAddresses,
    });

    expect(result).toBeNull();
    expect(mockedNetwork).toHaveBeenCalledTimes(1);
    expect(getRequest().url).toBe(`${baseUrl}/swap/accepted`);
    expect(getRequest().data).toEqual({
      provider: "changelly",
      swapId: "swap-id",
      swapIntentWithProvider,
      swapIntentWithoutProvider,
      swapStep: "SIGN",
    });
  });

  it("postSwapCancelled posts the full body to the cancelled URL", async () => {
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
    expect(mockedNetwork).toHaveBeenCalledTimes(1);
    expect(getRequest().url).toBe(`${baseUrl}/swap/cancelled`);
    expect(getRequest().data).toEqual({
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

  it("postSwapCancelled reports address and seed mismatches", async () => {
    await postSwapCancelled(context, {
      provider: "changelly",
      swapId: "swap-id",
      ...swapAddresses,
      refundAddress: "0xother",
      payoutAddress: "bc1to",
      seedIdFrom: "seed-1",
      seedIdTo: "seed-2",
    });

    expect(getRequest().data.payloadAddressMatchAccountAddress).toBe(false);
    expect(getRequest().data.maybeSeedMatch).toBe(false);
  });
});

describe.each([
  ["postSwapAccepted", postSwapAccepted],
  ["postSwapCancelled", postSwapCancelled],
] as const)("%s request rules", (_name, postSwapState) => {
  const request = { provider: "changelly", swapId: "swap-id", transactionId: "tx-id" };

  beforeEach(() => {
    jest.clearAllMocks();
    mockedSha256.mockReturnValue(Buffer.from("fakehash"));
  });

  it("sends X-Forwarded-For when the context has a user IP", async () => {
    await postSwapState({ ...context, userIP: "1.2.3.4" }, request);

    expect(getRequest().headers).toEqual({ "X-Forwarded-For": "1.2.3.4" });
  });

  it("sends no headers when no header applies", async () => {
    await postSwapState(context, request);

    expect(getRequest()).not.toHaveProperty("headers");
  });

  it("does not call the network when swapId is empty", async () => {
    const result = await postSwapState(context, { ...request, swapId: "" });

    expect(result).toBeNull();
    expect(mockedNetwork).not.toHaveBeenCalled();
  });
});

describe("postSwapState error logs", () => {
  const networkError = new Error("network down");

  beforeEach(() => {
    jest.clearAllMocks();
    mockedSha256.mockReturnValue(Buffer.from("fakehash"));
    mockedNetwork.mockRejectedValueOnce(networkError);
  });

  it("postSwapAccepted logs the failure with the logs package", async () => {
    const result = await postSwapAccepted(context, {
      provider: "changelly",
      swapId: "swap-id",
      transactionId: "tx-id",
    });

    expect(result).toBeNull();
    expect(mockedLog).toHaveBeenCalledWith(
      "error",
      "[postSwapAccepted] failed to post swap accepted",
      { error: networkError },
    );
  });

  it("postSwapCancelled logs the failure with console.error", async () => {
    const consoleErrorSpy = jest.spyOn(console, "error").mockImplementation(() => {});

    const result = await postSwapCancelled(context, { provider: "changelly", swapId: "swap-id" });

    expect(result).toBeNull();
    expect(consoleErrorSpy).toHaveBeenCalledWith(networkError);
    consoleErrorSpy.mockRestore();
  });
});

describe("postSwapState mock shortcut", () => {
  const mockContext = { ...context, useMocks: true };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("postSwapAccepted returns the mock without a network call", async () => {
    const result = await postSwapAccepted(mockContext, {
      provider: "changelly",
      swapId: "swap-id",
      transactionId: "tx-id",
      swapAppVersion: "4.0.0",
      swapStep: "SIGN",
    });

    expect(result).toBeNull();
    expect(mockedNetwork).not.toHaveBeenCalled();
    expect(jest.mocked(mockPostSwapAccepted)).toHaveBeenCalledWith({
      provider: "changelly",
      swapId: "swap-id",
      transactionId: "tx-id",
      swapStep: "SIGN",
    });
  });

  it("postSwapCancelled returns the mock without a network call", async () => {
    const result = await postSwapCancelled(mockContext, {
      provider: "changelly",
      swapId: "swap-id",
      swapAppVersion: "4.0.0",
      swapStep: "SIGN",
    });

    expect(result).toBeNull();
    expect(mockedNetwork).not.toHaveBeenCalled();
    expect(jest.mocked(mockPostSwapCancelled)).toHaveBeenCalledWith({
      provider: "changelly",
      swapId: "swap-id",
      swapStep: "SIGN",
    });
  });
});
