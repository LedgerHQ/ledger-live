import { TransactionStage } from "./logEvent";

/**
 * Normalized, countable error categories spanning the sign and broadcast stages.
 *
 * Shared taxonomy with the Earn live app's classifier (LIVE-34203). Ledger Wallet can only
 * classify what it observes (device / user / gas / blockchain / Ledger backend / no response); `validation`, `partner` and
 * `geolocation` originate in the app and are classified app-side using the same values.
 *
 * `Unknown` is a measurement of this list, not a resting place: a rising `unknown` share means
 * the taxonomy has fallen behind the errors users actually hit, and is a signal to extend it.
 */
export enum ErrorCategory {
  DeviceDisconnected = "device_disconnected",
  DeviceWrongAccount = "device_wrong_account",
  DeviceSettingRequired = "device_setting_required",
  DeviceAppError = "device_app_error",
  UserModalDismissed = "user_modal_dismissed",
  UserDeviceRefused = "user_device_refused",
  GasInsufficientBalance = "gas_insufficient_balance",
  GasFeeTooLow = "gas_fee_too_low",
  Geolocation = "geolocation",
  Partner = "partner",
  Blockchain = "blockchain",
  LedgerBackend = "ledger_backend",
  /** No HTTP response from a Ledger host: the user's connection or an unavailable server. */
  LedgerNoResponse = "ledger_no_response",
  /** No HTTP response from another host, or from a host that is not known. */
  BlockchainNoResponse = "blockchain_no_response",
  /** Pre-sign checks (mostly app-side). */
  Validation = "validation",
  Unknown = "unknown",
}

const namedError = (name: string, message = ""): Error =>
  Object.assign(new Error(message), { name });

/**
 * Only a primitive makes a usable code — an object would stringify as "[object Object]".
 * `rpc_unknown` rather than passing the error through, so "no envelope was recognised" stays
 * countable separately from "an envelope was recognised but its code was unreadable".
 */
const rpcCodeName = (code: unknown): string =>
  typeof code === "number" || typeof code === "string" ? `rpc_${code}` : "rpc_unknown";

/** Ledger Wallet's EIP-1193 provider error, on the dApp path: a code and a reason, no name. */
function fromProviderError(error: object): Error | undefined {
  const provider = error as { isRpcError?: unknown; code?: unknown; reason?: unknown };
  if (provider.isRpcError !== true) return undefined;

  const message = typeof provider.reason === "string" ? provider.reason : "";
  // EIP-1193: 4001 is the user declining the request.
  return provider.code === 4001
    ? namedError("UserRejectedRequest", message)
    : namedError(rpcCodeName(provider.code), message);
}

const SYMBOLIC_ERROR_CODE = /^[A-Z][A-Z0-9_]{1,47}$/;

type TransportErrorShape = {
  status?: unknown;
  code?: unknown;
  response?: { status?: unknown };
};

export function extractValidatedTransportFields(error: unknown): {
  status?: number;
  code?: number | string;
} {
  if (!error || typeof error !== "object") return {};
  try {
    const { status: rawStatus, code, response } = error as TransportErrorShape;
    const status = rawStatus ?? response?.status;
    const fields: { status?: number; code?: number | string } = {};
    if (typeof status === "number" && Number.isInteger(status) && status >= 100 && status <= 599) {
      fields.status = status;
    }
    if (typeof code === "number" && Number.isInteger(code)) {
      fields.code = code;
    } else if (typeof code === "string" && SYMBOLIC_ERROR_CODE.test(code)) {
      fields.code = code;
    }
    return fields;
  } catch {
    return {};
  }
}

/**
 * A real error forwarded verbatim through the envelope: it kept its `name`, and possibly a
 * device `statusCode` — both of which {@link classifyTransactionError} depends on.
 */
function serialisedError(data: object): Error | undefined {
  const nested = ((data as { data?: unknown }).data ?? data) as {
    name?: unknown;
    message?: unknown;
    statusCode?: unknown;
  };
  if (typeof nested.name !== "string") return undefined;

  const unwrapped = namedError(
    nested.name,
    typeof nested.message === "string" ? nested.message : "",
  );
  const transportFields = extractValidatedTransportFields(nested);
  return Object.assign(
    unwrapped,
    typeof nested.statusCode === "number" ? { statusCode: nested.statusCode } : {},
    transportFields,
  );
}

/** The wallet-api's own protocol code, for when no inner error survived the trip. */
function protocolCodeError(data: object): Error | undefined {
  const { code, message } = data as { code?: unknown; message?: unknown };
  if (typeof code !== "string") return undefined;
  return Object.assign(
    namedError(code, typeof message === "string" ? message : ""),
    extractValidatedTransportFields(data),
  );
}

