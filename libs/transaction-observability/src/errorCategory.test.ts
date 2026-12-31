import {
  classifyTransactionError,
  ErrorCategory,
  toError,
  unwrapRpcError,
  withReadableName,
} from "./errorCategory";
import { TransactionStage } from "./logEvent";

const classify = (error: unknown) => classifyTransactionError(toError(unwrapRpcError(error)));

describe("classifyTransactionError", () => {
  it.each([
    // device / user (sign stage)
    ["DisconnectedDevice", { name: "DisconnectedDevice" }, ErrorCategory.DeviceDisconnected],
    [
      "DisconnectedDeviceDuringOperation",
      { name: "DisconnectedDeviceDuringOperation" },
      ErrorCategory.DeviceDisconnected,
    ],
    ["WrongDeviceForAccount", { name: "WrongDeviceForAccount" }, ErrorCategory.DeviceWrongAccount],
    ["UserRefusedOnDevice", { name: "UserRefusedOnDevice" }, ErrorCategory.UserDeviceRefused],
    [
      "TransactionRefusedOnDevice",
      { name: "TransactionRefusedOnDevice" },
      ErrorCategory.UserDeviceRefused,
    ],
    [
      "DeviceStatusError user-decline (0x6985)",
      { name: "DeviceStatusError", statusCode: 0x6985 },
      ErrorCategory.UserDeviceRefused,
    ],
    [
      "DeviceStatusError other status",
      { name: "DeviceStatusError", statusCode: 0x6a80 },
      ErrorCategory.DeviceDisconnected,
    ],
    [
      "Signature interrupted (message)",
      { message: "Signature interrupted by user" },
      ErrorCategory.UserModalDismissed,
    ],
    [
      "Canceled by user (message)",
      { message: "Canceled by user" },
      ErrorCategory.UserModalDismissed,
    ],
    // gas / blockchain (broadcast stage)
    ["InsufficientFunds", { name: "InsufficientFunds" }, ErrorCategory.GasInsufficientBalance],
    ["NotEnoughBalance", { name: "NotEnoughBalance" }, ErrorCategory.GasInsufficientBalance],
    [
      "REPLACEMENT_UNDERPRICED (message)",
      { message: "replacement_underpriced" },
      ErrorCategory.GasFeeTooLow,
    ],
    ["SequenceNumberError", { name: "SequenceNumberError" }, ErrorCategory.Blockchain],
    ["NetworkError", { name: "NetworkError" }, ErrorCategory.Blockchain],
    ["SolanaTxBlockhashExpired", { name: "SolanaTxBlockhashExpired" }, ErrorCategory.Blockchain],
    ["NONCE_EXPIRED (message)", { message: "nonce_expired: foo" }, ErrorCategory.Blockchain],
    ["unknown", { name: "Error", message: "something weird" }, ErrorCategory.Unknown],
  ])("maps %s", (_label, partial, expected) => {
    expect(classifyTransactionError(Object.assign(new Error(), partial) as Error)).toBe(expected);
  });
});

