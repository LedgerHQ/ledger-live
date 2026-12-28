import { useSelector } from "react-redux";
import { cloudSyncStatusApi } from "@domain/api-cloud-sync-status";
import { classifyQueryError, selectIsCloudSyncOnline } from "@shared/api-services";
import { CloudSyncServiceStatusError } from "../errors";

/** The name and version of the Cloud Sync backend, as it reports them. */
export type CloudSyncServiceStatusView = Readonly<{ name: string; version: string }>;

/**
 * Where a Cloud Sync status stands: `disabled` (the app does not ask for it), `checking` (not
 * received yet, whether the request runs, waits for the network or has not started), `available`
 * (received), `failed` (the last request failed; it stays until one succeeds).
 */
export type CloudSyncServiceState = "disabled" | "checking" | "available" | "failed";

/** What `useCloudSyncServiceStatus` returns. */
export type CloudSyncServiceStatusResult = Readonly<{
  state: CloudSyncServiceState;
  /** The last status received, or undefined before the first one. */
  data: CloudSyncServiceStatusView | undefined;
  /** The last failure; it stays until a request succeeds. */
  error: CloudSyncServiceStatusError | null;
  /** True while the first status is being fetched, from the first render of an enabled hook. */
  isLoading: boolean;
  isError: boolean;
}>;

/**
 * The health of the Cloud Sync backend. Fetched on mount, focus and reconnection, and sent again 3
 * times, after 1, 2 and 4 seconds, when it fails. While the network is down, as the app's
 * `setupListeners` reports it, a request waits instead of failing, retries included, and the status
 * or failure already shown stays. A failure is a `CloudSyncServiceStatusError`: it names a `kind` and
 * the HTTP status, never the url or the body. The app registers `cloudSyncService()` of
 * `@shared/api-services` in its store.
 *
 * @example
 * ```ts
 * const { isError, error } = useCloudSyncServiceStatus(cloudSyncApiBaseUrl, {
 *   enabled: featureWalletSync?.enabled === true,
 * });
 * ```
 */
export function useCloudSyncServiceStatus(
  cloudSyncApiBaseUrl: string,
  { enabled }: Readonly<{ enabled: boolean }>,
): CloudSyncServiceStatusResult {
  const isOnline = useSelector(selectIsCloudSyncOnline);
  statusEndpoint.useQuerySubscription(cloudSyncApiBaseUrl, {
    skip: !enabled,
    refetchOnMountOrArgChange: true,
    refetchOnFocus: true,
    refetchOnReconnect: true,
  });
  // Read apart from the subscription, of the same entry enabled or not: a skipped query keeps its
  // last data and its failure.
  const query = statusEndpoint.useQueryState(cloudSyncApiBaseUrl);

  const error = toError(query.error);
  const data = viewOf(query.currentData);
  const state = stateOf({ enabled, hasData: data !== undefined, hasError: error !== null });
  return {
    state,
    data,
    error,
    // Offline, a request that waits for the network is not a status being fetched.
    isLoading: state === "checking" && isOnline,
    isError: error !== null,
  };
}

function stateOf(
  status: Readonly<{ enabled: boolean; hasData: boolean; hasError: boolean }>,
): CloudSyncServiceState {
  if (!status.enabled) return "disabled";
  if (status.hasError) return "failed";
  return status.hasData ? "available" : "checking";
}

const statusEndpoint = cloudSyncStatusApi.endpoints.getCloudSyncServiceStatus;

type QueryError = ReturnType<typeof statusEndpoint.useQueryState>["error"];

// One view and one error per cached status and failure: a render that reads the same ones again
// gets the same objects, as a consumer that depends on their identity needs.
const views = new WeakMap<object, CloudSyncServiceStatusView>();
const errors = new WeakMap<object, CloudSyncServiceStatusError>();

type QueryStatus = ReturnType<typeof statusEndpoint.useQueryState>["currentData"];

function viewOf(status: QueryStatus): CloudSyncServiceStatusView | undefined {
  if (status === undefined) return undefined;
  let view = views.get(status);
  if (!view) {
    view = { name: status.name, version: status.version };
    views.set(status, view);
  }
  return view;
}

function toError(error: QueryError): CloudSyncServiceStatusError | null {
  if (error === undefined) return null;
  let converted = errors.get(error);
  if (!converted) {
    converted = convertError(error);
    errors.set(error, converted);
  }
  return converted;
}

function convertError(error: NonNullable<QueryError>): CloudSyncServiceStatusError {
  // The error of a body that is not a status, from `catchSchemaFailure`: the shared
  // classification only knows it as unknown.
  if ("status" in error && error.status === "CUSTOM_ERROR") {
    return new CloudSyncServiceStatusError("invalid-response", undefined, error.error);
  }
  const classified = classifyQueryError(error);
  switch (classified?.kind) {
    case "network":
      return new CloudSyncServiceStatusError("network");
    case "http":
      return new CloudSyncServiceStatusError("http", classified.status);
    case "parsing":
      return new CloudSyncServiceStatusError("invalid-response", classified.originalStatus);
    default:
      return new CloudSyncServiceStatusError("unknown");
  }
}
