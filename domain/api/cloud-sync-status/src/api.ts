import { cloudSyncApi } from "@shared/api-services";
import {
  CLOUD_SYNC_STATUS_TAGS,
  CloudSyncServiceStatusSchema,
  describeCloudSyncStatusFailure,
  type CloudSyncServiceStatus,
} from "./internals";

const FIVE_MINUTES_IN_SECONDS = 5 * 60;

/**
 * Cloud Sync service status endpoint, injected into the shared Cloud Sync api. The argument is the
 * Cloud Sync base url the app resolves from its configuration while it renders.
 *
 * `enhanceEndpoints` registers this use case's cache tag on that api and `injectEndpoints` adds the
 * endpoint: both mutate and return the same api object, so this reference shares its reducer,
 * middleware and cache with every other Cloud Sync use case.
 */
export const cloudSyncStatusApi = cloudSyncApi
  .enhanceEndpoints({ addTagTypes: CLOUD_SYNC_STATUS_TAGS })
  .injectEndpoints({
    endpoints: build => ({
      getCloudSyncServiceStatus: build.query<CloudSyncServiceStatus, string>({
        query: cloudSyncApiBaseUrl => ({ url: `${cloudSyncApiBaseUrl}/_info`, method: "GET" }),
        providesTags: [...CLOUD_SYNC_STATUS_TAGS],
        // Checked once the request settled, retries included: a malformed body is not sent again.
        responseSchema: CloudSyncServiceStatusSchema,
        catchSchemaFailure: describeCloudSyncStatusFailure,
        keepUnusedDataFor: FIVE_MINUTES_IN_SECONDS,
      }),
    }),
  });

export const { useGetCloudSyncServiceStatusQuery } = cloudSyncStatusApi;