// Neither the Wallet API's RpcError/ServerError nor Ledger Wallet's dApp-path RpcError sets
// `name`, so without unwrapping every RPC failure would classify as unknown.
describe("unwrapRpcError", () => {
  it("unwraps a dApp provider rejection (EIP-1193 4001) as a dismissal", () => {
    const error = toError(
      unwrapRpcError({ isRpcError: true, code: 4001, reason: "User rejected" }),
    );
    expect(error.name).toBe("UserRejectedRequest");
    expect(classifyTransactionError(error)).toBe(ErrorCategory.UserModalDismissed);
  });

  it("keeps the rpc code as the reported name for other provider errors", () => {
    expect(
      toError(unwrapRpcError({ isRpcError: true, code: 4900, reason: "Disconnected" })).name,
    ).toBe("rpc_4900");
  });

  it("unwraps the original error forwarded inside a Wallet API envelope", () => {
    const error = toError(
      unwrapRpcError({
        getCode: () => -32000,
        getData: () => ({
          code: "UNKNOWN_ERROR",
          data: { name: "UserRefusedOnDevice", message: "declined" },
        }),
      }),
    );
    expect(error.name).toBe("UserRefusedOnDevice");
    expect(classifyTransactionError(error)).toBe(ErrorCategory.UserDeviceRefused);
  });

  it("preserves a nested device status code so it can still be categorised", () => {
    expect(
      classify({
        getCode: () => -32000,
        getData: () => ({
          code: "UNKNOWN_ERROR",
          data: { name: "DeviceStatusError", message: "", statusCode: 0x6985 },
        }),
      }),
    ).toBe(ErrorCategory.UserDeviceRefused);
  });

  it("falls back to the protocol code as the reported name", () => {
    const error = toError(
      unwrapRpcError({ getCode: () => -32000, getData: () => ({ code: "ACCOUNT_NOT_FOUND" }) }),
    );
    expect(error.name).toBe("ACCOUNT_NOT_FOUND");
    expect(classifyTransactionError(error)).toBe(ErrorCategory.Unknown);
  });

  // `code` is `unknown` on both paths, so String(code) could have reported
  // "rpc_[object Object]". rpc_unknown keeps this countable as its own case.
  it.each([
    ["a provider error", { isRpcError: true, code: { nested: true }, reason: "weird" }, "weird"],
    ["a wallet-api envelope", { getCode: () => ({ nested: true }), getData: () => undefined }, ""],
  ])("reports an unreadable code from %s as rpc_unknown", (_label, raw, message) => {
    const error = toError(unwrapRpcError(raw));
    expect(error.name).toBe("rpc_unknown");
    expect(error.message).toBe(message);
    expect(classifyTransactionError(error)).toBe(ErrorCategory.Unknown);
  });

  // The envelope shapes are tried in order; this pins that a serialised error still wins over
  // the protocol code sitting beside it, rather than depending on extractor ordering by luck.
  it("prefers a serialised error over the protocol code beside it", () => {
    const error = toError(
      unwrapRpcError({
        getCode: () => -32000,
        getData: () => ({ code: "ACCOUNT_NOT_FOUND", data: { name: "NotEnoughBalance" } }),
      }),
    );
    expect(error.name).toBe("NotEnoughBalance");
  });

  it("leaves an object with no recognised envelope shape untouched", () => {
    const raw = { getCode: () => 1 };
    expect(unwrapRpcError(raw)).toBe(raw);
  });

  it("leaves a plain error untouched", () => {
    const original = Object.assign(new Error("x"), { name: "NotEnoughBalance" });
    expect(unwrapRpcError(original)).toBe(original);
  });
});

describe("toError", () => {
  it("passes an Error through unchanged", () => {
    const error = new Error("boom");
    expect(toError(error)).toBe(error);
  });

  it("coerces a string, an object and a circular value without throwing", () => {
    expect(toError("boom").message).toBe("boom");
    expect(toError({ a: 1 }).message).toBe('{"a":1}');
    const circular: Record<string, unknown> = {};
    circular.self = circular;
    expect(() => toError(circular)).not.toThrow();
  });
});

const LEDGER_URL = "https://cosmos.coin.ledger.com/v1/x";
const OTHER_URL = "https://rpc.example.org/x";
type FailureStage = Parameters<typeof classifyTransactionError>[1];
const Sign: FailureStage = TransactionStage.Sign;
const Broadcast: FailureStage = TransactionStage.Broadcast;

const fakeError = (fields: Record<string, unknown>): Error =>
  Object.assign(new Error(), fields) as Error;

