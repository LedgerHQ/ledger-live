import { sanitizeErrorMessage } from "./errorMessage";
import { TransactionStage, type LogEvent, type SettlementOutcome } from "./logEvent";

export type DatadogBroadcastLog = {
  message: "tx_broadcast";
  status: "success" | "failure";
  attributes: Record<string, unknown>;
};

export type DatadogSettlementLog = {
  message: "tx_settlement";
  status: SettlementOutcome;
  attributes: Record<string, unknown>;
};

/**
 * Maps a transaction {@link LogEvent} to a Datadog log, or `null` when it is not a broadcast
 * outcome.
 *
 * Unlike the Segment mapping, every broadcast is kept — plain sends, swaps, dApp and live-app
 * transactions alike: this is operational monitoring of the broadcast step, not the earn funnel.
 * The bridge seam sees every family and every route, which is what the screen-level
 * `broadcastLogger` cannot guarantee.
 *
 * Everything sent is in an allow-list of attributes. `txPayload` (the signed transaction) and
 * validators are left out, and so is the error's stack. The error's message is sent only through
 * {@link sanitizeErrorMessage}: its text comes from the node or the coin module and can quote the
 * transaction (coin-zcash redacts long hex runs in its own log, then rethrows the original error).
 */
const SYMBOLIC_ERROR_CODE = /^[A-Z][A-Z0-9_]{1,47}$/;

type ErrorWithTransportFields = Error & {
  status?: unknown;
  code?: unknown;
  response?: { status?: unknown };
};

function extractErrorDetails(error: Error): Record<string, string | number> {
  const { status: rawStatus, code, response } = error as ErrorWithTransportFields;
  const status = rawStatus ?? response?.status;
  const details: Record<string, string | number> = {};
  if (typeof status === "number" && Number.isInteger(status) && status >= 100 && status <= 599) {
    details.http_status = status;
  }
  if (typeof code === "number" && Number.isInteger(code)) {
    details.error_code = String(code);
  } else if (typeof code === "string" && SYMBOLIC_ERROR_CODE.test(code)) {
    details.error_code = code;
  }
  return details;
}

export function toDatadogBroadcastLog(event: LogEvent): DatadogBroadcastLog | null {
  // Intents only exist at the sign stage, so this also leaves success and failure only.
  if (event.stage !== TransactionStage.Broadcast) return null;

  const attributes: Record<string, unknown> = {
    family: event.family,
    currency_id: event.currencyId,
    token_id: event.tokenId,
    pathway: event.pathway.toLowerCase(),
    source_type: event.source?.type.toLowerCase(),
    manifest_id: event.manifestId,
    is_testnet: event.isTestnet,
    is_send_max: event.isSendMax,
    app_version: event.appVersion,
  };

  if (event.status === "success") {
    return { message: "tx_broadcast", status: "success", attributes };
  }

  return {
    message: "tx_broadcast",
    status: "failure",
    attributes: {
      ...attributes,
      error_name: event.error.name,
      error_message: sanitizeErrorMessage(event.error.message),
      error_category: event.errorCategory,
      ...extractErrorDetails(event.error),
    },
  };
}

/**
 * Maps a settlement {@link LogEvent} to a Datadog log, or `null` for any other stage.
 *
 * Everything sent is in an allow-list of attributes: no hash, account id or address.
 */
export function toDatadogSettlementLog(event: LogEvent): DatadogSettlementLog | null {
  if (event.stage !== TransactionStage.Settlement) return null;

  const timeToSettleMs = event.timeToSettleMs;
  const hasValidTimeToSettle =
    typeof timeToSettleMs === "number" && Number.isFinite(timeToSettleMs) && timeToSettleMs >= 0;

  const attributes: Record<string, unknown> = {
    outcome: event.status,
    family: event.family,
    currency_id: event.currencyId,
    token_id: event.tokenId,
    operation_type: event.operationType.toLowerCase(),
    pathway: event.pathway.toLowerCase(),
    source_type: event.source?.type.toLowerCase(),
    manifest_id: event.manifestId,
    is_testnet: event.isTestnet,
    app_version: event.appVersion,
    ...(hasValidTimeToSettle ? { time_to_settle_ms: timeToSettleMs } : {}),
  };

  return { message: "tx_settlement", status: event.status, attributes };
}
