import {
  createApi,
  fetchBaseQuery,
  retry,
  type BaseQueryFn,
  type FetchArgs,
  type FetchBaseQueryError,
  type FetchBaseQueryMeta,
} from "@reduxjs/toolkit/query/react";
import { CLOUD_SYNC_REDUCER_PATH } from "./constants";
import { cloudSyncBackoff, shouldRetryCloudSyncRequest } from "./retry";
import { whenCloudSyncOnline } from "./waitForNetwork";

const fetchQuery = fetchBaseQuery({ baseUrl: "" });

// Each attempt waits for the network, retries included, as the query library did: the request
// stays pending while offline instead of failing, so a screen keeps what it shows.
const fetchWhenOnline: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError,
  object,
  FetchBaseQueryMeta
> = async (args, api, extraOptions) => {
  if (!(await whenCloudSyncOnline(api))) {
    return { error: { status: "FETCH_ERROR", error: "The request was aborted" } };
  }
  return fetchQuery(args, api, extraOptions);
};

/**
 * Endpoint-less Cloud Sync api. Register it in the store; use cases add endpoints and tags to this
 * same object, see {@link https://github.com/LedgerHQ/ledger-live/blob/develop/shared/api-services/README.md}.
 *
 * It has no `extraArgument` contract yet: an endpoint passes the absolute url, which the app reads
 * from its configuration while it renders.
 */
export const cloudSyncApi = createApi({
  reducerPath: CLOUD_SYNC_REDUCER_PATH,
  baseQuery: retry(fetchWhenOnline, {
    backoff: cloudSyncBackoff,
    retryCondition: (_error, _args, { baseQueryApi, attempt }) =>
      shouldRetryCloudSyncRequest(baseQueryApi.type, attempt),
  }),
  tagTypes: [],
  endpoints: () => ({}),
});

export type CloudSyncApi = typeof cloudSyncApi;
