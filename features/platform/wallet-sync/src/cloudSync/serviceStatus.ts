import { getCloudSyncApi, type StatusAPIResponse } from "@shared/cloud-sync";

/**
 * Fetches the status of the Cloud Sync backend at `cloudSyncApiBaseUrl`: its name and version.
 * Rejects when the backend is down or answers with an HTTP error.
 */
export function fetchCloudSyncServiceStatus(
  cloudSyncApiBaseUrl: string,
): Promise<StatusAPIResponse> {
  return getCloudSyncApi(cloudSyncApiBaseUrl).fetchStatus();
}
