import { cloudSyncApi } from "@shared/api-services";
import {
  CLOUD_SYNC_STATUS_TAGS,
  CloudSyncServiceStatusSchema,
  describeSchemaFailure,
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
        responseSchema: CloudSyncServiceStatusSchema,
        catchSchemaFailure: describeSchemaFailure,
        keepUnusedDataFor: FIVE_MINUTES_IN_SECONDS,
      }),
    }),
  });

export const { useGetCloudSyncServiceStatusQuery } = cloudSyncStatusApi;

/** The part of the app state this package reads: the Cloud Sync api, when the app registers it. */
export type CloudSyncOnlineState = Readonly<{
  [reducerPath in typeof cloudSyncApi.reducerPath]?: ReturnType<typeof cloudSyncApi.reducer>;
}>;

/**
 * Whether the network is up, as the app's `setupListeners` reports it to the Cloud Sync api. A
 * query that must not fail while offline skips itself until this is true again.
 */
export function selectIsCloudSyncOnline(state: CloudSyncOnlineState): boolean {
  return state[cloudSyncApi.reducerPath]?.config.online ?? true;
}