describe("classifyTransactionError with a named error", () => {
  it.each([
    ["ExpertModeRequired", { name: "ExpertModeRequired" }, ErrorCategory.DeviceSettingRequired],
    [
      "EthAppPleaseEnableContractData",
      { name: "EthAppPleaseEnableContractData" },
      ErrorCategory.DeviceSettingRequired,
    ],
    [
      "CeloAppPleaseEnableContractData",
      { name: "CeloAppPleaseEnableContractData" },
      ErrorCategory.DeviceSettingRequired,
    ],
    [
      "EthAppTransactionSigningFailed",
      { name: "EthAppTransactionSigningFailed", statusWord: 0x6a80 },
      ErrorCategory.DeviceAppError,
    ],
    [
      "CeloAppTransactionSigningFailed",
      { name: "CeloAppTransactionSigningFailed", statusWord: 0x6a80 },
      ErrorCategory.DeviceAppError,
    ],
    [
      "LockedDeviceError with a status code",
      { name: "LockedDeviceError", statusCode: 0x5515 },
      ErrorCategory.DeviceDisconnected,
    ],
    ["FeeNotLoaded", { name: "FeeNotLoaded" }, ErrorCategory.Validation],
    ["HTTPError", { name: "HTTPError" }, ErrorCategory.Blockchain],
    ["HttpResponseError", { name: "HttpResponseError" }, ErrorCategory.Blockchain],
    ["RpcError", { name: "RpcError", code: "UNAVAILABLE" }, ErrorCategory.Blockchain],
    [
      "InvalidInputRpcError",
      { name: "InvalidInputRpcError", code: -32000 },
      ErrorCategory.Blockchain,
    ],
    [
      "TransactionRejectedRpcError",
      { name: "TransactionRejectedRpcError", code: -32003 },
      ErrorCategory.Blockchain,
    ],
    ["RpcRequestError", { name: "RpcRequestError" }, ErrorCategory.Blockchain],
    [
      "SolanaTxConfirmationTimeout",
      { name: "SolanaTxConfirmationTimeout" },
      ErrorCategory.Blockchain,
    ],
    ["CanceledError", { name: "CanceledError", code: "ERR_CANCELED" }, ErrorCategory.Unknown],
    ["a string code", { name: "Error", code: "ECONNRESET" }, ErrorCategory.Unknown],
    ["TypeError", { name: "TypeError" }, ErrorCategory.Unknown],
    ["RangeError", { name: "RangeError" }, ErrorCategory.Unknown],
    ["no name and no message", { name: undefined, message: undefined }, ErrorCategory.Unknown],
  ])("maps %s", (_label, fields, expected) => {
    expect(classifyTransactionError(fakeError(fields), Sign)).toBe(expected);
  });
});

