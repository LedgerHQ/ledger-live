/** What went wrong with a Cloud Sync status request, without the response itself. */
export type CloudSyncServiceStatusErrorKind =
  /** The backend answered with an error status: see `httpStatus`. */
  | "http"
  /** The backend could not be reached, or the request timed out or was aborted. */
  | "network"
  /** The backend answered, but not with a Cloud Sync status. */
  | "invalid-response"
  /** Any other failure. */
  | "unknown";

/**
 * The failure of a Cloud Sync status request, as the product reads it: a `kind`, the HTTP status
 * when there is one, and a message that names neither the url nor the body of the response.
 */
export class CloudSyncServiceStatusError extends Error {
  override name = "CloudSyncServiceStatusError";
  readonly kind: CloudSyncServiceStatusErrorKind;
  readonly httpStatus: number | undefined;

  constructor(kind: CloudSyncServiceStatusErrorKind, httpStatus?: number, message?: string) {
    super(message ?? defaultMessage(kind, httpStatus));
    this.kind = kind;
    this.httpStatus = httpStatus;
  }
}

function defaultMessage(kind: CloudSyncServiceStatusErrorKind, httpStatus: number | undefined) {
  switch (kind) {
    case "http":
      return `The Cloud Sync status request failed with HTTP ${String(httpStatus)}`;
    case "network":
      return "The Cloud Sync status request could not reach the backend";
    case "invalid-response":
      return "The Cloud Sync status response was not a status";
    case "unknown":
      return "The Cloud Sync status request failed";
  }
}
