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

/** What an endpoint of the Cloud Sync api passes as its `extraOptions`. */
export type CloudSyncExtraOptions = Readonly<{
  /**
   * Checks the body of a successful response and returns its failure, if any. The failure is the
   * error of the attempt, so the query is sent again like any other failure, up to 3 times.
   */
  validateResponse?: (body: unknown) => FetchBaseQueryError | undefined;
}>;

const fetchQuery = fetchBaseQuery({ baseUrl: "" });

// Each attempt waits for the network, retries included, as the query library did: the request
// stays pending while offline instead of failing, so a screen keeps what it shows.
const fetchWhenOnline: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError,
  CloudSyncExtraOptions | undefined,
  FetchBaseQueryMeta
> = async (args, api, extraOptions) => {
  if (!(await whenCloudSyncOnline(api))) {
    return { error: { status: "FETCH_ERROR", error: "The request was aborted" } };
  }
  const result = await fetchQuery(args, api, extraOptions ?? {});
  const validateResponse = extraOptions?.validateResponse;
  if (result.error || !validateResponse) return result;
  const failure = validateResponse(result.data);
  if (!failure) return result;
  return result.meta ? { error: failure, meta: result.meta } : { error: failure };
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