/** A Wallet API envelope, whose cause sits behind `getData()` / `getCode()`. */
function fromWalletApiEnvelope(error: object): Error | undefined {
  const envelope = error as { getData?: () => unknown; getCode?: () => unknown };
  if (typeof envelope.getData !== "function") return undefined;

  const data = envelope.getData();
  if (data && typeof data === "object") {
    const inner = serialisedError(data) ?? protocolCodeError(data);
    if (inner) return inner;
  }

  const code = envelope.getCode?.();
  return code === undefined ? undefined : namedError(rpcCodeName(code));
}

/**
 * Unwrap an RPC failure envelope so the real cause is what gets classified and reported.
 *
 * Without this, every RPC-wrapped failure lands in the same `unknown` bucket: neither the
 * Wallet API's `RpcError`/`ServerError` nor Ledger Wallet's dApp-path `RpcError` sets `name`
 * — it stays the default "Error" — and the cause sits behind accessors. That would leave the
 * funnel able to count failures but not tell them apart, which is half the point of measuring
 * them. Device and coin errors need no unwrapping: the RPC layer round-trips those through
 * `@ledgerhq/errors`, so their `name` survives.
 *
 * One extractor per envelope shape, tried in order of how much they preserve. An error that
 * matches none is returned untouched.
 */
export function unwrapRpcError(error: unknown): unknown {
  if (!error || typeof error !== "object") return error;
  return fromProviderError(error) ?? fromWalletApiEnvelope(error) ?? error;
}

export function toError(err: unknown): Error {
  if (err instanceof Error) return err;
  if (typeof err === "string") return new Error(err);
  const transportFields = extractValidatedTransportFields(err);
  try {
    return Object.assign(new Error(JSON.stringify(err)), transportFields);
  } catch {
    return Object.assign(new Error(String(err)), transportFields);
  }
}

type FailureStage = TransactionStage.Sign | TransactionStage.Broadcast;

const LEDGER_DOMAIN = "ledger.com";
const CARDANO_ERROR_NAME = "DeviceStatusError";
const DEVICE_REFUSAL_STATUS = new Set([0x6985, 0x5501]);
const CARDANO_REFUSAL_STATUS = new Set([0x6985, 0x6e09]);
const ZONDAX_TRANSACTION_REJECTED = 0x6986;

type HttpFailureFields = {
  status?: unknown;
  url?: unknown;
  response?: { status?: unknown };
  config?: { url?: unknown; baseURL?: unknown };
};

function httpStatusOf(fields: HttpFailureFields): number | undefined {
  const status = fields.status ?? fields.response?.status;
  return typeof status === "number" ? status : undefined;
}

function isLedgerHost(fields: HttpFailureFields): boolean {
  const url = fields.url ?? fields.config?.url;
  const baseURL = fields.config?.baseURL;
  try {
    const { hostname } = new URL(
      typeof url === "string" ? url : "",
      typeof baseURL === "string" ? baseURL : undefined,
    );
    const host = hostname.endsWith(".") ? hostname.slice(0, -1) : hostname;
    return host === LEDGER_DOMAIN || host.endsWith(`.${LEDGER_DOMAIN}`);
  } catch {
    return false;
  }
}

/** ADR rule D2: an HTTP failure is a Ledger backend failure only when a Ledger host answers. */
function classifyHttpFailure(error: Error, stage: FailureStage | undefined): ErrorCategory {
  const fields = error as HttpFailureFields;
  const status = httpStatusOf(fields);
  if (status === undefined) {
    return isLedgerHost(fields)
      ? ErrorCategory.LedgerNoResponse
      : ErrorCategory.BlockchainNoResponse;
  }
  const isRequestRefused = status >= 400 && status < 500 && status !== 429;
  // A 4xx outside the sign stage is the node that refuses the transaction.
  if (isRequestRefused && stage !== TransactionStage.Sign) return ErrorCategory.Blockchain;
  return isLedgerHost(fields) ? ErrorCategory.LedgerBackend : ErrorCategory.Blockchain;
}

const isApduErrorStatus = (code: unknown): code is number =>
  typeof code === "number" && Number.isInteger(code) && code >= 0x5000 && code <= 0x6fff;

/** The Cardano app error keeps its status word in `code`, and desktop builds minify its name. */
function cardanoDeviceStatusOf(error: Error): number | undefined {
  const { code, statusCode } = error as { code?: unknown; statusCode?: unknown };
  return statusCode === undefined && isApduErrorStatus(code) ? code : undefined;
}

