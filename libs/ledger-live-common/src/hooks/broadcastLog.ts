import { scrubAccountIdentifiers } from "@features/platform-observability-redaction";
import { sanitizeErrorMessage } from "@ledgerhq/transaction-observability";
import { extractErrorContext } from "../errors/helpers";
import type { CommonLogEvent, ErrorLogEvent, LogEvent } from "./useBroadcast";

type LoggedEvent = { status: LogEvent["status"] } & CommonLogEvent;
type LoggedFailureEvent = LoggedEvent & { txPayload: ErrorLogEvent["txPayload"] };

export type BroadcastFailureLog = {
  event: LoggedFailureEvent;
  errorContext: Record<string, string | number | boolean>;
  error: Error;
  errorGroup: string;
};

/** Keeps only the listed attributes of a broadcast log event, whatever else the event carries. */
export function toBroadcastLogEvent(event: LogEvent): LoggedEvent {
  return {
    status: event.status,
    appVersion: event.appVersion,
    source: event.source,
    currencyId: event.currencyId,
    family: event.family,
    tokenId: event.tokenId,
    isTestnet: event.isTestnet,
    isSendMax: event.isSendMax,
  };
}

function flatErrorContext(error: Error): BroadcastFailureLog["errorContext"] {
  const context: BroadcastFailureLog["errorContext"] = {};
  for (const [key, value] of Object.entries(extractErrorContext(error))) {
    if (typeof value === "string") context[key] = scrubAccountIdentifiers(value);
    if (typeof value === "number" || typeof value === "boolean") context[key] = value;
  }
  return context;
}

/**
 * Prepares a failed broadcast for a monitoring sink. The error goes as it is; `errorGroup` is its
 * {@link sanitizeErrorMessage} shape, the same for every occurrence of a failure, to group on.
 */
export function toBroadcastFailureLog(event: ErrorLogEvent): BroadcastFailureLog {
  return {
    event: { ...toBroadcastLogEvent(event), txPayload: event.txPayload },
    errorContext: flatErrorContext(event.error),
    error: event.error,
    errorGroup: sanitizeErrorMessage(event.error.message),
  };
}
