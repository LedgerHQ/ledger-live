const refusedByUserTag = "RefusedByUserDAError";
const secureChannelTags = new Set(["SecureChannelError", "WebSocketConnectionError"]);
const pendingInteractionStatus = 0x6901;
/** DMK's `HttpFetchApiError`, which every manager catalogue call rejects with, is tagged `FetchError`. */
const catalogueTags = new Set(["FetchError"]);
// A superset of `isDeviceDisconnectedError` in libs/live-dmk-shared, which features/ cannot import.
const disconnectTags = new Set([
  "DeviceDisconnectedWhileSendingError",
  "DeviceDisconnectedBeforeSendingApdu",
  "DeviceSessionNotFound",
  "DisconnectError",
  "WebHidSendReportError",
]);
const nestedErrorFields = ["error", "originalError", "cause", "err"] as const;

export function isDeviceRefusal(error: unknown): boolean {
  return errorTag(error) === refusedByUserTag;
}

export function isSecureChannelLost(error: unknown): boolean {
  const tag = errorTag(error);

  return tag !== undefined && secureChannelTags.has(tag);
}

export function isCatalogueUnreachable(error: unknown): boolean {
  return hasTag(error, catalogueTags);
}

export function isDeviceBusy(error: unknown): boolean {
  return matchesError(
    error,
    ({ _tag: tag, err, statusCode, errorCode }) =>
      tag === "AlreadySendingApduError" ||
      tag === "DeviceBusyError" ||
      (tag === "HidTransportSendApduUnknownError" && err === "DeviceBusy") ||
      statusCode === pendingInteractionStatus ||
      errorCode === pendingInteractionStatus.toString(16),
  );
}

export function isDeviceDisconnected(error: unknown): boolean {
  return hasTag(error, disconnectTags);
}

function hasTag(error: unknown, tags: Set<string>): boolean {
  return matchesError(error, value => typeof value._tag === "string" && tags.has(value._tag));
}

function matchesError(
  error: unknown,
  matches: (value: Record<string, unknown>) => boolean,
  seen = new Set<object>(),
): boolean {
  if (typeof error !== "object" || error === null || seen.has(error)) {
    return false;
  }

  seen.add(error);
  const record = error as Record<string, unknown>;
  return (
    matches(record) || nestedErrorFields.some(field => matchesError(record[field], matches, seen))
  );
}

function errorTag(error: unknown): string | undefined {
  if (typeof error !== "object" || error === null || !("_tag" in error)) {
    return undefined;
  }

  const { _tag } = error as { _tag: unknown };

  return typeof _tag === "string" ? _tag : undefined;
}