/** Gives the minified Cardano device error a stable name to report. The input does not change. */
export function withReadableName(error: Error): Error {
  if (error.name === CARDANO_ERROR_NAME) return error;
  const code = cardanoDeviceStatusOf(error);
  return code === undefined
    ? error
    : Object.assign(namedError(CARDANO_ERROR_NAME, error.message), { code });
}

function classifyByMessage(error: Error): ErrorCategory | undefined {
  const message = (error.message ?? "").toUpperCase();
  if (message.includes("SIGNATURE INTERRUPTED BY USER") || message.includes("CANCELED BY USER"))
    return ErrorCategory.UserModalDismissed;
  if (message.includes("INSUFFICIENT_FUNDS")) return ErrorCategory.GasInsufficientBalance;
  if (message.includes("REPLACEMENT_UNDERPRICED") || message.includes("TRANSACTION_UNDERPRICED"))
    return ErrorCategory.GasFeeTooLow;
  if (
    message.includes("NONCE_EXPIRED") ||
    message.includes("NONCE TOO LOW") ||
    message.includes("UNPREDICTABLE_GAS_LIMIT")
  )
    return ErrorCategory.Blockchain;
  return undefined;
}

/**
 * Maps an arbitrary sign/broadcast error to a normalized {@link ErrorCategory}.
 *
 * No coin-module imports: stable error `name`s first, then device status fields, then stable
 * substrings in `error.message`. HTTP failures also use the stage and the host. App-only
 * categories fall through to `Unknown` here and are classified app-side.
 */
export function classifyTransactionError(error: Error, stage?: FailureStage): ErrorCategory {
  const name = error.name ?? "";

  switch (name) {
    case "WrongDeviceForAccount":
      return ErrorCategory.DeviceWrongAccount;
    case "ExpertModeRequired":
    case "EthAppPleaseEnableContractData":
    case "CeloAppPleaseEnableContractData":
      return ErrorCategory.DeviceSettingRequired;
    case "EthAppTransactionSigningFailed":
    case "CeloAppTransactionSigningFailed":
      return ErrorCategory.DeviceAppError;
    case "LockedDeviceError":
      return ErrorCategory.DeviceDisconnected;
    case "FeeNotLoaded":
      return ErrorCategory.Validation;
    case "UserRefusedOnDevice":
    case "UserRefusedAllowManager":
    case "TransactionRefusedOnDevice":
      return ErrorCategory.UserDeviceRefused;
    // EIP-1193 4001, unwrapped from a dApp provider error: declined in the UI, not on device.
    case "UserRejectedRequest":
      return ErrorCategory.UserModalDismissed;
    case "InsufficientFunds":
    case "NotEnoughBalance":
      return ErrorCategory.GasInsufficientBalance;
    case "InvalidTransactionError":
    case "GasEstimationError":
    case "SequenceNumberError":
    case "TronTransactionExpired":
    case "SolanaTxBlockhashExpired":
    case "UnsupportedRpcMethodError":
    case "NetworkError":
    case "SendTransactionError":
    case "HTTPError":
    case "HttpResponseError":
    case "RpcError":
    case "InvalidInputRpcError":
    case "TransactionRejectedRpcError":
    case "RpcRequestError":
    case "SolanaTxConfirmationTimeout":
      return ErrorCategory.Blockchain;
    case "LedgerAPI4xx":
    case "LedgerAPI5xx":
    case "AxiosError":
    case "NetworkDown":
      return classifyByMessage(error) ?? classifyHttpFailure(error, stage);
    case "ResponseReturnCode":
      return (error as { returnCode?: unknown }).returnCode === ZONDAX_TRANSACTION_REJECTED
        ? ErrorCategory.UserDeviceRefused
        : ErrorCategory.DeviceDisconnected;
  }

  const cardanoStatus = cardanoDeviceStatusOf(error);
  if (cardanoStatus !== undefined)
    return CARDANO_REFUSAL_STATUS.has(cardanoStatus)
      ? ErrorCategory.UserDeviceRefused
      : ErrorCategory.DeviceDisconnected;

  // The status code distinguishes a user decline (CONDITIONS_OF_USE_NOT_SATISFIED) from
  // other device faults.
  if (name === "DeviceStatusError" || name === "TransportStatusError") {
    const { statusCode } = error as { statusCode?: unknown };
    return typeof statusCode === "number" && DEVICE_REFUSAL_STATUS.has(statusCode)
      ? ErrorCategory.UserDeviceRefused
      : ErrorCategory.DeviceDisconnected;
  }
  if (
    name.startsWith("DisconnectedDevice") ||
    name === "CantOpenDevice" ||
    name === "TransportError" ||
    name === "TransportRaceCondition"
  ) {
    return ErrorCategory.DeviceDisconnected;
  }

  return classifyByMessage(error) ?? ErrorCategory.Unknown;
}
