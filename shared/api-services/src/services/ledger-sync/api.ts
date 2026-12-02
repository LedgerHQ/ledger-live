import { createApi, fakeBaseQuery } from "@reduxjs/toolkit/query/react";

/**
 * Endpoint-less Ledger Sync api. Register it in the store; `@features/platform-ledger-sync` adds
 * its endpoints and tags to this same object.
 *
 * Its endpoints call the app's key ring client and the Cloud Sync status, each through its own
 * `queryFn`: there is no request for a base query to own, so the base query is `fakeBaseQuery` and
 * the service has no `extraArgument` contract.
 */
export const ledgerSyncApi = createApi({
  reducerPath: "ledgerSyncApi",
  baseQuery: fakeBaseQuery<Error>(),
  tagTypes: [],
  endpoints: () => ({}),
});

export type LedgerSyncApi = typeof ledgerSyncApi;