describe("classifyTransactionError with an HTTP failure", () => {
  it.each([
    [
      "a Ledger 5xx at sign",
      { name: "LedgerAPI5xx", status: 503, url: LEDGER_URL },
      Sign,
      ErrorCategory.LedgerBackend,
    ],
    [
      "a Ledger 5xx at broadcast",
      { name: "LedgerAPI5xx", status: 503, url: LEDGER_URL },
      Broadcast,
      ErrorCategory.LedgerBackend,
    ],
    [
      "a third-party 5xx",
      { name: "LedgerAPI5xx", status: 502, url: OTHER_URL },
      Sign,
      ErrorCategory.Blockchain,
    ],
    [
      "a Ledger 429 at broadcast",
      { name: "LedgerAPI4xx", status: 429, url: LEDGER_URL },
      Broadcast,
      ErrorCategory.LedgerBackend,
    ],
    [
      "a third-party 429",
      { name: "LedgerAPI4xx", status: 429, url: OTHER_URL },
      Sign,
      ErrorCategory.Blockchain,
    ],
    [
      "a Ledger 400 at broadcast",
      { name: "LedgerAPI4xx", status: 400, url: LEDGER_URL },
      Broadcast,
      ErrorCategory.Blockchain,
    ],
    [
      "a third-party 400 at broadcast",
      { name: "LedgerAPI4xx", status: 400, url: OTHER_URL },
      Broadcast,
      ErrorCategory.Blockchain,
    ],
    [
      "a Ledger 404 at sign",
      { name: "LedgerAPI4xx", status: 404, url: LEDGER_URL },
      Sign,
      ErrorCategory.LedgerBackend,
    ],
    [
      "a third-party 404 at sign",
      { name: "LedgerAPI4xx", status: 404, url: OTHER_URL },
      Sign,
      ErrorCategory.Blockchain,
    ],
    [
      "a Ledger 404 with no stage",
      { name: "LedgerAPI4xx", status: 404, url: LEDGER_URL },
      undefined,
      ErrorCategory.Blockchain,
    ],
    [
      "the apex Ledger domain",
      { name: "LedgerAPI5xx", status: 500, url: "https://ledger.com/api" },
      Sign,
      ErrorCategory.LedgerBackend,
    ],
    [
      "a host with a trailing dot",
      { name: "LedgerAPI5xx", status: 500, url: "https://api.ledger.com./x" },
      Sign,
      ErrorCategory.LedgerBackend,
    ],
    [
      "a host in upper case",
      { name: "LedgerAPI5xx", status: 500, url: "https://X.Coin.Ledger.COM/a" },
      Sign,
      ErrorCategory.LedgerBackend,
    ],
    [
      "a suffix spoof",
      { name: "LedgerAPI5xx", status: 500, url: "https://api.live.ledger.com.evil.org/x" },
      Sign,
      ErrorCategory.Blockchain,
    ],
    [
      "a host with no dot boundary",
      { name: "LedgerAPI5xx", status: 500, url: "https://evilledger.com/x" },
      Sign,
      ErrorCategory.Blockchain,
    ],
    [
      "a userinfo trick",
      { name: "LedgerAPI5xx", status: 500, url: "https://user@ledger.com.evil.org/" },
      Sign,
      ErrorCategory.Blockchain,
    ],
    [
      "a Ledger host in the query",
      { name: "LedgerAPI5xx", status: 500, url: "https://evil.org/?h=x.ledger.com" },
      Sign,
      ErrorCategory.Blockchain,
    ],
    [
      "a relative url with no base",
      { name: "LedgerAPI5xx", status: 500, url: "/v1/x" },
      Sign,
      ErrorCategory.Blockchain,
    ],
    ["no url", { name: "LedgerAPI5xx", status: 500 }, Sign, ErrorCategory.Blockchain],
    [
      "an Axios timeout to Ledger",
      { name: "AxiosError", code: "ECONNABORTED", config: { url: LEDGER_URL } },
      Broadcast,
      ErrorCategory.LedgerNoResponse,
    ],
    [
      "an Axios network error to a third party",
      { name: "AxiosError", code: "ERR_NETWORK", config: { url: OTHER_URL } },
      Sign,
      ErrorCategory.BlockchainNoResponse,
    ],
    [
      "an Axios error with no config",
      { name: "AxiosError", code: "ERR_NETWORK" },
      Sign,
      ErrorCategory.BlockchainNoResponse,
    ],
    ["NetworkDown", { name: "NetworkDown" }, Broadcast, ErrorCategory.BlockchainNoResponse],
    [
      "an Axios timeout with a relative url and a Ledger base",
      {
        name: "AxiosError",
        code: "ECONNABORTED",
        config: { url: "/v1/tx", baseURL: "https://polkadot.coin.ledger.com" },
      },
      Sign,
      ErrorCategory.LedgerNoResponse,
    ],
    [
      "a Ledger 5xx with no status",
      { name: "LedgerAPI5xx", url: LEDGER_URL },
      Sign,
      ErrorCategory.LedgerNoResponse,
    ],
    [
      "an Axios 5xx to Ledger",
      { name: "AxiosError", response: { status: 503 }, config: { url: LEDGER_URL } },
      Broadcast,
      ErrorCategory.LedgerBackend,
    ],
    [
      "an Axios relative url with a Ledger base",
      {
        name: "AxiosError",
        response: { status: 503 },
        config: { url: "/v1/tx", baseURL: "https://polkadot.coin.ledger.com" },
      },
      Broadcast,
      ErrorCategory.LedgerBackend,
    ],
    [
      "an Axios relative url with a third-party base",
      {
        name: "AxiosError",
        response: { status: 503 },
        config: { url: "/v1/tx", baseURL: "https://rpc.example.org" },
      },
      Sign,
      ErrorCategory.Blockchain,
    ],
    [
      "an Axios response status at sign",
      { name: "AxiosError", response: { status: 400 }, config: { url: LEDGER_URL } },
      Sign,
      ErrorCategory.LedgerBackend,
    ],
    [
      "an Axios 4xx at broadcast",
      { name: "AxiosError", status: 400, url: LEDGER_URL },
      Broadcast,
      ErrorCategory.Blockchain,
    ],
    [
      "a Ledger 4xx about a low nonce",
      { name: "LedgerAPI4xx", status: 400, url: LEDGER_URL, message: "nonce too low" },
      Sign,
      ErrorCategory.Blockchain,
    ],
    [
      "a Ledger 4xx about the funds",
      { name: "LedgerAPI4xx", status: 400, url: LEDGER_URL, message: "INSUFFICIENT_FUNDS" },
      Sign,
      ErrorCategory.GasInsufficientBalance,
    ],
    [
      "a Ledger 5xx about an underpriced fee",
      { name: "LedgerAPI5xx", status: 500, url: LEDGER_URL, message: "replacement_underpriced" },
      Broadcast,
      ErrorCategory.GasFeeTooLow,
    ],
  ])("maps %s", (_label, fields, stage, expected) => {
    expect(classifyTransactionError(fakeError(fields), stage)).toBe(expected);
  });
});

