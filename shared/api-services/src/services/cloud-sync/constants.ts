/** RTK Query reducer path for the Cloud Sync service. Stable: it keys the store slice. */
export const CLOUD_SYNC_REDUCER_PATH = "cloudSyncApi";

/** Max retries for a Cloud Sync query that failed on the network or with a 5xx. */
export const CLOUD_SYNC_MAX_RETRIES = 3;

/** Delay before the first retry; each next retry waits twice as long: 1, 2 and 4 seconds. */
export const CLOUD_SYNC_FIRST_RETRY_DELAY_MS = 1000;
