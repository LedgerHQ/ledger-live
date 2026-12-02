import type { Outcome } from "./types";

export const DMK_LOG_TYPE_PREFIXES: readonly string[] = ["DMK", "live-dmk-logger"];
export const DMK_TYPE_TAG_PREFIX = "DMK";
export const LEGACY_LOG_TYPE = "apdu";
export const LEGACY_REQUEST_PREFIX = "=>";
export const LEGACY_RESPONSE_PREFIX = "<=";

export const TEXT_CHANNEL = "dmk";
export const LEGACY_CHANNEL = "legacy";
export const SESSION_CHANNEL_PREFIX = "session:";

export const COMMON_CLA_PREFIX = "b0";
export const GET_APP_AND_VERSION_KEY = "b001";
export const CLOSE_APP_KEY = "b0a7";
export const OPEN_APP_KEY = "e0d8";
export const APP_AND_VERSION_FORMAT = 0x01;
export const BOLOS_NAME = "BOLOS";

export const OK_STATUS = "9000";
export const OUTCOME_BY_STATUS: ReadonlyMap<string, Outcome> = new Map<string, Outcome>([
  ["5515", "locked"],
  ["5501", "rejected"],
  ["6807", "app-missing"],
  ["6d00", "unsupported"],
  ["6e00", "unsupported"],
]);
export const REJECTION_PATTERN = /cancel|reject|refus|den(y|ied)/i;

export const OUTCOME_TEXT: Readonly<Record<Exclude<Outcome, "error">, string>> = {
  ok: "OK",
  rejected: "Rejected on device",
  locked: "Device locked",
  "app-missing": "App not installed",
  unsupported: "Not supported by the open app",
  "no-response": "No response",
};

export const OS_LABEL = "OS";
export const UNKNOWN_APP_LABEL = "Unknown app";
export const CROSS_APP_LABEL = "Any app";
export const UNKNOWN_STATUS_LABEL = "Unknown status";
export const NO_RESPONSE_LABEL = "No response";
export const TRANSPORT_ERROR_LABEL = "Transport error";
export const UNKNOWN_REQUEST_NAME = "unknown request";
export const KIT_RESULT_SOURCE = "kit result";
export const GLOBAL_STATUS_SOURCE = "DMK global";
export const GENERIC_STATUS_SOURCE = "hw-transport";

export const MAX_PENDING_HINTS = 8;
export const MAX_CANDIDATES = 8;

export const VERDICT_TEXT: Readonly<Record<Outcome, string>> = {
  ok: "The device accepted the command.",
  rejected: "The user refused it on the device.",
  locked: "The device was locked.",
  "app-missing": "The required app is not installed on the device.",
  unsupported: "The open app does not support this command.",
  error: "The device returned an error.",
  "no-response": "The device did not answer.",
};
