import { describe, expect, it } from "bun:test";
import { DeviceSocketFail, WebsocketConnectionError } from "@ledgerhq/live-common/errors";
import { failedRequestHint, findFailedRequest } from "./failed-request";

const BALANCE_URL =
  "https://explorers.api.live.ledger.com/blockchain/v4/eth/address/0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266/balance";

function axiosErrorWithoutResponse(url: string, baseURL?: string): Error {
  return Object.assign(new Error("Socket is closed"), {
    isAxiosError: true,
    code: "ERR_SOCKET_CLOSED",
    config: { url, baseURL },
    request: {},
  });
}

describe("findFailedRequest", () => {
  it("names the host of an axios request that got no response, as a proxy denial does", () => {
    expect(findFailedRequest(axiosErrorWithoutResponse(BALANCE_URL))).toEqual({
      host: "explorers.api.live.ledger.com",
      status: undefined,
    });
  });

  it("resolves a relative axios url against its baseURL", () => {
    const error = axiosErrorWithoutResponse("/v1/tokens", "https://global.api.prd.ledger.com/cal");
    expect(findFailedRequest(error)?.host).toBe("global.api.prd.ledger.com");
  });

  it("reads the status of an axios response", () => {
    const error = Object.assign(axiosErrorWithoutResponse(BALANCE_URL), {
      response: { status: 404 },
    });
    expect(findFailedRequest(error)).toEqual({
      host: "explorers.api.live.ledger.com",
      status: 404,
    });
  });

  it("leaves out the HTTP 200 of an axios answer that broke off, and keeps its timeout", () => {
    const error = Object.assign(axiosErrorWithoutResponse(BALANCE_URL), {
      code: "ECONNABORTED",
      response: { status: 200 },
    });
    expect(findFailedRequest(error)).toEqual({
      host: "explorers.api.live.ledger.com",
      status: undefined,
      noAnswerCause: { kind: "timeout", code: "ECONNABORTED" },
    });
  });

  it("finds the request in the cause of a wrapping error, as UnexpectedGetBalanceError has", () => {
    const wrapped = new Error("UnexpectedGetBalanceError", {
      cause: axiosErrorWithoutResponse(BALANCE_URL),
    });
    expect(findFailedRequest(wrapped)?.host).toBe("explorers.api.live.ledger.com");
  });

  it("takes url and status fields, as Ledger API errors carry them", () => {
    const error = Object.assign(new Error(`API HTTP 403 ${BALANCE_URL}`), {
      name: "LedgerAPI4xx",
      url: BALANCE_URL,
      status: 403,
    });
    expect(findFailedRequest(error)).toEqual({
      host: "explorers.api.live.ledger.com",
      status: 403,
    });
  });

  it("reads a method and URL from the message when the error has no request fields", () => {
    const solanaError = new Error("UnexpectedGetBalanceError", {
      cause: new Error(
        "failed to get balance of account 4pKF: HTTPError: Request failed with status code 403 Forbidden: POST https://solana.coin.ledger.com/",
      ),
    });
    expect(findFailedRequest(solanaError)).toEqual({
      host: "solana.coin.ledger.com",
      status: 403,
    });
  });

  it("reads a server error status from the message, so the hint names no sandbox", () => {
    const failedRequest = findFailedRequest(
      new Error(
        "HTTPError: Request failed with status code 500 Internal Server Error: POST https://solana.coin.ledger.com/",
      ),
    );
    expect(failedRequest).toEqual({ host: "solana.coin.ledger.com", status: 500 });
  });

  it("reads the url Bun puts on a fetch that got no answer", () => {
    const bunFetchError = Object.assign(
      new TypeError("Unable to connect. Is the computer able to access the url?"),
      { code: "ConnectionRefused", path: "https://earn.api.live.ledger.com/v1/yields" },
    );
    expect(findFailedRequest(bunFetchError)).toEqual({
      host: "earn.api.live.ledger.com",
      status: undefined,
    });
  });

  it("ignores a file path", () => {
    const fileError = Object.assign(new Error("ENOENT"), { path: "/home/user/session.yaml" });
    expect(findFailedRequest(fileError)).toBeUndefined();
  });

  it("prefers the request of a cause over a URL a wrapper's message quotes", () => {
    const socketClosed = Object.assign(new Error("Socket is closed"), {
      config: { url: "https://swap.ledger.com/v5/quote" },
    });
    const wrapper = new Error(
      "The swap provider rejected the request: see GET https://explorers.api.live.ledger.com/x",
      { cause: socketClosed },
    );
    expect(findFailedRequest(wrapper)?.host).toBe("swap.ledger.com");
  });

  it.each([
    "https://evil.example/x",
    "https://evilledger.com/x",
    "https://ledger.com.evil.example/x",
    "https://x.ledger.com@evil.example/x",
  ])("reads no host but a Ledger one from a message, which can quote a server: %s", url => {
    const quoted = new Error(`Earn API returned non-JSON response: GET ${url}`);
    expect(findFailedRequest(quoted)).toBeUndefined();
  });

  it("reads the last request line, the one the HTTP client appends after the server's text", () => {
    const failedRequest = findFailedRequest(
      new Error(
        "HTTPError: Request failed with status code 403 GET https://earn.api.live.ledger.com/: POST https://solana.coin.ledger.com/",
      ),
    );
    expect(failedRequest?.host).toBe("solana.coin.ledger.com");
  });

  it("reads the status ky writes first, not one the server's reason phrase quotes after it", () => {
    const failedRequest = findFailedRequest(
      new Error(
        "HTTPError: Request failed with status code 502 Upstream status code 403: POST https://solana.coin.ledger.com/",
      ),
    );
    expect(failedRequest).toEqual({ host: "solana.coin.ledger.com", status: 502 });
  });

  it("reads the status of an error that names it httpStatus", () => {
    const earnError = Object.assign(new Error("Earn API GET /v1/yields failed"), {
      url: "https://earn.api.live.ledger.com/v1/yields",
      httpStatus: 503,
    });
    expect(findFailedRequest(earnError)).toEqual({ host: "earn.api.live.ledger.com", status: 503 });
  });

  it("ignores a URL in a message that does not describe a request", () => {
    expect(
      findFailedRequest(new Error("Open https://app.agents.ledger.com/ to review the intent")),
    ).toBeUndefined();
  });

  it("returns undefined for an error with no request", () => {
    expect(findFailedRequest(new Error("boom"))).toBeUndefined();
    expect(findFailedRequest("boom")).toBeUndefined();
    expect(findFailedRequest(undefined)).toBeUndefined();
  });

  it("names the host of a WebSocket that could not connect, as the genuine check's scriptrunner", () => {
    const socketError = new WebsocketConnectionError("connect failed", {
      url: "wss://scriptrunner.api.live.ledger.com/update/genuine",
    });
    expect(findFailedRequest(socketError)).toEqual({
      host: "scriptrunner.api.live.ledger.com",
      status: undefined,
    });
  });

  it("names no host for an HSM error on a WebSocket that did connect", () => {
    const hsmError = new DeviceSocketFail("Invalid certificate", {
      url: "wss://scriptrunner.api.live.ledger.com/update/genuine",
    });
    expect(findFailedRequest(hsmError)).toBeUndefined();
  });

  it("tells an axios timeout apart from a request that got no answer", () => {
    const timeout = Object.assign(axiosErrorWithoutResponse(BALANCE_URL), {
      code: "ECONNABORTED",
    });
    expect(findFailedRequest(timeout)).toEqual({
      host: "explorers.api.live.ledger.com",
      status: undefined,
      noAnswerCause: { kind: "timeout", code: "ECONNABORTED" },
    });
  });

  it("finds a timeout in the cause of an error that carries the url", () => {
    const lookup = Object.assign(
      new Error("CAL didn't answer the USDC ticker lookup: The operation timed out.", {
        cause: new DOMException("The operation timed out.", "TimeoutError"),
      }),
      { url: "https://global.api.prd.ledger.com/v1/tokens" },
    );
    expect(findFailedRequest(lookup)?.noAnswerCause).toEqual({
      kind: "timeout",
      code: "TimeoutError",
    });
  });

  it.each<[string, "timeout" | "untrusted-certificate" | undefined]>([
    ["ETIMEDOUT", "timeout"],
    ["ERR_TLS_HANDSHAKE_TIMEOUT", "timeout"],
    ["CERT_HAS_EXPIRED", "untrusted-certificate"],
    ["UNABLE_TO_VERIFY_LEAF_SIGNATURE", "untrusted-certificate"],
    ["SELF_SIGNED_CERT_IN_CHAIN", "untrusted-certificate"],
    ["ERR_TLS_CERT_ALTNAME_INVALID", "untrusted-certificate"],
    ["ERR_TLS_INVALID_PROTOCOL_VERSION", undefined],
    ["ECONNREFUSED", undefined],
  ])("reads %s as a no-answer cause of %p", (code, kind) => {
    const error = Object.assign(new Error(code), { code, url: BALANCE_URL });
    expect(findFailedRequest(error)?.noAnswerCause?.kind).toBe(kind);
  });

  it("tells an untrusted certificate apart from a request that got no answer", () => {
    const tlsError = Object.assign(new Error("self signed certificate"), {
      code: "DEPTH_ZERO_SELF_SIGNED_CERT",
      path: "https://earn.api.live.ledger.com/v1/yields",
    });
    expect(findFailedRequest(tlsError)).toEqual({
      host: "earn.api.live.ledger.com",
      status: undefined,
      noAnswerCause: { kind: "untrusted-certificate", code: "DEPTH_ZERO_SELF_SIGNED_CERT" },
    });
  });

  it("keeps the status of a host that answered, whatever code the error has", () => {
    const answered = Object.assign(new Error("Gateway Timeout"), {
      code: "ETIMEDOUT",
      url: BALANCE_URL,
      status: 504,
    });
    expect(findFailedRequest(answered)).toEqual({
      host: "explorers.api.live.ledger.com",
      status: 504,
    });
  });

  it("ignores a url field that is not an absolute request URL", () => {
    expect(findFailedRequest(Object.assign(new Error("x"), { url: "/relative" }))).toBeUndefined();
  });

  it("stops on a cause cycle", () => {
    const a: Error & { cause?: unknown } = new Error("a");
    const b = new Error("b", { cause: a });
    a.cause = b;
    expect(findFailedRequest(a)).toBeUndefined();
  });
});

