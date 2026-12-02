import type { ApiServiceDescriptor } from "../../compose";
import { ledgerSyncApi, type LedgerSyncApi } from "./api";

/** The Ledger Sync service: its endpoints read nothing from the `extraArgument`. */
export function ledgerSyncService(): ApiServiceDescriptor<LedgerSyncApi> {
  return { api: ledgerSyncApi, buildExtra: () => ({}) };
}
