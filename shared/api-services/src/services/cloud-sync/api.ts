import {
  createApi,
  fetchBaseQuery,
  retry,
  type FetchBaseQueryError,
} from "@reduxjs/toolkit/query/react";
import { CLOUD_SYNC_REDUCER_PATH } from "./constants";
import { cloudSyncBackoff, shouldRetryCloudSyncRequest } from "./retry";

/**
 * Endpoint-less Cloud Sync api. Register it in the store; use cases add endpoints and tags to this
 * same object, see {@link https://github.com/LedgerHQ/ledger-live/blob/develop/shared/api-services/README.md}.
 *
 * It has no `extraArgument` contract yet: an endpoint passes the absolute url, which the app reads
 * from its configuration while it renders.
 */
export const cloudSyncApi = createApi({
  reducerPath: CLOUD_SYNC_REDUCER_PATH,
  baseQuery: retry(fetchBaseQuery({ baseUrl: "" }), {
    backoff: cloudSyncBackoff,
    retryCondition: (error, _args, { baseQueryApi, attempt }) =>
      shouldRetryCloudSyncRequest(error as FetchBaseQueryError, baseQueryApi.type, attempt),
  }),
  tagTypes: [],
  endpoints: () => ({}),
});

export type CloudSyncApi = typeof cloudSyncApi;