describe("classifyTransactionError with a Polkadot ResponseReturnCode", () => {
  it.each([
    ["a transaction rejection (0x6986)", 0x6986, ErrorCategory.UserDeviceRefused],
    ["0x6985", 0x6985, ErrorCategory.DeviceDisconnected],
    ["0x6984", 0x6984, ErrorCategory.DeviceDisconnected],
    ["a locked device (0x5515)", 0x5515, ErrorCategory.DeviceDisconnected],
    ["no return code", undefined, ErrorCategory.DeviceDisconnected],
  ])("maps %s", (_label, returnCode, expected) => {
    expect(
      classifyTransactionError(fakeError({ name: "ResponseReturnCode", returnCode }), Sign),
    ).toBe(expected);
  });
});

describe("classifyTransactionError with a Cardano device error", () => {
  it.each([
    [
      "a minified v8 refusal",
      { name: "A", code: 0x6985, message: "Action rejected by user on device." },
      ErrorCategory.UserDeviceRefused,
    ],
    ["a minified v7 refusal", { name: "E", code: 0x6e09 }, ErrorCategory.UserDeviceRefused],
    [
      "a named refusal",
      { name: "DeviceStatusError", code: 0x6985 },
      ErrorCategory.UserDeviceRefused,
    ],
    [
      "a locked device",
      { name: "DeviceStatusError", code: 0x6e11 },
      ErrorCategory.DeviceDisconnected,
    ],
    ["another minified status", { name: "A", code: 0x6b01 }, ErrorCategory.DeviceDisconnected],
    [
      "a serialised status code refusal",
      { name: "DeviceStatusError", statusCode: 0x6985 },
      ErrorCategory.UserDeviceRefused,
    ],
    [
      "a Cardano refusal code outside the Cardano shape",
      { name: "TransportStatusError", statusCode: 0x6e09 },
      ErrorCategory.DeviceDisconnected,
    ],
    ["an EIP-1193 code", { name: "X", code: 4001 }, ErrorCategory.Unknown],
    ["a JSON-RPC code", { name: "X", code: -32603 }, ErrorCategory.Unknown],
    [
      "a code beside a status code",
      { name: "X", code: 0x6985, statusCode: 0x6a80 },
      ErrorCategory.Unknown,
    ],
    ["a code that is not an integer", { name: "X", code: 27013.5 }, ErrorCategory.Unknown],
  ])("maps %s", (_label, fields, expected) => {
    expect(classifyTransactionError(fakeError(fields), Sign)).toBe(expected);
  });
});

describe("withReadableName", () => {
  it("renames a minified Cardano error in a copy and keeps the message and code", () => {
    const original = fakeError({ name: "A", code: 0x6985, message: "Action rejected" });
    const renamed = withReadableName(original);

    expect(renamed).not.toBe(original);
    expect(renamed).toMatchObject({
      name: "DeviceStatusError",
      message: "Action rejected",
      code: 0x6985,
    });
    expect(original.name).toBe("A");
  });

  it.each([
    ["a named Cardano error", fakeError({ name: "DeviceStatusError", code: 1 })],
    ["a plain error", new Error("boom")],
    ["an Axios error with a string code", fakeError({ name: "AxiosError", code: "ERR_NETWORK" })],
  ])("returns %s unchanged", (_label, error) => {
    expect(withReadableName(error)).toBe(error);
  });

  it("keeps the category of a renamed v7 refusal", () => {
    expect(classifyTransactionError(withReadableName(fakeError({ name: "E", code: 0x6e09 })))).toBe(
      ErrorCategory.UserDeviceRefused,
    );
  });
});