describe("failedRequestHint", () => {
  it("tells a sandboxed agent to allow a host that never answered", () => {
    expect(failedRequestHint({ host: "explorers.api.live.ledger.com", status: undefined })).toBe(
      "Could not reach explorers.api.live.ledger.com. If wallet-cli runs in a sandbox, allow explorers.api.live.ledger.com in its network allowlist.",
    );
  });

  it("tells a sandboxed agent to allow a host whose request was refused", () => {
    expect(failedRequestHint({ host: "explorers.api.live.ledger.com", status: 403 })).toBe(
      "The request to explorers.api.live.ledger.com was refused (HTTP 403). If wallet-cli runs in a sandbox, allow explorers.api.live.ledger.com in its network allowlist.",
    );
  });

  it("says a host did not answer in time, without asking to allow it", () => {
    expect(
      failedRequestHint({
        host: "explorers.api.live.ledger.com",
        status: undefined,
        noAnswerCause: { kind: "timeout", code: "ECONNABORTED" },
      }),
    ).toBe("explorers.api.live.ledger.com did not answer in time (ECONNABORTED).");
  });

  it("says a host's certificate is not trusted, without asking to allow it", () => {
    expect(
      failedRequestHint({
        host: "earn.api.live.ledger.com",
        status: undefined,
        noAnswerCause: { kind: "untrusted-certificate", code: "DEPTH_ZERO_SELF_SIGNED_CERT" },
      }),
    ).toBe(
      "The TLS certificate of earn.api.live.ledger.com is not trusted (DEPTH_ZERO_SELF_SIGNED_CERT).",
    );
  });

  it.each([407, 500])("only names the host and the status %p", status => {
    expect(failedRequestHint({ host: "earn.api.live.ledger.com", status })).toBe(
      `Request to earn.api.live.ledger.com failed with HTTP ${status}.`,
    );
  });
});
