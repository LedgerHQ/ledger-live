import { classifyTransportFailure, extractTransportErrorDetails } from "./transportFailure";

const error = (name: string, message: string, fields: Record<string, unknown> = {}): Error =>
  Object.assign(new Error(message), { name }, fields);

describe("classifyTransportFailure", () => {
  it.each([
    ["an axios network error", error("AxiosError", "Network Error", { code: "ERR_NETWORK" })],
    ["a live-network NetworkDown", error("NetworkDown", "NetworkDown")],
    ["a browser fetch failure", error("TypeError", "Failed to fetch")],
    ["a Safari fetch failure", error("TypeError", "Load failed")],
    ["a Node fetch failure", error("TypeError", "fetch failed")],
    ["a React Native fetch failure", error("TypeError", "Network request failed")],
    [
      "a module error ending with a fetch failure",
      error("Error", "Failed to fetch BlockDAG info. Error: TypeError: Failed to fetch"),
    ],
    ["a rethrown axios network error", error("UnknownError", "Network Error")],
    [
      "a module error wrapping a fetch failure",
      error("NetworkError", "failed to get balance of account x: TypeError: Failed to fetch"),
    ],
  ])("reports %s as no_response", (_, failure) => {
    expect(classifyTransportFailure(failure)).toBe("no_response");
  });

  it.each([
    [
      "an axios timeout",
      error("AxiosError", "timeout of 30000ms exceeded", { code: "ECONNABORTED" }),
    ],
    ["a clarified axios timeout", error("AxiosError", "timeout exceeded", { code: "ETIMEDOUT" })],
    ["a rethrown axios timeout", error("UnknownError", "timeout exceeded")],
  ])("reports %s as timeout", (_, failure) => {
    expect(classifyTransportFailure(failure)).toBe("timeout");
  });

  it.each([
    ["a 429", error("LedgerAPI4xx", "API HTTP 429", { status: 429 })],
    ["an explorer quota message", error("LedgerAPI4xx", "Too many requests. Increase limits now")],
    [
      "an explorer response that only says so in its body",
      error("InvalidExplorerResponse", "Astar - x - Too many requests. Increase limits now"),
    ],
  ])("reports %s as rate_limited", (_, failure) => {
    expect(classifyTransportFailure(failure)).toBe("rate_limited");
  });

  it.each([
    ["a live-network 5xx", error("LedgerAPI5xx", "API HTTP 502", { status: 502 })],
    ["a live-network 5xx without status", error("LedgerAPI5xx", "LedgerAPI5xx")],
    [
      "an axios response error",
      error("AxiosError", "Request failed", {
        code: "ERR_BAD_RESPONSE",
        response: { status: 503 },
      }),
    ],
  ])("reports %s as server_error", (_, failure) => {
    expect(classifyTransportFailure(failure)).toBe("server_error");
  });

  it.each([
    ["a live-network 4xx", error("LedgerAPI4xx", "Ofac constraint", { status: 451 })],
    ["a live-network 4xx without status", error("LedgerAPI4xx", "API HTTP 404")],
    [
      "a module error with a status in its message only",
      error("NetworkError", "Request failed with status code 400", { status: 400 }),
    ],
  ])("reports %s as client_error", (_, failure) => {
    expect(classifyTransportFailure(failure)).toBe("client_error");
  });

  it.each([
    ["an explorer NOTOK", error("InvalidExplorerResponse", "Cronos - x - NOTOK")],
    ["an Etherscan-like error", error("EtherscanAPIError", "Error while fetching data")],
  ])("reports %s as invalid_response", (_, failure) => {
    expect(classifyTransportFailure(failure)).toBe("invalid_response");
  });

  it.each([
    ["a chain rejection", error("InvalidTransactionError", "Transaction simulation failed")],
    [
      "a confirmation timeout from the chain",
      error("SolanaTxConfirmationTimeout", "SolanaTxConfirmationTimeout"),
    ],
    ["a code error", error("TypeError", "Bad address")],
    [
      "a module error carrying an HTTP status in its message",
      error("Error", "Failed to fetch balance for address x. Status: 503"),
    ],
    [
      "a module error wrapping an HTTP error",
      error("Error", "hedera: failed to fetch account from Hgraph: Request failed with status 500"),
    ],
  ])("leaves %s to the emitter's own classification", (_, failure) => {
    expect(classifyTransportFailure(failure)).toBeUndefined();
  });
});

describe("extractTransportErrorDetails", () => {
  it("extracts status from live-network errors and symbolic code from axios errors", () => {
    expect(
      extractTransportErrorDetails(error("LedgerAPI4xx", "Forbidden", { status: 403 })),
    ).toEqual({ httpStatus: 403 });
    expect(
      extractTransportErrorDetails(
        error("AxiosError", "Bad Gateway", { code: "ERR_BAD_RESPONSE", response: { status: 502 } }),
      ),
    ).toEqual({ httpStatus: 502, errorCode: "ERR_BAD_RESPONSE" });
  });

  it("normalizes integer RPC error codes to strings", () => {
    expect(extractTransportErrorDetails(error("Error", "rpc failed", { code: -32000 }))).toEqual({
      errorCode: "-32000",
    });
  });

  it("drops out-of-range HTTP statuses and non-symbolic error codes", () => {
    expect(
      extractTransportErrorDetails(
        error("Error", "weird", {
          status: 42,
          code: "0x1234567890abcdef1234567890abcdef12345678",
        }),
      ),
    ).toEqual({});
    expect(
      extractTransportErrorDetails(error("Error", "text code", { code: "invalid address alice" })),
    ).toEqual({});
  });
});
