import { getCloudSyncApi } from "@shared/cloud-sync";

/** What the Cloud Sync backend reports about itself when it is up. */
export type CloudSyncServiceStatus = Readonly<{ name: string; version: string }>;

/**
 * Fetches the status of the Cloud Sync backend at `cloudSyncApiBaseUrl`. Rejects when the backend
 * is down or answers with an HTTP error.
 */
export function fetchCloudSyncServiceStatus(
  cloudSyncApiBaseUrl: string,
): Promise<CloudSyncServiceStatus> {
  return getCloudSyncApi(cloudSyncApiBaseUrl).fetchStatus();
}
