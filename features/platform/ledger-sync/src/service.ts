import type { ApiServiceDescriptor } from "@shared/api-services";
import { ledgerSyncApi } from "./internals/api";

/**
 * The Ledger Sync service, for `defineApiServices`: its requests call the key ring client, so it
 * adds nothing to the thunk `extraArgument`. An app that uses `useLedgerSyncServiceStatus` also
 * lists `cloudSyncService()` of `@shared/api-services`, and calls `setupListeners` once.
 *
 * @example
 * ```ts
 * const services = defineApiServices([ledgerSyncService(), cloudSyncService()]);
 * ```
 */
export function ledgerSyncService(): ApiServiceDescriptor<typeof ledgerSyncApi> {
  return { api: ledgerSyncApi, buildExtra: () => ({}) };
}
